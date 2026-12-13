// 仕組みの確認用サンプル。新しいラボはこの形（データ + mount）で作る。
export const sample = {
  id: 'sample',
  stage: 'ip',
  title: 'お試しラボ: データを送ってみる',
  cards: ['ip-dns'],
  steps: [
    { id: 'send', title: 'データを送る' },
    { id: 'reply', title: '返事を受け取る' },
  ],
  mount(el, api) {
    const { h, svg } = api;
    const dot = svg('circle', { class: 'lab-dot', cx: 50, cy: 45, r: 10 });
    const figure = svg('svg', { class: 'lab-figure', viewBox: '0 0 320 90', role: 'img', 'aria-label': 'あなたの端末とサーバの間をデータが行き来する図' },
      svg('line', { class: 'lab-wire', x1: 50, y1: 45, x2: 270, y2: 45 }),
      svg('circle', { class: 'lab-node', cx: 50, cy: 45, r: 18 }),
      svg('circle', { class: 'lab-node', cx: 270, cy: 45, r: 18 }),
      svg('text', { x: 50, y: 82 }, 'あなた'),
      svg('text', { x: 270, y: 82 }, 'サーバ'),
      dot);
    const status = h('p', { class: 'sub', role: 'status' });
    const [send, reply] = this.steps.map((step) => h('button', { type: 'button', class: 'btn', onclick: () => run(step.id) }));
    const draw = () => {
      [send, reply].forEach((b, i) => {
        const step = this.steps[i];
        b.textContent = `${api.isDone(step.id) ? '✅' : `${i + 1}.`} ${step.title}`;
      });
      reply.disabled = !api.isDone('send');
    };
    const run = (id) => {
      dot.classList.toggle('there', id === 'send');
      const gained = api.complete(id);
      status.textContent = gained ? `+${gained} XP` : 'もう一度動かしました';
      draw();
    };
    draw();
    el.append(figure, h('div', { class: 'row' }, send, reply), status);
  },
};
