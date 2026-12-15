// UI層。動的な文字列は必ず textContent で入れる（innerHTML 禁止: scripts/check-static.mjs で検査）。
import { CARDS, CARD_BY_ID } from './content/index.js';
import { STAGES, STAGE_BY_ID, DOMAINS, UNLOCK_RATIO } from './stages.js';
import { CHARACTER_BY_ID, EXPLAINER, greeting } from './characters.js';
import { newCard, review, isMastered } from './srs.js';
import { XP, SESSION_MINUTES, dayKey, streak, levelInfo, stageProgress, unlockedStages, currentStage, planSession, ratingOf, weakDomains, shuffleChoices, isLearned, completeLabStep, isLabDone, labList, groupLabsByStage } from './progress.js';
import { TASKS, TASK_BY_ID, ELEMENTS, LEVELS, TOOL_FILTERS, scoreTask, improvement, rank,filterTasks, groupTasks, currentCategories } from './dojo.js';
import { load, save, emptyState, THEMES } from './store.js';
import { ROLES, ROLE_GROUPS, ROLE_BY_ID, CAREERS, ABILITIES, careersOf } from './roles.js';
import { SCENARIOS, SCENARIO_BY_ID, choose, drillRank, stepsOf } from './drill.js';
import { LABS, LAB_BY_ID, labsForCard } from './labs/index.js';
import { svg } from './labs/svg.js';
import { matchCards, groupByStageDomain, stageTally } from './browse.js';

// ---- 保存 ----
function getStorage() {
  try {
    return window.localStorage;
  } catch {
    const mem = new Map();
    return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
  }
}
const storage = getStorage();
let state = load(storage);
const persist = () => save(storage, state);
const today = () => dayKey(new Date());
const rng = Math.random;

// ---- DOM helper（Polyglottery と同じ形） ----
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, String(v));
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const root = document.getElementById('app');
function render(...nodes) {
  root.replaceChildren(...nodes.filter(Boolean));
  updateTopbar();
  window.scrollTo(0, 0);
}
const go = (hash) => {
  if (location.hash === hash) route();
  else location.hash = hash;
};
const bar = (ratio, label) => {
  const el = h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(ratio * 100)), 'aria-label': label });
  const fill = h('span');
  fill.style.setProperty('--w', `${Math.round(Math.min(1, ratio) * 100)}%`);
  el.append(fill);
  return el;
};
const chip = (text, cls = '') => h('span', { class: `chip ${cls}` }, text);

/** キャラの吹き出し */
function bubble(charId, text, extra = '') {
  const c = CHARACTER_BY_ID[charId];
  return h('div', { class: `bubble ${c.style} ${extra}` },
    h('div', { class: 'avatar', 'aria-hidden': 'true' }, c.icon),
    h('div', { class: 'bubble-body' }, h('div', { class: 'who' }, c.name, h('small', {}, c.role)), h('p', {}, text)));
}

function updateTopbar() {
  const lv = levelInfo(state.xp);
  document.getElementById('stat-streak').textContent = String(streak(state.days, today()));
  document.getElementById('stat-level').textContent = String(lv.level);
  document.documentElement.setAttribute('data-theme', state.theme);
  const r = (location.hash || '#/').split('/')[1] || '';
  const tab = ['drill', 'roles'].includes(r) ? 'dojo' : r === 'lab' ? 'zukan' : r;
  for (const a of document.querySelectorAll('.tabbar a')) a.classList.toggle('active', a.getAttribute('href') === `#/${tab}`);
  document.body.classList.toggle('in-session', r === 'learn' && !!session);
}

function unlocked() {
  const keep = [
    state.reached,
    ...Object.keys(state.labs).map((id) => LAB_BY_ID[id].stage),
    ...Object.keys(state.drills).map((id) => SCENARIO_BY_ID[id].stage),
    ...Object.keys(state.dojo).map((id) => TASK_BY_ID[id].stage),
  ];
  const open = unlockedStages(CARDS, state.cards, { all: state.unlockAll, keep });
  // 経験者モードの全解放は記録しない
  if (!state.unlockAll && open.length > 1 && state.reached !== currentStage(open)) {
    state.reached = currentStage(open);
    persist();
  }
  return open;
}

