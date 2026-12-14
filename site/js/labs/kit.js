// ラボ共通の部品: ステップのタブと、3人の吹き出し
export function stepTabs(lab, api, getStep, onPick) {
  const { h } = api;
  const tabs = lab.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => onPick(s) }));
  const draw = () => lab.steps.forEach((s, i) => {
    const on = s === getStep();
    tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
    tabs[i].classList.toggle('on', on);
    tabs[i].setAttribute('aria-pressed', String(on));
  });
  return { node: h('div', { class: 'goal-picker' }, tabs), draw };
}

export const talk = (api, step) => ['hinata', 'kernel', 'mirai'].filter((who) => step[who]).map((who) => api.bubble(who, step[who]));

/** 完了の表示（XPつき） */
export function cleared(api, stepId, text) {
  const gained = api.complete(stepId);
  return api.h('div', { class: 'feedback ok', role: 'status' }, api.h('p', {}, `${text}${gained ? `　+${gained} XP` : ''}`));
}

/** 選択問題の一覧。全部正解したら onAllSolved を呼ぶ。q.code があればコードも表示する */
export function quizView(api, questions, onAllSolved) {
  const { h } = api;
  const solved = new Set();
  return questions.map((q, i) => {
    const why = h('p', { class: 'sub', role: 'status' });
    const pick = (choice) => {
      const ok = choice === q.answer;
      why.textContent = ok ? `⭕ ${q.why}` : '❌ もう一度。';
      if (ok) solved.add(i);
      if (solved.size === questions.length) onAllSolved();
    };
    return h('div', { class: 'feedback fit' }, h('strong', {}, q.text),
      q.code ? h('pre', { class: 'code', translate: 'no' }, q.code) : null,
      h('div', { class: 'row' }, q.choices.map((c, n) => h('button', { type: 'button', class: 'btn small', onclick: () => pick(n) }, c))),
      why);
  });
}

/**
 * 並べかえ。items（id → 文）を順にタップして並べ、▶ で流す。正しければ1段ずつ光らせてから onSolved を呼ぶ。
 * 戻り値の stop() は、画面を離れるときにアニメーションを止める
 */
export function orderView(api, { items, answer, result, check, onSolved, onEdit = () => {}, isConnected }) {
  const { h } = api;
  let chosen = [];
  let timer = null;
  const stop = () => {
    clearInterval(timer);
    timer = null;
  };
  const pool = h('div', { class: 'row' });
  const flow = h('ol', { class: 'flow' });
  const draw = () => {
    pool.replaceChildren(...Object.keys(items).filter((id) => !chosen.includes(id)).map((id) => h('button', { type: 'button', class: 'btn small', onclick: () => edit([...chosen, id]) }, `＋ ${items[id]}`)));
    flow.replaceChildren(...chosen.map((id) => h('li', {}, items[id])));
  };
  const edit = (next) => {
    stop();
    chosen = next;
    result.textContent = '';
    onEdit();
    draw();
  };
  const go = () => {
    stop();
    draw();
    const r = check(answer, chosen);
    result.textContent = r.message;
    if (!r.ok) return;
    let i = 0;
    timer = setInterval(() => {
      if (!isConnected()) return stop();
      if (i < chosen.length) flow.children[i++].classList.add('ran');
      else {
        stop();
        onSolved(r.message);
      }
    }, 300);
  };
  draw();
  const nodes = [
    pool, h('h3', {}, 'あなたの順番'), flow,
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn btn-primary', onclick: go }, '▶ 流してみる'),
      h('button', { type: 'button', class: 'btn', onclick: () => edit(chosen.slice(0, -1)) }, '1つ戻す'),
      h('button', { type: 'button', class: 'btn quiet', onclick: () => edit([]) }, '全部消す')),
  ];
  return { nodes, stop };
}
