// お題の正解コードは字下げ込みの文字列で持ち、{ text, indent } の行に分けて使う
const UNIT = { python: 4, js: 2 };
const LANG_NAME = { python: 'Python', js: 'JavaScript' };
export const MAX_INDENT = 4;

export function linesOf({ lang, code }) {
  return code.split('\n').map((line) => {
    const text = line.trimStart();
    return { text, indent: (line.length - text.length) / UNIT[lang] };
  });
}

/** 行ごとの判定。同じ文の行（閉じかっこなど）はどれを置いても同じ扱い */
export function judge(problem, answer) {
  const expected = linesOf(problem);
  const marks = answer.map((line, i) => {
    if (line.text !== expected[i]?.text) return 'order';
    return line.indent === expected[i].indent ? 'ok' : 'indent';
  });
  return { ok: answer.length === expected.length && marks.every((m) => m === 'ok'), marks };
}

export const moveItem = (list, from, to) => {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

export const clampIndent = (n) => Math.min(MAX_INDENT, Math.max(0, n));

/** 全行を字下げ0にして混ぜる。正解の順のままにはしない */
export function scramble(problem, rng) {
  const texts = linesOf(problem).map((l) => l.text);
  const mixed = [...texts];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  if (mixed.every((t, i) => t === texts[i])) mixed.push(mixed.shift());
  return mixed.map((text) => ({ text, indent: 0 }));
}

const STEPS = [
  {
    id: 'sum',
    title: '合計',
    lang: 'python',
    task: 'リスト nums の合計を返す関数を組み立てよう',
    code: `def total(nums):
    result = 0
    for n in nums:
        result += n
    return result`,
    hinata: '貯金箱を空にしてから、1枚ずつ入れて、最後に数えるんだよ。',
    kernel: '累算の基本形じゃ。初期化はループの前、return はループの外に置く。return を内側に入れると1件で終わるぞ。',
    mirai: '実務では sum(nums) で書けます。仕組みを知っていると、条件つきの集計に直すときに役立ちます。',
  },
  {
    id: 'max',
    title: '最大値',
    lang: 'js',
    task: '配列 nums（1件以上）のいちばん大きい値を返す関数を組み立てよう',
    code: `function max(nums) {
  let best = nums[0];
  for (const n of nums) {
    if (n > best) {
      best = n;
    }
  }
  return best;
}`,
    hinata: '「いまのチャンピオン」を決めて、強い人が来たら交代するよ。',
    kernel: '暫定の最大値を先頭の要素で初期化する。0で初期化すると、全要素が負のとき誤るのじゃ。',
    mirai: 'AIが書いた集計コードは、空の配列や負の数（返品・赤字など）で正しく動くかを確かめましょう。',
  },
  {
    id: 'even',
    title: '偶数を数える',
    lang: 'python',
    task: 'リスト nums の中の偶数の個数を返す関数を組み立てよう',
    code: `def count_even(nums):
    count = 0
    for n in nums:
        if n % 2 == 0:
            count += 1
    return count`,
    hinata: '2で割ってあまりが0なら偶数。見つけるたびに、指を1本折るの。',
    kernel: '% は剰余演算子じゃ。条件を満たすときだけ加算する。字下げが処理の範囲を決める。',
    mirai: '「条件に合う件数を数える」は、表計算ソフトの COUNTIF と同じ考え方です。',
  },
  {
    id: 'reverse',
    title: '文字の逆順',
    lang: 'js',
    task: '文字列 text を逆から並べて返す関数を組み立てよう',
    code: `function reverse(text) {
  let result = "";
  for (const c of text) {
    result = c + result;
  }
  return result;
}`,
    hinata: '新しい文字を、いつも先頭に割り込ませると逆順になるよ。',
    kernel: 'c + result と result + c では結果が違う。文字列の連結は順序が意味を持つのじゃ。',
    mirai: 'コードを読むときは、"abc" のような短い入力を1文字ずつ手で追うと確かめられます。',
  },
  {
    id: 'fizzbuzz',
    title: 'FizzBuzz',
    lang: 'python',
    task: '1〜15を表示。15の倍数はFizzBuzz、次に3の倍数はFizz、次に5の倍数はBuzzの順で調べよう',
    code: `for i in range(1, 16):
    if i % 15 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)`,
    hinata: 'いちばん条件がきびしい「15の倍数」を最初に聞くのがコツだよ。',
    kernel: 'if / elif は上から評価し、最初に真となった節だけを実行する。3の判定を先にすると15は Fizz で終わる。',
    mirai: '業務ルールも判定の順番で結果が変わります。AIに頼むときは、優先順位を明記しましょう。',
  },
  {
    id: 'linear',
    title: '線形探索',
    lang: 'js',
    task: 'items から target を先頭から探して位置を返そう。なければ -1',
    code: `function indexOf(items, target) {
  for (let i = 0; i < items.length; i++) {
    if (items[i] === target) {
      return i;
    }
  }
  return -1;
}`,
    hinata: '本棚を左から1冊ずつ見て、あったら「ここ！」と言うんだ。',
    kernel: '最悪 n 回比較する O(n) の探索じゃ。return -1 はループをすべて終えた後に置く。',
    mirai: '実務では indexOf や findIndex を使います。件数が多いときは、索引や Map を検討しましょう。',
  },
  {
    id: 'factorial',
    title: '再帰（階乗）',
    lang: 'python',
    task: 'n の階乗（n×(n−1)×…×1）を、再帰で返す関数を組み立てよう',
    code: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)`,
    hinata: '自分より1つ小さい問題を、自分にお願いするの。最後の「1」で止まるよ。',
    kernel: '基底条件を先に書き、次に再帰ステップを書く。基底条件がないと呼び出しが止まらぬ。',
    mirai: 'AIが書いた再帰コードは、「どこで止まるか」を必ず確認しましょう。',
  },
  {
    id: 'count',
    title: '出現回数',
    lang: 'js',
    task: '配列 words の単語ごとの出現回数を、Map で返す関数を組み立てよう',
    code: `function countWords(words) {
  const counts = new Map();
  for (const w of words) {
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return counts;
}`,
    hinata: '単語ごとに「正」の字を書いていくイメージだよ。初めての単語は0から！',
    kernel: 'Map は鍵と値の対応表じゃ。?? は左が null か undefined のときに右を使う。',
    mirai: '勘定科目ごとの件数集計などと同じ形です。ピボットテーブルの中身を想像すると分かりやすいです。',
  },
  {
    id: 'binary',
    title: '二分探索',
    lang: 'python',
    task: '昇順のリスト nums から target の位置を返そう。なければ -1',
    code: `def binary_search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
    hinata: '辞書を真ん中で開いて、前か後ろかを決めて、半分ずつしぼるよ。',
    kernel: '探索範囲を半分にする O(log n) の手法じゃ。整列済みであることが前提となる。',
    mirai: '並んでいないデータでは正しく動きません。AIに頼むときは、前提（昇順など）も伝えましょう。',
  },
  {
    id: 'bubble',
    title: 'バブルソート',
    lang: 'js',
    task: '配列を昇順に並べた新しい配列を返そう（元の配列は変えない）',
    code: `function bubbleSort(input) {
  const a = [...input];
  for (let end = a.length - 1; end > 0; end--) {
    for (let i = 0; i < end; i++) {
      if (a[i] > a[i + 1]) {
        [a[i], a[i + 1]] = [a[i + 1], a[i]];
      }
    }
  }
  return a;
}`,
    hinata: '隣どうしを比べて入れ替えると、大きい子が後ろへ浮かんでいくよ。',
    kernel: '二重ループで O(n²) じゃ。[...input] で複製してから並べ替えると、元の配列は保たれる。',
    mirai: '実務では標準の並べ替えを使います。数値は sort((x, y) => x - y) のように比較関数を指定しましょう。',
  },
];

export const reorder = {
  id: 'reorder',
  stage: 'fe',
  title: 'コード並べ替え',
  cards: ['fe-python', 'fe-code-loop', 'fe-code-js'],
  steps: STEPS,
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let lines = [];

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; open(); } }));
    const task = h('h2', { class: 'q' });
    const list = h('ol', { class: 'reorder', translate: 'no' });
    const result = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});

    const drawTabs = () => this.steps.forEach((s, i) => {
      tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
      tabs[i].classList.toggle('on', s === step);
      tabs[i].setAttribute('aria-pressed', String(s === step));
    });

    const change = (next, focus) => {
      lines = next;
      result.textContent = '';
      draw();
      if (focus) list.children[focus[0]].querySelectorAll('button')[focus[1]].focus();
    };
    const indentBy = (i, d, button) => change(lines.map((l, j) => (j === i ? { text: l.text, indent: clampIndent(l.indent + d) } : l)), [i, button]);
    const moveBy = (i, d) => {
      const to = i + d;
      if (to >= 0 && to < lines.length) change(moveItem(lines, i, to), [to, 0]);
    };

    // つかんだ行は DOM から外すとポインタの追跡が切れるので、周りの行のほうを動かす
    const drag = (item, handle) => {
      let order = null;
      handle.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        handle.setPointerCapture(e.pointerId);
        order = [...list.children];
        item.classList.add('dragging');
      });
      handle.addEventListener('pointermove', (e) => {
        if (!order) return;
        const middle = (node) => {
          const r = node.getBoundingClientRect();
          return r.top + r.height / 2;
        };
        while (item.previousElementSibling && e.clientY < middle(item.previousElementSibling)) item.after(item.previousElementSibling);
        while (item.nextElementSibling && e.clientY > middle(item.nextElementSibling)) item.before(item.nextElementSibling);
      });
      const drop = () => {
        if (!order) return;
        const next = [...list.children].map((node) => lines[order.indexOf(node)]);
        order = null;
        if (next.some((l, i) => l !== lines[i])) change(next);
        else item.classList.remove('dragging');
      };
      handle.addEventListener('pointerup', drop);
      handle.addEventListener('pointercancel', drop);
    };

    const draw = (marks = []) => {
      list.replaceChildren(...lines.map((line, i) => {
        const handle = h('button', { type: 'button', class: 'reorder-handle', 'aria-label': `${i + 1}行目を移動（上下キーで移動、左右キーで字下げ）: ${line.text}` }, '≡');
        handle.addEventListener('keydown', (e) => {
          const move = { ArrowUp: -1, ArrowDown: 1 }[e.key];
          const indent = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (!move && !indent) return;
          e.preventDefault();
          if (move) moveBy(i, move);
          else indentBy(i, indent, 0);
        });
        const code = h('code', {}, line.text);
        code.style.setProperty('--depth', String(line.indent));
        const item = h('li', { class: marks[i] || '' },
          handle, code,
          h('button', { type: 'button', class: 'reorder-indent', 'aria-label': `${i + 1}行目の字下げを減らす`, onclick: () => indentBy(i, -1, 1) }, '◀'),
          h('button', { type: 'button', class: 'reorder-indent', 'aria-label': `${i + 1}行目の字下げを増やす`, onclick: () => indentBy(i, 1, 2) }, '▶'));
        drag(item, handle);
        return item;
      }));
    };

    const check = () => {
      const r = judge(step, lines);
      draw(r.marks);
      if (r.ok) {
        const gained = api.complete(step.id);
        result.textContent = `正解！${gained ? `　+${gained} XP` : ''}`;
        drawTabs();
        return;
      }
      const count = (mark) => r.marks.filter((m) => m === mark).length;
      result.textContent = `おしい！ 順番が違う行: ${count('order')}（赤）、字下げだけ違う行: ${count('indent')}（黄）`;
    };

    const open = () => {
      task.textContent = `${LANG_NAME[step.lang]}: ${step.task}`;
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
      drawTabs();
      change(scramble(step, Math.random));
    };
    open();
    el.append(
      h('div', { class: 'goal-picker' }, tabs), task,
      h('p', { class: 'note' }, '≡ をドラッグして並べ替え、◀▶ で字下げを選びます。'),
      list,
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn btn-primary', onclick: check }, '答え合わせ'),
        h('button', { type: 'button', class: 'btn quiet', onclick: open }, '↺ 混ぜ直す')),
      result, talk);
  },
};
