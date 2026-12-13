import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LABS, labsForCard } from '../site/js/labs/index.js';
import { completeLabStep, isLabDone, XP } from '../site/js/progress.js';
import { parseState, emptyState } from '../site/js/store.js';
import { CARD_BY_ID } from '../site/js/content/index.js';
import { STAGE_IDS } from '../site/js/stages.js';

const lab = LABS[0];
const [first, second] = lab.steps.map((s) => s.id);

test('ラボの形がそろっていて、関連カードが実在する', () => {
  assert.equal(new Set(LABS.map((l) => l.id)).size, LABS.length);
  for (const l of LABS) {
    assert.match(l.id, /^[a-z0-9-]{1,40}$/);
    assert.ok(STAGE_IDS.includes(l.stage), l.id);
    assert.ok(l.title.length >= 2, l.id);
    assert.equal(typeof l.mount, 'function', l.id);
    assert.ok(l.steps.length >= 1, l.id);
    assert.equal(new Set(l.steps.map((s) => s.id)).size, l.steps.length, l.id);
    for (const c of l.cards) assert.ok(Object.hasOwn(CARD_BY_ID, c), `${l.id}: ${c}`);
  }
});

test('カードから関連ラボを引ける', () => {
  assert.ok(labsForCard(lab.cards[0]).includes(lab));
  assert.deepEqual(labsForCard('no-such'), []);
});

test('ステップのXPは初回だけ入り、全部終えると完了になる', () => {
  const a = completeLabStep([], lab, first);
  assert.deepEqual(a, { done: [first], gained: XP.labStep });
  assert.equal(isLabDone(lab, a.done), false);
  assert.deepEqual(completeLabStep(a.done, lab, first), { done: [first], gained: 0 });
  assert.deepEqual(completeLabStep(a.done, lab, 'no-such'), { done: [first], gained: 0 });
  const all = lab.steps.reduce((done, s) => completeLabStep(done, lab, s.id).done, a.done);
  assert.equal(isLabDone(lab, all), true);
});

test('保存データのラボは、知っているラボとステップだけ残す', () => {
  const s = parseState(JSON.stringify({ version: 1, labs: { [lab.id]: [second, 'x', second], nope: [first] } }));
  assert.deepEqual(s.labs, { [lab.id]: [second] });
  for (const labs of [null, 'x', { [lab.id]: first }, { [lab.id]: [] }]) {
    assert.deepEqual(parseState(JSON.stringify({ version: 1, labs })).labs, emptyState().labs);
  }
});
