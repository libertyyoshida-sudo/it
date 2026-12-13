import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS } from '../site/js/content/index.js';
import { STAGE_IDS, DOMAINS } from '../site/js/stages.js';

test('カードIDは重複せず、形式がそろっている', () => {
  const ids = CARDS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z0-9-]{1,40}$/);
});

test('すべてのカードに3人分の解説・問題・解説がある', () => {
  for (const c of CARDS) {
    for (const k of ['title', 'easy', 'mania', 'practice', 'q', 'why']) {
      assert.ok(typeof c[k] === 'string' && c[k].length >= (k === 'title' ? 2 : 5), `${c.id}.${k}`);
    }
    assert.ok(STAGE_IDS.includes(c.stage), `${c.id} stage`);
    assert.ok(Object.hasOwn(DOMAINS, c.domain), `${c.id} domain ${c.domain}`);
  }
});

test('選択肢は4つで重複がなく、正解の位置が正しい', () => {
  for (const c of CARDS) {
    assert.equal(c.choices.length, 4, c.id);
    assert.equal(new Set(c.choices).size, 4, c.id);
    assert.ok(Number.isInteger(c.a) && c.a >= 0 && c.a < 4, c.id);
  }
});

test('各ステージに少なくとも5枚ある', () => {
  for (const s of STAGE_IDS) assert.ok(CARDS.filter((c) => c.stage === s).length >= 5, s);
});

test('必須の分野（プログラミング・アルゴリズム・DB・ネットワーク・セキュリティ・ハードウェア・AIツール）をカバー', () => {
  for (const d of ['program', 'algo', 'db', 'network', 'security', 'hardware', 'aitools']) {
    assert.ok(CARDS.some((c) => c.domain === d), d);
  }
});

test('コード付きカードは文字列で、プログラミング練習が含まれる', () => {
  const coded = CARDS.filter((c) => c.code != null);
  assert.ok(coded.length >= 5);
  for (const c of coded) assert.ok(typeof c.code === 'string' && c.code.includes('\n'), c.id);
});

test('実務の分野（クラウド・実務ツール・プロジェクト管理）をカバー', () => {
  for (const d of ['cloud', 'tools', 'pm']) assert.ok(CARDS.filter((c) => c.domain === d).length >= 3, d);
  for (const word of ['ルートユーザー', 'EC2', 'S3', 'Lambda', 'Cloud Storage', 'スプリント', 'MFA', 'マルウェア', '物理的セキュリティ']) {
    assert.ok(CARDS.some((c) => `${c.title}${c.mania}${c.easy}`.includes(word)), word);
  }
});
