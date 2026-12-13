// 並べ替えの過程を「1回比べるごとのコマ」にする。コマ: { order: 並び, marks: 注目する位置, count: 比較回数 }
export function bubbleFrames(input) {
  const a = [...input];
  const frames = [{ order: [...a], marks: [], count: 0 }];
  let count = 0;
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      count += 1;
      if (a[i] > a[i + 1]) {
        [a[i], a[i + 1]] = [a[i + 1], a[i]];
        swapped = true;
      }
      frames.push({ order: [...a], marks: [i, i + 1], count });
    }
    if (!swapped) break;
  }
  return frames;
}

export function mergeFrames(input) {
  const a = [...input];
  const frames = [{ order: [...a], marks: [], count: 0 }];
  let count = 0;
  const sort = (lo, hi) => {
    if (hi - lo < 2) return;
    const mid = (lo + hi) >> 1;
    sort(lo, mid);
    sort(mid, hi);
    const left = a.slice(lo, mid);
    const right = a.slice(mid, hi);
    const merged = [];
    while (left.length && right.length) {
      count += 1;
      const fromLeft = left[0] <= right[0];
      merged.push(fromLeft ? left.shift() : right.shift());
      a.splice(lo, hi - lo, ...merged, ...left, ...right);
      // 比べた2本: いま置いた棒と、比べた相手（反対側の先頭）
      const other = lo + merged.length + (fromLeft ? left.length : 0);
      frames.push({ order: [...a], marks: [lo + merged.length - 1, other], count });
    }
  };
  sort(0, a.length);
  return frames;
}

const MIXED = [5, 2, 8, 4, 1, 7, 3, 6];
const reversed = (n) => Array.from({ length: n }, (_, i) => n - i);
const ALGOS = { bubble: ['バブルソート', bubbleFrames], merge: ['マージソート', mergeFrames] };

export const sort = {
  id: 'sort',
  stage: 'ip',
  title: 'ソートの見える化',
  cards: ['ip-algo', 'fe-sort'],
  steps: [
    {
      id: 'bubble',
      title: 'バブル',
      task: 'バブルソートを最後まで動かそう',
      algos: ['bubble'],
      data: MIXED,
      hinata: '隣の2人を比べて、背の順になっていなければ入れ替え。これを端から何度もくり返すんだ。',
      kernel: '隣接要素の交換をくり返す。比較回数は最大 n(n−1)/2、計算量は O(n²) じゃ。',
      mirai: '実務では自分で書かず、表計算ソフトの並べ替えや Python の sorted() を使います。仕組みを知ると、遅い処理に気づけます。',
    },
    {
      id: 'merge',
      title: 'マージ',
      task: 'マージソートを最後まで動かそう',
      algos: ['merge'],
      data: MIXED,
      hinata: '小さな組に分けて並べてから、先頭どうしを比べて合体させるよ。',
      kernel: '分割統治法じゃ。計算量は O(n log n)。代わりに併合用の作業領域が必要になる。',
      mirai: '大きな仕事を小さく分けて、あとでまとめる考え方は、月次の集計作業の分担にも使えます。',
    },
    {
      id: 'compare',
      title: '比べる',
      task: '8件の逆順で、比較回数を比べよう',
      algos: ['bubble', 'merge'],
      data: reversed(8),
      hinata: 'ゴールは同じでも、道のりが違うんだね。回数を見比べてみて。',
      kernel: '計算量は件数 n が増えたときの手数の伸び方を表す。少ない件数では差が小さいこともある。',
      mirai: '処理が遅いときは、機器を増やす前に、手順（アルゴリズム）や索引を見直せないか確認しましょう。',
    },
    {
      id: 'scale',
      title: '件数',
      task: '件数を2倍の16件（逆順）にしよう。回数は何倍？',
      algos: ['bubble', 'merge'],
      data: reversed(16),
      hinata: '件数が2倍になると、バブルの手間は約4倍。マージは2倍より少し多いくらいだよ。',
      kernel: '逆順はバブルソートの最悪の場合の一つじゃ。16件なら 16×15/2＝120回比べる。',
      mirai: '少ないテストデータで速くても、本番の件数では遅くなることがあります。件数を想定して試しましょう。',
    },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let panels = [];
    let tick = 0;
    let timer = null;

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; open(); } }));
    const task = h('h2', { class: 'q' });
    const stage = h('div', {});
    const one = h('button', { type: 'button', class: 'btn', onclick: () => { stop(); advance(1); } }, '1回比べる');
    const auto = h('button', { type: 'button', class: 'btn btn-primary' });
    const skip = h('button', { type: 'button', class: 'btn', onclick: () => { stop(); advance(Infinity); } }, '最後まで');
    const again = h('button', { type: 'button', class: 'btn', onclick: () => { open(); auto.focus(); } }, '↺ もう一度');
    const result = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});

    const stop = () => {
      clearInterval(timer);
      timer = null;
      auto.textContent = '▶ 自動';
    };
    auto.addEventListener('click', () => {
      if (timer) return stop();
      auto.textContent = '⏸ 止める';
      timer = setInterval(() => (el.isConnected ? advance(1) : stop()), 160);
    });

    const draw = () => {
      for (const p of panels) {
        const frame = p.frames[Math.min(tick, p.frames.length - 1)];
        p.count.textContent = `${p.name}: 比較 ${frame.count} 回${frame === p.frames.at(-1) ? '　✔ 完成' : ''}`;
        frame.order.forEach((v, i) => {
          const bar = p.bars[v - 1];
          bar.style.setProperty('--x', String(i));
          bar.classList.toggle('mark', frame !== p.frames.at(-1) && frame.marks.includes(i));
        });
      }
      this.steps.forEach((s, i) => {
        tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
        tabs[i].classList.toggle('on', s === step);
        tabs[i].setAttribute('aria-pressed', String(s === step));
      });
    };
    const advance = (n) => {
      const last = Math.max(...panels.map((p) => p.frames.length - 1));
      tick = Math.min(last, tick + n);
      const hadFocus = [one, auto, skip].includes(document.activeElement);
      one.disabled = auto.disabled = skip.disabled = tick === last;
      if (tick === last) {
        again.hidden = false;
        if (hadFocus) again.focus();
        stop();
        const gained = api.complete(step.id);
        result.textContent = `${panels.map((p) => `${p.name} ${p.frames.at(-1).count}回`).join(' / ')}${gained ? `　+${gained} XP` : ''}`;
      }
      draw();
    };
    const open = () => {
      stop();
      tick = 0;
      one.disabled = auto.disabled = skip.disabled = false;
      again.hidden = true;
      result.textContent = '';
      task.textContent = step.task;
      panels = step.algos.map((key) => {
        const [name, build] = ALGOS[key];
        const bars = [...step.data].sort((x, y) => x - y).map((v) => {
          const bar = h('div', { class: 'sort-bar' }, h('span', {}, v));
          bar.style.setProperty('--h', String(v / step.data.length));
          return bar;
        });
        return { name, bars, frames: build(step.data), count: h('p', { class: 'sub' }) };
      });
      stage.replaceChildren(...panels.map((p) => {
        const box = h('div', { class: 'sort-bars', role: 'img', 'aria-label': `${p.name}の棒グラフ` }, p.bars);
        box.style.setProperty('--n', String(step.data.length));
        return h('div', {}, p.count, box);
      }));
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
      draw();
    };
    open();
    el.append(h('div', { class: 'goal-picker' }, tabs), task, stage, h('div', { class: 'row' }, auto, one, skip, again), result, talk);
  },
};
