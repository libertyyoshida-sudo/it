import { checkOrder } from './webmap.js';

// Webアプリ（やることリスト）の、よくあるフォルダ構成の一例。サーバー側は Python の場合
export const TREE = [
  { path: 'todo-app/', depth: 0, folder: true, role: 'プロジェクト全体。このフォルダを Git で管理し、GitHub に置く' },
  { path: 'README.md', depth: 1, ext: '.md', role: '説明書（Markdown）。何のアプリか、動かし方を書く', reader: '人', commit: true },
  { path: '.gitignore', depth: 1, ext: '（名前だけ）', role: 'Git に入れないファイルの一覧。.env や自動で作られるフォルダを書く', reader: 'Git', commit: true },
  { path: '.env', depth: 1, ext: '（名前だけ）', role: 'DBの接続情報など秘密の設定。自分のPCだけに置き、Git には入れない', reader: 'サーバーのプログラム', commit: false },
  { path: '.env.example', depth: 1, ext: '（名前だけ）', role: '.env の見本。項目名だけを書き、値は空にしておく', reader: '人', commit: true },
  { path: 'requirements.txt', depth: 1, ext: '.txt', role: '使う部品（ライブラリ）の一覧。pip がこれを読んで入れる', reader: 'pip（Python の部品管理）', commit: true },
  { path: 'app/', depth: 1, folder: true, role: 'サーバーで動くプログラムの置き場' },
  { path: 'main.py', depth: 2, ext: '.py', role: 'リクエストを受け取り、DBから読んで結果を返す（Python）', reader: 'サーバーの Python', commit: true },
  { path: 'db.py', depth: 2, ext: '.py', role: 'DBへの接続と、SQL を送る処理をまとめる', reader: 'サーバーの Python', commit: true },
  { path: 'templates/', depth: 1, folder: true, role: '画面のひな形の置き場' },
  { path: 'index.html', depth: 2, ext: '.html', role: '画面の骨組み（見出し・入力欄・ボタン）', reader: 'ブラウザ', commit: true },
  { path: 'static/', depth: 1, folder: true, role: 'そのままブラウザに送るファイルの置き場' },
  { path: 'style.css', depth: 2, ext: '.css', role: '見た目（色・大きさ・並べ方）', reader: 'ブラウザ', commit: true },
  { path: 'app.js', depth: 2, ext: '.js', role: '画面の動き。ボタンが押されたらサーバーにデータを頼み、画面を書き換える', reader: 'ブラウザ', commit: true },
  { path: 'db/', depth: 1, folder: true, role: 'データベースの設計図の置き場' },
  { path: '001_create_todos.sql', depth: 2, ext: '.sql', role: '表を作る SQL（マイグレーション）。番号順に実行して、DBの形をそろえる', reader: 'データベース', commit: true },
  { path: 'tests/', depth: 1, folder: true, role: '自動テストの置き場' },
  { path: 'test_main.py', depth: 2, ext: '.py', role: 'main.py が正しく動くかを確かめるテスト', reader: 'テストの道具（pytest など）', commit: true },
];
export const FILES = TREE.filter((f) => !f.folder);

export const FLOW = {
  click: '🖱️ 利用者が「追加」ボタンを押す（HTML のボタン）',
  fetch: '📨 JavaScript がサーバーへ HTTP で送る（fetch）',
  server: '⚙️ サーバーのプログラム（Python・C#・Java など）が受け取る',
  sql: '🧾 プログラムが SQL を作り、値はプレースホルダで渡す',
  db: '🗄️ データベースが表に書き込み、結果を返す',
  json: '📦 サーバーが結果を JSON にして返す',
  render: '🖼️ JavaScript が画面を書き換える',
};
export const FLOW_ANSWER = ['click', 'fetch', 'server', 'sql', 'db', 'json', 'render'];

