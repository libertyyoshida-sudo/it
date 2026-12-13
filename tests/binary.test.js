import { test } from 'node:test';
import assert from 'node:assert/strict';
import { binary, toggleBit, toBinary, asciiOf, hexColor, goalMet } from '../site/js/labs/binary.js';

test('スイッチの切り替えと2進数表記', () => {
  assert.equal(toggleBit(0, 4), 4);
  assert.equal(toggleBit(5, 4), 1);
  assert.equal(toBinary(5), '00000101');
  assert.equal(toBinary(255), '11111111');
});

test('ASCIIは文字・空白・制御文字・範囲外を区別する', () => {
  assert.equal(asciiOf(65).char, 'A');
  assert.equal(asciiOf(126).char, '~');
  assert.equal(asciiOf(32).char, ' ');
  for (const v of [0, 31, 127]) assert.match(asciiOf(v).note, /制御文字/);
  assert.match(asciiOf(128).note, /範囲外/);
});

test('RGBは16進のカラーコードになる', () => {
  assert.equal(hexColor([0, 0, 0]), '#000000');
  assert.equal(hexColor([255, 128, 0]), '#FF8000');
});

test('すべてのステップに到達できる目標があり、3人の解説がある', () => {
  const goals = { number: [5, 0, 0], max: [255, 0, 0], ascii: [65, 0, 0], color: [255, 128, 0] };
  assert.deepEqual(binary.steps.map((s) => s.id), Object.keys(goals));
  for (const s of binary.steps) {
    assert.equal(goalMet(s.id, goals[s.id]), true, s.id);
    assert.equal(goalMet(s.id, [0, 0, 0]), false, s.id);
    for (const k of ['task', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
  }
  assert.equal(goalMet('constructor', [5, 0, 0]), false);
});
