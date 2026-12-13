// プログラムは「ブロック名の並び」。repeat / ifwall は end で閉じる（閉じ忘れは末尾で閉じる）
const BLOCKS = {
  move: 'すすむ',
  left: '左を向く',
  right: '右を向く',
  repeat4: '4回くり返す',
  repeat10: '10回くり返す',
  ifwall: 'もし前が壁なら',
  else: 'でなければ',
  end: 'ここまで',
};
const PYTHON = { move: 'move()', left: 'turn_left()', right: 'turn_right()' };
const OPENS = { repeat4: 4, repeat10: 10, ifwall: 0 };
export const SIZE = 5;
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 上, 右, 下, 左

export function parse(tokens) {
  const root = [];
  const stack = [{ list: root }];
  for (const t of tokens) {
    const top = stack.at(-1);
    if (t === 'end') {
      if (stack.length > 1) stack.pop();
    } else if (t === 'else') {
      if (top.node?.type === 'ifwall') top.list = top.node.other;
    } else {
      const node = { type: t, body: [], other: [] };
      top.list.push(node);
      if (Object.hasOwn(OPENS, t)) stack.push({ node, list: node.body });
    }
  }
  return root;
}

export function toPython(tokens) {
  const lines = [];
  const walk = (list, depth) => {
    const pad = '    '.repeat(depth);
    if (!list.length) lines.push(`${pad}pass`);
    for (const n of list) {
      if (n.type === 'ifwall') {
        lines.push(`${pad}if wall_ahead():`);
        walk(n.body, depth + 1);
        if (n.other.length) {
          lines.push(`${pad}else:`);
          walk(n.other, depth + 1);
        }
      } else if (Object.hasOwn(OPENS, n.type)) {
        lines.push(`${pad}for _ in range(${OPENS[n.type]}):`);
        walk(n.body, depth + 1);
      } else lines.push(pad + PYTHON[n.type]);
    }
  };
  const tree = parse(tokens);
  if (tree.length) walk(tree, 0);
  return lines.join('\n');
}

/** 実行して、1動作ごとのコマと結果（goal / wall / short）を返す。turn は向きの累計 */
export function run(level, tokens) {
  let { x, y } = level.start;
  let turn = level.start.dir;
  const frames = [{ x, y, turn }];
  let result = null;
  const blocked = () => {
    const [dx, dy] = DIRS[((turn % 4) + 4) % 4];
    const nx = x + dx;
    const ny = y + dy;
    return nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE || level.walls.some(([wx, wy]) => wx === nx && wy === ny);
  };
  const exec = (list) => {
    for (const n of list) {
      if (result) return;
      if (n.type === 'ifwall') exec(blocked() ? n.body : n.other);
      else if (Object.hasOwn(OPENS, n.type)) {
        for (let i = 0; i < OPENS[n.type] && !result; i++) exec(n.body);
      } else {
        if (n.type === 'move') {
          if (blocked()) {
            result = 'wall';
            return;
          }
          const [dx, dy] = DIRS[((turn % 4) + 4) % 4];
          x += dx;
          y += dy;
        } else turn += n.type === 'right' ? 1 : -1;
        frames.push({ x, y, turn });
        if (x === level.goal[0] && y === level.goal[1]) result = 'goal';
      }
    }
  };
  exec(parse(tokens));
  return { frames, result: result || 'short' };
}

export const blockCount = (tokens) => tokens.filter((t) => t !== 'end' && t !== 'else').length;

const BASIC = ['move', 'left', 'right'];
const RESULT = {
  goal: 'ゴール！',
  wall: '壁にぶつかりました。ブロックを見直そう。',
  short: 'ゴールに届きませんでした。',
};

