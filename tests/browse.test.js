import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchCards, groupByStageDomain, stageTally } from '../site/js/browse.js';

const stages = [{ id: 'ip' }, { id: 'sg' }];
const domains = { network: 'ネットワーク', security: 'セキュリティ' };
const card = (id, stage, domain, title = id) => ({ id, stage, domain, title, easy: '', mania: '' });
const shape = (groups) => groups.map((g) => [g.stage.id, g.domains.map((d) => [d.id, d.cards.map((c) => c.id)])]);

test('空なら枝はない', () => {
  assert.deepEqual(groupByStageDomain([], stages, domains), []);
  assert.deepEqual(stageTally([], 'ip', () => true), { done: 0, total: 0 });
});

test('1枚ならステージ1つ・分野1つ', () => {
  const got = groupByStageDomain([card('a', 'sg', 'security')], stages, domains);
  assert.deepEqual(shape(got), [['sg', [['security', ['a']]]]]);
});

test('複数分野はステージ順・分野順に並ぶ', () => {
  const cards = [card('c', 'sg', 'security'), card('b', 'ip', 'security'), card('a', 'ip', 'network'), card('d', 'ip', 'security')];
  assert.deepEqual(shape(groupByStageDomain(cards, stages, domains)), [
    ['ip', [['network', ['a']], ['security', ['b', 'd']]]],
    ['sg', [['security', ['c']]]],
  ]);
});

test('一覧にない分野のカードも落とさない', () => {
  const got = groupByStageDomain([card('a', 'ip', 'other')], stages, domains);
  assert.deepEqual(shape(got), [['ip', [['other', ['a']]]]]);
});

test('検索は大文字小文字と前後の空白を無視し、ヒットなしは空になる', () => {
  const cards = [card('a', 'ip', 'network', 'DNS')];
  assert.equal(matchCards(cards, '  dns ').length, 1);
  assert.equal(matchCards(cards, '').length, 1);
  assert.deepEqual(matchCards(cards, '過学習'), []);
  assert.deepEqual(groupByStageDomain(matchCards(cards, '過学習'), stages, domains), []);
});

test('ステージごとの達成数を数える', () => {
  const cards = [card('a', 'ip', 'network'), card('b', 'ip', 'security'), card('c', 'sg', 'security')];
  assert.deepEqual(stageTally(cards, 'ip', (c) => c.id === 'a'), { done: 1, total: 2 });
});
