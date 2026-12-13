import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseState, emptyState, save, load } from '../site/js/store.js';
import { CARDS } from '../site/js/content/index.js';

test('壊れたデータや別バージョンは初期状態に戻す', () => {
  assert.deepEqual(parseState('not json'), emptyState());
  assert.deepEqual(parseState(null), emptyState());
  assert.deepEqual(parseState(JSON.stringify({ version: 99, xp: 5 })), emptyState());
});

test('知らないカードID・不正な値は捨てる', () => {
  const id = CARDS[0].id;
  const s = parseState(JSON.stringify({
    version: 1,
    cards: { [id]: { due: 1, interval: 1, ease: 2.5, reps: 1, lapses: 0 }, 'no-such': { due: 1, interval: 1, ease: 2.5, reps: 1, lapses: 0 }, __proto__x: 1 },
    days: ['2026-12-13', 'bad', '2026-12-13'],
    xp: -50, goal: 7, voice: 'evil', theme: 'night', unlockAll: 'yes', answers: 3, correct: 10,
    dojo: { mail: 80, nope: 50 }, drills: { 'cloud-key': 'S', nope: 'S', 'monday-ransom': 'Z' },
  }));
  assert.deepEqual(Object.keys(s.cards), [id]);
  assert.deepEqual(s.days, ['2026-12-13']);
  assert.equal(s.xp, 0);
  assert.equal(s.goal, 5);
  assert.equal(s.voice, 'both');
  assert.equal(s.theme, 'night');
  assert.equal(s.unlockAll, false);
  assert.equal(s.correct, 3);
  assert.deepEqual(s.dojo, { mail: 80 });
  assert.deepEqual(s.drills, { 'cloud-key': 'S' });
});

test('保存して読み込むと同じ内容に戻る', () => {
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const st = { ...emptyState(), xp: 123, goal: 15 };
  assert.ok(save(storage, st));
  assert.deepEqual(load(storage), st);
});

test('到達ステージは、実在するIDだけ読み込む', () => {
  assert.equal(parseState(JSON.stringify({ version: 1, reached: 'cloud' })).reached, 'cloud');
  assert.equal(parseState(JSON.stringify({ version: 1, reached: 'zzz' })).reached, null);
});
