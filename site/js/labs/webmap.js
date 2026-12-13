// サービスの役割と、AWS / Google Cloud で近いもの（機能は完全には一致しない）
export const SERVICES = {
  github: { name: '🐙 GitHub', role: 'コードの保管と共有。変更の履歴を残し、レビューする', aws: 'CodeCommit', gcp: 'Secure Source Manager' },
  cloudflare: { name: '🌐 Cloudflare', role: 'DNS（ドメイン名の行き先案内）と、利用者の近くからの配信・防御', aws: 'Route 53 と CloudFront', gcp: 'Cloud DNS と Cloud CDN' },
  render: { name: '⚙️ Render', role: 'サーバ側のプログラムを動かす。GitHub から取り込んで公開できる', aws: 'Elastic Beanstalk', gcp: 'Cloud Run' },
  neon: { name: '🗄️ Neon', role: 'PostgreSQL のデータベースを提供する', aws: 'Aurora / RDS', gcp: 'Cloud SQL' },
  supabase: { name: '🧰 Supabase', role: 'PostgreSQL に、ログインやファイル保存などをまとめた開発基盤', aws: 'Amplify', gcp: 'Firebase' },
};

export function checkOrder(answer, ids) {
  const at = answer.findIndex((id, i) => ids[i] !== id);
  if (at < 0 && ids.length === answer.length) return { ok: true, message: '道がつながりました！' };
  return { ok: false, message: ids.length <= at ? 'まだ先があります。' : `${at + 1}番目を見直そう。その前に起きることは？` };
}

