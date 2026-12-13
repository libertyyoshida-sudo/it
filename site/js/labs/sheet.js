import { evaluate, normalize, shiftDown } from './formula.js';

export const COLS = ['A', 'B', 'C', 'D'];
export const ROWS = [1, 2, 3, 4, 5];

/** 式の途中（次に番地が入れられる形）かどうか */
export const wantsAddress = (input) => /^=(.*[=(,:+\-*/&<>])?$/.test(normalize(input));

/** 入力欄の文字を、表のセルに入れる値にする */
export function toCell(input) {
  const text = normalize(input);
  return text !== '' && Number.isFinite(Number(text)) ? Number(text) : text;
}

/** 数式を target に入れ、copy が真なら下の行（fill の行数）にもコピーする */
export function apply(step, input, copy = false) {
  const cells = { ...step.cells, [step.target]: toCell(input) };
  const col = step.target[0];
  const row = Number(step.target.slice(1));
  const formula = String(cells[step.target]);
  if (copy) for (let k = 1; k < step.expected.length; k++) cells[`${col}${row + k}`] = shiftDown(formula, k);
  return cells;
}

export function judge(step, cells) {
  const col = step.target[0];
  const row = Number(step.target.slice(1));
  const formula = String(cells[step.target] ?? '').toUpperCase();
  if (!formula.startsWith('=')) return { ok: false, message: '数式は「=」で始めます。' };
  const values = step.expected.map((_, k) => evaluate(cells, `${col}${row + k}`));
  const error = values.find((v) => typeof v === 'string' && v.startsWith('#'));
  if (error) return { ok: false, message: `${error} が出ました。つづり・かっこ・セル番地を確かめよう。` };
  // 計算器と同じく、関数名と「(」の間の空白は許す
  if (step.use && !new RegExp(`(?<![A-Z])${step.use}\\s*\\(`).test(formula)) return { ok: false, message: `${step.use} 関数を使ってみよう。` };
  if (values[0] !== step.expected[0]) return { ok: false, message: `${step.target} の結果がお題と違います。` };
  if (values.some((v, k) => v !== step.expected[k])) {
    const copied = step.expected.every((_, k) => cells[`${col}${row + k}`] !== undefined);
    return { ok: false, message: copied ? 'コピー先がおかしいです。参照がずれていないかな？（$ を使うと固定できます）' : `${step.target} は正解！「下へコピー」も押そう。` };
  }
  return { ok: true, message: '正解！' };
}

export const sheet = {
  id: 'sheet',
  stage: 'ip',
  title: '表計算シミュレーター',
  cards: ['ip-spreadsheet'],
  steps: [
    {
      id: 'sum',
      title: 'SUM',
      task: 'B5 に、売上の合計を出そう',
      cells: { A1: '商品', B1: '売上', A2: 'りんご', B2: 1200, A3: 'みかん', B3: 800, A4: 'ぶどう', B4: 1500, A5: '合計' },
      target: 'B5',
      expected: [3500],
      use: 'SUM',
      answer: '=SUM(B2:B4)',
      hinata: '「ここからここまで足して」とお願いする呪文が SUM。=SUM(B2:B4) のように書くよ。',
      kernel: 'B2:B4 は範囲参照じゃ。SUM は範囲内の数値を合計する。',
      mirai: '範囲の中に行を挿入すると、SUM の範囲は自動で広がります。範囲の外に足した行は入らないので、合計は別の方法でも検算しましょう。',
    },
    {
      id: 'if',
      title: 'IF',
      task: 'C2 に、1000以上なら「達成」、未満なら「未達」。下へもコピー',
      cells: { A1: '担当', B1: '売上', C1: '判定', A2: '佐藤', B2: 1200, A3: '鈴木', B3: 800, A4: '高橋', B4: 1000 },
      target: 'C2',
      expected: ['達成', '未達', '達成'],
      use: 'IF',
      answer: '=IF(B2>=1000,"達成","未達")',
      hinata: '「もし〜なら、こっち。ちがえば、あっち」。文字は " " で囲んでね。',
      kernel: 'IF(論理式, 真の場合, 偽の場合) じゃ。「以上」は >=、「超える」は > と使い分ける。',
      mirai: '境目の値（ちょうど1000）で必ず試しましょう。「以上」と「超」の取り違えは実務でもよく起きます。',
    },
    {
      id: 'lookup',
      title: 'XLOOKUP',
      task: 'D2 に、C2 のコードの商品名を表から引こう',
      cells: { A1: 'コード', B1: '商品名', C1: '探す', D1: '結果', A2: 'P-001', B2: 'ノート', A3: 'P-002', B3: 'ペン', A4: 'P-003', B4: '付せん', C2: 'P-002' },
      target: 'D2',
      expected: ['ペン'],
      use: 'XLOOKUP',
      answer: '=XLOOKUP(C2,A2:A4,B2:B4)',
      hinata: '名簿で番号を探して、となりの名前を読むイメージ。「何を・どこで探す・何を返す」の順だよ。',
      kernel: 'XLOOKUP(検索値, 検索範囲, 戻り範囲) じゃ。見つからなければ #N/A。第4引数で代わりの値を指定できる。',
      mirai: '使える関数は表計算ソフトの版で異なります。ファイルを渡す相手の環境で動くかを確かめましょう。',
    },
    {
      id: 'absolute',
      title: '絶対参照',
      task: 'C2 に税額（売上×D2の税率）。下へコピーしても D2 がずれないように',
      cells: { A1: '商品', B1: '売上', C1: '税額', D1: '税率', D2: 0.1, A2: 'りんご', B2: 1200, A3: 'みかん', B3: 800, A4: 'ぶどう', B4: 1500 },
      target: 'C2',
      expected: [120, 80, 150],
      answer: '=B2*$D$2',
      hinata: 'コピーすると番地も一緒にずれるの。動かしたくない所は $ で「くぎ打ち」しよう。',
      kernel: '$D$2 は絶対参照、D2 は相対参照。D$2 や $D2 のように片方だけ固定するのが複合参照じゃ。',
      mirai: '税率などの前提は1か所にまとめて参照すると、変更が漏れません。計算した税額は端数処理の方針も確認します。',
    },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let cells = step.cells;

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; open(); } }));
    const task = h('h2', { class: 'q' });
    const input = h('input', { type: 'text', class: 'lab-input', maxlength: '80', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    const grid = h('table', { class: 'sheet' });
    const enter = h('button', { type: 'button', class: 'btn btn-primary' }, '入力する');
    const copy = h('button', { type: 'button', class: 'btn' }, '下へコピー');
    const result = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});

    const drawTabs = () => this.steps.forEach((s, i) => {
      tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
      tabs[i].classList.toggle('on', s === step);
      tabs[i].setAttribute('aria-pressed', String(s === step));
    });
    const drawGrid = () => {
      grid.replaceChildren(
        h('tr', {}, h('th', {}), COLS.map((c) => h('th', { scope: 'col' }, c))),
        ...ROWS.map((r) => h('tr', {}, h('th', { scope: 'row' }, r), COLS.map((c) => {
          const address = `${c}${r}`;
          const value = evaluate(cells, address);
          const button = h('button', { type: 'button', 'aria-label': `${address} ${value}` }, value);
          button.addEventListener('click', () => {
            const raw = String(cells[address] ?? '');
            if (wantsAddress(input.value)) {
              input.value += address;
              input.focus();
            } else result.textContent = `${address}: ${raw || '（空）'}`;
          });
          return h('td', { class: address === step.target ? 'target' : '' }, button);
        }))));
    };
    const run = (withCopy) => {
      cells = apply(step, input.value, withCopy);
      const r = judge(step, cells);
      const gained = r.ok ? api.complete(step.id) : 0;
      result.textContent = `${r.message}${gained ? `　+${gained} XP` : ''}`;
      drawGrid();
      drawTabs();
    };
    enter.addEventListener('click', () => run(false));
    copy.addEventListener('click', () => run(true));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) run(false);
    });
    const open = () => {
      cells = step.cells;
      input.value = '';
      input.setAttribute('aria-label', `${step.target} の数式`);
      input.setAttribute('placeholder', `${step.target} に入れる数式（=で始める）`);
      task.textContent = step.task;
      copy.hidden = step.expected.length === 1;
      result.textContent = '';
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
      drawGrid();
      drawTabs();
    };
    open();
    el.append(
      h('div', { class: 'goal-picker' }, tabs), task, input, h('div', { class: 'row' }, enter, copy), result, grid,
      h('p', { class: 'note' }, '式の途中（= や ( の後など）でマスを押すと番地が入り、それ以外は中身が表示されます。練習用の簡易な計算器で、実際の表計算ソフトと細かい動きが違うことがあります。'),
      talk);
  },
};
