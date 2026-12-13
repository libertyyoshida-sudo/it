import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocks, run, parse, toPython, blockCount } from '../site/js/labs/blocks.js';

test('すべてのお題は、使えるブロックと個数の範囲で解ける', () => {
  assert.deepEqual(blocks.steps.map((s) => s.id), ['sequence', 'repeat', 'branch', 'combine']);
  for (const s of blocks.steps) {
    assert.equal(run(s.level, s.answer).result, 'goal', s.id);
    assert.ok(blockCount(s.answer) <= s.max, s.id);
    for (const t of s.answer) assert.ok(s.palette.includes(t), `${s.id} ${t}`);
    for (const k of ['task', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
  }
});

test('壁や盤の外にぶつかると止まり、届かないときは short', () => {
  const { level } = blocks.steps[1];
  assert.equal(run(level, ['left', 'left', 'move']).result, 'wall');
  assert.equal(run(level, ['right', 'move']).result, 'wall');
  assert.equal(run(level, ['move']).result, 'short');
  assert.equal(run(level, []).frames.length, 1);
});

test('閉じ忘れや余分な end / else があっても壊れない', () => {
  assert.equal(parse(['end', 'else', 'move']).length, 1);
  assert.equal(parse(['repeat4', 'move']).at(0).body.length, 1);
});

test('同じ処理の Python を字下げつきで出す', () => {
  assert.equal(toPython([]), '');
  assert.equal(toPython(['repeat10', 'ifwall', 'left', 'else', 'move', 'end', 'end', 'right']),
    'for _ in range(10):\n    if wall_ahead():\n        turn_left()\n    else:\n        move()\nturn_right()');
  assert.equal(toPython(['repeat4']), 'for _ in range(4):\n    pass');
});
