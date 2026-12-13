import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phishing, judge } from '../site/js/labs/phishing.js';

const mail = phishing.steps[0];

test('怪しい所を全部見つけると完了。同じ所は2回数えない', () => {
  let found = [];
  for (const p of mail.parts.filter((x) => x.bad)) {
    assert.equal(judge(found, mail, 'greet').done, false);
    found = judge(found, mail, p.id).found;
    assert.equal(judge(found, mail, p.id).found.length, found.length);
  }
  assert.equal(judge(found, mail, 'greet').done, true);
});

test('決め手にならない所や知らないIDは数えない', () => {
  assert.deepEqual(judge([], mail, 'greet').found, []);
  assert.deepEqual(judge([], mail, 'no-such'), { found: [], part: null, done: false });
});

test('各画面に怪しい所と、そうでない所がある', () => {
  assert.deepEqual(phishing.steps.map((s) => s.id), ['mail', 'site', 'sms', 'boss']);
  for (const s of phishing.steps) {
    assert.equal(new Set(s.parts.map((p) => p.id)).size, s.parts.length, s.id);
    assert.ok(s.parts.some((p) => p.bad) && s.parts.some((p) => !p.bad), s.id);
    for (const p of s.parts) assert.ok(p.why.length >= 10, `${s.id}.${p.id}`);
    for (const k of ['task', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
  }
});

test('画面に出るドメインは、例示用の予約ドメインだけ', () => {
  const text = phishing.steps.flatMap((s) => s.parts.map((p) => p.text)).join(' ');
  const hosts = [...text.matchAll(/(?:https?:\/\/|@)([a-z0-9.-]+)/gi)].map((m) => m[1]);
  assert.ok(hosts.length >= 4);
  for (const host of hosts) assert.match(host, /(\.example|\.example\.(com|net|org))$/);
});
