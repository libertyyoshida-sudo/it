// R2 コンフリクトを解こう: 衝突の印を読み、両方の意図を生かして解決し、commit まで進める
import { stepTabs, talk, cleared } from './kit.js';

/** 衝突した状態のファイル（印つき）の行 */
export function conflictText(p) {
  return [...p.before, '<<<<<<< HEAD', ...p.ours, '=======', ...p.theirs, `>>>>>>> ${p.branch}`, ...p.after];
}

/** 選んだ解決方法で、印を消したファイルの行を返す */
export function resolve(p, choice) {
  const body = { ours: p.ours, theirs: p.theirs, both: [...p.ours, ...p.theirs], merged: p.merged }[choice];
  if (!body) throw new Error(`unknown choice: ${choice}`);
  return [...p.before, ...body, ...p.after];
}

/** まだ印が残っているか */
export const hasMarkers = (lines) => lines.some((l) => /^(<{7}|={7}|>{7})/.test(l));

export const PUZZLES = [
  {
    id: 'price',
    title: '税率',
    story: 'あなた（main）は変数名を TAX_RATE に変えた。仲間（feature/tax）は税率を 0.08 から 0.1 に更新した。',
    file: 'price.js',
    branch: 'feature/tax',
    before: ['// 税込み価格を計算する'],
    ours: ['const TAX_RATE = 0.08;'],
    theirs: ['const TAX = 0.1;'],
    merged: ['const TAX_RATE = 0.1;'],
    after: ['export const withTax = (yen) => Math.round(yen * (1 + TAX_RATE));'],
    answer: 'merged',
    why: '新しい名前（TAX_RATE）と新しい税率（0.1）の両方を生かします。片方だけだと、名前が合わずに動かなくなるか、古い税率のままになります。',
  },
  {
    id: 'menu',
    title: 'メニュー',
    story: 'あなた（main）はメニューに「料金」を足した。仲間（feature/faq）は同じ場所に「よくある質問」を足した。',
    file: 'menu.html',
    branch: 'feature/faq',
    before: ['<ul class="menu">', '  <li>ホーム</li>'],
    ours: ['  <li>料金</li>'],
    theirs: ['  <li>よくある質問</li>'],
    merged: ['  <li>料金だけ</li>'],
    after: ['</ul>'],
    answer: 'both',
    why: '2人とも新しい項目を足しただけなので、両方を残すのが正解です。どちらかを選ぶと、片方の仕事が消えてしまいます。',
  },
  {
    id: 'timeout',
    title: '設定',
    story: 'あなた（main）は昨日、待ち時間を 30秒に延ばした。仲間（feature/old）は先週のブランチのまま、古い 5秒を書き直さずに残していた（意図した変更ではない）。',
    file: 'config.json',
    branch: 'feature/old',
    before: ['{'],
    ours: ['  "timeoutSeconds": 30,'],
    theirs: ['  "timeoutSeconds": 5,'],
    merged: ['  "timeoutSeconds": 15,'],
    after: ['  "retry": 3', '}'],
    answer: 'ours',
    why: '相手側は意図した変更ではないので、自分（HEAD）側を残します。迷ったら、変更した本人に意図を聞くのがいちばん確実です。',
  },
];

const CHOICES = [
  ['ours', '自分（HEAD）を残す'],
  ['theirs', '相手を残す'],
  ['both', '両方を残す'],
  ['merged', '両方の意図をまとめて書き直す'],
];

export const conflict = {
  id: 'conflict',
  stage: 'devtools',
  title: 'コンフリクトを解こう',
  cards: ['dt-git-conflict', 'dt-git-merge-rebase'],
  steps: PUZZLES.map((p) => ({ id: p.id, title: p.title })),
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    const tabs = stepTabs(this, api, () => step, (s) => { step = s; open(); });
    const body = h('div', {});
    const talkBox = h('div', {}, ...talk(api, {
      hinata: 'けんかの仲裁と同じで、「どっちが悪い」じゃなくて「2人は何をしたかったのか」を考えようね。',
      kernel: '<<<<<<< から ======= までが HEAD（今いるブランチ）、======= から >>>>>>> までが取り込む相手じゃ。印は必ず全部消すのじゃ。',
      mirai: '解決したら git add → git commit。そのあと必ずテストを流しましょう。',
    }));

    const fileView = (lines) => h('pre', { class: 'code conflict-file', translate: 'no' },
      ...lines.map((l) => h('span', { class: /^<{7}/.test(l) ? 'mk ours-mk' : /^={7}/.test(l) ? 'mk' : /^>{7}/.test(l) ? 'mk theirs-mk' : '' }, `${l}\n`)));

    const open = () => {
      const p = PUZZLES.find((x) => x.id === step.id);
      let lines = conflictText(p);
      let resolved = false;
      const view = h('div', {});
      const msg = h('div', { role: 'status' });
      const cmd = h('pre', { class: 'code', translate: 'no' }, `$ git merge ${p.branch}\nCONFLICT (content): Merge conflict in ${p.file}`);
      const commitBtn = h('button', { type: 'button', class: 'btn btn-primary', disabled: true, onclick: () => {
        cmd.textContent += `\n$ git add ${p.file}\n$ git commit\n[main] Merge branch '${p.branch}'`;
        commitBtn.disabled = true;
        msg.replaceChildren(cleared(api, p.id, '解決してコミットできました！'));
        tabs.draw();
      } }, '✅ git add して commit');
      const pick = (choice) => {
        lines = resolve(p, choice);
        view.replaceChildren(fileView(lines));
        const ok = choice === p.answer;
        resolved = ok && !hasMarkers(lines);
        commitBtn.disabled = !resolved;
        msg.replaceChildren(h('div', { class: `feedback ${ok ? 'ok' : 'ng'}` }, h('strong', {}, ok ? '⭕ 正しい解決です' : '⚠️ これだと困ることがあります'), h('p', {}, ok ? p.why : 'ほかの選び方も試して、2人が何をしたかったかを考えてみよう。')));
      };
      view.replaceChildren(fileView(lines));
      body.replaceChildren(
        h('h2', { class: 'q' }, `${p.file} で衝突！`), h('p', {}, p.story), cmd, view,
        h('div', { class: 'choices' }, CHOICES.map(([id, label], i) => h('button', { type: 'button', class: 'choice', onclick: () => pick(id) }, h('span', { class: 'mark', 'aria-hidden': 'true' }, 'ABCD'[i]), label))),
        msg, h('div', { class: 'row' }, commitBtn));
      tabs.draw();
    };
    open();
    el.append(tabs.node, body, talkBox);
  },
};
