import { checkOrder } from './webmap.js';
import { quizView, orderView } from './kit.js';

// 開発チームのチャット（登場するのは役割だけで、実在の人や会社ではない）。[ ] の語をタップすると意味が出る
export const CHAT = [
  { who: '🧑‍💼 PM', text: 'ログイン画面の改修、[TBD]だった文言が決まりました。今の[スプリント]で入れられますか？' },
  { who: '🙂 あなた', text: '入れられます。作りかけですが、[PR]を[WIP]で出しておきます。' },
  { who: '🧑‍💻 先輩', text: '[PTAL]ありがとう。[nit]が2つだけ。あとは[LGTM]！' },
  { who: '🤖 CIボット', text: '✅ [CI] passed（[lint]・単体テスト・[E2E]）' },
  { who: '🔎 [QA]', text: '[stg]で確認OKです。明日、[RC]を本番に出しましょう。' },
  { who: '🛠️ [SRE]', text: 'リリース後は[SLO]のグラフを見ておきます。おかしければすぐ[ロールバック]します。' },
];

export const TERMS = {
  TBD: { full: 'To Be Determined', ja: '未定（あとで決める）', tip: '決まっていない部分を見える化して、決める人と期限を書いておく。' },
  スプリント: { full: 'Sprint', ja: '1〜4週間ほどの決まった開発期間', tip: 'アジャイル（スクラム）で、期間ごとに作る範囲を決めて進める。' },
  PR: { full: 'Pull Request', ja: '「この変更を取り込んでください」というレビュー依頼', tip: 'GitLab では MR（Merge Request）と呼ぶ。同じもの。' },
  WIP: { full: 'Work In Progress', ja: '作業中（まだマージしないで）', tip: 'GitHub では「ドラフトのPR」で同じ意味を表せる。早めに見せて方向を確かめる。' },
  PTAL: { full: 'Please Take A Look', ja: '見てください', tip: 'レビューを頼むときの決まり文句。' },
  nit: { full: 'nitpick', ja: '細かい指摘（直さなくても大きな問題ではない）', tip: '「nit: 変数名を〜に」のように、重要度が低いことを先に示す。' },
  LGTM: { full: 'Looks Good To Me', ja: '良いと思います（承認）', tip: 'レビューでOKを出すときの言葉。' },
  CI: { full: 'Continuous Integration', ja: '継続的インテグレーション', tip: '変更のたびに、自動でビルドとテストを行うしくみ。' },
  lint: { full: 'lint', ja: 'コードの書き方を自動で検査すること', tip: 'ESLint（JavaScript）などの道具が、バグのもとや書き方のばらつきを見つける。' },
  E2E: { full: 'End to End', ja: '画面の操作を最初から最後まで通すテスト', tip: 'Playwright などで、本物のブラウザを自動操作して確かめる。' },
  QA: { full: 'Quality Assurance', ja: '品質保証（テストして品質を確かめる担当・活動）', tip: '開発者と別の目で確かめることで、思い込みの見落としを減らす。' },
  stg: { full: 'staging', ja: 'ステージング環境（本番そっくりの確認用）', tip: 'dev（開発）→ stg（確認）→ prod（本番）の順に進める。' },
  RC: { full: 'Release Candidate', ja: 'リリース候補の版', tip: '問題がなければ、そのまま正式版として出す。' },
  SRE: { full: 'Site Reliability Engineering', ja: 'サイト信頼性エンジニアリング（を担う人）', tip: 'サービスを安定して動かすことを、ソフトウェアの技術で支える役割。' },
  SLO: { full: 'Service Level Objective', ja: 'サービスの品質の目標（例: 月の稼働率99.9%）', tip: 'お客さんと約束する SLA より、少し厳しめに社内で決めることが多い。' },
  ロールバック: { full: 'rollback', ja: '前の版に戻すこと', tip: 'すぐ戻せるように、リリースの前に戻し方を決めておく。' },
};

/** チャットの1行を、ふつうの文字と用語に分ける */
export function splitTerms(text) {
  return text.split(/(\[[^\]]+\])/).filter(Boolean).map((part) => (part.startsWith('[') ? { term: part.slice(1, -1) } : { text: part }));
}
export const ALL_TERMS = [...new Set(CHAT.flatMap((m) => splitTerms(`${m.who} ${m.text}`).filter((p) => p.term).map((p) => p.term)))];