// ---- ホーム ----
function viewHome() {
  const lv = levelInfo(state.xp);
  const open = unlocked();
  const cur = STAGE_BY_ID[currentStage(open)];
  const prog = stageProgress(CARDS, state.cards);
  const mins = state.minutesByDay[today()] || 0;
  const st = streak(state.days, today());
  const due = CARDS.filter((c) => state.cards[c.id] && state.cards[c.id].due <= Date.now() && open.includes(c.stage)).length;
  const who = ['hinata', 'kernel', 'mirai'][Math.floor(rng() * 3)];

  const goalPicker = h('div', { class: 'goal-picker', role: 'radiogroup', 'aria-label': '今日の学習時間' },
    SESSION_MINUTES.map((m) => h('button', {
      type: 'button', class: `goal ${state.goal === m ? 'on' : ''}`, role: 'radio', 'aria-checked': String(state.goal === m),
      onclick: () => { state.goal = m; persist(); render(viewHome()); },
    }, m >= 60 ? `${m / 60}時間` : `${m}分`)));

  const hero = h('section', { class: 'hero' },
    h('p', { class: 'eyebrow' }, `いまのステージ ${cur.icon} ${cur.name}`),
    h('h1', {}, mins > 0 ? '今日もナイス！' : '今日の5分、', h('span', {}, mins > 0 ? 'もう少しいく？' : 'はじめよう')),
    bubble(who, greeting(who, rng)),
    goalPicker,
    h('button', { type: 'button', class: 'btn btn-primary big', onclick: () => startSession({ minutes: state.goal }) },
      `▶ ${state.goal >= 60 ? `${state.goal / 60}時間` : `${state.goal}分`}コースをはじめる`),
    h('p', { class: 'hint' }, due > 0 ? `復習の時期が来たカードが ${due} 枚あります。先に出題します。` : '新しいカードと復習カードを、ちょうどいい割合で出題します。'));

  const kpis = h('section', { class: 'kpis' },
    kpi('📅', '連続日数', `${st}`, '日', st > 0 ? '途切れさせないのがいちばんの近道' : '今日から1日目'),
    kpi('⭐', `Lv.${lv.level}`, lv.title, '', null, bar(lv.into / lv.need, '次のレベルまで')),
    kpi('⏱️', '今日の学習', `${mins}`, '分', mins >= 60 ? 'はまってますね！' : '5分でも立派な一歩'),
    kpi('🎯', '正答率', state.answers ? `${Math.round((state.correct / state.answers) * 100)}` : '-', state.answers ? '%' : '', `${state.answers}問に挑戦`));

  const road = h('section', { class: 'card roadmap' },
    h('div', { class: 'card-head' }, h('h2', {}, 'レベルアップの道'), h('p', { class: 'sub' }, `前のステージを${Math.round(UNLOCK_RATIO * 100)}%こなすと、次が自然に開きます`)),
    h('ol', { class: 'stages' }, STAGES.map((s) => {
      const p = prog[s.id];
      const isOpen = open.includes(s.id);
      const isCur = s.id === cur.id;
      const detail = [
        h('div', { class: 'stage-goal' }, s.goal),
        bar(p.ratio, `${s.name}の進み具合`),
        h('div', { class: 'stage-meta' }, `覚えた ${p.learned}/${p.total}　定着 ${p.mastered}`)];
      const startBtn = isOpen ? h('button', { type: 'button', class: 'btn small', onclick: () => startSession({ minutes: state.goal, stages: [s.id] }) }, 'このステージ') : null;
      return h('li', { class: `stage ${isOpen ? 'open' : 'locked'} ${isCur ? 'current' : ''}` },
        h('div', { class: 'stage-icon', 'aria-hidden': 'true' }, isOpen ? s.icon : '🔒'),
        h('div', { class: 'stage-body' }, isCur
          ? [h('div', { class: 'stage-name' }, s.name, chip('いまここ', 'now')), ...detail]
          : fold(s.name, { count: `覚えた ${p.learned}/${p.total}`, key: `road/${s.id}` }, ...detail, startBtn)),
        isCur ? startBtn : null);
    })));

  const groups = groupLabsByStage(labList(LABS, state.labs, open));
  const lastOpen = groups.findLast((g) => g.open)?.stage;
  const labItem = ({ lab, cleared }) => h('li', {}, h('a', { class: 'lab-item', href: `#/lab/${lab.id}` },
    h('span', { 'aria-hidden': 'true' }, cleared === lab.steps.length ? '✅' : '🧪'),
    h('span', {}, h('b', {}, lab.title), h('small', {}, `${cleared}/${lab.steps.length}`))));
  const labs = h('section', { class: 'card pad' },
    h('div', { class: 'card-head' }, h('h2', {}, '🧪 体験ラボ'), h('p', { class: 'sub' }, '手を動かして仕組みをつかむ。🔒は、そのステージが開くと使えます（「きろく」の経験者モードなら全部開きます）')),
    groups.map((g) => {
      const stage = STAGE_BY_ID[g.stage];
      return g.open
        ? fold(`${stage.icon} ${stage.name}`, { count: `完了 ${g.done}/全 ${g.total}`, open: g.stage === lastOpen, key: `lab/${g.stage}` },
          h('ul', { class: 'lab-list' }, g.labs.map(labItem)))
        : h('p', { class: 'note' }, `🔒 ${stage.name}が開くと使えます`);
    }));

  const weak = weakDomains(CARDS, state.cards);
  const weakBox = weak.length
    ? h('section', { class: 'card pad' },
      h('h2', {}, '苦手を5分で克服'),
      bubble('hinata', `「${DOMAINS[weak[0]]}」でつまずいてるみたい。ここだけ集中してやってみよう！`),
      h('div', { class: 'row' }, weak.map((d) => h('button', { type: 'button', class: 'btn', onclick: () => startSession({ minutes: 5, focus: d }) }, `${DOMAINS[d]}を5分`))))
    : null;

  const dojo = h('section', { class: 'card pad dojo-teaser' },
    h('h2', {}, '🥋 AI道場'),
    bubble('mirai', '知識を覚えたら、実際にAIへ頼んでみましょう。プロンプトを書くと採点します。そのままChatGPT・Claude・Geminiに貼って試せます。'),
    h('a', { class: 'btn', href: '#/dojo' }, 'お題を見る'));

  const more = h('section', { class: 'teasers' },
    h('a', { class: 'card teaser', href: '#/drill' }, h('span', { class: 'teaser-icon', 'aria-hidden': 'true' }, '🛡️'), h('b', {}, 'サイバー訓練'), h('span', {}, 'ハッカーの手口を体験し、事故の初動を練習')),
    h('a', { class: 'card teaser', href: '#/roles' }, h('span', { class: 'teaser-icon', 'aria-hidden': 'true' }, '👥'), h('b', {}, 'しごと図鑑'), h('span', {}, `PGからCEOまで${ROLES.length}の職種と、キャリアアップの道すじ`)));
  return h('div', { class: 'page' }, hero, kpis, weakBox, road, labs, dojo, more);
}

