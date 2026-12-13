// コードは実行しない。まちがった状態（bug）と各選択肢のトレース表を、データとして持つ
export const LOOP = '止まらない（無限ループ）';
export const SLOT = '{?}';
export const LANGS = [['python', 'Python'], ['js', 'JavaScript'], ['sql', 'SQL']];

const run = (text, out, rows) => ({ text, out, rows });

export const answerOf = (problem) => problem.choices[problem.answer];
/** 選んでいないとき（pick が null）は、まちがったままのコードの状態 */
export const traceOf = (problem, pick) => (pick == null ? problem.bug : problem.choices[pick]);
export const isFixed = (problem, pick) => pick === problem.answer;
export const splitCode = (problem) => problem.code.split(SLOT);

const STEPS = [
  {
    id: 'py-range',
    lang: 'python',
    title: '範囲のずれ',
    task: '1から5までの合計を表示したい',
    code: `total = 0
for i in range({?}):
    total += i
print(total)`,
    cols: ['i', 'total'],
    bug: run('1, 5', '10', [['1', '1'], ['2', '3'], ['3', '6'], ['4', '10']]),
    choices: [
      run('0, 5', '10', [['0', '0'], ['1', '1'], ['2', '3'], ['3', '6'], ['4', '10']]),
      run('1, 6', '15', [['1', '1'], ['2', '3'], ['3', '6'], ['4', '10'], ['5', '15']]),
      run('2, 6', '14', [['2', '2'], ['3', '5'], ['4', '9'], ['5', '14']]),
    ],
    answer: 1,
    hinata: '「5番の手前まで」という約束なの。5も数えたいなら、ゴールは6にするよ。',
    kernel: 'range(a, b) は a 以上 b 未満の半開区間じゃ。終点 b は含まれぬ。',
    mirai: 'ループを書いたら、最初の回と最後の回の値を書き出して確かめましょう。',
  },
  {
    id: 'py-cond',
    lang: 'python',
    title: '条件の逆',
    task: '60点以上の人数を数えたい',
    code: `count = 0
for score in [80, 45, 60, 30, 90]:
    if score {?} 60:
        count += 1
print(count)`,
    cols: ['score', '条件', 'count'],
    bug: run('<', '2', [['80', 'False', '0'], ['45', 'True', '1'], ['60', 'False', '1'], ['30', 'True', '2'], ['90', 'False', '2']]),
    choices: [
      run('>', '2', [['80', 'True', '1'], ['45', 'False', '1'], ['60', 'False', '1'], ['30', 'False', '1'], ['90', 'True', '2']]),
      run('>=', '3', [['80', 'True', '1'], ['45', 'False', '1'], ['60', 'True', '2'], ['30', 'False', '2'], ['90', 'True', '3']]),
      run('==', '1', [['80', 'False', '0'], ['45', 'False', '0'], ['60', 'True', '1'], ['30', 'False', '1'], ['90', 'False', '1']]),
    ],
    answer: 1,
    hinata: '「60点以上」には、ちょうど60点の人も入るんだよ。',
    kernel: '> は境界値を含まず、>= は含む。境界値分析は、まさにこの60・59・61を試すテスト技法じゃ。',
    mirai: '条件を頼むときは「以上・以下・超える・未満」を言い分けて、境界の例も添えましょう。',
  },
  {
    id: 'py-loop',
    lang: 'python',
    title: '無限ループ',
    task: '3 2 1 の順に表示して終わりたい',
    code: `n = 3
while n > 0:
    print(n)
    {?}`,
    cols: ['表示', '更新後のn'],
    bug: run('n += 1', LOOP, [['3', '4'], ['4', '5'], ['5', '6']]),
    choices: [
      run('n = 3', LOOP, [['3', '3'], ['3', '3'], ['3', '3']]),
      run('n -= 2', '3 1', [['3', '1'], ['1', '-1']]),
      run('n -= 1', '3 2 1', [['3', '2'], ['2', '1'], ['1', '0']]),
    ],
    answer: 2,
    hinata: 'ゴールに向かって歩かないと、いつまでも着かないよ。',
    kernel: 'while は条件が真の間くり返す。ループ変数が終了条件へ近づく更新が必要じゃ。',
    mirai: '自動化の処理には、回数の上限や時間切れも入れておくと安全です。',
  },
  {
    id: 'py-max',
    lang: 'python',
    title: '最初の値',
    task: 'いちばん大きい数（-2）を表示したい',
    code: `nums = [-5, -2, -9]
best = {?}
for n in nums:
    if n > best:
        best = n
print(best)`,
    cols: ['n', 'n > best', 'best'],
    bug: run('0', '0', [['-5', 'False', '0'], ['-2', 'False', '0'], ['-9', 'False', '0']]),
    choices: [
      run('-1', '-1', [['-5', 'False', '-1'], ['-2', 'False', '-1'], ['-9', 'False', '-1']]),
      run('len(nums)', '3', [['-5', 'False', '3'], ['-2', 'False', '3'], ['-9', 'False', '3']]),
      run('nums[0]', '-2', [['-5', 'False', '-5'], ['-2', 'True', '-2'], ['-9', 'False', '-2']]),
    ],
    answer: 2,
    hinata: '最初のチャンピオンは、参加している人の中から選ぼうね。',
    kernel: '暫定の最大値は先頭の要素で初期化する。定数で初期化すると、全要素がそれ未満のとき誤るのじゃ。',
    mirai: '返品や赤字などマイナスの値を含むデータでも、集計を試しましょう。',
  },
  {
    id: 'js-length',
    lang: 'js',
    title: '配列の端',
    task: '配列の合計（60）を表示したい',
    code: `const a = [10, 20, 30];
let sum = 0;
for (let i = 0; {?}; i++) {
  sum += a[i];
}
console.log(sum);`,
    cols: ['i', 'a[i]', 'sum'],
    bug: run('i <= a.length', 'NaN', [['0', '10', '10'], ['1', '20', '30'], ['2', '30', '60'], ['3', 'undefined', 'NaN']]),
    choices: [
      run('i < a.length - 1', '30', [['0', '10', '10'], ['1', '20', '30']]),
      run('i < a.length', '60', [['0', '10', '10'], ['1', '20', '30'], ['2', '30', '60']]),
      run('i > a.length', '0', []),
    ],
    answer: 1,
    hinata: '3個の箱の番号は 0・1・2。3番の箱はないんだよ。',
    kernel: '添字は 0 から length − 1 まで。範囲外は undefined となり、数に足すと NaN じゃ。',
    mirai: '合計だけなら for…of や reduce を使うと、添字の間違いを避けられます。',
  },
  {
    id: 'js-even',
    lang: 'js',
    title: '条件の逆',
    task: '偶数だけを集めて [2, 4] にしたい',
    code: `const evens = [];
for (const n of [1, 2, 3, 4]) {
  if (n % 2 {?} 0) {
    evens.push(n);
  }
}
console.log(evens);`,
    cols: ['n', '条件', 'evens'],
    bug: run('!==', '[1, 3]', [['1', 'true', '[1]'], ['2', 'false', '[1]'], ['3', 'true', '[1, 3]'], ['4', 'false', '[1, 3]']]),
    choices: [
      run('<', '[]', [['1', 'false', '[]'], ['2', 'false', '[]'], ['3', 'false', '[]'], ['4', 'false', '[]']]),
      run('===', '[2, 4]', [['1', 'false', '[]'], ['2', 'true', '[2]'], ['3', 'false', '[2]'], ['4', 'true', '[2, 4]']]),
      run('>=', '[1, 2, 3, 4]', [['1', 'true', '[1]'], ['2', 'true', '[1, 2]'], ['3', 'true', '[1, 2, 3]'], ['4', 'true', '[1, 2, 3, 4]']]),
    ],
    answer: 1,
    hinata: '2で割ってあまりが「0と同じ」なら偶数だよ。',
    kernel: '=== は厳密等価、!== はその否定じゃ。条件を反転すると、選ばれる集合が丸ごと入れ替わる。',
    mirai: '抽出の条件は「対象になる例」と「ならない例」を1つずつ確かめましょう。',
  },
  {
    id: 'js-loop',
    lang: 'js',
    title: '無限ループ',
    task: '星を3つ（★★★）表示して終わりたい',
    code: `let i = 0;
let text = "";
while (i < 3) {
  text += "★";
  {?}
}
console.log(text);`,
    cols: ['text', '更新後のi'],
    bug: run('i = 1;', LOOP, [['★', '1'], ['★★', '1'], ['★★★', '1']]),
    choices: [
      run('i++;', '★★★', [['★', '1'], ['★★', '2'], ['★★★', '3']]),
      run('i--;', LOOP, [['★', '-1'], ['★★', '-2'], ['★★★', '-3']]),
      run('i += 2;', '★★', [['★', '2'], ['★★', '4']]),
    ],
    answer: 0,
    hinata: '数える指を1本ずつ増やさないと、3になったことに気づけないの。',
    kernel: 'i = 1 は毎回同じ値の代入で、i < 3 は永久に真じゃ。i++ は i に 1 を加える。',
    mirai: '画面が固まったら無限ループを疑いましょう。AIには、終了条件を説明させると確認できます。',
  },
  {
    id: 'js-assign',
    lang: 'js',
    title: '= の数',
    task: '在庫が0の商品の数（1件）を数えたい',
    code: `let soldOut = 0;
for (let stock of [3, 0, 5]) {
  if (stock {?} 0) {
    soldOut++;
  }
}
console.log(soldOut);`,
    cols: ['判定後のstock', '判定', 'soldOut'],
    bug: run('=', '0', [['0', 'false', '0'], ['0', 'false', '0'], ['0', 'false', '0']]),
    choices: [
      run('!==', '2', [['3', 'true', '1'], ['0', 'false', '1'], ['5', 'true', '2']]),
      run('>=', '3', [['3', 'true', '1'], ['0', 'true', '2'], ['5', 'true', '3']]),
      run('===', '1', [['3', 'false', '0'], ['0', 'true', '1'], ['5', 'false', '1']]),
    ],
    answer: 2,
    hinata: '「=」は入れる、「===」は比べる。似ているけど、する事がちがうよ。',
    kernel: '= は代入で、式の値は代入した 0（偽と扱う）じゃ。元の stock の値も失われる。',
    mirai: '型チェックや静的解析ツール（ESLint など）を使うと、この種の誤りを早く見つけられます。',
  },
  {
    id: 'sql-age',
    lang: 'sql',
    title: '境界の値',
    task: '20歳以上の社員の名前を取り出したい',
    code: `SELECT name FROM members
WHERE age {?} 20;`,
    cols: ['name', 'age', '条件'],
    bug: run('>', '上田', [['青木', '19', '偽'], ['井上', '20', '偽'], ['上田', '34', '真']]),
    choices: [
      run('<=', '青木, 井上', [['青木', '19', '真'], ['井上', '20', '真'], ['上田', '34', '偽']]),
      run('>=', '井上, 上田', [['青木', '19', '偽'], ['井上', '20', '真'], ['上田', '34', '真']]),
      run('=', '井上', [['青木', '19', '偽'], ['井上', '20', '真'], ['上田', '34', '偽']]),
    ],
    answer: 1,
    hinata: 'ちょうど20歳の井上さんを、置いていかないでね。',
    kernel: 'WHERE は行ごとに条件を評価し、真の行だけを残す。>= は境界値を含むのじゃ。',
    mirai: '抽出結果は、境界にあたる行が入っているかを確かめてから使いましょう。',
  },
  {
    id: 'sql-or',
    lang: 'sql',
    title: 'ANDとOR',
    task: '営業部と経理部の社員を、両方取り出したい',
    code: `SELECT name FROM members
WHERE dept = '営業'
  {?} dept = '経理';`,
    cols: ['name', 'dept', '条件'],
    bug: run('AND', '（0件）', [['青木', '営業', '偽'], ['井上', '経理', '偽'], ['上田', '開発', '偽']]),
    choices: [
      run('OR', '青木, 井上', [['青木', '営業', '真'], ['井上', '経理', '真'], ['上田', '開発', '偽']]),
      run('AND NOT', '青木', [['青木', '営業', '真'], ['井上', '経理', '偽'], ['上田', '開発', '偽']]),
      run('OR NOT', '青木, 上田', [['青木', '営業', '真'], ['井上', '経理', '偽'], ['上田', '開発', '真']]),
    ],
    answer: 0,
    hinata: '1人が営業と経理の両方の欄に同時に入ることは、この表ではできないよ。',
    kernel: 'AND は両方が真の行、OR はどちらかが真の行じゃ。日本語の「AとB」が OR になることがある。',
    mirai: 'AIにSQLを頼むときは「どちらかに当てはまる」「両方に当てはまる」と書き分けましょう。',
  },
  {
    id: 'sql-order',
    lang: 'sql',
    title: '並び順',
    task: '金額の大きい順に、上位2件を取り出したい',
    code: `SELECT name FROM sales
ORDER BY {?}
LIMIT 2;`,
    cols: ['順位', 'name', 'amount'],
    bug: run('amount ASC', 'A社, C社', [['1', 'A社', '100'], ['2', 'C社', '200'], ['3', 'B社', '300']]),
    choices: [
      run('name ASC', 'A社, B社', [['1', 'A社', '100'], ['2', 'B社', '300'], ['3', 'C社', '200']]),
      run('name DESC', 'C社, B社', [['1', 'C社', '200'], ['2', 'B社', '300'], ['3', 'A社', '100']]),
      run('amount DESC', 'B社, C社', [['1', 'B社', '300'], ['2', 'C社', '200'], ['3', 'A社', '100']]),
    ],
    answer: 2,
    hinata: '背の順は、低い順か高い順かを言わないと、逆に並んじゃうよ。',
    kernel: 'ASC は昇順（省略時の既定）、DESC は降順じゃ。LIMIT は並べた後の先頭から取る。',
    mirai: 'ランキングの資料は、出す前に1位の値が最大かを元データと照らしましょう。',
  },
  {
    id: 'sql-null',
    lang: 'sql',
    title: 'NULLの比較',
    task: '出荷日が空（未出荷）の注文番号を取り出したい',
    code: `SELECT id FROM orders
WHERE shipped_at {?};`,
    cols: ['id', 'shipped_at', '条件'],
    bug: run('= NULL', '（0件）', [['1', '12/01', '不明'], ['2', 'NULL', '不明'], ['3', 'NULL', '不明']]),
    choices: [
      run('IS NOT NULL', '1', [['1', '12/01', '真'], ['2', 'NULL', '偽'], ['3', 'NULL', '偽']]),
      run('IS NULL', '2, 3', [['1', '12/01', '偽'], ['2', 'NULL', '真'], ['3', 'NULL', '真']]),
      run("= ''", '（0件）', [['1', '12/01', '偽'], ['2', 'NULL', '不明'], ['3', 'NULL', '不明']]),
    ],
    answer: 1,
    hinata: 'NULLは「まだ分からない」の印。分からないものどうしは、同じとも言えないの。',
    kernel: 'NULL との = 比較は UNKNOWN となり、WHERE は真の行だけを残す。判定には IS NULL を使うのじゃ。',
    mirai: '件数が0のときは「本当に無い」のか「条件の誤り」かを、元データで確かめましょう。',
  },
];

