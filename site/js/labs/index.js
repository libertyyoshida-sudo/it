// 体験レッスン（ラボ）の一覧。ラボを足すときは import して LABS に加える。
// 各ラボ: { id, stage, title, cards: 関連カードID, steps: [{ id, title }], mount(el, api) }
import { sample } from './sample.js';

export const LABS = [sample];
export const LAB_BY_ID = Object.fromEntries(LABS.map((l) => [l.id, l]));
export const labsForCard = (cardId) => LABS.filter((l) => l.cards.includes(cardId));
