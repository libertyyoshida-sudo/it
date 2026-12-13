// 各ステップ: 持ち物と、正しい置き場所。それ以外の場所に置くと理由を返す
const MOVES = {
  give: {
    item: '🔓 南京錠（公開鍵）', to: 'a',
    ok: 'Aさんが南京錠を受け取りました。鍵はBさんの手元に残っています。',
    ng: { eve: '南京錠は見られても困りませんが、届けたい相手はAさんです。', b: 'Bさんは渡す側です。手紙を送るAさんへ運びましょう。', box: '箱を閉めるのはAさんです。まず南京錠をAさんに渡します。' },
  },
  lock: {
    item: '🔓 南京錠（公開鍵）', to: 'box',
    ok: 'カチッ。箱が閉まりました。閉めたAさんにも、もう開けられません。',
    ng: { a: '南京錠は、手紙の入った箱にかけます。', eve: '盗み見る人に渡しても、箱は守れません。', b: '箱はまだAさんの手元にあります。' },
  },
  send: {
    item: '📦 閉めた箱', to: 'b',
    ok: '箱がBさんに届きました。途中で見られても、中身は読めません。',
    ng: { eve: '盗み見る人が箱を手にしても、秘密鍵がないので開けられません。届け先はBさんです。', a: '箱をBさんへ送りましょう。', box: '箱をBさんへ送りましょう。' },
  },
  open: {
    item: '🔑 鍵（秘密鍵）', to: 'box',
    ok: '開きました！手紙を読めるのは、秘密鍵を持つBさんだけです。',
    ng: { a: '秘密鍵は誰にも渡しません。Bさんの手元の箱に使います。', eve: '秘密鍵が盗まれると、手紙を読まれてしまいます！', b: '鍵はBさんが持っています。箱に使いましょう。' },
  },
};

export function judge(stepId, target) {
  const move = MOVES[stepId];
  const ok = target === move.to;
  return { ok, message: ok ? move.ok : move.ng[target] };
}

/** 各場所にある物。solved はそのステップを解いた直後の状態 */
export function scene(stepId, solved) {
  const order = ['give', 'lock', 'send', 'open'];
  const done = order.indexOf(stepId) + (solved ? 1 : 0);
  const at = (...xs) => xs.filter(Boolean).join(' ') || '―';
  return {
    a: at(done === 1 && '🔓'),
    eve: at('👀'),
    b: at(done === 0 && '🔓', '🔑'),
    box: done >= 4 ? '📭✉️ 開いた（Bさんの手元）' : done >= 3 ? '📦🔒 閉（Bさんの手元）' : done >= 2 ? '📦🔒 閉（Aさんの手元）' : '📭✉️ 手紙入り（Aさんの手元）',
  };
}

const PLACES = [['a', 'Aさん（送る）'], ['eve', '盗み見る人'], ['b', 'Bさん（受け取る）'], ['box', '箱']];