function kpi(icon, label, value, unit, foot, extra = null) {
  return h('div', { class: 'kpi card' },
    h('div', { class: 'kpi-top' }, h('span', { class: 'kpi-label' }, label), h('span', { class: 'kpi-icon', 'aria-hidden': 'true' }, icon)),
    h('div', { class: 'kpi-value' }, value, unit ? h('small', {}, unit) : null),
    extra, foot ? h('div', { class: 'kpi-foot' }, foot) : null);
}

// ---- 学習セッション ----
let session = null;

function startSession({ minutes = 5, stages = null, focus = null, exclude = [] } = {}) {
  const open = stages || unlocked();
  const queue = planSession(CARDS, state.cards, Date.now(), { minutes, unlocked: open, focus, exclude, expert: state.unlockAll && !stages });
  if (!queue.length) {
    render(h('div', { class: 'page' }, h('section', { class: 'card pad' },
      bubble('kernel', 'ふむ、この範囲は今出せるカードがもう無い。復習の時期が来るまで待つか、別のステージに進むのじゃ。'),
      h('a', { class: 'btn btn-primary', href: '#/' }, 'ホームへ'))));
    return;
  }
  session = {
    queue, i: 0, minutes, stages, focus, startedAt: Date.now(), correct: 0, gained: 0, done: [],
    beforeLevel: levelInfo(state.xp).level, beforeOpen: unlocked(),
    phase: null, pick: null, shuffled: null,
  };
  enterCard();
  go('#/learn');
}

function enterCard() {
  const id = session.queue[session.i];
  session.phase = state.cards[id] ? 'quiz' : 'lesson';
  session.pick = null;
  const c = CARD_BY_ID[id];
  session.shuffled = shuffleChoices(c.choices, c.a, rng);
}

function explainers(c, { open = state.voice } = {}) {
  const wrap = h('div', { class: 'explainers' });
  const showEasy = open === 'both' || open === 'easy';
  const showMania = open === 'both' || open === 'mania';
  const block = (key, show) => {
    const ch = EXPLAINER[key];
    const d = h('details', { class: `explain ${key}`, open: show });
    d.append(h('summary', {}, `${ch.icon} ${ch.name}の説明`), bubble(ch.id, c[key]));
    return d;
  };
  wrap.append(block('easy', showEasy), block('mania', showMania), block('practice', open !== 'closed'));
  return wrap;
}

const codeBlock = (c) => (c.code ? h('pre', { class: 'code', translate: 'no' }, h('code', {}, c.code)) : null);

function cardHeader(c) {
  const s = STAGE_BY_ID[c.stage];
  return h('div', { class: 'card-tags' }, chip(`${s.icon} ${s.short}`, `st-${s.id}`), chip(DOMAINS[c.domain]), state.cards[c.id] ? chip('復習', 'review') : chip('NEW', 'new'));
}

function viewLearn() {
  if (!session) {
    return h('div', { class: 'page' }, h('section', { class: 'card pad' },
      bubble('hinata', 'どれくらいやる？5分だけでも十分だよ。'),
      h('div', { class: 'row' }, SESSION_MINUTES.map((m) => h('button', { type: 'button', class: 'btn', onclick: () => startSession({ minutes: m }) }, m >= 60 ? `${m / 60}時間` : `${m}分`)))));
  }
  if (session.i >= session.queue.length) return viewSummary();
  const c = CARD_BY_ID[session.queue[session.i]];
  const progress = h('div', { class: 'session-top' },
    h('button', { type: 'button', class: 'btn quiet', onclick: () => finishSession() }, '✕ おわる'),
    bar(session.i / session.queue.length, 'セッションの進み具合'),
    h('span', { class: 'count' }, `${session.i + 1}/${session.queue.length}`));

  if (session.phase === 'lesson') {
    return h('div', { class: 'page' }, progress, h('section', { class: 'card pad lesson' },
      cardHeader(c), h('h1', {}, c.title), codeBlock(c), explainers(c),
      h('button', { type: 'button', class: 'btn btn-primary big', onclick: () => { session.phase = 'quiz'; render(viewLearn()); } }, 'わかった！クイズへ')));
  }

  const { choices, answer } = session.shuffled;
  const answered = session.pick != null;
  const correct = answered && session.pick === answer;
  const list = h('div', { class: 'choices' }, choices.map((text, i) => h('button', {
    type: 'button',
    class: `choice ${answered && i === answer ? 'right' : ''} ${answered && i === session.pick && !correct ? 'wrong' : ''}`,
    disabled: answered,
    onclick: () => answer_(i),
  }, h('span', { class: 'mark', 'aria-hidden': 'true' }, 'ABCD'[i]), text)));

  const parts = [cardHeader(c), codeBlock(c), h('h2', { class: 'q' }, c.q), list];
  if (answered) {
    parts.push(h('div', { class: `feedback ${correct ? 'ok' : 'ng'}`, role: 'status' },
      h('strong', {}, correct ? '⭕ 正解！' : '❌ おしい！'), h('p', {}, c.why)));
    parts.push(correct ? bubble('hinata', pickLine(['いいね！その調子。', 'さすが！ちゃんと身についてるね。', '完璧！次もいこう。'])) : bubble('kernel', pickLine(['誤答は最良の教材じゃ。説明を読み直すのじゃ。', '間違えたカードは10分後にもう一度出す。それが記憶の定着というものじゃ。'])));
    parts.push(h('h3', { class: 'mini' }, `「${c.title}」の解説`), explainers(c, { open: 'closed' }));
    const row = h('div', { class: 'row end' });
    if (correct) row.append(h('button', { type: 'button', class: 'btn', onclick: () => next({ easy: true }) }, '楽勝（次は間を空ける）'));
    row.append(h('button', { type: 'button', class: 'btn btn-primary', onclick: () => next({ easy: false }) }, session.i + 1 < session.queue.length ? '次へ →' : '結果を見る'));
    parts.push(row);
  }
  return h('div', { class: 'page' }, progress, h('section', { class: 'card pad quiz' }, ...parts));
}

