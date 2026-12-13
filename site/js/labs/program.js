import { run, LIMITS } from './minipy.js';

export const NEEDS = { var: '変数', for: 'for', if: 'if', elif: 'elif', else: 'else' };
const INDENT = '    ';

const lines = (s) => {
  const list = s.split('\n').map((l) => l.trimEnd());
  while (list.length && !list.at(-1)) list.pop();
  return list;
};

/** 自動採点。行末の空白と最後の空行は、ちがいと数えない */
export function judge(step, result) {
  if (result.error) return { ok: false, message: `${result.error.line}行目: ${result.error.message}` };
  const got = lines(result.output);
  const want = lines(step.expected);
  if (!got.length) return { ok: false, message: 'まだ何も表示されていません。print を使おう。' };
  const at = want.findIndex((l, i) => l !== got[i]);
  if (at >= 0) return { ok: false, message: at < got.length ? `${at + 1}行目の表示がお手本と違います。` : `表示が足りません（${want.length}行のうち${got.length}行）。` };
  if (got.length > want.length) return { ok: false, message: `表示が多いです（お手本は${want.length}行）。` };
  const missing = step.use.filter((f) => !result.features.has(f));
  if (missing.length) return { ok: false, message: `結果は合っています。${missing.map((f) => NEEDS[f]).join('・')} を使って書いてみよう。` };
  return { ok: true, message: '正解！' };
}