export const keys = {
  id: 'keys',
  stage: 'ip',
  title: '暗号の鍵',
  cards: ['ip-crypto'],
  steps: [
    {
      id: 'give',
      title: '渡す',
      task: 'Bさんの南京錠を、Aさんに渡そう',
      hinata: 'Bさんは「開いた南京錠」だけを配るの。鍵は手元に置いたままだよ。',
      kernel: '公開鍵暗号では鍵が2つで1組。公開鍵は配ってよく、秘密鍵は本人だけが持つのじゃ。',
      mirai: '公開鍵は、本当に相手のものかの確認が大切です。Webでは電子証明書がその役目を担います。',
    },
    {
      id: 'lock',
      title: '閉める',
      task: 'Aさんの箱に、南京錠をかけよう',
      hinata: '南京錠は、鍵がなくてもカチッと閉められるよね。だから誰でも「閉める」ことはできるんだ。',
      kernel: '送信者は受信者の公開鍵で暗号化する。復号できるのは対になる秘密鍵だけじゃ。',
      mirai: '「誰の公開鍵で暗号化するか」は「誰に読ませるか」です。受け取る人を間違えないようにしましょう。',
    },
    {
      id: 'send',
      title: '送る',
      task: '閉めた箱を、Bさんに届けよう',
      hinata: '途中で誰かが箱をのぞこうとしても、鍵がないから中の手紙は読めないよ。',
      kernel: '実際の通信では、大きなデータは高速な共通鍵暗号で守り、公開鍵の技術は鍵の共有や相手の確認に使う。',
      mirai: 'HTTPSはこうした技術の組み合わせです。ただし、通信を暗号化していても相手が信頼できるとは限りません。',
    },
    {
      id: 'open',
      title: '開ける',
      task: 'Bさんの鍵で、箱を開けよう',
      hinata: '鍵を持っているのはBさんだけ。だから安心して手紙を受け取れるんだ。',
      kernel: '逆に秘密鍵で作り公開鍵で確かめるのが電子署名じゃ。対応する秘密鍵で作られたことと、改ざんの有無を検証できる。',
      mirai: '秘密鍵はメールやチャットで送らない、GitHubに置かない。漏れたと思ったら、すぐ古い鍵を無効にして、作り直します。',
    },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let solved = false;
    let picked = false;
    let start = null;
    let dragged = false;

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; reset(); } }));
    const task = h('h2', { class: 'q' });
    const zones = PLACES.map(([id, name]) => {
      const holds = h('b', {});
      const button = h('button', { type: 'button', class: `zone zone-${id}`, onclick: () => (picked ? drop(id) : say('先に下の持ち物を押すか、ここへドラッグしてね。')) }, h('span', {}, name), holds);
      return { id, button, holds };
    });
    const item = h('button', { type: 'button', class: 'drag-item' });
    const status = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});
    const say = (text) => { status.textContent = text; };
    const release = () => {
      start = null;
      item.classList.remove('dragging');
      item.style.setProperty('--dx', '0px');
      item.style.setProperty('--dy', '0px');
    };
    const drop = (target) => {
      const r = judge(step.id, target);
      picked = false;
      solved = r.ok;
      const gained = r.ok ? api.complete(step.id) : 0;
      say(`${r.message}${gained ? `　+${gained} XP` : ''}`);
      draw();
    };
    item.addEventListener('pointerdown', (e) => {
      start = { x: e.clientX, y: e.clientY };
      dragged = false;
      item.setPointerCapture(e.pointerId);
    });
    item.addEventListener('pointermove', (e) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!dragged && Math.hypot(dx, dy) < 8) return;
      dragged = true;
      item.classList.add('dragging');
      item.style.setProperty('--dx', `${dx}px`);
      item.style.setProperty('--dy', `${dy}px`);
    });
    item.addEventListener('pointerup', (e) => {
      release();
      if (!dragged) return;
      const hit = zones.find(({ button }) => {
        const r = button.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      });
      if (hit) drop(hit.id);
    });
    item.addEventListener('pointercancel', release);
    item.addEventListener('click', (e) => {
      // ドラッグの直後に届くクリックは無視する（キーボード操作は detail が 0）
      if (dragged && e.detail) return;
      picked = !picked;
      say(picked ? '置きたい場所を押してね。' : '');
      draw();
    });

    const draw = () => {
      this.steps.forEach((s, i) => {
        tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
        tabs[i].classList.toggle('on', s === step);
        tabs[i].setAttribute('aria-pressed', String(s === step));
      });
      task.textContent = step.task;
      const now = scene(step.id, solved);
      for (const z of zones) z.holds.textContent = now[z.id];
      item.textContent = MOVES[step.id].item;
      item.hidden = solved;
      item.setAttribute('aria-pressed', String(picked));
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
    };
    const reset = () => {
      solved = false;
      picked = false;
      say('');
      draw();
    };
    reset();
    el.append(
      h('div', { class: 'goal-picker' }, tabs), task,
      h('div', { class: 'zones' }, zones.map((z) => z.button)),
      h('div', { class: 'tray' }, item), status, talk,
      h('p', { class: 'note' }, '南京錠はたとえです。実際の公開鍵暗号は数学の計算で行います。'));
  },
};
