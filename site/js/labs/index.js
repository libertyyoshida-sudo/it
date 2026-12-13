// 体験レッスン（ラボ）の一覧。ラボを足すときは import して LABS に加える。
// 各ラボ: { id, stage, title, cards: 関連カードID, steps: [{ id, title }], mount(el, api) }
import { sample } from './sample.js';
import { binary } from './binary.js';
import { packet } from './packet.js';

export const LABS = [sample, binary, packet];
export const LAB_BY_ID = Object.fromEntries(LABS.map((l) => [l.id, l]));
export const labsForCard = (cardId) => LABS.filter((l) => l.cards.includes(cardId));
