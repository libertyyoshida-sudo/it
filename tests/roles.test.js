import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROLES, ROLE_GROUPS, ROLE_BY_ID, CAREERS, ABILITIES, careersOf } from '../site/js/roles.js';

test('職種はすべての項目を持ち、idと略称とアイコンが重ならない', () => {
  const groups = new Set(ROLE_GROUPS.map((g) => g.id));
  for (const r of ROLES) {
    for (const k of ['id', 'abbr', 'title', 'name', 'icon', 'easy', 'line', 'ai', 'first']) assert.ok(typeof r[k] === 'string' && r[k].length > 0, `${r.id}.${k}`);
    assert.ok(groups.has(r.group), `${r.id} のグループ`);
    assert.ok(r.does.length >= 2 && r.skills.length >= 3, `${r.id} の仕事と能力`);
  }
  for (const k of ['id', 'abbr', 'icon', 'name']) assert.equal(new Set(ROLES.map((r) => r[k])).size, ROLES.length, k);
  for (const g of ROLE_GROUPS) assert.ok(ROLES.some((r) => r.group === g.id), `${g.id} が空`);
});

test('頼まれた職種が入っている', () => {
  for (const id of ['ceo', 'cfo', 'bse', 'pmo']) assert.ok(ROLE_BY_ID[id], id);
});

test('キャリアの道すじは実在する職種だけをたどり、同じ職種をくり返さない', () => {
  assert.equal(new Set(CAREERS.map((c) => c.id)).size, CAREERS.length);
  for (const c of CAREERS) {
    assert.ok(c.steps.length >= 3, c.id);
    assert.equal(new Set(c.steps.map((s) => s.role)).size, c.steps.length, c.id);
    for (const s of c.steps) { assert.ok(ROLE_BY_ID[s.role], `${c.id}: ${s.role}`); assert.ok(s.learn); }
  }
  // CFO 以外の職種は、どれかの道すじに出てくる
  const used = new Set(CAREERS.flatMap((c) => c.steps.map((s) => s.role)));
  assert.deepEqual(ROLES.filter((r) => !used.has(r.id)).map((r) => r.id), ['cfo']);
  assert.equal(ABILITIES.length, 3);
});

test('careersOf は前後の職種を返す', () => {
  const m = careersOf('pl');
  assert.deepEqual(m.map((x) => [x.career.id, x.prev, x.next]), [['manage', 'se', 'pm'], ['quality', 'qa', 'pmo']]);
  const first = careersOf('helpdesk').find((x) => x.career.id === 'infra');
  assert.equal(first.prev, null);
  assert.equal(careersOf('cfo').length, 0);
  assert.equal(careersOf('nope').length, 0);
});
