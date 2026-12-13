import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keys, judge, scene } from '../site/js/labs/keys.js';

const targets = ['a', 'eve', 'b', 'box'];
const correct = { give: 'a', lock: 'box', send: 'b', open: 'box' };

test('各ステップの正解は1か所で、他の場所には理由がある', () => {
  assert.deepEqual(keys.steps.map((s) => s.id), Object.keys(correct));
  for (const s of keys.steps) {
    for (const t of targets) {
      const r = judge(s.id, t);
      assert.equal(r.ok, t === correct[s.id], `${s.id} ${t}`);
      assert.ok(r.message.length >= 5, `${s.id} ${t}`);
    }
    for (const k of ['task', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
  }
});

test('秘密鍵はいつもBさんの手元にあり、南京錠と箱が順に移る', () => {
  for (const s of keys.steps) assert.match(scene(s.id, false).b, /🔑/);
  assert.match(scene('give', false).b, /🔓/);
  assert.match(scene('give', true).a, /🔓/);
  assert.match(scene('lock', true).box, /閉（Aさん/);
  assert.match(scene('send', true).box, /閉（Bさん/);
  assert.match(scene('open', true).box, /開いた/);
});

test('次のステップの開始状態は、前のステップの完了状態と同じ', () => {
  const ids = keys.steps.map((s) => s.id);
  for (let i = 1; i < ids.length; i++) assert.deepEqual(scene(ids[i], false), scene(ids[i - 1], true));
});
