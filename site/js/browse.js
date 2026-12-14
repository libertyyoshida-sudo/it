// 用語ずかんの絞り込み・並べかえ・数え上げ（DOM に依存しない純粋関数）
import { DOMAINS } from './stages.js';

export function matchCards(cards, query) {
  const words = query.trim().toLowerCase();
  if (!words) return cards;
  return cards.filter((c) => `${c.title}${c.easy}${c.mania}`.toLowerCase().includes(words));
}

/** ステージ順 → 分野順にまとめる。カードのない枝は含めない */
export function groupByStageDomain(cards, stages, domains = DOMAINS) {
  return stages.map((stage) => {
    const own = cards.filter((c) => c.stage === stage.id);
    const ids = new Set([...Object.keys(domains), ...own.map((c) => c.domain)]);
    const groups = [...ids].map((id) => ({ id, cards: own.filter((c) => c.domain === id) }));
    return { stage, cards: own, domains: groups.filter((g) => g.cards.length) };
  }).filter((g) => g.cards.length);
}

export function stageTally(cards, stageId, isDone) {
  const own = cards.filter((c) => c.stage === stageId);
  return { done: own.filter(isDone).length, total: own.length };
}