const pickLine = (lines) => lines[Math.floor(rng() * lines.length)];

function answer_(i) {
  session.pick = i;
  render(viewLearn());
}

function next({ easy }) {
  const id = session.queue[session.i];
  const correct = session.pick === session.shuffled.answer;
  const now = Date.now();
  const wasNew = !state.cards[id];
  state.cards[id] = review(state.cards[id] || newCard(now), ratingOf({ correct, easy }), now);
  const xp = (correct ? XP.correct : XP.wrong) + (wasNew ? XP.lesson : 0);
  state.xp += xp;
  state.answers += 1;
  if (correct) state.correct += 1;
  session.gained += xp;
  if (correct) session.correct += 1;
  session.done.push(id);
  if (!state.days.includes(today())) state.days.push(today());
  persist();
  session.i += 1;
  if (session.i < session.queue.length) enterCard();
  else finishSession({ complete: true });
  render(viewLearn());
}

function finishSession({ complete = false } = {}) {
  if (!session) return;
  if (!session.finished) {
    const mins = Math.max(session.done.length ? 1 : 0, Math.round((Date.now() - session.startedAt) / 60000));
    state.minutesByDay[today()] = Math.min(1440, (state.minutesByDay[today()] || 0) + mins);
    if (complete) {
      state.xp += XP.sessionBonus;
      session.gained += XP.sessionBonus;
    }
    session.finished = true;
    session.i = session.queue.length;
    persist();
  }
  if (!complete) render(viewLearn());
}

function viewSummary() {
  const s = session;
  const lv = levelInfo(state.xp);
  const leveled = lv.level > s.beforeLevel;
  const nowOpen = unlocked();
  const newly = nowOpen.filter((id) => !s.beforeOpen.includes(id));
  const total = s.done.length;
  const more = () => startSession({ minutes: 5, stages: s.stages, focus: s.focus, exclude: [] });
  return h('div', { class: 'page' }, h('section', { class: 'card pad summary' },
    h('h1', {}, total ? '🎉 おつかれさま！' : 'また今度！'),
    h('div', { class: 'big-stats' },
      h('div', {}, h('b', {}, `${s.correct}/${total}`), h('span', {}, '正解')),
      h('div', {}, h('b', {}, `+${s.gained}`), h('span', {}, 'XP')),
      h('div', {}, h('b', {}, `${streak(state.days, today())}`), h('span', {}, '日連続'))),
    leveled ? h('div', { class: 'levelup' }, `⬆ レベルアップ！ Lv.${lv.level}「${lv.title}」`) : null,
    newly.map((id) => h('div', { class: 'levelup unlock' }, `🔓 新ステージ解放：${STAGE_BY_ID[id].icon} ${STAGE_BY_ID[id].name}`)),
    total ? bubble('mirai', total >= 10 ? '今日覚えた用語を1つ、AIに「小学生にも分かるように説明して」と頼んで、自分の説明と比べてみましょう。' : '今日の1問を、誰かに説明できたら本物です。明日も5分だけやりましょう。') : bubble('hinata', '開いただけでもえらい！明日また来てね。'),
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn btn-primary', onclick: more }, '🔥 もう5分'),
      h('a', { class: 'btn', href: '#/dojo' }, '🥋 AI道場で実践'),
      h('button', { type: 'button', class: 'btn quiet', onclick: () => { session = null; go('#/'); } }, 'ホームへ'))));
}

// ---- AI道場 ----
let dojoTool = 'all';

