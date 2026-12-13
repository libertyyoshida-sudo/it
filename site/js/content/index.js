// 全カードをまとめる。ステージの順番は stages.js と同じ。
import ip from './ip.js';
import fe from './fe.js';
import genai from './genai.js';
import g from './g.js';
import e from './e.js';

const withStage = (stage, list) => list.map((c) => ({ ...c, stage }));

export const CARDS = [
  ...withStage('ip', ip),
  ...withStage('fe', fe),
  ...withStage('genai', genai),
  ...withStage('g', g),
  ...withStage('e', e),
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
