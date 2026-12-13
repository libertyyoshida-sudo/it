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