export const blocks = {
  id: 'blocks',
  stage: 'ip',
  title: 'ブロックでプログラミング',
  cards: ['ip-algo'],
  steps: [
    {
      id: 'sequence',
      title: '順次',
      task: '上から順に命令して、★まで進もう',
      level: { start: { x: 0, y: 4, dir: 1 }, goal: [2, 2], walls: [[1, 3], [3, 4]] },
      palette: BASIC,
      max: 12,
      answer: ['move', 'move', 'left', 'move', 'move'],
      hinata: 'プログラムは上から1つずつ実行されるよ。料理の手順と同じだね。',
      kernel: '順次構造じゃ。命令は書かれた順に実行される。順番を入れ替えると、結果が変わることがある。',
      mirai: '作業手順書も同じです。順番が決まっている作業は、番号をつけて書き出すと自動化しやすくなります。',
    },
    {
      id: 'repeat',
      title: '繰り返し',
      task: 'ブロック2個で★まで進もう',
      level: { start: { x: 0, y: 4, dir: 1 }, goal: [4, 4], walls: [] },
      palette: [...BASIC, 'repeat4', 'end'],
      max: 2,
      answer: ['repeat4', 'move'],
      hinata: '同じことは「4回やって」とまとめて頼めるんだ。',
      kernel: '反復構造じゃ。Python の range(4) は 0〜3 の4回分になる。字下げした部分がくり返される。',
      mirai: '毎月同じ操作を何回もしているなら、自動化の候補です。まず回数と手順を書き出しましょう。',
    },
    {
      id: 'branch',
      title: '分岐',
      task: 'ブロック4個で★へ。壁の前だけ曲がろう',
      level: { start: { x: 0, y: 4, dir: 1 }, goal: [4, 0], walls: [] },
      palette: [...BASIC, 'repeat10', 'ifwall', 'else', 'end'],
      max: 4,
      answer: ['repeat10', 'ifwall', 'left', 'else', 'move'],
      hinata: '「もし壁なら曲がる、ちがえば進む」。道を見ながら歩くのと同じだよ。',
      kernel: '選択構造じゃ。条件の真偽で実行する命令を切り替える。くり返しの中に入れ子にできる。',
      mirai: '業務ルールも「もし〜なら」で書けます。例外の場合を「でなければ」に漏れなく書くのがコツです。',
    },
    {
      id: 'combine',
      title: '組み合わせ',
      task: 'ブロック5個で、階段を登って★へ',
      level: { start: { x: 0, y: 4, dir: 1 }, goal: [4, 0], walls: [[2, 4], [0, 3], [3, 3], [1, 2], [4, 2], [2, 1]] },
      palette: [...BASIC, 'repeat4', 'end'],
      max: 5,
      answer: ['repeat4', 'move', 'left', 'move', 'right'],
      hinata: '階段の「1段ぶん」を見つけたら、あとはくり返すだけ！',
      kernel: '順次・選択・反復の3つを組み合わせれば、手順は表現できる。くり返しの単位を見つけるのが肝じゃ。',
      mirai: 'AIにコードを書いてもらうときも、「何をくり返すか」「どんな条件で変えるか」を伝えると正確になります。',
    },
  ],
  mount(el, api) {
    const { h, svg } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let program = [];
    let timer = null;

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; program = []; open(); } }));
    const task = h('h2', { class: 'q' });
    const board = h('div', {});
    const palette = h('div', { class: 'row' });
    const list = h('ol', { class: 'program' });
    const count = h('p', { class: 'sub' });
    const code = h('code', {});
    const result = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});
    let bot = null;

    const place = (f) => {
      bot.style.setProperty('--x', String(f.x));
      bot.style.setProperty('--y', String(f.y));
      bot.style.setProperty('--r', String(f.turn));
    };
    const stop = () => {
      clearInterval(timer);
      timer = null;
    };
    const drawBoard = () => {
      const { level } = step;
      const cells = [];
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          const wall = level.walls.some(([wx, wy]) => wx === x && wy === y);
          cells.push(svg('rect', { class: wall ? 'cell wall' : 'cell', x: x * 40 + 1, y: y * 40 + 1, width: 38, height: 38, rx: 6 }));
        }
      }
      bot = svg('g', { class: 'bot' }, svg('circle', { cx: 0, cy: 0, r: 13 }), svg('path', { d: 'M0 -11L7 3H-7Z' }));
      const goal = svg('text', { x: level.goal[0] * 40 + 20, y: level.goal[1] * 40 + 28 }, '★');
      board.replaceChildren(svg('svg', { class: 'board', viewBox: '0 0 200 200', role: 'img', 'aria-label': '5×5のマス。矢印のロボットを★まで動かします' }, ...cells, goal, bot));
      place(run(level, []).frames[0]);
    };
    const drawProgram = () => {
      let depth = 0;
      list.replaceChildren(...program.map((t) => {
        if (t === 'end' || t === 'else') depth = Math.max(0, depth - 1);
        const li = h('li', {}, BLOCKS[t]);
        li.style.setProperty('--depth', String(depth));
        if (t === 'else' || Object.hasOwn(OPENS, t)) depth += 1;
        return li;
      }));
      count.textContent = `ブロック ${blockCount(program)} / ${step.max} 個`;
      code.textContent = toPython(program) || '# ブロックを足すと、ここに Python が出ます';
    };
    const edit = (next) => {
      stop();
      program = next;
      result.textContent = '';
      place(run(step.level, []).frames[0]);
      drawProgram();
    };
    const add = (t) => {
      if (blockCount([...program, t]) > step.max) {
        result.textContent = `ブロックは ${step.max} 個までです。くり返しを使えないかな？`;
        return;
      }
      edit([...program, t]);
    };
    const drawTabs = () => this.steps.forEach((s, i) => {
      tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
      tabs[i].classList.toggle('on', s === step);
      tabs[i].setAttribute('aria-pressed', String(s === step));
    });
    const go = () => {
      edit(program);
      const { frames, result: outcome } = run(step.level, program);
      let i = 0;
      const finish = () => {
        stop();
        const gained = outcome === 'goal' ? api.complete(step.id) : 0;
        result.textContent = `${RESULT[outcome]}${gained ? `　+${gained} XP` : ''}`;
        drawTabs();
      };
      timer = setInterval(() => {
        if (!el.isConnected) return stop();
        i += 1;
        if (i < frames.length) place(frames[i]);
        else finish();
      }, 300);
    };
    const open = () => {
      task.textContent = step.task;
      palette.replaceChildren(...step.palette.map((t) => h('button', { type: 'button', class: 'btn small', onclick: () => add(t) }, `＋ ${BLOCKS[t]}`)));
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
      drawBoard();
      edit(program);
      drawTabs();
    };
    open();
    el.append(
      h('div', { class: 'goal-picker' }, tabs), task, board, palette, count, list,
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn btn-primary', onclick: go }, '▶ 実行'),
        h('button', { type: 'button', class: 'btn', onclick: () => edit(program.slice(0, -1)) }, '1つ消す'),
        h('button', { type: 'button', class: 'btn quiet', onclick: () => edit([]) }, '全部消す')),
      result,
      h('h3', {}, '同じ処理の Python'),
      h('pre', { class: 'code', translate: 'no' }, code),
      h('p', { class: 'note' }, 'move() などは、このラボ用の命令です。Python にもともとある命令ではありません。画面では★に着くと、残りの命令を実行せずに終わります。'),
      talk);
  },
};
