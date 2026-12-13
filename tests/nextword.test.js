import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextword, adjust, pick, cleared, percent } from '../site/js/labs/nextword.js';

const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
const base = [0.5, 0.3, 0.2];

test('temperature 1 はそのまま、低いと集中し、高いと平らになる', () => {
  assert.ok(near(adjust(base, 1), base));
  assert.ok(near(adjust(base, 0.5), [25 / 38, 9 / 38, 4 / 38]));
  assert.deepEqual(adjust(base, 0), [1, 0, 0]);
  assert.ok(adjust(base, 2)[0] < base[0] && adjust(base, 2)[2] > base[2]);
  for (const t of [0.1, 0.7, 2]) assert.ok(Math.abs(adjust(base, t).reduce((a, b) => a + b) - 1) < 1e-9);
});

test('乱数の位置で候補を選ぶ', () => {
  assert.deepEqual([0, 0.49, 0.5, 0.79, 0.8, 0.999].map((r) => pick(base, r)), [0, 0, 1, 1, 2, 2]);
  assert.equal(pick([1, 0, 0], 0.999999), 0);
});

test('低い温度は回数、高い温度は種類でクリア', () => {
  assert.equal(cleared({ maxT: 0.2, draws: 10 }, 0.2, [10, 0, 0]), true);
  assert.equal(cleared({ maxT: 0.2, draws: 10 }, 0.3, [10, 0, 0]), false);
  assert.equal(cleared({ maxT: 0.2, draws: 10 }, 0.1, [9, 0, 0]), false);
  assert.equal(cleared({ minT: 1.5, words: 3 }, 1.5, [1, 1, 1]), true);
  assert.equal(cleared({ minT: 1.5, words: 3 }, 1.4, [1, 1, 1]), false);
  assert.equal(cleared({ minT: 1.5, words: 3 }, 2, [5, 5, 0]), false);
});

test('どの候補も合計100%で、問題の答えが成り立つ', () => {
  const sum = (cands) => cands.reduce((a, c) => a + c[1], 0);
  for (const s of nextword.steps) {
    for (const cands of [s.cands, ...(s.choices || []).map((c) => c.cands)].filter(Boolean)) assert.equal(sum(cands), 100, s.id);
    for (const k of ['task', 'why', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
  }
  const [predict, , , context] = nextword.steps;
  assert.equal([...predict.cands].sort((a, b) => b[1] - a[1])[0][0], predict.choices[predict.answer].label);
  const butter = context.choices.map((c) => c.cands.find(([w]) => w === 'バター')[1]);
  assert.equal(butter.indexOf(Math.max(...butter)), context.answer);
  assert.equal(percent(0.005), '1%未満');
  assert.equal(percent(0), '0%');
});
