// AWS の考え方を簡略化した模型。reach は「通信（または操作）が通るか」と理由を返す
const yes = (why) => ({ ok: true, why });
const no = (why) => ({ ok: false, why });

const PATHS = {
  'user>web': ['利用者 → Webサーバ（HTTPS）', (s) => (s.web !== 'public' ? no('Webサーバが公開サブネットにありません') : s.https ? yes('公開サブネットにあり、443番が開いています') : no('セキュリティグループで443番が閉じています'))],
  'user>db': ['インターネット → データベース', (s) => (s.db !== 'public' ? no('インターネットから非公開サブネットへは接続を始められません') : s.dbFrom === 'any' ? yes('公開サブネットにあり、どこからでも受け付けています') : no('セキュリティグループが相手を限っています'))],
  'web>db': ['Webサーバ → データベース', (s) => (!s.web || !s.db ? no('まだ配置していません') : yes('同じVPCの中で、受け付けを許可しています'))],
  'attacker>ssh': ['攻撃者 → Webサーバ（SSH）', (s) => (s.ssh ? yes('22番が全世界に開いています') : no('22番は閉じています'))],
  'other>db': ['VPC内の関係ないサーバ → データベース', (s) => (s.dbFrom === 'any' ? yes('どこからでも受け付ける設定です') : no('Webサーバからだけ受け付けます'))],
  'db>internet': ['データベースのサーバ → 更新ファイルの配布元', (s) => (s.db === 'public' ? yes('公開サブネットから直接出られます') : s.nat ? yes('NATゲートウェイ経由で、内側から出られます') : no('非公開サブネットから外へ出る道がありません'))],
  'lambda>db': ['Lambda → 非公開のデータベース', (s) => (s.lambdaVpc ? yes('VPCに接続しているので、内側の住所に届きます') : no('VPCの外からは、非公開サブネットに届きません'))],
  'lambda>s3': ['Lambda → S3', (s) => (!s.lambdaVpc ? yes('VPCに接続しない Lambda は、S3 に届きます') : s.endpoint ? yes('VPCエンドポイント経由で届きます') : no('VPCに接続した Lambda は、そのままでは外へ出られません'))],
  'user>s3': ['インターネットの誰か → S3のファイル', (s) => (s.blockPublic ? no('パブリックアクセスをブロックしています') : yes('公開の設定が効いて、誰でも読めます'))],
  'web>s3': ['Webサーバ → S3のファイル', (s) => (s.role ? yes('サーバの役割（IAMロール）に読み取りを許可しています') : no('読み取りの権限がありません'))],
};

export const pathName = (id) => PATHS[id][0];
export const reach = (id, state) => PATHS[id][1](state);
export const judge = (step, state) => step.goals.map(([id, want]) => ({ id, want, ...reach(id, state) }));

const place = (key, name) => ({ key, name, options: [['public', '公開サブネット'], ['private', '非公開サブネット']] });
const onOff = (key, name, on, off) => ({ key, name, options: [[true, on], [false, off]] });

