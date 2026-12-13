import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rpa, cardOf, check, toVba, toRpa, outline } from '../site/js/labs/rpa.js';

const sortingSteps = rpa.steps.filter((s) => !s.items);

test('正しい順番だけが正解。カードは過不足なくそろっている', () => {
  assert.deepEqual(rpa.steps.map((s) => s.id), ['order', 'loop', 'error', 'fit']);
  for (const s of sortingSteps) {
    assert.deepEqual([...s.pool].sort(), [...s.answer].sort(), s.id);
    for (const id of s.answer) assert.ok(cardOf(id)?.vba && cardOf(id).rpa, id);
    assert.equal(check(s, s.answer).ok, true, s.id);
    assert.equal(check(s, s.answer.slice(0, -1)).ok, false, s.id);
    assert.equal(check(s, [...s.answer].reverse()).ok, false, s.id);
    assert.equal(check(s, [...s.answer, s.answer[0]]).ok, false, s.id);
  }
});

test('VBA は Sub で囲み、くり返しと条件分岐を字下げする', () => {
  const loop = toVba(rpa.steps[1].answer).split('\n');
  assert.equal(loop[0], 'Sub 毎朝の集計()');
  assert.equal(loop.at(-1), 'End Sub');
  assert.ok(loop.includes('        wb.Close SaveChanges:=False'));
  assert.ok(loop.includes('    Next branch'));
  assert.equal(outline(rpa.steps[2].answer, 'vba')[3], 'End If');
});

test('末尾に追記する手順は、くり返しの前に前回の行を消す', () => {
  const lines = toVba(rpa.steps[1].answer).split('\n');
  const clear = lines.indexOf('    out.Range("A2:B" & out.Rows.Count).ClearContents');
  assert.ok(clear > 0 && clear < lines.findIndex((l) => l.includes('For Each')));
  assert.match(toRpa(rpa.steps[1].answer)[0], /^範囲を消去/);
  for (const s of [rpa.steps[0], rpa.steps[2]]) assert.doesNotMatch(toVba(s.answer), /ClearContents/);
});

test('見極めは両方の答えがあり、3人の解説がある', () => {
  const { items } = rpa.steps.at(-1);
  assert.ok(items.some((i) => i.fit) && items.some((i) => !i.fit));
  for (const s of rpa.steps) for (const k of ['task', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
});