export const PIPELINE = {
  push: '💻 開発者が GitHub に push（PR を作る）',
  build: '📦 CI のサーバー（Jenkins や GitHub Actions）が、部品を入れてビルド',
  test: '🧪 lint と自動テストを実行（失敗したらここで止まる）',
  image: '🐳 Docker イメージを作り、置き場（レジストリ）に保存',
  stg: '🔎 ステージング環境へ自動でデプロイして確認',
  approve: '✋ 担当者が本番リリースを承認',
  prod: '🚀 本番環境へデプロイ',
};
export const PIPELINE_ANSWER = ['push', 'build', 'test', 'image', 'stg', 'approve', 'prod'];

export const JENKINSFILE = `// Jenkinsfile（パイプラインをコードで書く。中身は一例）
pipeline {
  agent any
  stages {
    stage('Build') { steps { sh 'npm ci' } }
    stage('Test')  { steps { sh 'npm run lint && npm test' } }
    stage('Image') { steps { sh 'docker build -t todo-app .' } }
    stage('Deploy to stg') { steps { sh './deploy.sh stg' } }
    stage('Approve') { steps { input '本番に出しますか？' } }
    stage('Deploy to prod') { steps { sh './deploy.sh prod' } }
  }
}`;

// Vue の「データが変わると画面が自動で変わる」を、このページの中の小さな模型で見せる（本物の Vue は読み込まない）
export const VUE_CODE = [
  '<!-- Counter.vue（単一ファイルコンポーネント） -->',
  '<script setup>',
  "import { ref } from 'vue'",
  'const count = ref(0)',
  "const name = ref('')",
  '</script>',
  '',
  '<template>',
  '  <input v-model="name" placeholder="名前">',
  '  <p>こんにちは、{{ name }}さん</p>',
  '  <button @click="count++">+1</button>',
  '  <p>押した回数: {{ count }}</p>',
  '</template>',
];
/** データが変わったときに、テンプレートのどの行が画面に反映されるか */
export function boundLines(key) {
  return VUE_CODE.map((line, i) => (line.includes(`{{ ${key} }}`) || line.includes(`"${key}`) ? i : -1)).filter((i) => i >= 0);
}

