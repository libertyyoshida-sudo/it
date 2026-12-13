import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENARIOS, choose, drillRank, stepsOf } from '../site/js/drill.js';
import { ROLES, ROLE_GROUPS } from '../site/js/roles.js';
import { STAGE_IDS } from '../site/js/stages.js';
import { CHARACTER_BY_ID } from '../site/js/characters.js';

test('訓練シナリオ: 遷移先が存在し、すべての道が終わりにたどり着く', () => {
  assert.equal(new Set(SCENARIOS.map((s) => s.id)).size, SCENARIOS.length);
  for (const sc of SCENARIOS) {
    assert.ok(STAGE_IDS.includes(sc.stage), sc.id);
    assert.ok(sc.nodes[sc.start], `${sc.id} start`);
    for (const [id, node] of Object.entries(sc.nodes)) {
      assert.ok(Object.hasOwn(CHARACTER_BY_ID, node.who), `${sc.id}/${id} who`);
      if (node.end) continue;
      assert.ok(node.choices.length >= 2, `${sc.id}/${id}`);
      assert.equal(node.choices.filter((c) => c.good).length, 1, `${sc.id}/${id} 正解は1つ`);
      for (const c of node.choices) assert.ok(sc.nodes[c.next], `${sc.id}/${id} → ${c.next}`);
    }
    // ループせずに終わる
    const seen = new Set();
    const walk = (id) => {
      if (sc.nodes[id].end) return;
      assert.ok(!seen.has(id), `${sc.id} ループ ${id}`);
      seen.add(id);
      for (const c of sc.nodes[id].choices) walk(c.next);
      seen.delete(id);
    };
    walk(sc.start);
    assert.ok(stepsOf(sc) >= 3, sc.id);
  }
});

test('choose は結果を返し、範囲外は null', () => {
  const sc = SCENARIOS[0];
  const r = choose(sc, sc.start, 0);
  assert.ok(r && typeof r.good === 'boolean' && sc.nodes[r.next]);
  assert.equal(choose(sc, sc.start, 99), null);
  assert.equal(choose(sc, 'nope', 0), null);
});

test('drillRank: 全問正解でS', () => {
  assert.equal(drillRank(3, 3).label, 'S');
  assert.equal(drillRank(2, 3).label, 'A');
  assert.equal(drillRank(0, 3).label, 'B');
});

test('しごと図鑑: 依頼された職種と役職がそろっている', () => {
  const abbrs = ROLES.map((r) => r.abbr);
  for (const a of ['PG', 'SE', 'PL', 'PM', 'FDE', 'CIO', 'CTO', 'CISO', 'CAIO']) assert.ok(abbrs.includes(a), a);
  for (const r of ROLES) {
    assert.ok(ROLE_GROUPS.some((g) => g.id === r.group), r.id);
    for (const k of ['title', 'name', 'easy', 'line', 'ai']) assert.ok(r[k].length > 2, `${r.id}.${k}`);
    assert.ok(r.does.length >= 2 && r.skills.length >= 2, r.id);
  }
});
