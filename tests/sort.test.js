import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sort, bubbleFrames, mergeFrames } from '../site/js/labs/sort.js';

const sorted = (a) => [...a].sort((x, y) => x - y);
const inputs = [[5, 2, 8, 4, 1, 7, 3, 6], [1, 2, 3, 4], [4, 3, 2, 1], [2, 1, 3], [1]];

test('どちらも最後は昇順になり、途中のコマは同じ要素の並べ替え', () => {
  for (const build of [bubbleFrames, mergeFrames]) {
    for (const input of inputs) {
      const frames = build(input);
      assert.deepEqual(frames.at(-1).order, sorted(input));
      for (const f of frames) assert.deepEqual(sorted(f.order), sorted(input));
      frames.forEach((f, i) => assert.equal(f.count, i));
    }
  }
});

test('元の配列は変えない', () => {
  const input = [3, 1, 2];
  bubbleFrames(input);
  mergeFrames(input);
  assert.deepEqual(input, [3, 1, 2]);
});

test('逆順16件の比較回数と、整列済みの早期終了', () => {
  // 解説の「バブルは約4倍、マージは2倍より少し多い」と画面の数値を合わせる
  const counts = ['compare', 'scale'].map((id) => {
    const { data } = sort.steps.find((s) => s.id === id);
    return [data.length, bubbleFrames(data).at(-1).count, mergeFrames(data).at(-1).count];
  });
  assert.deepEqual(counts, [[8, 28, 12], [16, 120, 32]]);
  assert.deepEqual(mergeFrames([1, 3, 2, 4]).at(-1).marks, [2, 3]);
  assert.equal(bubbleFrames([1, 2, 3, 4, 5]).at(-1).count, 4);
});

test('棒は1からの連番で、各ステップに3人の解説がある', () => {
  assert.deepEqual(sort.steps.map((s) => s.id), ['bubble', 'merge', 'compare', 'scale']);
  for (const s of sort.steps) {
    assert.deepEqual(sorted(s.data), s.data.map((_, i) => i + 1), s.id);
    for (const k of ['task', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
  }
});