export const devday = {
  id: 'devday',
  stage: 'devtools',
  title: '開発現場の1日（ツールと略語）',
  cards: ['dt-cicd', 'dt-jenkins', 'dt-vue', 'dt-abbr-chat', 'dt-docker-image'],
  steps: [
    {
      id: 'chat',
      title: 'チャットの略語',
      task: '開発チームのチャット。色のついた言葉を全部タップして、意味を確かめよう',
      hinata: '略語は、チームの合言葉。意味が分かると、チャットが一気に読めるようになるよ。',
      kernel: 'LGTM・PTAL・nit などはレビュー文化から広まった英語の頭字語じゃ。チームごとに独自の略語もあるので、知らなければ聞くのが一番。',
      mirai: '自分が書くときは、新しく入った人にも通じるか考えて。略語の一覧を README やチームの手引きに置いておくと親切です。',
    },
    {
      id: 'pipeline',
      title: 'CI/CDの流れ',
      task: 'コードを push してから本番に出るまで。自動化された流れを並べよう',
      items: PIPELINE,
      answer: PIPELINE_ANSWER,
      hinata: '工場のベルトコンベアみたいに、検査と箱づめを自動で順番にやってくれるの。不良品は途中で止まるよ。',
      kernel: 'CI は統合のたびの自動ビルドとテスト。CD は、いつでも出せる状態を保つ継続的デリバリー（本番は承認してから）と、本番まで自動で出す継続的デプロイの2つの意味がある。この流れは承認をはさむので前者じゃ。',
      mirai: 'Jenkins でも GitHub Actions でも、流れの考え方は同じです。パイプラインはコード（Jenkinsfile や YAML）にして、Git で変更を管理しましょう。',
    },
    {
      id: 'tools',
      title: 'ツールえらび',
      task: 'この仕事に使う代表的なツールはどれ？ 全部に答えよう',
      questions: [
        { text: 'ボタンや入力欄など、画面の部品を組み立てて動かす', choices: ['Vue・React', 'Terraform', 'Redis'], answer: 0, why: '画面（フロントエンド）のフレームワーク・ライブラリです。Angular もこの仲間です。' },
        { text: '「自分のPCでは動くのに」をなくし、同じ環境を箱ごと配る', choices: ['Excel', 'Docker', 'Slack'], answer: 1, why: 'アプリと動かすのに必要なものをイメージにまとめ、コンテナとしてどこでも同じように動かします。' },
        { text: 'たくさんのコンテナを、複数のサーバーで自動的に配置・再起動する', choices: ['Kubernetes', 'ESLint', 'Vite'], answer: 0, why: 'コンテナのオーケストレーション（まとめて管理）の定番です。K8s とも書きます。' },
        { text: 'サーバーやネットワークの構成を、コードに書いて作る（IaC）', choices: ['Terraform', 'Vue', 'Playwright'], answer: 0, why: '.tf ファイルに書いた構成を、plan で確認してから apply で反映します。' },
        { text: 'push のたびにビルドとテストを自動で回す、自分たちで動かすサーバー', choices: ['Nginx', 'Jenkins', 'Redis'], answer: 1, why: 'Jenkins は自前で動かす自動化サーバーです。GitHub Actions はGitHubに組み込まれた同じ役割の機能です。' },
        { text: 'コードの書き方を自動で検査・整形する', choices: ['ESLint・Prettier', 'Kubernetes', 'Terraform'], answer: 0, why: 'ESLint はバグのもとを、Prettier は書式のばらつきを自動で直します。' },
        { text: 'ブラウザを自動で操作して、画面の流れをテストする（E2E）', choices: ['Playwright', 'Docker', 'Redis'], answer: 0, why: 'クリックや入力を自動で行い、表示を確かめます。Cypress なども同じ仲間です。' },
        { text: 'よく読むデータをメモリに置いて、表示を速くする（キャッシュ）', choices: ['Redis', 'Jenkins', 'ESLint'], answer: 0, why: 'メモリ上のキー・バリュー型のデータストアで、キャッシュやセッションの保存によく使われます。' },
      ],
      hinata: '大工さんの道具箱と同じ。のこぎり、かなづち、メジャー。役割が分かれば、名前が増えてもこわくないよ。',
      kernel: 'ツールは「どの工程の、何の問題を解くか」で分類すると覚えやすい。画面・ビルド・テスト・配布・運用、の5つの棚に入れてみよ。',
      mirai: '知らないツール名が出たら「何の代わり？何を自動にする？」とAIに聞くと、手持ちの知識に結びつけられます。',
    },
    {
      id: 'vue',
      title: 'Vueの動き',
      task: '+1 を3回押して、名前も入れてみよう。データが変わると、画面のどこが変わるかを見よう',
      vue: true,
      hinata: '黒板に「count」と書いた札を貼っておくと、数が変わるたびに先生が自動で書き直してくれる。そんな仕組みだよ。',
      kernel: 'Vue はリアクティブなデータ（ref）を追跡し、変化したら依存する DOM だけを更新する。v-model は入力欄とデータの双方向バインディング、@click は v-on:click の省略形じゃ。',
      mirai: '素の JavaScript なら「数を変える」と「画面を書き直す」を両方自分で書きます。Vue や React は後半を任せられるので、画面が大きくなっても書き忘れが起きにくくなります。',
    },
    {
      id: 'abbr',
      title: '略語クイズ',
      task: '会議や資料でよく出る略語。意味はどれ？ 全部に答えよう',
      questions: [
        { text: 'PoC', choices: ['実現できるかを小さく試す検証', '本番の障害の報告書', '個人情報の取り扱い方針'], answer: 0, why: 'Proof of Concept（概念実証）。作り込む前に「そもそもできるか」を確かめます。' },
        { text: 'MVP', choices: ['一番活躍した開発者', '価値を確かめるための、最小限の機能の製品', '最大の売上を出した月'], answer: 1, why: 'Minimum Viable Product。少ない機能で早く出し、利用者の反応から学びます。' },
        { text: 'SLA', choices: ['お客さんと約束するサービスの品質（稼働率など）', 'ソフトウェアの使用許諾', '画面の設計書'], answer: 0, why: 'Service Level Agreement。守れないときの取り決めも含みます。' },
        { text: 'IaC', choices: ['インフラの構成をコードで管理すること', 'AIでコードを書くこと', '社内の問い合わせ窓口'], answer: 0, why: 'Infrastructure as Code。Terraform などで、手作業の設定ミスを減らし、変更を Git でレビューできます。' },
        { text: 'SPA', choices: ['1枚のページの中で、画面を JavaScript で切り替えるWebアプリ', '迷惑メール', '社外向けの広報'], answer: 0, why: 'Single Page Application。Vue や React でよく作られます。最初の表示や検索対策のために SSR（サーバーで描画）と組み合わせることもあります。' },
        { text: 'OSS', choices: ['ソースコードが公開され、ライセンスに従って使えるソフトウェア', '有料のサポート契約', 'OSの設定画面'], answer: 0, why: 'Open Source Software。使うときはライセンス（MIT・Apache・GPL など）の条件を確かめます。' },
      ],
      hinata: '略語は、長い名前の頭文字。元の英語が分かると、意味も覚えやすいよ。',
      kernel: '同じ略語が分野で違う意味になることもある（例: CD は継続的デリバリーとデプロイ）。文脈で判断するのじゃ。',
      mirai: '会議で分からない略語が出たら、その場でメモしてあとで調べるか、遠慮せず聞きましょう。聞くのは恥ではありません。',
    },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let stopView = () => {};

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; open(); } }));
    const task = h('h2', { class: 'q' });
    const body = h('div', {});
    const result = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});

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

    const chat = () => {
      const seen = new Set();
      const detail = h('div', { class: 'feedback fit', role: 'status' }, '色のついた言葉をタップすると、ここに意味が出ます。');
      const show = (term, chip) => {
        const t = TERMS[term];
        detail.replaceChildren(h('strong', {}, `${term}（${t.full}）`), h('p', {}, t.ja), h('p', { class: 'sub' }, t.tip));
        chip.classList.add('seen');
        seen.add(term);
        if (seen.size === ALL_TERMS.length) finish(`${ALL_TERMS.length}個の言葉を全部確かめました！`);
      };
      const line = (text) => splitTerms(text).map((p) => {
        if (p.text) return h('span', {}, p.text);
        const chip = h('button', { type: 'button', class: 'term', translate: 'no' }, p.term);
        chip.addEventListener('click', () => show(p.term, chip));
        return chip;
      });
      return [
        h('div', { class: 'chat' }, CHAT.map((m) => h('div', { class: 'chat-msg' }, h('div', { class: 'chat-who' }, line(m.who)), h('p', {}, line(m.text))))),
        detail, result,
      ];
    };

    const pipeline = () => {
      const after = h('div', {});
      const view = orderView(api, {
        items: step.items, answer: step.answer, result, check: checkOrder, isConnected: () => el.isConnected,
        onEdit: () => after.replaceChildren(),
        onSolved: (message) => {
          finish(message);
          after.replaceChildren(h('h3', {}, '同じ流れを Jenkins で書くと'), h('pre', { class: 'code', translate: 'no' }, JENKINSFILE));
        },
      });
      stopView = view.stop;
      return [...view.nodes, result, after];
    };

    const vue = () => {
      let count = 0;
      let name = '';
      const code = VUE_CODE.map((text) => h('span', { class: 'code-line' }, text || ' '));
      const flash = (key) => {
        for (const i of boundLines(key)) {
          code[i].classList.remove('flash');
          void code[i].offsetWidth; // アニメーションを最初から再生する
          code[i].classList.add('flash');
        }
      };
      const hello = h('p', {}, 'こんにちは、さん');
      const times = h('p', {}, '押した回数: 0');
      const input = h('input', { type: 'text', placeholder: '名前', maxlength: '20', 'aria-label': '名前' });
      const check = () => {
        if (count >= 3 && name.trim()) finish('データを変えるだけで、画面が自動で変わりました！');
      };
      input.addEventListener('input', () => {
        name = input.value;
        hello.textContent = `こんにちは、${name}さん`;
        flash('name');
        check();
      });
      const plus = h('button', { type: 'button', class: 'btn btn-primary' }, '+1');
      plus.addEventListener('click', () => {
        count += 1;
        times.textContent = `押した回数: ${count}`;
        flash('count');
        check();
      });
      return [
        h('div', { class: 'vue-demo' },
          h('pre', { class: 'code vue-code', translate: 'no' }, code),
          h('div', { class: 'vue-preview' }, h('p', { class: 'note' }, '画面（プレビュー）'), input, hello, plus, times)),
        h('p', { class: 'note' }, 'これは Vue の考え方を見せる模型です。本物の Vue はこのページでは読み込んでいません。'),
        result,
      ];
    };

    const open = () => {
      stopView();
      stopView = () => {};
      result.textContent = '';
      task.textContent = step.task;
      const view = step.id === 'chat' ? chat() : step.items ? pipeline() : step.vue ? vue() : [...quizView(api, step.questions, () => finish('全部正解です！')), result];
      body.replaceChildren(...view);
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
      drawTabs();
    };
    open();
    el.append(h('div', { class: 'goal-picker' }, tabs), task, body, talk);
  },
};
