import { test } from 'node:test';
import assert from 'node:assert/strict';
import { devday, CHAT, TERMS, ALL_TERMS, splitTerms, PIPELINE, PIPELINE_ANSWER, boundLines, VUE_CODE } from '../site/js/labs/devday.js';
import { checkOrder } from '../site/js/labs/webmap.js';
import { CARDS } from '../site/js/content/index.js';

test('チャットの用語は全部、正式名・意味・ひとことがそろっている', () => {
  assert.ok(ALL_TERMS.length >= 15);
  for (const t of ALL_TERMS) for (const k of ['full', 'ja', 'tip']) assert.ok(TERMS[t]?.[k], `${t}.${k}`);
  assert.deepEqual(splitTerms('a[LGTM]b'), [{ text: 'a' }, { term: 'LGTM' }, { text: 'b' }]);
  assert.ok(CHAT.every((m) => /\[/.test(m.text)));
});

test('CI/CD の流れは、全部を正しい順で並べると正解', () => {
  assert.deepEqual([...PIPELINE_ANSWER].sort(), Object.keys(PIPELINE).sort());
  assert.equal(checkOrder(PIPELINE_ANSWER, PIPELINE_ANSWER).ok, true);
  assert.equal(checkOrder(PIPELINE_ANSWER, ['push', 'test']).ok, false);
});

test('Vue の模型: データごとに、画面に結びついた行が光る', () => {
  assert.deepEqual(boundLines('count').map((i) => VUE_CODE[i].trim()), ['<button @click="count++">+1</button>', '<p>押した回数: {{ count }}</p>']);
  assert.deepEqual(boundLines('name').map((i) => VUE_CODE[i].trim()), ['<input v-model="name" placeholder="名前">', '<p>こんにちは、{{ name }}さん</p>']);
});

test('問題の正解は選択肢の中にあり、参照する教材カードがある', () => {
  for (const s of devday.steps.filter((x) => x.questions)) {
    for (const q of s.questions) assert.ok(q.answer >= 0 && q.answer < q.choices.length && q.why, q.text);
  }
  const ids = new Set(CARDS.map((c) => c.id));
  for (const id of devday.cards) assert.ok(ids.has(id), id);
  const text = CARDS.map((c) => `${c.title}${c.mania}`).join('');
  for (const w of ['Vue', 'React', 'Angular', 'Jenkins', 'CI/CD', 'Docker', 'Kubernetes', 'Terraform', 'Vite', 'ESLint', 'Playwright', 'GraphQL', 'Nginx', 'Redis', 'LGTM', 'UAT', 'PoC', 'SRE', 'GPL']) {
    assert.ok(text.includes(w), w);
  }
});