export const webmap = {
  id: 'webmap',
  stage: 'cloud',
  title: 'Webサービスの地図',
  cards: ['ip-github', 'ip-saas-tools', 'cl-gcp-map'],
  steps: [
    {
      id: 'map',
      title: '地図',
      task: '5つのサービスを全部タップして、役割を確かめよう',
      explore: true,
      hinata: 'お店にたとえると、GitHubは設計図の棚、Cloudflareは案内係、Renderは厨房、データベースは在庫の倉庫だよ。',
      kernel: '1つのサービスが複数の役を持つことも多い。Cloudflare や Render には静的サイトを公開する機能もあるのじゃ。',
      mirai: '新しいサービスを使う前に、「何の役を任せるのか」を1行で書き出しましょう。重複契約を防げます。',
    },
    {
      id: 'deploy',
      title: '公開する道',
      task: '直したコードが公開されるまでを並べよう（自動デプロイを設定した場合）',
      items: {
        live: '新しい版に切り替わる',
        push: 'GitHub へ送る（push）',
        edit: '自分のPCでコードを直してコミットする',
        build: 'Render が取り込んで組み立てる',
      },
      answer: ['edit', 'push', 'build', 'live'],
      hinata: '一度つないでおけば、GitHubに送るだけでお店のメニューが新しくなるんだ。',
      kernel: 'リポジトリの更新をきっかけに、ビルドとデプロイを自動で行う。CI/CD の CD にあたる部分じゃ。',
      mirai: '本番につながるブランチへは、レビューと自動テストを通してから取り込みましょう。',
    },
    {
      id: 'request',
      title: '使う道',
      task: '利用者が画面を開いてから、データが返るまでを並べよう',
      items: {
        db: 'データベース（Neon か Supabase）から読む',
        dns: 'ブラウザがドメイン名の行き先を調べる（Cloudflare の DNS）',
        back: '結果がブラウザに返る',
        app: 'Render のプログラムが処理する',
        edge: 'Cloudflare が受け取り、サーバへ中継する',
      },
      answer: ['dns', 'edge', 'app', 'db', 'back'],
      hinata: '案内係に道を聞いて、受付を通って、厨房が倉庫から材料を出す。そんな順番だよ。',
      kernel: 'これは Cloudflare の中継（プロキシ）を使う構成の例じゃ。DNS だけを使い、中継しない構成もある。',
      mirai: '障害のときは、この道のどこで止まったかを順に確かめると、原因を早くしぼれます。',
    },
    {
      id: 'trouble',
      title: '困ったら',
      task: 'まず確かめる場所はどこ？ 全部に答えよう',
      questions: [
        { text: '独自ドメインを入力しても、サイトにたどり着かない', choices: ['DNSの設定', 'データベースの表'], answer: 0, why: '名前の行き先が正しいかを先に確かめます。' },
        { text: 'コードを直して送ったのに、画面が古いまま', choices: ['DNSの登録料', 'デプロイの履歴とログ'], answer: 1, why: '取り込みや組み立てが失敗していないかを見ます。キャッシュが原因のこともあります。' },
        { text: '画面は出るが、登録した内容の保存だけ失敗する', choices: ['サーバのログとデータベースの状態', 'ドメイン名のつづり'], answer: 0, why: '画面が出ているので、保存を担当する側を調べます。' },
      ],
      hinata: 'どこまでは動いているかが分かると、探す場所がぐっと減るよ。',
      kernel: '切り分けでは、ログと各サービスの稼働状況ページを確認する。変更した直後なら、その変更を疑うのが筋じゃ。',
      mirai: '問い合わせるときは「いつから・何をすると・どう表示されるか」の3点を伝えましょう。',
    },
    {
      id: 'secret',
      title: '秘密の置き場',
      task: '公開する前の確認。全部に答えよう',
      questions: [
        { text: 'データベースの接続文字列（パスワード入り）はどこに置く？', choices: ['GitHub のコードの中', 'サーバの環境変数（秘密情報の設定欄）', 'ブラウザで動く JavaScript'], answer: 1, why: 'コードやブラウザに置くと、他の人に読まれるおそれがあります。' },
        { text: '接続文字列を公開の場所に送ってしまった。最初にすることは？', choices: ['パスワードを無効にして作り直す', 'ファイルを消して様子を見る'], answer: 0, why: '履歴に残り、読まれた可能性があるので、まず使えなくします。' },
      ],
      hinata: 'お店の金庫の番号を、看板に書いちゃだめだよね。',
      kernel: '秘密情報はコードと分離し、環境変数やシークレット管理機能で渡す。Git は削除前の内容も履歴に保持するのじゃ。',
      mirai: '公開の前に、接続文字列やAPIキーが含まれていないかを確認する手順を入れましょう。',
    },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let timer = null;

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; open(); } }));
    const task = h('h2', { class: 'q' });
    const body = h('div', {});
    const result = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});

    const stop = () => {
      clearInterval(timer);
      timer = null;
    };
    const drawTabs = () => this.steps.forEach((s, i) => {
      tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
      tabs[i].classList.toggle('on', s === step);
      tabs[i].setAttribute('aria-pressed', String(s === step));
    });
    const finish = (text) => {
      const gained = api.complete(step.id);
      result.textContent = `${text}${gained ? `　+${gained} XP` : ''}`;
      drawTabs();
    };

    const exploring = () => {
      const seen = new Set();
      const detail = h('div', { class: 'feedback fit', role: 'status' }, 'サービスをタップすると、ここに説明が出ます。');
      const show = (id) => {
        const s = SERVICES[id];
        detail.replaceChildren(h('strong', {}, s.name), h('p', {}, s.role), h('p', { class: 'sub' }, `AWS で近いもの: ${s.aws}`), h('p', { class: 'sub' }, `Google Cloud で近いもの: ${s.gcp}`));
        seen.add(id);
        if (seen.size === Object.keys(SERVICES).length) finish('5つとも確かめました！');
      };
      const node = (id) => h('button', { type: 'button', class: 'btn small', onclick: () => show(id) }, SERVICES[id].name);
      const route = (title, ...nodes) => [h('h3', {}, title), h('div', { class: 'row route' }, nodes.flatMap((n, i) => (i ? [h('span', { 'aria-hidden': 'true' }, '→'), n] : [n])))];
      return [
        ...route('公開する道', h('span', {}, '💻 開発者'), node('github'), node('render')),
        ...route('使う道', h('span', {}, '🙂 利用者'), node('cloudflare'), h('span', {}, 'Render'), h('span', {}, node('neon'), ' または ', node('supabase'))),
        detail, result,
        h('p', { class: 'note' }, '「近いもの」は役割が似ているという意味で、機能は同じではありません。組み合わせは一例です。'),
      ];
    };

    const ordering = () => {
      let chosen = [];
      const pool = h('div', { class: 'row' });
      const flow = h('ol', { class: 'flow' });
      const draw = () => {
        pool.replaceChildren(...Object.keys(step.items).filter((id) => !chosen.includes(id)).map((id) => h('button', { type: 'button', class: 'btn small', onclick: () => edit([...chosen, id]) }, `＋ ${step.items[id]}`)));
        flow.replaceChildren(...chosen.map((id) => h('li', {}, step.items[id])));
      };
      const edit = (next) => {
        stop();
        chosen = next;
        result.textContent = '';
        draw();
      };
      const go = () => {
        stop();
        draw();
        const r = checkOrder(step.answer, chosen);
        result.textContent = r.message;
        if (!r.ok) return;
        let i = 0;
        timer = setInterval(() => {
          if (!el.isConnected) return stop();
          if (i < chosen.length) flow.children[i++].classList.add('ran');
          else {
            stop();
            finish(r.message);
          }
        }, 350);
      };
      draw();
      return [
        pool, h('h3', {}, 'あなたの順番'), flow,
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn btn-primary', onclick: go }, '▶ 流してみる'),
          h('button', { type: 'button', class: 'btn', onclick: () => edit(chosen.slice(0, -1)) }, '1つ戻す'),
          h('button', { type: 'button', class: 'btn quiet', onclick: () => edit([]) }, '全部消す')),
        result,
      ];
    };

    const quiz = () => {
      const solved = new Set();
      const list = step.questions.map((q, i) => {
        const why = h('p', { class: 'sub', role: 'status' });
        const pick = (choice) => {
          const ok = choice === q.answer;
          why.textContent = ok ? `⭕ ${q.why}` : '❌ もう一度。';
          if (ok) solved.add(i);
          if (solved.size === step.questions.length) finish('全部正解です！');
        };
        return h('div', { class: 'feedback fit' }, h('strong', {}, q.text),
          h('div', { class: 'row' }, q.choices.map((c, n) => h('button', { type: 'button', class: 'btn small', onclick: () => pick(n) }, c))),
          why);
      });
      return [...list, result];
    };

    const open = () => {
      stop();
      result.textContent = '';
      task.textContent = step.task;
      body.replaceChildren(...(step.explore ? exploring() : step.items ? ordering() : quiz()));
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
      drawTabs();
    };
    open();
    el.append(h('div', { class: 'goal-picker' }, tabs), task, body, talk);
  },
};
