import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { reorder, linesOf, judge, moveItem, clampIndent, scramble, MAX_INDENT } from '../site/js/labs/reorder.js';

const byId = Object.fromEntries(reorder.steps.map((s) => [s.id, s]));
const seeded = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

test('10問あり、各問に解説があり、字下げは選べる範囲の整数', () => {
  assert.equal(reorder.steps.length, 10);
  for (const s of reorder.steps) {
    assert.ok(['python', 'js'].includes(s.lang), s.id);
    for (const k of ['task', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
    for (const l of linesOf(s)) {
      assert.ok(l.text && Number.isInteger(l.indent) && l.indent <= MAX_INDENT, `${s.id}: ${l.text}`);
    }
  }
});

test('正解は全行ok、順番違いと字下げ違いを区別する', () => {
  for (const s of reorder.steps) assert.equal(judge(s, linesOf(s)).ok, true, s.id);
  const lines = linesOf(byId.sum);
  const swapped = judge(byId.sum, moveItem(lines, 1, 2));
  assert.deepEqual(swapped, { ok: false, marks: ['ok', 'order', 'order', 'ok', 'ok'] });
  const shifted = lines.map((l, i) => (i === 4 ? { ...l, indent: 2 } : l));
  assert.deepEqual(judge(byId.sum, shifted).marks, ['ok', 'ok', 'ok', 'ok', 'indent']);
  assert.equal(judge(byId.sum, lines.slice(0, -1)).ok, false);
  assert.equal(judge(byId.sum, []).ok, false);
});

test('同じ文の行は入れ替えても正解', () => {
  const lines = linesOf(byId.max).map((l) => ({ ...l }));
  const closing = lines.flatMap((l, i) => (l.text === '}' ? [i] : []));
  assert.ok(closing.length >= 2);
  const [a, b] = closing;
  [lines[a].text, lines[b].text] = [lines[b].text, lines[a].text];
  assert.equal(judge(byId.max, lines).ok, true);
});

test('混ぜると同じ行がそろい、字下げは0で、正解の順にはならない', () => {
  for (const s of reorder.steps) {
    const answer = linesOf(s).map((l) => l.text);
    for (const rng of [seeded(1), seeded(99), () => 0.999999]) {
      const mixed = scramble(s, rng);
      assert.ok(mixed.every((l) => l.indent === 0));
      assert.deepEqual(mixed.map((l) => l.text).sort(), [...answer].sort());
      assert.notDeepEqual(mixed.map((l) => l.text), answer, s.id);
    }
  }
});

test('移動と字下げは範囲からはみ出さない', () => {
  const list = [1, 2, 3];
  assert.deepEqual(moveItem(list, 0, 2), [2, 3, 1]);
  assert.equal(moveItem(list, 0, -1), list);
  assert.equal(moveItem(list, 2, 3), list);
  assert.deepEqual(list, [1, 2, 3]);
  assert.equal(clampIndent(-1), 0);
  assert.equal(clampIndent(MAX_INDENT + 1), MAX_INDENT);
});

test('JavaScriptの正解コードは、お題どおりに動く', () => {
  const run = (id, expr) => JSON.parse(runInNewContext(`${byId[id].code}\nJSON.stringify(${expr})`));
  assert.equal(run('max', 'max([-5, -2, -9])'), -2);
  assert.equal(run('reverse', 'reverse("abc")'), 'cba');
  assert.deepEqual(run('linear', '[indexOf([4, 7, 9], 9), indexOf([4], 1)]'), [2, -1]);
  assert.deepEqual(run('count', '[...countWords(["a", "b", "a"])]'), [['a', 2], ['b', 1]]);
  assert.deepEqual(run('bubble', '((x) => [bubbleSort(x), x])([5, 2, 8, 1])'), [[1, 2, 5, 8], [5, 2, 8, 1]]);
});
