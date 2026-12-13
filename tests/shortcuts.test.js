import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shortcuts, comboOf, labelOf, isCorrect } from '../site/js/labs/shortcuts.js';

const [clipboard, undo, , switching] = shortcuts.steps;

test('キー入力は決まった順の文字列になる', () => {
  assert.equal(comboOf({ key: 'C', ctrlKey: true }), 'ctrl+c');
  assert.equal(comboOf({ key: 'Z', metaKey: true, shiftKey: true }), 'meta+shift+z');
  assert.equal(comboOf({ key: 'Tab', altKey: true }), 'alt+tab');
});

test('正解は Windows と Mac で切り替わる', () => {
  assert.equal(isCorrect(clipboard.tasks[0], 'win', 'ctrl+c'), true);
  assert.equal(isCorrect(clipboard.tasks[0], 'mac', 'ctrl+c'), false);
  assert.equal(isCorrect(undo.tasks[1], 'mac', 'meta+shift+z'), true);
  assert.equal(labelOf('meta+l', 'win'), 'Win + L');
  assert.equal(labelOf('ctrl+meta+q', 'mac'), 'control + ⌘ + Q');
});

test('すべての答えは画面キーでも入力できる形', () => {
  assert.deepEqual(shortcuts.steps.map((s) => s.id), ['clipboard', 'undo', 'edit', 'switch']);
  for (const s of shortcuts.steps) {
    for (const t of s.tasks) {
      for (const os of ['win', 'mac']) {
        for (const combo of t[os]) assert.match(combo, /^(ctrl\+)?(meta\+)?(alt\+)?(shift\+)?(c|v|x|z|y|a|s|f|l|q|tab)$/);
      }
    }
    for (const k of ['hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
  }
  assert.ok(switching.tasks.every((t) => t.screenOnly));
});
