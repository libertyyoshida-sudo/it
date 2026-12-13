import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, shiftDown } from '../site/js/labs/formula.js';
import { sheet, apply, judge, toCell, wantsAddress } from '../site/js/labs/sheet.js';

const value = (formula, cells = {}) => evaluate({ ...cells, Z1: toCell(formula) }, 'Z1');

test('四則・比較・関数を計算する', () => {
  const cells = { A1: 10, A2: 20, B1: 'x', B2: 'y' };
  assert.equal(value('=1+2*3'), 7);
  assert.equal(value('=-(A1+A2)/3', cells), -10);
  assert.equal(value('=0.1+0.2'), 0.3);
  assert.equal(value('=SUM(A1:B2, 5)', cells), 35);
  assert.equal(value('=IF(A1>=10,"ok",1/0)', cells), 'ok');
  assert.equal(value('=XLOOKUP("Y",B1:B2,A1:A2)', cells), 20);
  assert.equal(value('=XLOOKUP("z",B1:B2,A1:A2,"なし")', cells), 'なし');
});

test('全角で入力しても計算できる', () => {
  assert.equal(value('＝ＳＵＭ（Ａ１：Ａ２）', { A1: 1, A2: 2 }), 3);
});

test('失敗はエラー表示になり、例外を投げない', () => {
  assert.equal(value('=1/0'), '#DIV/0!');
  assert.equal(value('=FOO(1)'), '#NAME?');
  assert.equal(value('=abc'), '#NAME?');
  assert.equal(value('=1+'), '#ERROR!');
  assert.equal(value('="a"+1'), '#VALUE!');
  assert.equal(value('=XLOOKUP(9,A1:A2,A1:A2)'), '#N/A');
  assert.equal(value('=Z1+1'), '#循環参照');
  assert.equal(value('=alert(1)'), '#NAME?');
});

test('下へコピーすると相対参照だけずれる', () => {
  assert.equal(shiftDown('=B2*$D$2+D$2+$A2&"A1"', 2), '=B4*$D$2+D$2+$A4&"A1"');
});

test('お手本の数式で全ステップが正解になる', () => {
  assert.deepEqual(sheet.steps.map((s) => s.id), ['sum', 'if', 'lookup', 'absolute']);
  for (const s of sheet.steps) {
    assert.equal(judge(s, apply(s, s.answer, true)).ok, true, s.id);
    for (const k of ['task', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 5, `${s.id}.${k}`);
  }
});

test('答えの直書き・固定忘れ・コピー忘れは正解にしない', () => {
  const [sum, , , abs] = sheet.steps;
  assert.equal(judge(sum, apply(sum, '3500')).ok, false);
  assert.match(judge(sum, apply(sum, '=3500')).message, /SUM/);
  assert.match(judge(abs, apply(abs, '=B2*D2', true)).message, /\$/);
  assert.match(judge(abs, apply(abs, abs.answer)).message, /下へコピー/);
});

test('式の途中だけ、押したマスの番地を足す', () => {
  for (const t of ['=', '=B2*', '=SUM(', '＝ＳＵＭ（', '=XLOOKUP(C2,', '=SUM(B2:']) assert.equal(wantsAddress(t), true, t);
  for (const t of ['', 'abc', '=B2*$D$2', '=SUM(B2:B4)']) assert.equal(wantsAddress(t), false, t);
});

test('文字の数字・空のセル・型の違う比較は Excel に合わせる', () => {
  assert.equal(value('="1"+"2"'), 3);
  assert.equal(value('="a">1'), 'TRUE');
  assert.equal(value('="apple"<"Banana"'), 'TRUE');
  assert.equal(value('=A1=0'), 'TRUE');
  assert.equal(value('=""=0'), 'FALSE');
  assert.equal(value('=A1'), 0);
  assert.equal(value('=A1&"x"'), 'x');
  assert.equal(value('=SUM(A1,A2)', { A1: '見出し', A2: 5 }), 5);
});

test('関数名と「(」の間に空白があっても正解になる', () => {
  for (const s of sheet.steps.filter((x) => x.use)) {
    assert.equal(judge(s, apply(s, s.answer.replace('(', ' ('), true)).ok, true, s.id);
  }
});
