import { test } from 'node:test';
import assert from 'node:assert/strict';
import { iam, evaluate, REASONS } from '../site/js/labs/iam.js';

const allow = (action, resource = '*') => ({ effect: 'Allow', action, resource });
const deny = (action, resource = '*') => ({ effect: 'Deny', action, resource });
const get = { action: 's3:GetObject', resource: 'a/b.txt' };

test('明示的な拒否は、書く順に関係なく勝つ', () => {
  for (const policy of [[allow('*'), deny('s3:*')], [deny('s3:*'), allow('*')]]) {
    assert.deepEqual(evaluate({ policy }, get), { allow: false, reason: 'explicit' });
  }
  assert.equal(evaluate({ policy: [allow('*')], scp: [allow('*'), deny('s3:GetObject')] }, get).reason, 'explicit');
});

test('許可がなければ暗黙の拒否。SCPは上限で、付与はしない', () => {
  assert.equal(evaluate({ policy: [] }, get).reason, 'implicit');
  assert.equal(evaluate({ policy: [allow('*')], scp: [allow('ec2:*')] }, get).reason, 'scp');
  assert.equal(evaluate({ policy: [], scp: [allow('*')] }, get).reason, 'implicit');
  assert.equal(evaluate({ policy: [allow('s3:Get*', 'a/*')], scp: [allow('*')] }, get).allow, true);
});

test('ワイルドカードは全体一致で、記号はそのまま比べる', () => {
  assert.equal(evaluate({ policy: [allow('s3:Get', 'a/*')] }, get).allow, false);
  assert.equal(evaluate({ policy: [allow('s3:*', 'a/b?txt')] }, get).allow, false);
  assert.equal(evaluate({ policy: [allow('s3:*', 'a/b.txt')] }, get).allow, true);
});

test('問題は6問で、許可と拒否の両方と全部の理由が出る', () => {
  assert.equal(iam.steps.length, 6);
  const verdicts = iam.steps.map((s) => evaluate(s, s.request));
  assert.deepEqual(new Set(verdicts.map((v) => v.reason)), new Set(Object.keys(REASONS)));
  assert.deepEqual(verdicts.map((v) => v.allow), [true, false, false, true, false, false]);
  for (const s of iam.steps) for (const k of ['title', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 3, `${s.id}.${k}`);
});