export const rooms = {
  id: 'rooms',
  stage: 'cloud',
  title: 'クラウドの部屋割り',
  cards: ['cl-vpc', 'cl-ec2', 'cl-s3', 'cl-lambda'],
  steps: [
    {
      id: 'place',
      title: '配置',
      task: 'Webサーバとデータベース（DB）を、ふさわしい部屋に置こう',
      state: { web: null, db: null, https: true, dbFrom: 'any' },
      controls: [place('web', 'Webサーバ'), place('db', 'DB')],
      goals: [['user>web', true], ['web>db', true], ['user>db', false]],
      hinata: 'お店でいうと、受付は道路側の部屋、金庫は奥の部屋に置くんだよ。',
      kernel: 'インターネットゲートウェイへの経路を持つのが公開サブネット、持たないのが非公開サブネットじゃ。',
      mirai: '構成図を見るときは、まず「DBがインターネットから届く場所にないか」を確認しましょう。',
    },
    {
      id: 'door',
      title: '扉',
      task: 'セキュリティグループ（扉の番人）を設定しよう',
      state: { web: 'public', db: 'private', https: false, ssh: true, dbFrom: 'any' },
      controls: [onOff('https', 'Web: 443番（HTTPS）', '全世界に開ける', '閉じる'), onOff('ssh', 'Web: 22番（SSH）', '全世界に開ける', '閉じる'),
        { key: 'dbFrom', name: 'DB: 受け付ける相手', options: [['any', 'どこからでも'], ['web', 'Webサーバからだけ']] }],
      goals: [['user>web', true], ['web>db', true], ['attacker>ssh', false], ['other>db', false]],
      hinata: '番人には「誰を、どの扉から通すか」だけを伝えるの。必要な扉だけ開けよう。',
      kernel: 'セキュリティグループは許可ルールだけを持つステートフルな仮想ファイアウォール。送信元に別のセキュリティグループを指定できるのじゃ。',
      mirai: '「0.0.0.0/0 から 22番」を見つけたら、理由を確認しましょう。管理用の接続は、限られた経路にします。',
    },
    {
      id: 'exit',
      title: '出口',
      task: 'DBのサーバは外から隠したまま、更新ファイルは取りに行けるようにしよう',
      state: { web: 'public', db: 'private', dbFrom: 'any', nat: false },
      controls: [place('db', 'DB'), onOff('nat', 'NATゲートウェイ', '公開サブネットに置く', '置かない')],
      goals: [['db>internet', true], ['user>db', false]],
      hinata: 'こちらから外へは出られるけど、外の人は入ってこられない「出口専用の扉」だよ。',
      kernel: 'NAT ゲートウェイは、非公開サブネットから外向きの接続を可能にし、外からの接続開始は受けないのじゃ。この画面は公開サブネットに置く方式じゃ。公開サブネットが要らないリージョナル方式もあるぞ。',
      mirai: 'NATゲートウェイは置くだけで費用がかかります。必要性と料金を公式ページで確認しましょう。',
    },
    {
      id: 'serverless',
      title: 'Lambda',
      task: 'Lambda が、非公開のDBと S3 の両方を使えるようにしよう',
      state: { web: 'public', db: 'private', lambdaVpc: false, endpoint: false },
      controls: [onOff('lambdaVpc', 'Lambda', 'VPCに接続する', '接続しない'), onOff('endpoint', 'S3用のVPCエンドポイント', '作る', '作らない')],
      goals: [['lambda>db', true], ['lambda>s3', true]],
      hinata: 'Lambda は出張の作業員さん。社内の金庫を使うなら、社内に入る手続きがいるの。',
      kernel: 'VPC に接続した Lambda 関数は、そのままではインターネットに出られぬ。S3 へはゲートウェイ型エンドポイントか NAT を使うのじゃ。',
      mirai: '「VPCにつないだら急にタイムアウトした」ときは、外への経路と、セキュリティグループの送信ルールを確かめましょう。',
    },
    {
      id: 'bucket',
      title: 'S3',
      task: '全員に公開する設定が残ったS3。外には見せず、Webサーバは読めるようにしよう',
      state: { web: 'public', db: 'private', blockPublic: false, role: false },
      controls: [onOff('blockPublic', 'パブリックアクセスのブロック', '有効', '無効'), onOff('role', 'Webサーバの読み取り権限（IAMロール）', '付ける', '付けない')],
      goals: [['user>s3', false], ['web>s3', true]],
      hinata: '倉庫の扉は閉めて、合鍵は必要な人にだけ渡そうね。',
      kernel: 'S3 は VPC の中の部屋には置かないサービスじゃ。アクセスは IAM やバケットポリシーで制御し、公開はブロック機能で防ぐ。',
      mirai: '公開が本当に必要なファイルかを確かめましょう。アクセスキーをサーバに書かず、ロールを使うのが基本です。',
    },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; open(); } }));
    const task = h('h2', { class: 'q' });
    const body = h('div', {});
    const talk = h('div', {});

    const drawTabs = () => this.steps.forEach((s, i) => {
      tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
      tabs[i].classList.toggle('on', s === step);
      tabs[i].setAttribute('aria-pressed', String(s === step));
    });
    const room = (name, items, ...inner) => {
      const things = items.filter(Boolean).map((t) => h('span', { class: 'thing' }, t));
      return h('div', { class: 'room' }, h('strong', {}, name), (things.length || !inner.length) && h('div', { class: 'row' }, things), inner);
    };
    const map = (s) => {
      const at = (zone) => [s.web === zone && '🖥️ Web', s.db === zone && '🗄️ DB'];
      const lambda = step.id === 'serverless' && '⚡ Lambda';
      return h('div', {},
        room('インターネット', ['🙂 利用者', step.id === 'door' && '🕵️ 攻撃者']),
        room('VPC', [s.endpoint && '🚪 S3用エンドポイント'],
          room('公開サブネット', [...at('public'), s.nat && '↗️ NAT']),
          room('非公開サブネット', [...at('private'), s.lambdaVpc && lambda])),
        room('VPCの外（AWSが管理）', ['🪣 S3', !s.lambdaVpc && lambda]));
    };

    const open = () => {
      const state = { ...step.state };
      const figure = h('div', {});
      const result = h('p', { class: 'sub', role: 'status' });
      const checks = h('ul', { class: 'plain' });
      const controls = step.controls.map((c) => {
        const buttons = c.options.map(([value, label]) => h('button', { type: 'button', class: 'goal', onclick: () => { state[c.key] = value; draw(); } }, label));
        return { c, buttons, node: h('div', {}, h('h3', {}, c.name), h('div', { class: 'goal-picker' }, buttons)) };
      });
      const draw = () => {
        figure.replaceChildren(map(state));
        for (const { c, buttons } of controls) {
          c.options.forEach(([value], i) => {
            buttons[i].classList.toggle('on', state[c.key] === value);
            buttons[i].setAttribute('aria-pressed', String(state[c.key] === value));
          });
        }
        result.textContent = '';
        checks.replaceChildren(...step.goals.map(([id, want]) => h('li', {}, `${pathName(id)}: ${want ? '通したい' : '止めたい'}`)));
      };
      const test = () => {
        const rows = judge(step, state);
        checks.replaceChildren(...rows.map((r) => h('li', {}, `${r.ok === r.want ? '✅' : '⚠️'} ${pathName(r.id)}: ${r.ok ? '通る' : '通らない'}（${r.why}）`)));
        if (rows.some((r) => r.ok !== r.want)) {
          result.textContent = '⚠️ の道を見直そう。';
          return;
        }
        const gained = api.complete(step.id);
        result.textContent = `ねらいどおりの通信になりました！${gained ? `　+${gained} XP` : ''}`;
        drawTabs();
      };
      draw();
      task.textContent = step.task;
      body.replaceChildren(figure, ...controls.map((x) => x.node),
        h('h3', {}, 'ねらい'), checks,
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn btn-primary', onclick: test }, '▶ 通信を確かめる')),
        result,
        h('p', { class: 'note' }, 'AWS の考え方を簡略化した模型です。実際は経路表・ネットワークACL・権限なども関係し、公開サブネットのサーバには公開IPアドレスが必要です。Google Cloud は仕組みが一部違います。'));
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
      drawTabs();
    };
    open();
    el.append(h('div', { class: 'goal-picker' }, tabs), task, body, talk);
  },
};
