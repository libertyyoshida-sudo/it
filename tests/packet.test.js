import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packet, hostOf, exampleIp } from '../site/js/labs/packet.js';

test('URLからホスト名を取り出す', () => {
  assert.equal(hostOf('https://www.example.com/a?b=1#c'), 'www.example.com');
  assert.equal(hostOf('  EXAMPLE.co.jp:8080/x '), 'example.co.jp');
});

test('「@」より前は行き先ではない', () => {
  assert.equal(hostOf('https://www.example.com@evil.example.net/login'), 'evil.example.net');
});

test('ブラウザと同じく「\\」は区切りとして扱う', () => {
  assert.equal(hostOf('https://evil.example.net\\@www.example.com/login'), 'evil.example.net');
  assert.equal(hostOf('evil.example.net\\@www.example.com'), 'evil.example.net');
});

test('ドメイン名の形でない入力は受け付けない', () => {
  for (const bad of ['', 'ftp://example.com/', 'localhost', 'https://', 'a b.com', 'javascript:alert(1)', '-a.example.com', '192.168.0.1', `${'a'.repeat(64)}.com`]) {
    assert.equal(hostOf(bad), null, bad);
  }
});

test('架空のIPは例示用の範囲で、同じ名前なら同じ値', () => {
  for (const host of ['www.example.com', 'a.jp', 'x'.repeat(60) + '.com']) {
    const m = exampleIp(host).match(/^203\.0\.113\.(\d+)$/);
    assert.ok(m && Number(m[1]) >= 1 && Number(m[1]) <= 254, host);
    assert.equal(exampleIp(host), exampleIp(host));
  }
});

test('4ステップに3人の解説と結果の文がある', () => {
  assert.deepEqual(packet.steps.map((s) => s.id), ['url', 'dns', 'request', 'response']);
  for (const s of packet.steps) {
    for (const k of ['action', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
    assert.ok(s.result('example.com', '203.0.113.1').length >= 5, s.id);
  }
});
