import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scorePrompt, rank, TASKS, ELEMENTS } from '../site/js/dojo.js';
import { STAGE_IDS } from '../site/js/stages.js';

test('空や一言のプロンプトは低い点', () => {
  assert.ok(scorePrompt('').score < 20);
  assert.equal(rank(scorePrompt('メール書いて').score).label, 'C');
});

test('お手本はすべて S ランク（6要素がそろう）', () => {
  for (const t of TASKS) {
    const r = scorePrompt(t.sample);
    assert.equal(r.missing.length, 0, `${t.id}: ${r.missing.map((m) => m.label).join(',')}`);
    assert.equal(rank(r.score).label, 'S', t.id);
  }
});

test('足りない要素を教えてくれる', () => {
  const r = scorePrompt('あなたは営業のプロです。新商品の紹介文を作成してください。');
  const missing = r.missing.map((m) => m.id);
  assert.ok(r.hits.includes('role') && r.hits.includes('task'));
  assert.ok(missing.includes('format'));
});

test('お題のIDは重複せず、ステージが正しい', () => {
  assert.equal(new Set(TASKS.map((t) => t.id)).size, TASKS.length);
  for (const t of TASKS) assert.ok(STAGE_IDS.includes(t.stage), t.id);
  assert.equal(ELEMENTS.length, 6);
});
