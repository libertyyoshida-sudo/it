// R3 PRレビュー体験: 架空のPRの差分から問題点を見つけ、Approve か Request changes かを決める
import { stepTabs, talk, cleared } from './kit.js';

/** 行を押した結果。bad な行だけが見つけた数に入る */
export function tap(found, pr, lineId) {
  const line = pr.lines.find((l) => l.id === lineId);
  if (!line) return { found, line: null };
  return { found: line.bad && !found.includes(lineId) ? [...found, lineId] : found, line };
}
export const allFound = (pr, found) => pr.lines.every((l) => !l.bad || found.includes(l.id));
/** 正しい判定: 問題があれば Request changes、なければ Approve */
export const verdictOf = (pr) => (pr.lines.some((l) => l.bad) ? 'changes' : 'approve');

export const PRS = [
  {
    id: 'pay',
    title: '決済',
    head: 'PR #41　決済APIとの連携を追加（feature/payment）',
    file: 'server/pay.js',
    lines: [
      { id: 'l1', sign: '+', text: "import { createClient } from './payment-client.js';", why: '必要な読み込みです。問題ありません。' },
      { id: 'l2', sign: '+', text: "const client = createClient('sk_live_xxxxxxxxxxxx');  // 本番の秘密キー", bad: true, why: '本番の秘密キーがコードに直接書かれています。環境変数やシークレットから読むべきで、このキーはすでに漏れたものとして再発行が必要です。' },
      { id: 'l3', sign: '+', text: 'export async function pay(user, yen) {', why: '関数の定義です。' },
      { id: 'l4', sign: '+', text: "  console.log('card', user.cardNumber);", bad: true, why: 'カード番号をログに出しています。ログは多くの人やサービスが見られるため、個人情報・決済情報を書いてはいけません。' },
      { id: 'l5', sign: '+', text: '  return client.charge({ amount: yen, customer: user.id });', why: '決済の呼び出しです。金額の検証は別の場所で行う前提です。' },
      { id: 'l6', sign: '+', text: '}', why: '' },
    ],
  },
  {
    id: 'loop',
    title: '集計',
    head: 'PR #42　月ごとの売上合計を出す（feature/monthly）',
    file: 'report.py',
    lines: [
      { id: 'l1', sign: '+', text: 'def monthly_total(sales):', why: '関数の定義です。' },
      { id: 'l2', sign: '+', text: '    total = 0', why: '合計の初期値は0で正しいです。' },
      { id: 'l3', sign: '+', text: '    for i in range(1, len(sales)):', bad: true, why: 'range(1, …) だと先頭（i=0）の売上が飛ばされます。range(len(sales)) か、for s in sales: にすべきです。' },
      { id: 'l4', sign: '+', text: '        total += sales[i]', why: '足し算そのものは正しいです。' },
      { id: 'l5', sign: '+', text: '    return total', why: '' },
      { id: 'l6', sign: ' ', text: '# テストファイルの変更: なし', bad: true, why: '新しい計算なのにテストがありません。「空のリスト」「1件だけ」などのテストがあれば、上のバグにも気づけました。' },
    ],
  },
  {
    id: 'docs',
    title: '文言',
    head: 'PR #43　ボタンの文言の誤字を修正（fix/typo）',
    file: 'src/Button.jsx と Button.test.jsx',
    lines: [
      { id: 'l1', sign: '-', text: '<button>送心する</button>', why: '誤字の行を消しています。' },
      { id: 'l2', sign: '+', text: '<button>送信する</button>', why: '正しい文言です。' },
      { id: 'l3', sign: '-', text: "expect(screen.getByText('送心する'))", why: 'テストも古い文言を消しています。' },
      { id: 'l4', sign: '+', text: "expect(screen.getByText('送信する'))", why: 'テストも新しい文言に合わせて更新されています。CIも通っています。' },
    ],
  },
];

export const review = {
  id: 'pr-review',
  stage: 'devtools',
  title: 'PRレビュー体験',
  cards: ['dt-gh-pr-review', 'dt-secret-leak', 'dt-gh-codeowners'],
  steps: PRS.map((p) => ({ id: p.id, title: p.title })),
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    const tabs = stepTabs(this, api, () => step, (s) => { step = s; open(); });
    const body = h('div', {});
    const talkBox = h('div', {}, ...talk(api, {
      hinata: '友だちの作文を読むみたいに、「伝わるかな？」「危なくないかな？」って思いながら1行ずつ読もうね。',
      kernel: '見るべきは正しさ・境界値・セキュリティ・テストじゃ。差分にない「足りないもの」にも気を配るのじゃ。',
      mirai: 'AIが書いたPRほど、人のレビューが大切です。気になった行は、理由と直し方をセットでコメントしましょう。',
    }));
    const open = () => {
      const pr = PRS.find((p) => p.id === step.id);
      let found = [];
      const count = h('p', { class: 'sub' });
      const result = h('div', { role: 'status' });
      const drawCount = () => { count.textContent = `見つけた問題: ${found.length}（問題がないこともあります）`; };
      const diff = h('div', { class: 'diff' }, pr.lines.map((l) => {
        const btn = h('button', { type: 'button', class: `diff-line ${l.sign === '+' ? 'add' : l.sign === '-' ? 'del' : 'ctx'}` },
          h('code', { translate: 'no' }, `${l.sign} ${l.text}`));
        btn.addEventListener('click', () => {
          const r = tap(found, pr, l.id);
          found = r.found;
          btn.classList.add(l.bad ? 'found' : 'safe');
          if (l.why && !btn.querySelector('em')) btn.append(h('em', {}, `${l.bad ? '🔍 問題あり：' : '👍 '}${l.why}`));
          drawCount();
        });
        return btn;
      }));
      const decide = (v) => {
        const want = verdictOf(pr);
        if (v !== want) {
          result.replaceChildren(h('div', { class: 'feedback ng' }, h('p', {}, want === 'changes' ? 'まだ直すべき問題が残っています。行をもう一度読んでみよう。' : 'このPRには問題が見当たりません。止めすぎると、チームの開発が進まなくなります。')));
          return;
        }
        if (want === 'changes' && !allFound(pr, found)) {
          result.replaceChildren(h('div', { class: 'feedback ng' }, h('p', {}, '判定は合っています！でも、見つけていない問題があります。Request changes では、直してほしい箇所を全部伝えましょう。')));
          return;
        }
        result.replaceChildren(cleared(api, pr.id, want === 'changes' ? 'Request changes：問題点を全部伝えられました！' : 'Approve：安心してマージできるPRです！'));
        tabs.draw();
      };
      drawCount();
      body.replaceChildren(h('h2', { class: 'q' }, pr.head), h('p', { class: 'sub' }, `変更ファイル: ${pr.file}　気になる行を押してみよう`), diff, count,
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn', onclick: () => decide('approve') }, '✅ Approve（承認）'),
          h('button', { type: 'button', class: 'btn', onclick: () => decide('changes') }, '✋ Request changes（修正依頼）')),
        result);
      tabs.draw();
    };
    open();
    el.append(tabs.node, body, talkBox, h('p', { class: 'note' }, 'PRもキーもすべて架空の練習用です。'));
  },
};