/** Enter を押したあとの行の字下げ。「:」で終わる行の次は1段深くする */
export function nextIndent(before) {
  const line = before.slice(before.lastIndexOf('\n') + 1);
  const indent = line.match(/^ */)[0];
  return /:\s*(#.*)?$/.test(line) ? indent + INDENT : indent;
}

const STEPS = [
  {
    id: 'hello',
    title: 'はじめの表示',
    task: '「こんにちは」と表示しよう',
    starter: '',
    expected: 'こんにちは\n',
    use: [],
    answer: 'print("こんにちは")',
    hinata: 'print は「画面に書いて」というお願い。文字は " " で囲むと、そのまま書いてくれるよ。',
    kernel: '引用符で囲んだ値が文字列リテラルじゃ。囲まなければ、変数名として解釈される。',
    mirai: 'プログラムが思い通りに動かないときは、途中の値を print して確かめましょう。',
  },
  {
    id: 'var',
    title: '変数',
    task: '120円の商品を3個。price と count という変数を作って、合計の金額を表示しよう',
    starter: '',
    expected: '360\n',
    use: ['var'],
    answer: 'price = 120\ncount = 3\nprint(price * count)',
    hinata: '変数は名前のついた箱。price の箱に120を入れておけば、名前で呼び出せるよ。',
    kernel: '= は代入じゃ。右辺を評価した結果を、左辺の名前に結び付ける。掛け算は * と書く。',
    mirai: '単価や税率は、式に直接書かず変数にまとめると、直す場所が1か所で済みます。',
  },
  {
    id: 'calc',
    title: '商とあまり',
    task: '17個のお菓子を5人で分けます。1人分の個数とあまりを「3 2」の形で表示しよう',
    starter: 'sweets = 17\npeople = 5\n',
    expected: '3 2\n',
    use: ['var'],
    answer: 'sweets = 17\npeople = 5\nprint(sweets // people, sweets % people)',
    hinata: '// は「何個ずつ配れる？」、% は「いくつ残る？」だよ。print の中は「,」で区切って並べられるの。',
    kernel: '// は切り下げ除算、% は剰余じゃ。Python の / は小数の結果を返す（このラボでは扱わぬ）。',
    mirai: 'ページ分けや当番の割り振りは、商とあまりで計算できます。',
  },
  {
    id: 'if',
    title: 'if と else',
    task: 'score が60以上なら「合格」、そうでなければ「不合格」と表示しよう',
    starter: 'score = 75\n',
    expected: '合格\n',
    use: ['if', 'else'],
    answer: 'score = 75\nif score >= 60:\n    print("合格")\nelse:\n    print("不合格")',
    hinata: '「もし〜なら」が if、「ちがったら」が else。行の終わりの「:」と、次の行の字下げを忘れずにね。',
    kernel: 'Python は字下げでブロックを表す。>= は「以上」で、境界の値を含むのじゃ。',
    mirai: 'score を59や60に変えて、境目で正しく分かれるかも試しましょう。',
  },
  {
    id: 'elif',
    title: 'elif',
    task: 'temp が30以上なら「暑い」、20以上なら「快適」、それ以外は「寒い」と表示しよう',
    starter: 'temp = 28\n',
    expected: '快適\n',
    use: ['if', 'elif', 'else'],
    answer: 'temp = 28\nif temp >= 30:\n    print("暑い")\nelif temp >= 20:\n    print("快適")\nelse:\n    print("寒い")',
    hinata: '上から順に聞いていって、最初に当てはまったところだけを実行するよ。',
    kernel: 'elif の条件は、前の条件がすべて偽のときに限り評価される。順序が結果を左右するのじゃ。',
    mirai: '料金区分や評価ランクは、条件を大きい順（か小さい順）に並べると漏れに気づきやすくなります。',
  },
  {
    id: 'for',
    title: 'くり返し',
    task: 'for を使って、1から5までを1行ずつ表示しよう',
    starter: '',
    expected: '1\n2\n3\n4\n5\n',
    use: ['for'],
    answer: 'for i in range(1, 6):\n    print(i)',
    hinata: 'range(1, 6) は「1から、6の手前まで」。5まで出したいときは6と書くよ。',
    kernel: 'range(a, b) は a 以上 b 未満の半開区間じゃ。for はその値を順に変数へ代入する。',
    mirai: 'くり返しを書いたら、最初の回と最後の回の値を確かめましょう。',
  },
  {
    id: 'sum',
    title: '合計',
    task: '1から10までの合計を表示しよう（for と変数を使う）',
    starter: 'total = 0\n',
    expected: '55\n',
    use: ['for', 'var'],
    answer: 'total = 0\nfor i in range(1, 11):\n    total += i\nprint(total)',
    hinata: '貯金箱（total）に1枚ずつ入れていくイメージ。数え終わってから中身を見せてね。',
    kernel: 'total += i は total = total + i と同じ結果じゃ。print の字下げを外せば、ループの後に1回だけ実行される。',
    mirai: '合計は別の方法でも検算を。1〜10なら (1+10)×10÷2＝55 です。',
  },
  {
    id: 'even',
    title: '偶数だけ',
    task: '1から10のうち、偶数だけを1行ずつ表示しよう（for と if を使う）',
    starter: '',
    expected: '2\n4\n6\n8\n10\n',
    use: ['for', 'if'],
    answer: 'for i in range(1, 11):\n    if i % 2 == 0:\n        print(i)',
    hinata: '2で割ってあまりが0なら偶数。くり返しの中で、1つずつ確かめるよ。',
    kernel: '== は比較、= は代入じゃ。for の中の if は、字下げをもう1段深くする。',
    mirai: '一覧から条件に合うものを抜き出す処理は、実務の集計でよく使います。',
  },
  {
    id: 'stairs',
    title: '星の階段',
    task: '★を1個、2個、3個、4個と、4行の階段にして表示しよう',
    starter: '',
    expected: '★\n★★\n★★★\n★★★★\n',
    use: ['for'],
    answer: 'for i in range(1, 5):\n    print("★" * i)',
    hinata: '文字に数をかけると、その回数だけ並ぶの。"★" * 3 は ★★★ だよ。',
    kernel: '文字列 * 整数は反復じゃ。文字列 + 整数は型が合わず、エラーになる。',
    mirai: '手軽な棒グラフとして、件数の目安を表示するときにも使えます。',
  },
  {
    id: 'fizzbuzz',
    title: 'FizzBuzz',
    task: '1から15まで表示。ただし3の倍数は Fizz、5の倍数は Buzz、両方の倍数は FizzBuzz',
    starter: '',
    expected: '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz\n',
    use: ['for', 'if', 'else'],
    answer: 'for i in range(1, 16):\n    if i % 15 == 0:\n        print("FizzBuzz")\n    elif i % 3 == 0:\n        print("Fizz")\n    elif i % 5 == 0:\n        print("Buzz")\n    else:\n        print(i)',
    hinata: 'いちばん厳しい条件（両方の倍数）から先に聞くのがコツだよ。',
    kernel: '3と5の公倍数は15の倍数じゃ。i % 3 == 0 を先に書くと、15は Fizz で確定してしまう。',
    mirai: '条件が重なる業務ルールは、優先順位を先に決めてから書きましょう。',
  },
];

export const program = {
  id: 'program',
  stage: 'school',
  title: 'はじめてのプログラム',
  cards: ['school-j1-variable', 'ip-algo', 'fe-python', 'fe-code-loop'],
  steps: STEPS,
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    const drafts = new Map();

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => open(s) }));
    const task = h('h2', { class: 'q' });
    const expected = h('pre', { class: 'code', translate: 'no' });
    const editor = h('textarea', { class: 'editor', rows: '10', maxlength: LIMITS.source, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', translate: 'no', 'aria-label': 'コード' });
    const start = h('button', { type: 'button', class: 'btn btn-primary' }, '▶ 実行する');
    const indent = h('button', { type: 'button', class: 'btn' }, '字下げを入れる');
    const reset = h('button', { type: 'button', class: 'btn quiet' }, '最初に戻す');
    const output = h('pre', { class: 'code', translate: 'no' });
    const result = h('p', { class: 'sub', role: 'status' });
    const sample = h('pre', { translate: 'no' });
    const answer = h('details', { class: 'sample' }, h('summary', {}, '書き方の例を見る'), sample);
    const talk = h('div', {});

    const drawTabs = () => this.steps.forEach((s, i) => {
      tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
      tabs[i].classList.toggle('on', s === step);
      tabs[i].setAttribute('aria-pressed', String(s === step));
    });
    const insert = (s) => {
      editor.setRangeText(s, editor.selectionStart, editor.selectionEnd, 'end');
      drafts.set(step.id, editor.value);
    };
    const execute = () => {
      const r = run(editor.value);
      const verdict = judge(step, r);
      const gained = verdict.ok ? api.complete(step.id) : 0;
      output.textContent = r.output || '（表示なし）';
      result.textContent = `${verdict.ok ? '✅' : '❌'} ${verdict.message}${gained ? `　+${gained} XP` : ''}`;
      talk.replaceChildren(...(verdict.ok ? ['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])) : []));
      drawTabs();
    };
    const open = (next) => {
      step = next;
      task.textContent = step.task;
      expected.textContent = step.expected;
      editor.value = drafts.get(step.id) ?? step.starter;
      output.textContent = '（まだ実行していません）';
      result.textContent = '';
      sample.textContent = step.answer;
      answer.open = false;
      talk.replaceChildren();
      drawTabs();
    };

    editor.addEventListener('input', () => drafts.set(step.id, editor.value));
    editor.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        execute();
        return;
      }
      const space = nextIndent(editor.value.slice(0, editor.selectionStart));
      if (!space) return;
      e.preventDefault();
      insert(`\n${space}`);
    });
    start.addEventListener('click', execute);
    indent.addEventListener('click', () => {
      insert(INDENT);
      editor.focus();
    });
    reset.addEventListener('click', () => {
      drafts.delete(step.id);
      open(step);
    });

    open(step);
    el.append(
      h('div', { class: 'goal-picker' }, tabs), task,
      h('p', { class: 'note' }, '目標の表示（これと同じになれば正解）'), expected,
      h('p', { class: 'note' }, '使えるのは 変数・if / elif / else・for と range・print。「:」で改行すると自動で字下げします。Ctrl（⌘）+Enter でも実行できます。'),
      editor, h('div', { class: 'row' }, start, indent, reset),
      h('p', { class: 'note' }, '実行結果'), output, result, answer, talk);
  },
};
