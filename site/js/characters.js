// 解説キャラクター（オリジナル）。同じテーマを3つの切り口で説明する。
export const CHARACTERS = [
  {
    id: 'hinata',
    name: 'ひなた先輩',
    icon: '🌻',
    role: 'やさしく例えるお姉さん',
    style: 'easy',
    greet: [
      'まずは5分だけ、いっしょにやってみよっか。',
      'むずかしい言葉は、身近なものに置きかえれば大丈夫。',
      '昨日の自分より1つだけ詳しくなれたら、それで100点！',
      '分からないのは、まだ出会ってないだけだよ。',
    ],
  },
  {
    id: 'kernel',
    name: 'カーネル博士',
    icon: '🦉',
    role: '本物の専門用語で語るマニア',
    style: 'mania',
    greet: [
      'ふむ、今日もビットの海に潜るとしよう。',
      '用語は正確に。曖昧さはバグの温床じゃ。',
      '仕様書とRFCは裏切らん。',
      '計算量を意識せぬ者はスケールで泣く。',
    ],
  },
  {
    id: 'mirai',
    name: 'ミライ',
    icon: '🤖',
    role: 'AIと実務の使いこなしコーチ',
    style: 'practice',
    greet: [
      '知識は使って初めて武器になります。今日もAIで試しましょう。',
      'ChatGPT・Claude・Geminiは、得意分野で使い分けるのがコツです。',
      'Claude Code や Codex に任せる前に、まず自分が「何を頼むか」を言語化。',
      '1日1回、仕事でAIに頼んでみる。それが最短ルートです。',
    ],
  },
];

export const CHARACTER_BY_ID = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

/** カード内の解説キー（easy/mania/practice）に対応するキャラ */
export const EXPLAINER = { easy: CHARACTER_BY_ID.hinata, mania: CHARACTER_BY_ID.kernel, practice: CHARACTER_BY_ID.mirai };

/** 決まった乱数（0〜1）であいさつを選ぶ（テストしやすいように rng を受け取る） */
export function greeting(id, rng) {
  const c = CHARACTER_BY_ID[id] || CHARACTERS[0];
  return c.greet[Math.floor(rng() * c.greet.length) % c.greet.length];
}