function viewDojo() {
  const open = unlocked();
  const current = currentCategories(TASKS, open);
  const chips = h('div', { class: 'row', role: 'group', 'aria-label': 'ツールで絞り込む' });
  const list = h('div', {});
  const card = (t) => {
    const best = state.dojo[t.id];
    return h('a', { class: 'card task', href: `#/dojo/${t.id}` },
      h('div', { class: 'card-tags' }, chip(`${STAGE_BY_ID[t.stage].icon} ${STAGE_BY_ID[t.stage].short}`, `st-${t.stage}`), chip(LEVELS[t.level]), chip(t.tool), best != null ? chip(`最高 ${best}点`, 'new') : null),
      h('h3', {}, t.title),
      h('p', { class: 'sub' }, t.situation));
  };
  const lockedNote = (tasks) => {
    const names = STAGES.filter((s) => tasks.some((t) => t.stage === s.id)).map((s) => `「${s.name}」`);
    return h('p', { class: 'note' }, `🔒 あと${tasks.length}題は、${names.join('')}が開くと挑戦できます`);
  };
  const draw = () => {
    const filtering = dojoTool !== 'all';
    const groups = groupTasks(filterTasks(TASKS, dojoTool), open, state.dojo);
    chips.replaceChildren(...TOOL_FILTERS.map((f) => h('button', {
      type: 'button', class: `btn small ${dojoTool === f.id ? 'btn-primary' : ''}`, 'aria-pressed': String(dojoTool === f.id),
      onclick: () => { dojoTool = f.id; draw(); chips.querySelector('[aria-pressed="true"]').focus(); },
    }, f.label)));
    list.replaceChildren(...groups.map((g) => fold(g.label,
      { count: `挑戦済み ${g.tried}/全 ${g.total}`, ...(filtering ? { open: true, key: null } : { open: current.includes(g.id), key: `dojo/${g.id}` }) },
      g.open.length ? h('div', { class: 'tasks' }, g.open.map(card)) : null,
      g.locked.length ? lockedNote(g.locked) : null)));
    if (!groups.length) list.replaceChildren(h('p', { class: 'note' }, 'このツールのお題は、まだありません。'));
  };
  draw();
  return h('div', { class: 'page' },
    h('section', { class: 'hero slim' }, h('p', { class: 'eyebrow' }, 'AI道場'), h('h1', {}, 'AIに', h('span', {}, '頼む力'), 'をきたえる'),
      bubble('mirai', 'お題に合わせてプロンプトを書くと、「役割・背景・依頼・条件・出力形式・確かめ方」の6要素で採点します。書いたら実際のAIに貼って、答えの違いを体験してください。'),
      h('div', { class: 'row' }, h('a', { class: 'btn', href: '#/drill' }, '🛡️ サイバー訓練'), h('a', { class: 'btn', href: '#/roles' }, '👥 しごと図鑑'))),
    chips, list);
}

function viewDojoTask(id) {
  const t = TASK_BY_ID[id];
  if (!t || !unlocked().includes(t.stage)) return viewDojo();
  const area = h('textarea', { id: 'prompt', rows: '9', maxlength: '4000', placeholder: 'ここにプロンプトを書いてみよう', 'aria-label': 'プロンプト' });
  const result = h('div', { class: 'dojo-result', 'aria-live': 'polite' });
  const sample = h('details', { class: 'sample' }, h('summary', {}, 'お手本を見る（書いてから見るのがおすすめ）'), h('pre', {}, t.sample));
  const copyBtn = h('button', { type: 'button', class: 'btn', onclick: async () => {
    try {
      await navigator.clipboard.writeText(area.value);
      copyBtn.textContent = '✅ コピーしました';
    } catch {
      area.select();
      copyBtn.textContent = '選択しました（Ctrl/Cmd+Cでコピー）';
    }
  } }, '📋 コピーしてAIで試す');
  if (t.before) area.value = t.before;
  const grade = () => {
    const r = scoreTask(t, area.value);
    const rk = rank(r.score);
    const imp = improvement(t, area.value);
    const first = state.dojo[t.id] == null;
    const edited = !t.before || area.value.trim() !== t.before.trim();
    if (edited && (first || r.score > state.dojo[t.id])) {
      if (first) state.xp += XP.dojo;
      state.dojo[t.id] = r.score;
      if (!state.days.includes(today())) state.days.push(today());
      persist();
      updateTopbar();
    }
    result.replaceChildren(
      h('div', { class: 'score' }, h('b', {}, rk.label), h('span', {}, imp ? `${imp.before}点 → ${imp.after}点` : `${r.score}点`)),
      h('p', {}, rk.comment),
      ...(imp ? [...(edited ? [] : [bubble('hinata', '直す前の文章のままだよ。足りないところを書き足してから採点してみよう。')]),
        h('h3', {}, `足せたこと（${imp.delta >= 0 ? '+' : ''}${imp.delta}点）`),
        imp.gained.length ? h('ul', { class: 'elements' }, imp.gained.map((g) => h('li', { class: 'hit' }, `✅ ${g.label}`))) : h('p', { class: 'sub' }, 'まだ足せた要素はありません。')] : []),
      h('ul', { class: 'elements' }, ELEMENTS.map((el) => h('li', { class: r.hits.includes(el.id) ? 'hit' : 'miss' }, `${r.hits.includes(el.id) ? '✅' : '⬜'} ${el.label}`))),
      ...r.missing.slice(0, 2).map((el) => bubble('mirai', `「${el.label}」を足してみましょう。${el.hint}`)),
      r.lengthOk ? null : bubble('hinata', 'もう少しだけ詳しく書いてみよう。40文字くらいあると伝わりやすいよ。'),
      ...(t.checks ? [h('h3', {}, 'このお題の追加チェック'), ...t.checks.map((c) => h('div', { class: 'case' },
        h('strong', {}, r.checks.hits.includes(c.id) ? `✅ ${c.label}（達成）` : `⬜ ${c.label}（未達成）`),
        h('p', { class: 'sub' }, c.hint)))] : []));
  };
  return h('div', { class: 'page' }, h('section', { class: 'card pad' },
    h('a', { class: 'back', href: '#/dojo' }, '← お題一覧'),
    h('div', { class: 'card-tags' }, chip(t.tool)),
    h('h1', {}, t.title),
    bubble('mirai', `状況: ${t.situation}`),
    ...(t.before ? [h('h3', {}, '直す前のプロンプト'), h('pre', { class: 'before' }, t.before), h('p', { class: 'sub' }, '下の入力欄に入っています。足りない所を書き足して、採点してみよう。')] : []),
    area,
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn btn-primary', onclick: grade }, '採点する'), copyBtn),
    result, sample,
    h('p', { class: 'note' }, '⚠ 実際のAIに貼るときは、本物の顧客名・社外秘・パスワードを入れないでください。採点はこの端末の中だけで行い、文章は外部に送信しません。')));
}