export const debug = {
  id: 'debug',
  stage: 'fe',
  title: 'バグを直せ',
  cards: ['fe-python', 'fe-code-loop', 'fe-code-js', 'fe-code-sql'],
  steps: STEPS,
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let pick = null;

    const langs = LANGS.map(([lang, name]) => h('button', { type: 'button', class: 'goal', onclick: () => open(this.steps.find((s) => s.lang === lang)) }, name));
    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => open(s) }));
    const task = h('h2', { class: 'q' });
    const code = h('pre', { class: 'code', translate: 'no' });
    const choices = h('div', { class: 'row', role: 'group', 'aria-label': '空欄に入れるもの', translate: 'no' });
    const table = h('div', { class: 'trace', translate: 'no' });
    const result = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});

    const drawTabs = () => {
      LANGS.forEach(([lang], i) => {
        langs[i].classList.toggle('on', lang === step.lang);
        langs[i].setAttribute('aria-pressed', String(lang === step.lang));
      });
      let n = 0;
      this.steps.forEach((s, i) => {
        tabs[i].hidden = s.lang !== step.lang;
        if (!tabs[i].hidden) n += 1;
        tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${n}.`} ${s.title}`;
        tabs[i].classList.toggle('on', s === step);
        tabs[i].setAttribute('aria-pressed', String(s === step));
      });
    };

    // 行を作り直すたびに、CSSアニメが上の行から順に再生される
    const drawTrace = () => {
      const trace = traceOf(step, pick);
      const rows = [...trace.rows];
      if (trace.out === LOOP) rows.push(step.cols.map(() => '⋮'));
      if (!rows.length) rows.push(step.cols.map(() => '―'));
      table.replaceChildren(h('table', { class: isFixed(step, pick) ? 'fixed' : '' },
        h('caption', {}, step.lang === 'sql' ? '行ごとの判定' : 'トレース表（ループ1回ごと）'),
        h('thead', {}, h('tr', {}, step.cols.map((c) => h('th', { scope: 'col' }, c)))),
        h('tbody', {}, rows.map((row, i) => {
          const tr = h('tr', {}, row.map((v) => h('td', {}, v)));
          tr.style.setProperty('--i', String(i));
          return tr;
        }))));
    };

    const draw = () => {
      const [before, after] = splitCode(step);
      code.replaceChildren(before, h('mark', { class: isFixed(step, pick) ? 'fixed' : '' }, traceOf(step, pick).text), after);
      [...choices.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === pick)));
      drawTrace();
    };

    const choose = (i) => {
      pick = i;
      draw();
      const gained = isFixed(step, pick) ? api.complete(step.id) : 0;
      const out = `結果: ${traceOf(step, pick).out}`;
      result.textContent = isFixed(step, pick) ? `✅ 直った！ ${out}${gained ? `　+${gained} XP` : ''}` : `❌ まだ違うよ。${out}`;
      talk.replaceChildren(...(isFixed(step, pick) ? ['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])) : []));
      drawTabs();
    };

    const open = (next) => {
      step = next;
      pick = null;
      task.textContent = step.task;
      choices.replaceChildren(...step.choices.map((c, i) => h('button', { type: 'button', class: 'key', onclick: () => choose(i) }, c.text)));
      result.textContent = `いまの結果: ${step.bug.out}`;
      talk.replaceChildren();
      drawTabs();
      draw();
    };
    open(step);
    el.append(
      h('div', { class: 'goal-picker' }, langs), h('div', { class: 'goal-picker' }, tabs), task,
      h('p', { class: 'note' }, '色のついた部分がまちがい。入れ直すものを選んで、表の変化を見よう。'),
      code, choices, result, table, talk);
  },
};