// 流れの各段で、実際に書くコードの例（つながりを見せるための最小限）
export const LAYERS = [
  { name: 'HTML（index.html）', code: '<input id="title">\n<button id="add">追加</button>\n<ul id="list"></ul>' },
  { name: 'JavaScript（app.js）', code: '// 「追加」が押されたら、fetch という関数で\n// POST /api/todos に {"title": "牛乳を買う"} を送り、\n// 返ってきた JSON の title を一覧に足す\nbutton.addEventListener("click", addTodo);\nitem.textContent = todo.title; // innerHTML は使わない' },
  { name: 'Python（main.py）', code: '@app.post("/api/todos")\ndef add_todo(body: TodoIn):\n    row = db.add_todo(body.title)\n    return {"id": row.id, "title": row.title}' },
  { name: 'SQL（db.py の中）', code: 'INSERT INTO todos (title) VALUES (%s)\nRETURNING id, title;' },
  { name: '返ってくる JSON', code: '{"id": 42, "title": "牛乳を買う"}' },
];

export const appmap = {
  id: 'appmap',
  stage: 'fe',
  title: 'アプリの作り方マップ',
  cards: ['fe-lang-choose', 'fe-web-request-flow', 'fe-db-param', 'fe-proj-folders', 'fe-proj-ide'],
  steps: [
    {
      id: 'choose',
      title: '言語えらび',
      task: '作りたいものに、いちばん合う言語（と道具）はどれ？ 全部に答えよう',
      questions: [
        { text: 'iPhone 専用のアプリ', choices: ['Swift（Xcode）', 'PHP', 'SQL'], answer: 0, why: 'Apple が用意した言語と開発環境です。iPhone 向けに組み立てるには Mac が必要です。' },
        { text: 'Android のアプリ', choices: ['VBA', 'Kotlin（Android Studio）', 'HTML だけ'], answer: 1, why: 'Google が Android 開発で第一に勧めている言語です。昔からの Java のコードもいっしょに使えます。' },
        { text: 'iPhone と Android の両方を、1つのコードで', choices: ['Flutter（Dart）や React Native（JavaScript・TypeScript）', 'C 言語だけ', 'Excel の関数'], answer: 0, why: 'クロスプラットフォームの仕組みです。C# の .NET MAUI という選択肢もあります。端末の細かい機能は個別の対応が要ることもあります。' },
        { text: '社内で使う Windows のデスクトップ業務ツール', choices: ['Swift', 'C#（.NET）', 'CSS'], answer: 1, why: 'Windows の画面を作る仕組み（WPF・Windows フォームなど）がそろっています。' },
        { text: 'ブラウザの画面を動かす（ボタンを押したら表示が変わる）', choices: ['JavaScript（TypeScript）', 'Java', 'SQL'], answer: 0, why: 'ブラウザがそのまま実行できるのは JavaScript です。TypeScript は型を付けて書き、JavaScript に変換して動かします。' },
        { text: '売上データの集計・グラフ・機械学習', choices: ['Python', 'HTML', 'Swift'], answer: 0, why: 'データ分析と AI の部品（ライブラリ）が特に充実しています。' },
        { text: '銀行や大企業の、長く使い続ける基幹システム', choices: ['Java（または C#）', 'Scratch', 'HTML'], answer: 0, why: '型が厳しく、大人数・長期の保守に向きます。実績のあるフレームワーク（Java なら Spring など）が使われます。' },
        { text: '3D のゲーム', choices: ['SQL', 'C#（Unity）や C++（Unreal Engine）', 'Markdown'], answer: 1, why: 'ゲームエンジンが使う言語です。描画や物理計算はエンジンが引き受けます。' },
      ],
      hinata: '道具選びは料理と同じ。魚をさばくなら包丁、パンを焼くならオーブン。作りたいものから決めるといいよ。',
      kernel: '言語の選択は、実行環境の制約（ブラウザは JavaScript、iOS は Swift など）、エコシステム、チームの習熟度の3つで決まることが多い。',
      mirai: '迷ったら「動かす場所はどこか」を先に決めましょう。ブラウザ・スマホ・PC・サーバーで、選べる言語がしぼられます。',
    },
    {
      id: 'tree',
      title: 'フォルダと拡張子',
      task: 'Webアプリのフォルダを開いて、ファイルを全部タップしよう',
      explore: true,
      hinata: '拡張子はファイルの名札。.html はブラウザ向け、.py は Python 向け、と「だれが読むか」が分かるの。',
      kernel: 'これは Python の例じゃ。C#（ASP.NET Core）なら Program.cs と .csproj と wwwroot、Node.js なら package.json と src のように、言語ごとにお決まりの形がある。',
      mirai: '新しいプロジェクトに入ったら、まず README と、部品の一覧（requirements.txt・package.json・.csproj など）を読みましょう。',
    },
    {
      id: 'flow',
      title: 'HTML→SQL→DB',
      task: '「やること」を追加したとき、画面からデータベースまでの流れを並べよう',
      items: FLOW,
      answer: FLOW_ANSWER,
      layers: true,
      hinata: 'お店にたとえると、HTML はメニュー表、JavaScript は注文を運ぶ店員、サーバーは厨房、SQL は倉庫への注文票、DB は倉庫だよ。',
      kernel: 'ブラウザは DB に直接つながぬ。サーバーが間に立ち、認証と入力の確認をしてから SQL を発行する。これを3層構成（プレゼンテーション・アプリケーション・データ）と呼ぶ。',
      mirai: '画面がおかしいときは、ブラウザの開発者ツールの「ネットワーク」で、送った内容と返ってきた JSON を見ると、どの段が原因か分かります。',
    },
    {
      id: 'sql',
      title: '安全なSQL',
      task: 'プログラムから SQL を送るコード。安全な書き方はどっち？ 全部に答えよう',
      questions: [
        { text: 'Python', code: 'A: cur.execute(f"SELECT * FROM todos WHERE user_id = {user_id}")\nB: cur.execute("SELECT * FROM todos WHERE user_id = %s", (user_id,))', choices: ['A', 'B'], answer: 1, why: 'B は値を SQL と別に渡す（プレースホルダ）。入力に SQL の記号が混ざっても、ただの値として扱われます。' },
        { text: 'C#', code: 'A: cmd.CommandText = "SELECT * FROM todos WHERE user_id = @id";\n   cmd.Parameters.AddWithValue("@id", userId);\nB: cmd.CommandText = "SELECT * FROM todos WHERE user_id = " + userId;', choices: ['A', 'B'], answer: 0, why: 'A はパラメータ（@id）で渡しています。文字列の + で組み立てる B は、SQLインジェクションの入口になります。' },
        { text: 'Java', code: 'A: stmt.executeQuery("SELECT * FROM todos WHERE title = \'" + title + "\'");\nB: PreparedStatement ps = conn.prepareStatement("SELECT * FROM todos WHERE title = ?");\n   ps.setString(1, title);', choices: ['A', 'B'], answer: 1, why: 'B の PreparedStatement は ? に値を後から入れます。A は入力しだいで SQL の意味が変わってしまいます。' },
      ],
      hinata: '注文票の書き方を決めておいて、空欄にだけお客さんの言葉を書く。そうすれば勝手に注文を書き換えられないね。',
      kernel: 'プレースホルダ（バインド変数）を使うと、SQL の構文の解析と値の受け渡しが分かれる。ORM（Entity Framework・SQLAlchemy・JPA など）も内部でこれを使う。',
      mirai: 'AI にDBのコードを書いてもらったら、SQL を文字列の連結や f 文字列で作っていないかを必ず確かめましょう。',
    },
    {
      id: 'env',
      title: '開発環境',
      task: 'このファイルを開いて作業するなら、どの開発環境？ 全部に答えよう',
      questions: [
        { text: 'ContentView.swift（iPhone アプリの画面）', choices: ['Xcode（Mac）', 'Android Studio'], answer: 0, why: 'iOS アプリの組み立てとシミュレーターは Xcode で行います。' },
        { text: 'MainActivity.kt（Android アプリ）', choices: ['Android Studio', 'Excel'], answer: 0, why: 'Android の公式の開発環境です。エミュレーターで動作を確かめられます。' },
        { text: 'Program.cs と MyApp.csproj（C#）', choices: ['Visual Studio、または VS Code と .NET SDK', 'Xcode だけ'], answer: 0, why: '.NET SDK があれば dotnet run で実行できます。Windows では Visual Studio が定番です。' },
        { text: 'Main.java と pom.xml（Java）', choices: ['IntelliJ IDEA や Eclipse と JDK', 'メモ帳だけで十分'], answer: 0, why: 'JDK がコンパイルと実行を、pom.xml（Maven）や build.gradle（Gradle）が部品と組み立てを管理します。' },
        { text: 'main.py と requirements.txt（Python）', choices: ['VS Code（や PyCharm）と Python', 'Visual Studio の C# テンプレート'], answer: 0, why: 'プロジェクトごとに仮想環境（venv）を作り、そこへ部品を入れるのが定番です。' },
        { text: 'package.json と index.ts（TypeScript）', choices: ['VS Code と Node.js（npm）', 'Android Studio'], answer: 0, why: 'npm が package.json を読んで部品を入れ、TypeScript を JavaScript に変換して動かします。' },
      ],
      hinata: '同じ料理人でも、和食は和包丁、パンはオーブン。言語ごとに使いやすい台所があるんだ。',
      kernel: 'IDE は、編集・実行・デバッグ・補完をまとめた統合開発環境じゃ。言語を動かす本体（JDK・.NET SDK・Python・Node.js）とは別に入れる必要がある。',
      mirai: 'VS Code は拡張機能で多くの言語に対応します。まず1つに慣れてから、必要に応じて専用の環境を足しましょう。',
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
      const detail = h('div', { class: 'feedback fit', role: 'status' }, 'ファイルをタップすると、ここに説明が出ます。');
      const show = (f) => {
        detail.replaceChildren(
          h('strong', {}, f.path),
          h('p', {}, f.role),
          h('p', { class: 'sub' }, `拡張子: ${f.ext}　読むのは: ${f.reader}`),
          h('p', { class: 'sub' }, f.commit ? '✅ Git に入れて共有する' : '🔒 Git に入れない（.gitignore に書く）'));
        seen.add(f.path);
        if (seen.size === FILES.length) finish('全部のファイルを確かめました！');
      };
      const rows = TREE.map((f) => {
        const row = f.folder
          ? h('div', { class: 'tree-row folder' }, `📁 ${f.path}`)
          : h('button', { type: 'button', class: `tree-row file${f.commit ? '' : ' secret'}`, onclick: () => show(f) }, `${f.commit ? '📄' : '🔒'} ${f.path}`);
        row.style.setProperty('--depth', String(f.depth));
        return row;
      });
      const folderNote = (f) => h('li', {}, `${f.path}：${f.role}`);
      return [h('div', { class: 'tree', translate: 'no' }, rows), detail, result,
        h('details', { class: 'sample' }, h('summary', {}, 'フォルダの役割'), h('ul', {}, TREE.filter((f) => f.folder).map(folderNote)))];
    };

    const ordering = () => {
      let chosen = [];
      const pool = h('div', { class: 'row' });
      const flow = h('ol', { class: 'flow' });
      const layers = h('div', {});
      const draw = () => {
        pool.replaceChildren(...Object.keys(step.items).filter((id) => !chosen.includes(id)).map((id) => h('button', { type: 'button', class: 'btn small', onclick: () => edit([...chosen, id]) }, `＋ ${step.items[id]}`)));
        flow.replaceChildren(...chosen.map((id) => h('li', {}, step.items[id])));
      };
      const edit = (next) => {
        stop();
        chosen = next;
        result.textContent = '';
        layers.replaceChildren();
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
            layers.replaceChildren(h('h3', {}, 'それぞれの段のコード（例）'),
              ...LAYERS.flatMap((l) => [h('p', { class: 'note' }, l.name), h('pre', { class: 'code', translate: 'no' }, l.code)]));
          }
        }, 300);
      };
      draw();
      return [
        pool, h('h3', {}, 'あなたの順番'), flow,
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn btn-primary', onclick: go }, '▶ 流してみる'),
          h('button', { type: 'button', class: 'btn', onclick: () => edit(chosen.slice(0, -1)) }, '1つ戻す'),
          h('button', { type: 'button', class: 'btn quiet', onclick: () => edit([]) }, '全部消す')),
        result, layers,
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
          q.code ? h('pre', { class: 'code', translate: 'no' }, q.code) : null,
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