// ---- ずかん ----
const foldState = new Map();

/** key が null の間は、開閉を覚えず open のとおりに表示する */
function fold(title, { count, open = false, key = title } = {}, ...children) {
  const el = h('details', { class: 'fold', open: foldState.get(key) ?? open },
    // click は Enter/Space でも発火し、この時点の el.open は切り替え前
    h('summary', { onclick: () => { if (key) foldState.set(key, !el.open); } }, title, h('span', { class: 'count' }, count)),
    ...children);
  return el;
}

function viewZukan(filter = '') {
  const open = unlocked();
  const list = h('div', { class: 'zukan-list' });
  const term = (c) => {
    const st = state.cards[c.id];
    const badge = isMastered(st) ? '🏅' : isLearned(st) ? '✅' : '・';
    return h('li', {}, open.includes(c.stage) ? h('a', { href: `#/zukan/${c.id}` }, `${badge} ${c.title}`) : h('span', { class: 'locked' }, `🔒 ${c.title}`));
  };
  const draw = (q) => {
    const searching = q.trim() !== '';
    const opts = (key, byDefault) => (searching ? { open: true, key: null } : { open: byDefault, key });
    list.replaceChildren(...groupByStageDomain(matchCards(CARDS, q), STAGES).map(({ stage: s, domains }) => {
      const { done, total } = stageTally(CARDS, s.id, (c) => isLearned(state.cards[c.id]));
      return h('section', { class: 'card pad' },
        fold(`${s.icon} ${s.name}`, { count: `覚えた ${done}/全 ${total}`, ...opts(s.id, s.id === open.at(-1)) },
          domains.map((d) => fold(DOMAINS[d.id] ?? d.id, { count: d.cards.length, ...opts(`${s.id}/${d.id}`, false) },
            h('ul', { class: 'terms' }, d.cards.map(term))))));
    }));
  };
  const search = h('input', { type: 'search', placeholder: '用語をさがす（例: DNS、過学習）', 'aria-label': '用語をさがす', value: filter, oninput: (e) => draw(e.target.value) });
  draw(filter);
  return h('div', { class: 'page' },
    h('section', { class: 'hero slim' }, h('p', { class: 'eyebrow' }, '用語ずかん'), h('h1', {}, '1つの用語を', h('span', {}, '3人の目線'), 'で'),
      bubble('kernel', '易しい例え、正確な定義、実務での使い方。3つそろって初めて「分かった」と言えるのじゃ。'), search),
    list);
}

function viewTerm(id) {
  const c = CARD_BY_ID[id];
  if (!c || !unlocked().includes(c.stage)) return viewZukan();
  return h('div', { class: 'page' }, h('section', { class: 'card pad lesson' },
    h('a', { class: 'back', href: '#/zukan' }, '← ずかん'),
    cardHeader(c), h('h1', {}, c.title), codeBlock(c), explainers(c, { open: 'both' }),
    labLinks(c),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn btn-primary', onclick: () => {
      session = { queue: [id], i: 0, minutes: 1, stages: null, focus: null, startedAt: Date.now(), correct: 0, gained: 0, done: [], beforeLevel: levelInfo(state.xp).level, beforeOpen: unlocked() };
      enterCard();
      session.phase = 'quiz';
      go('#/learn');
    } }, 'この用語でクイズ'))));
}

// ---- 体験ラボ ----
function labLinks(c) {
  const open = unlocked();
  const labs = labsForCard(c.id).filter((l) => open.includes(l.stage));
  if (!labs.length) return null;
  return h('div', { class: 'row' }, labs.map((l) => h('a', { class: 'btn', href: `#/lab/${l.id}` },
    `${isLabDone(l, state.labs[l.id]) ? '✅' : '🧪'} ${l.title}`)));
}

function viewLab(id) {
  const lab = Object.hasOwn(LAB_BY_ID, id) ? LAB_BY_ID[id] : null;
  if (!lab || !unlocked().includes(lab.stage)) return viewZukan();
  const complete = h('div', { class: 'levelup', role: 'status' }, '🎉 ラボ完了！');
  complete.hidden = !isLabDone(lab, state.labs[id]);
  const body = h('div', { class: 'lab' });
  lab.mount(body, {
    h, svg, bubble,
    isDone: (stepId) => !!state.labs[id]?.includes(stepId),
    complete: (stepId) => {
      const r = completeLabStep(state.labs[id] || [], lab, stepId);
      if (!r.gained) return 0;
      state.labs[id] = r.done;
      state.xp += r.gained;
      if (!state.days.includes(today())) state.days.push(today());
      persist();
      updateTopbar();
      complete.hidden = !isLabDone(lab, r.done);
      return r.gained;
    },
  });
  return h('div', { class: 'page' }, h('section', { class: 'card pad' },
    h('div', { class: 'row' }, h('a', { class: 'back', href: '#/' }, '← ホーム'), h('a', { class: 'back', href: '#/zukan' }, '← ずかん')),
    h('h1', {}, lab.title), body, complete));
}

