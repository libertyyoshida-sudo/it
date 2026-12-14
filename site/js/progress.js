// 進み具合・レベル・連続日数・今日のメニュー。純粋関数のみ（DOMと時刻に依存しない。now や日付は引数で渡す）。
import { STAGES, STAGE_BY_ID, STAGE_IDS, MAIN_IDS, START_STAGE, UNLOCK_RATIO } from './stages.js';
import { isMastered } from './srs.js';

export const XP = { correct: 10, wrong: 3, lesson: 2, dojo: 15, sessionBonus: 20, labStep: 5 };
/** 1問あたりの目安（分）。5分 → 5問 */
export const MINUTES_PER_CARD = 1;
export const SESSION_MINUTES = [5, 15, 30, 60, 120];

/** YYYY-MM-DD（端末のローカル日付） */
export function dayKey(date) {
  const p = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

function prevDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d) - 86400000);
  return t.toISOString().slice(0, 10);
}

/** 連続日数。今日まだやっていなくても昨日までの連続は保つ */
export function streak(days, today) {
  const set = new Set(days);
  let cur = set.has(today) ? today : prevDay(today);
  let n = 0;
  while (set.has(cur)) {
    n += 1;
    cur = prevDay(cur);
  }
  return n;
}

const TITLES = [
  [1, 'IT見習い'],
  [3, 'クリック職人'],
  [5, 'ショートカット使い'],
  [8, 'ITパスポーター'],
  [12, 'コードリーダー'],
  [16, 'エンジニアの卵'],
  [20, 'プロンプト術士'],
  [25, 'AIパイロット'],
  [30, 'データサイエンティスト見習い'],
  [36, 'ディープラーナー'],
  [45, 'AIアーキテクト'],
];

/** レベルは経験値の平方根で伸びる（序盤は早く、後半はじっくり） */
export function levelInfo(xp) {
  const level = Math.floor(Math.sqrt(Math.max(0, xp) / 40)) + 1;
  const base = 40 * (level - 1) ** 2;
  const next = 40 * level ** 2;
  const title = TITLES.filter(([lv]) => level >= lv).pop()[1];
  return { level, title, into: xp - base, need: next - base };
}

/** カードを1回以上正解したか */
export const isLearned = (st) => !!st && st.reps >= 1;

/** ステージごとの進捗 { total, learned, mastered, ratio } */
export function stageProgress(cards, states) {
  const out = Object.fromEntries(STAGE_IDS.map((id) => [id, { total: 0, learned: 0, mastered: 0, ratio: 0 }]));
  for (const c of cards) {
    const p = out[c.stage];
    if (!p) continue;
    p.total += 1;
    if (isLearned(states[c.id])) p.learned += 1;
    if (isMastered(states[c.id])) p.mastered += 1;
  }
  for (const p of Object.values(out)) p.ratio = p.total ? p.learned / p.total : 0;
  return out;
}

/**
 * 開いているステージのID。前のステージを UNLOCK_RATIO 以上こなすと次が開く。
 * 教材が増えても閉じないように、学んだカードのあるステージと keep のステージまでは開いたままにする。
 * 寄り道コース（after を持つ）は、after のステージが開くと開き、本編の解放には影響しない。
 */
export function unlockedStages(cards, states, { all = false, keep = [] } = {}) {
  if (all) return [...STAGE_IDS];
  const prog = stageProgress(cards, states);
  const studied = cards.filter((c) => states[c.id]).map((c) => c.stage);
  // 先に維持するステージを決め、そこから先を順に開く
  const held = [...studied, ...keep];
  let top = Math.max(MAIN_IDS.indexOf(START_STAGE), ...held.map((id) => MAIN_IDS.indexOf(id)));
  while (top + 1 < MAIN_IDS.length && prog[MAIN_IDS[top]].ratio >= UNLOCK_RATIO) top++;
  const main = MAIN_IDS.slice(0, top + 1);
  return STAGES.filter((s) => (s.after ? main.includes(s.after) || held.includes(s.id) : main.includes(s.id))).map((s) => s.id);
}

/** 今いるステージ（開いている本編の一番先。寄り道コースだけを選んだときは、そのコース） */
export const currentStage = (unlocked) => unlocked.findLast((id) => !STAGE_BY_ID[id].after) ?? unlocked[unlocked.length - 1];

/** 経験者モードの中心ステージ: 5枚以上学んだ一番先（1枚の寄り道では移らない）。60%こなしていれば次へ */
function studyStage(cards, states, unlocked) {
  const open = MAIN_IDS.filter((id) => unlocked.includes(id));
  let i = open.findLastIndex((id) => cards.filter((c) => c.stage === id && states[c.id]).length >= 5);
  if (i < 0) return open.includes(START_STAGE) ? START_STAGE : open[0];
  if (i + 1 < open.length && stageProgress(cards, states)[open[i]].ratio >= UNLOCK_RATIO) i++;
  return open[i];
}

