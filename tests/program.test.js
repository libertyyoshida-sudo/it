import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepsFor, judge, nextIndent, NEEDS } from '../site/js/labs/program.js';

const program = { steps: stepsFor('python') };
import { run } from '../site/js/labs/minipy.js';

const step = (id) => program.steps.find((s) => s.id === id);
const grade = (id, source) => judge(step(id), run(source));

test('お題は10問で、解説がそろっている', () => {
  assert.equal(program.steps.length, 10);
  for (const s of program.steps) {
    for (const k of ['title', 'task', 'expected', 'answer', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 2, `${s.id}.${k}`);
    for (const f of s.use) assert.ok(Object.hasOwn(NEEDS, f), `${s.id}: ${f}`);
  }
});

test('どのお題も、書き方の例が正解になり、はじめの状態では正解にならない', () => {
  for (const s of program.steps) {
    assert.deepEqual(grade(s.id, s.answer), { ok: true, message: '正解！' }, s.id);
    assert.equal(grade(s.id, s.starter).ok, false, s.id);
    assert.ok(s.answer.startsWith(s.starter), s.id);
  }
});

test('表示の違いを伝える', () => {
  assert.match(grade('for', 'for i in range(1, 5):\n    print(i)').message, /足りません/);
  assert.match(grade('for', 'for i in range(1, 7):\n    print(i)').message, /多いです/);
  assert.match(grade('for', 'for i in range(5):\n    print(i)').message, /1行目/);
  assert.match(grade('hello', 'x = 1').message, /何も表示されていません/);
});

test('結果が合っていても、指定の書き方を使っていなければ正解にしない', () => {
  assert.match(grade('for', 'print("1\\n2\\n3\\n4\\n5")').message, /for を使って/);
  assert.match(grade('var', 'print(360)').message, /変数 を使って/);
  assert.match(grade('if', 'print("合格")').message, /if・else を使って/);
});

test('エラーは、期待どおりの表示が出た後でも正解にしない', () => {
  const r = grade('hello', 'print("こんにちは")\nprint(x)');
  assert.equal(r.ok, false);
  assert.match(r.message, /^2行目/);
});

test('行末の空白と最後の空行は、ちがいにしない', () => {
  assert.equal(grade('hello', 'print("こんにちは ")\nprint()').ok, true);
  assert.equal(grade('hello', 'print(" こんにちは")').ok, false);
});

test('Enter 後の字下げは、「:」の次だけ深くする', () => {
  assert.equal(nextIndent('x = 1'), '');
  assert.equal(nextIndent('for i in range(3):'), '    ');
  assert.equal(nextIndent('for i in range(3):\n    if i:  # 条件'), '        ');
  assert.equal(nextIndent('if x:\n    print(x)'), '    ');
  assert.equal(nextIndent('print("a:")'), '');
});