// ---- きろく・設定 ----
function viewMe() {
  const prog = stageProgress(CARDS, state.cards);
  const last7 = [...Array(7)].map((_, k) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - k));
    const key = dayKey(d);
    return { key, label: `${d.getMonth() + 1}/${d.getDate()}`, m: state.minutesByDay[key] || 0 };
  });
  const maxM = Math.max(5, ...last7.map((x) => x.m));
  const week = h('div', { class: 'week' }, last7.map((x) => {
    const col = h('div', { class: 'day' });
    const b = h('span', { class: 'col', title: `${x.label} ${x.m}分` });
    b.style.setProperty('--h', `${Math.round((x.m / maxM) * 100)}%`);
    col.append(h('span', { class: 'mins' }, x.m ? `${x.m}` : ''), b, h('span', { class: 'lbl' }, x.label));
    return col;
  }));
  const select = (label, value, options, onchange) => h('label', { class: 'field' }, h('span', {}, label),
    h('select', { onchange: (e) => onchange(e.target.value) }, options.map(([v, t]) => h('option', { value: v, selected: v === value }, t))));
  return h('div', { class: 'page' },
    h('section', { class: 'card pad' }, h('h2', {}, '最近7日の学習（分）'), week),
    h('section', { class: 'card pad' }, h('h2', {}, 'ステージ別'),
      h('ul', { class: 'plain' }, STAGES.map((s) => h('li', {}, `${s.icon} ${s.name}　覚えた ${prog[s.id].learned}/${prog[s.id].total}・定着 ${prog[s.id].mastered}`)))),
    h('section', { class: 'card pad settings' }, h('h2', {}, '設定'),
      select('最初に開く解説', state.voice, [['both', 'ひなた先輩とカーネル博士の両方'], ['easy', 'ひなた先輩（やさしい例え）'], ['mania', 'カーネル博士（専門用語）']], (v) => { state.voice = v; persist(); }),
      select('テーマ', state.theme, THEMES.map((t) => [t, { sunrise: '朝焼け', night: 'ナイト', forest: 'フォレスト', ocean: 'オーシャン' }[t]]), (v) => { state.theme = v; persist(); updateTopbar(); }),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: state.unlockAll, onchange: (e) => { state.unlockAll = e.target.checked; persist(); } }), '経験者モード（全ステージを最初から開く）'),
      h('button', { type: 'button', class: 'btn danger', onclick: (e) => {
        if (e.currentTarget.dataset.armed !== '1') {
          e.currentTarget.dataset.armed = '1';
          e.currentTarget.textContent = 'もう一度押すと消えます';
          return;
        }
        state = emptyState();
        persist();
        go('#/');
      } }, '学習データをリセット')),
    h('p', { class: 'note' }, '学習データはこの端末のブラウザにだけ保存され、外部には送信されません。'));
}

// ---- しごと図鑑 ----
function viewRoles() {
  return h('div', { class: 'page' },
    h('section', { class: 'hero slim' }, h('p', { class: 'eyebrow' }, 'しごと図鑑'), h('h1', {}, 'ITの', h('span', {}, '職種と役職'), 'をキャラで覚える'),
      bubble('hinata', 'サッカーチームにたとえると分かりやすいよ。誰がボールを蹴って、誰が作戦を立てて、誰が監督なのか。タップして見てみてね。')),
    ROLE_GROUPS.map((g) => h('section', { class: 'card pad' }, h('h2', {}, g.name),
      h('div', { class: 'roles' }, ROLES.filter((r) => r.group === g.id).map((r) => h('a', { class: 'role', href: `#/roles/${r.id}` },
        h('span', { class: 'role-icon', 'aria-hidden': 'true' }, r.icon),
        h('b', {}, r.abbr), h('span', { class: 'role-title' }, r.title), h('small', {}, r.name)))))),
    h('section', { class: 'card pad' }, h('h2', {}, '求められる能力の3つの型'),
      h('p', { class: 'sub' }, 'どの職種も、この3つの組み合わせでできています。現場ではテクニカル、上の役職ほどコンセプチュアルの比重が大きくなります（カッツ・モデル）。'),
      h('div', { class: 'abilities' }, ABILITIES.map((a) => h('div', { class: 'ability' },
        h('b', {}, `${a.icon} ${a.name}`), h('p', {}, a.desc))))),
    h('section', { class: 'card pad', id: 'careers' }, h('h2', {}, 'キャリアアップの道すじ'),
      h('p', { class: 'sub' }, '代表的なモデルです。実際は会社や人によって違い、途中で道を乗りかえる人もたくさんいます。'),
      CAREERS.map(careerView)),
    h('section', { class: 'card pad' }, bubble('mirai', '職種の違いはクイズでも出題されます（ITパスポートのステージ）。キャラの台詞と一緒に覚えると忘れにくいですよ。')));
}

function careerView(c, current) {
  return h('div', { class: 'career' },
    h('h3', {}, `${c.icon} ${c.name}`), h('p', { class: 'sub' }, `向いている人: ${c.who}`),
    h('ol', { class: 'career-steps' }, c.steps.map((s) => {
      const r = ROLE_BY_ID[s.role];
      return h('li', { class: s.role === current ? 'here' : '' },
        h('a', { href: `#/roles/${r.id}` }, h('span', { 'aria-hidden': 'true' }, r.icon), h('b', {}, r.abbr), h('span', {}, r.title)),
        h('small', {}, `身につけること: ${s.learn}`));
    })));
}

