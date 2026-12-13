import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webmap, SERVICES, checkOrder } from '../site/js/labs/webmap.js';

test('5つのサービスに役割と AWS・Google Cloud の近いものがある', () => {
  assert.deepEqual(Object.keys(SERVICES), ['github', 'cloudflare', 'render', 'neon', 'supabase']);
  for (const s of Object.values(SERVICES)) for (const k of ['name', 'role', 'aws', 'gcp']) assert.ok(s[k], `${s.name}.${k}`);
});

test('正しい順番だけがつながる', () => {
  for (const s of webmap.steps.filter((x) => x.items)) {
    assert.deepEqual(Object.keys(s.items).sort(), [...s.answer].sort(), s.id);
    assert.equal(checkOrder(s.answer, s.answer).ok, true);
    assert.equal(checkOrder(s.answer, s.answer.slice(0, -1)).message, 'まだ先があります。');
    assert.equal(checkOrder(s.answer, [...s.answer].reverse()).ok, false);
    assert.notDeepEqual(Object.keys(s.items), s.answer);
  }
});

test('問題の正解は選択肢の中にあり、3人の解説がある', () => {
  for (const s of webmap.steps) {
    for (const q of s.questions || []) assert.ok(q.choices[q.answer] && q.why, q.text);
    for (const k of ['task', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
  }
});