/**
 * 今日のメニュー: 復習（期限が来たもの）を優先し、残りを新しいカードで埋める。
 * 新しいカードは中心ステージ（開いている一番先。経験者モードは studyStage）から出し、
 * 前のステージの未学習分も混ぜる（新しい枠が2枚以上なら1枚、多ければ4枚に1枚）。
 * 寄り道コースの新しいカードは、そのコースだけを選んだときに出す（復習はいつでも出す）。
 * @returns {string[]} カードID
 */
export function planSession(cards, states, now, { minutes = 5, unlocked, focus = null, exclude = [], expert = false } = {}) {
  const count = Math.max(1, Math.round(minutes / MINUTES_PER_CARD));
  const skip = new Set(exclude);
  const open = new Set(unlocked);
  const pool = cards.filter((c) => open.has(c.stage) && !skip.has(c.id) && (!focus || c.domain === focus));
  const due = pool
    .filter((c) => states[c.id] && states[c.id].due <= now)
    .sort((a, b) => states[a.id].due - states[b.id].due)
    .map((c) => c.id);
  const reviewSlots = Math.min(due.length, Math.ceil(count * 0.6));
  const at = STAGE_IDS.indexOf(expert ? studyStage(cards, states, unlocked) : currentStage(unlocked));
  const sideOnly = unlocked.every((id) => STAGE_BY_ID[id].after);
  const fresh = pool
    .filter((c) => !states[c.id] && (sideOnly || !STAGE_BY_ID[c.stage].after))
    .sort((a, b) => STAGE_IDS.indexOf(a.stage) - STAGE_IDS.indexOf(b.stage));
  const main = fresh.filter((c) => STAGE_IDS.indexOf(c.stage) === at);
  // 本編の復習分を先にし、基礎の寄り道は後ろに回す
  const side = (c) => STAGE_IDS.indexOf(c.stage) < STAGE_IDS.indexOf(START_STAGE);
  const earlier = fresh.filter((c) => STAGE_IDS.indexOf(c.stage) < at).sort((a, b) => side(a) - side(b));
  const later = fresh.filter((c) => STAGE_IDS.indexOf(c.stage) > at);
  const slots = count - reviewSlots;
  const older = slots < 2 ? 0 : Math.min(earlier.length, Math.max(1, Math.floor(slots / 4)));
  const added = [...main.slice(0, slots - older), ...earlier.slice(0, older), ...main.slice(slots - older), ...earlier.slice(older), ...later]
    .slice(0, slots)
    .map((c) => c.id);
  const picked = [...due.slice(0, reviewSlots), ...added];
  // 新しいカードが尽きたら、残りの復習で埋める
  for (const id of due.slice(reviewSlots)) if (picked.length < count) picked.push(id);
  return picked;
}

/** ラボのステップを完了にする。XPは初回だけ */
export function completeLabStep(done, lab, stepId) {
  if (done.includes(stepId) || !lab.steps.some((s) => s.id === stepId)) return { done, gained: 0 };
  return { done: [...done, stepId], gained: XP.labStep };
}

export const isLabDone = (lab, done = []) => lab.steps.every((s) => done.includes(s.id));

/** ホームのラボ一覧: ステージ順に並べ、開いているかと終えたステップ数を付ける */
export function labList(labs, done, unlocked) {
  return labs
    .map((lab) => ({
      lab,
      open: unlocked.includes(lab.stage),
      cleared: lab.steps.filter((s) => done[lab.id]?.includes(s.id)).length,
    }))
    .sort((a, b) => STAGE_IDS.indexOf(a.lab.stage) - STAGE_IDS.indexOf(b.lab.stage));
}

/** labList の結果（ステージ順）をステージごとにまとめ、全ステップを終えたラボ数を付ける */
export function groupLabsByStage(list) {
  const groups = [];
  for (const item of list) {
    let group = groups.at(-1);
    if (group?.stage !== item.lab.stage) groups.push(group = { stage: item.lab.stage, open: item.open, done: 0, total: 0, labs: [] });
    group.labs.push(item);
    group.total++;
    if (item.cleared === item.lab.steps.length) group.done++;
  }
  return groups;
}

/** 回答結果を SRS の評価に変換 */
export function ratingOf({ correct, easy = false }) {
  if (!correct) return 'again';
  return easy ? 'easy' : 'good';
}

/** 苦手分野: 間違い（lapses）が多い分野の上位 */
export function weakDomains(cards, states, limit = 3) {
  const score = {};
  for (const c of cards) {
    const st = states[c.id];
    if (st && st.lapses > 0) score[c.domain] = (score[c.domain] || 0) + st.lapses;
  }
  return Object.entries(score).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([d]) => d);
}

/** 選択肢を決まった乱数で並べ替え、正解の新しい位置も返す */
export function shuffleChoices(choices, answer, rng) {
  const idx = choices.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return { choices: idx.map((i) => choices[i]), answer: idx.indexOf(answer) };
}