function viewRole(id) {
  const r = ROLE_BY_ID[id];
  if (!r) return viewRoles();
  const list = (title, items) => h('div', {}, h('h3', {}, title), h('ul', { class: 'plain' }, items.map((x) => h('li', {}, x))));
  return h('div', { class: 'page' }, h('section', { class: 'card pad' },
    h('a', { class: 'back', href: '#/roles' }, '← しごと図鑑'),
    h('div', { class: 'role-head' }, h('span', { class: 'role-icon big', 'aria-hidden': 'true' }, r.icon),
      h('div', {}, h('p', { class: 'eyebrow' }, r.abbr), h('h1', {}, r.title), h('p', { class: 'sub' }, r.name))),
    h('blockquote', { class: 'quote' }, `「${r.line}」`),
    bubble('hinata', r.easy),
    list('おもな仕事', r.does),
    list('求められる能力', r.skills),
    bubble('mirai', r.ai),
    h('div', { class: 'first-step' }, h('h3', {}, '目指すなら、今日からの1歩'), h('p', {}, r.first))),
    h('section', { class: 'card pad' }, h('h2', {}, 'この職種を通るキャリアの道すじ'),
      careersOf(r.id).length
        ? careersOf(r.id).map(({ career }) => careerView(career, r.id))
        : h('p', { class: 'sub' }, '決まった道すじより、ほかの職種で積んだ経験を生かしてなる人が多い役職です。'),
      h('a', { class: 'btn', href: '#/roles' }, 'ほかの職種と道すじを見る')));
}

// ---- サイバー訓練 ----
let drill = null;

function viewDrills() {
  const open = unlocked();
  return h('div', { class: 'page' },
    h('section', { class: 'hero slim' }, h('p', { class: 'eyebrow' }, 'サイバー訓練'), h('h1', {}, '攻撃を知り、', h('span', {}, '初動'), 'をきたえる'),
      bubble('kernel', '敵を知り己を知れば百戦危うからず。攻撃者の手口を体験し、事故が起きたときの正しい一手を選ぶのじゃ。ここは訓練、失敗しても何も壊れん。')),
    h('div', { class: 'tasks' }, SCENARIOS.map((sc) => {
      const isOpen = open.includes(sc.stage);
      const best = state.drills[sc.id];
      return h(isOpen ? 'a' : 'div', { class: `card task ${isOpen ? '' : 'locked'}`, href: isOpen ? `#/drill/${sc.id}` : null },
        h('div', { class: 'card-tags' }, chip(sc.side === 'attacker' ? '🕵️ 攻撃者視点' : '🛡️ 防御側', sc.side === 'attacker' ? 'review' : 'now'), chip(`${stepsOf(sc)}問`), best ? chip(`最高 ${best}`, 'new') : null),
        h('h3', {}, isOpen ? sc.title : `🔒 ${sc.title}`),
        h('p', { class: 'sub' }, isOpen ? sc.intro : `「${STAGE_BY_ID[sc.stage].name}」ステージが開くと挑戦できます`));
    })));
}

function viewDrill(id) {
  const sc = SCENARIO_BY_ID[id];
  if (!sc || !unlocked().includes(sc.stage)) return viewDrills();
  if (!drill || drill.id !== id) drill = { id, node: sc.start, goods: 0, total: 0, last: null };
  const node = sc.nodes[drill.node];
  const parts = [h('a', { class: 'back', href: '#/drill', onclick: () => { drill = null; } }, '← 訓練一覧'), h('h1', {}, sc.title)];
  if (drill.node === sc.start && !drill.last) parts.push(h('p', { class: 'intro' }, sc.intro));
  if (drill.last) {
    parts.push(h('div', { class: `feedback ${drill.last.good ? 'ok' : 'ng'}`, role: 'status' },
      h('strong', {}, drill.last.good ? '⭕ ナイス判断' : '⚠ ここが落とし穴'), h('p', {}, drill.last.feedback)));
  }
  parts.push(bubble(node.who, node.text));
  if (node.end) {
    const rk = drillRank(drill.goods, drill.total);
    if (!drill.saved) {
      const prev = state.drills[id];
      if (!prev || 'SAB'.indexOf(rk.label) < 'SAB'.indexOf(prev)) state.drills[id] = rk.label;
      if (!prev) state.xp += XP.dojo;
      if (!state.days.includes(today())) state.days.push(today());
      drill.saved = true;
      persist();
    }
    parts.push(h('div', { class: 'score' }, h('b', {}, rk.label), h('span', {}, `${drill.goods}/${drill.total} 正しい判断`)), h('p', {}, rk.comment),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { drill = null; render(viewDrill(id)); } }, 'もう一度'),
        h('a', { class: 'btn', href: '#/drill', onclick: () => { drill = null; } }, 'ほかの訓練')));
  } else {
    parts.push(h('div', { class: 'choices' }, node.choices.map((c, i) => h('button', {
      type: 'button', class: 'choice',
      onclick: () => {
        const r = choose(sc, drill.node, i);
        drill.total += 1;
        if (r.good) drill.goods += 1;
        drill.last = r;
        drill.node = r.next;
        render(viewDrill(id));
      },
    }, h('span', { class: 'mark', 'aria-hidden': 'true' }, 'ABCD'[i]), c.label))));
  }
  return h('div', { class: 'page' }, h('section', { class: 'card pad drill' }, ...parts));
}

// ---- ルーター ----
function route() {
  const [, page, arg] = (location.hash || '#/').split('/');
  if (page !== 'learn' && session && session.finished) session = null;
  switch (page) {
    case 'learn': return render(viewLearn());
    case 'dojo': return render(arg ? viewDojoTask(arg) : viewDojo());
    case 'zukan': return render(arg ? viewTerm(arg) : viewZukan());
    case 'me': return render(viewMe());
    case 'lab': return render(viewLab(arg));
    case 'roles': return render(arg ? viewRole(arg) : viewRoles());
    case 'drill': return render(arg ? viewDrill(arg) : viewDrills());
    default: return render(viewHome());
  }
}
window.addEventListener('hashchange', route);
document.getElementById('nav-home').addEventListener('click', () => go('#/'));
route();
