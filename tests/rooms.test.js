import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rooms, judge, reach } from '../site/js/labs/rooms.js';

/** ステップで選べる組み合わせのうち、ねらいどおりになるもの */
function solutions(step) {
  const all = step.controls.reduce((list, c) => list.flatMap((s) => c.options.map(([v]) => ({ ...s, [c.key]: v }))), [step.state]);
  return all.filter((s) => judge(step, s).every((r) => r.ok === r.want)).map((s) => step.controls.map((c) => s[c.key]));
}

test('各ステップの正解は1通りだけで、最初の状態は未クリア', () => {
  const want = {
    place: [['public', 'private']],
    door: [[true, false, 'web']],
    exit: [['private', true]],
    serverless: [[true, true]],
    bucket: [[true, true]],
  };
  for (const s of rooms.steps) {
    assert.deepEqual(solutions(s), want[s.id], s.id);
    assert.ok(judge(s, s.state).some((r) => r.ok !== r.want), s.id);
  }
});

test('VPCに接続した Lambda は、エンドポイントが無いと S3 に届かない', () => {
  assert.equal(reach('lambda>s3', { lambdaVpc: false }).ok, true);
  assert.equal(reach('lambda>s3', { lambdaVpc: true, endpoint: false }).ok, false);
  assert.equal(reach('lambda>db', { lambdaVpc: false }).ok, false);
});

test('3人の解説がある', () => {
  for (const s of rooms.steps) for (const k of ['task', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
});
