// 簡易SRS（間隔反復）スケジューラ。純粋関数のみ（DOM・時刻に依存しない）。
// Polyglottery の srs.js と同じ実装（将来 FSRS に置き換えてもインターフェースは維持する）。

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MASTERED_INTERVAL_DAYS = 21; // 復習間隔21日以上で「定着」

/** @typedef {'again'|'hard'|'good'|'easy'} Rating */
/** @typedef {{ due: number, interval: number, ease: number, reps: number, lapses: number }} CardState */

/** @returns {CardState} */
export function newCard(now) {
  return { due: now, interval: 0, ease: 2.5, reps: 0, lapses: 0 };
}

/**
 * 評価に応じて次の状態を返す（入力は変更しない）。
 * @param {CardState} card @param {Rating} rating @param {number} now
 * @returns {CardState}
 */
export function review(card, rating, now) {
  let { interval, ease, reps, lapses } = card;
  switch (rating) {
    case 'again':
      lapses += 1;
      reps = 0;
      ease = Math.max(1.3, ease - 0.2);
      return { due: now + 10 * 60 * 1000, interval: 0, ease, reps, lapses }; // 10分後
    case 'hard':
      ease = Math.max(1.3, ease - 0.15);
      interval = reps === 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
      break;
    case 'good':
      interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(interval * ease);
      break;
    case 'easy':
      ease = ease + 0.15;
      interval = reps === 0 ? 4 : Math.round(Math.max(interval, 1) * ease * 1.3);
      break;
    default:
      throw new Error(`unknown rating: ${rating}`);
  }
  return { due: now + interval * DAY_MS, interval, ease, reps: reps + 1, lapses };
}

/** 期限到来カードのID（期限の古い順）と、未学習カードを上限つきで返す */
export function pickDue(ids, states, now, { newLimit = 5, max = 20 } = {}) {
  const due = ids
    .filter((id) => states[id] && states[id].due <= now)
    .sort((a, b) => states[a].due - states[b].due);
  const fresh = ids.filter((id) => !states[id]).slice(0, newLimit);
  return [...due, ...fresh].slice(0, max);
}

export function isMastered(state) {
  return !!state && state.interval >= MASTERED_INTERVAL_DAYS;
}
