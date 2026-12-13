// 端末内保存（localStorage）。ログイン不要の静的版なので、学習データはこの端末から外に出ない。
// 読み込み時に形を検証し、壊れたデータや想定外の値は捨てる（Polyglottery の store.js と同じ方針）。
import { CARD_BY_ID } from './content/index.js';
import { TASK_BY_ID } from './dojo.js';
import { SCENARIO_BY_ID } from './drill.js';
import { SESSION_MINUTES } from './progress.js';
import { LAB_BY_ID } from './labs/index.js';
import { STAGE_IDS } from './stages.js';

export const STORAGE_KEY = 'it-quest:v1';
export const THEMES = ['sunrise', 'night', 'forest', 'ocean'];
export const VOICES = ['both', 'easy', 'mania'];

export function emptyState() {
  return {
    version: 1,
    cards: {}, // カードID → SRSの状態
    days: [], // 学習した日（YYYY-MM-DD）
    xp: 0,
    minutesByDay: {}, // YYYY-MM-DD → 学習した分（目安）
    answers: 0,
    correct: 0,
    goal: 5, // 1回のセッションの分数
    voice: 'both', // 最初に見せる解説（both/easy/mania）
    theme: 'sunrise',
    unlockAll: false, // 経験者向け: 全ステージ解放
    reached: null, // 解放したことのある一番先のステージID
    dojo: {}, // お題ID → 最高点
    drills: {}, // 訓練シナリオID → 最高評価（S/A/B）
    labs: {}, // ラボID → 完了したステップID
  };
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const clampInt = (v, min, max) => (isNum(v) ? Math.min(max, Math.max(min, Math.floor(v))) : min);
const validCard = (c) => c && isNum(c.due) && isNum(c.interval) && isNum(c.ease) && isNum(c.reps) && isNum(c.lapses);

/** 信頼できない入力（保存データ）を検証して正規化する */
export function parseState(raw) {
  const base = emptyState();
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return base;
  }
  if (!data || typeof data !== 'object' || data.version !== 1) return base;
  if (data.cards && typeof data.cards === 'object') {
    for (const [id, c] of Object.entries(data.cards)) if (Object.hasOwn(CARD_BY_ID, id) && validCard(c)) base.cards[id] = { due: c.due, interval: c.interval, ease: c.ease, reps: c.reps, lapses: c.lapses };
  }
  if (Array.isArray(data.days)) base.days = [...new Set(data.days.filter(isDay))].slice(-800);
  base.xp = clampInt(data.xp, 0, 100_000_000);
  if (data.minutesByDay && typeof data.minutesByDay === 'object') {
    for (const [d, v] of Object.entries(data.minutesByDay)) if (isDay(d) && isNum(v)) base.minutesByDay[d] = clampInt(v, 0, 1440);
  }
  base.answers = clampInt(data.answers, 0, 10_000_000);
  base.correct = Math.min(base.answers, clampInt(data.correct, 0, 10_000_000));
  if (SESSION_MINUTES.includes(data.goal)) base.goal = data.goal;
  if (VOICES.includes(data.voice)) base.voice = data.voice;
  if (THEMES.includes(data.theme)) base.theme = data.theme;
  if (typeof data.unlockAll === 'boolean') base.unlockAll = data.unlockAll;
  if (STAGE_IDS.includes(data.reached)) base.reached = data.reached;
  if (data.dojo && typeof data.dojo === 'object') {
    for (const [id, v] of Object.entries(data.dojo)) if (Object.hasOwn(TASK_BY_ID, id) && isNum(v)) base.dojo[id] = clampInt(v, 0, 100);
  }
  if (data.drills && typeof data.drills === 'object') {
    for (const [id, v] of Object.entries(data.drills)) if (Object.hasOwn(SCENARIO_BY_ID, id) && ['S', 'A', 'B'].includes(v)) base.drills[id] = v;
  }
  if (data.labs && typeof data.labs === 'object') {
    for (const [id, v] of Object.entries(data.labs)) {
      if (!Object.hasOwn(LAB_BY_ID, id) || !Array.isArray(v)) continue;
      const done = LAB_BY_ID[id].steps.map((s) => s.id).filter((s) => v.includes(s));
      if (done.length) base.labs[id] = done;
    }
  }
  return base;
}

export function load(storage) {
  try {
    return parseState(storage.getItem(STORAGE_KEY));
  } catch {
    return emptyState();
  }
}

export function save(storage, state) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
