import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, parse, features, LIMITS } from '../site/js/labs/minipy.js';

const out = (source) => {
  const r = run(source);
  assert.equal(r.error, null, `${source}\n→ ${r.error?.message}`);
  return r.output;
};
const prints = (cases) => {
  for (const [expr, want] of cases) assert.equal(out(`print(${expr})`), `${want}\n`, expr);
};
const errors = (cases) => {
  for (const [source, message, line = 1] of cases) {
    const { error } = run(source);
    assert.ok(error, `エラーになるはず: ${source}`);
    assert.match(error.message, message, source);
    assert.equal(error.line, line, source);
  }
};

test('print: 値の並べ方と表示の形', () => {
  prints([['', ''], ['1, "a", True, False', '1 a True False'], ['1,', '1'], ['"こんにちは"', 'こんにちは'], ["'say \"hi\"'", 'say "hi"'], ['"a\\nb\\tc\\\\"', 'a\nb\tc\\'], ['"# は文字"', '# は文字']]);
});

test('計算の優先順位と、かっこ・符号', () => {
  prints([['1 + 2 * 3', '7'], ['(1 + 2) * 3', '9'], ['10 - 3 - 2', '5'], ['100 // 7 % 4', '2'], ['-3 + +5', '2'], ['--4', '4'], ['2 * -3', '-6'], ['0 * -1', '0'], ['-0', '0'], ['00', '0']]);
});

test('2項演算子の直後の符号を読み落とさない', () => {
  prints([['2 + -3', '-1'], ['2 - +3', '-1'], ['2 - -3', '5'], ['2 + +3', '5']]);
  assert.equal(out('x = -1\nx += -2\nprint(x)'), '-3\n');
  errors([['print(1 < > 2)', /式が足りない/], ['x = += 1', /式が足りない/]]);
});

test('// と % は Python と同じ（負の数は切り下げ、あまりは割る数の符号）', () => {
  prints([['7 // 2, 7 % 2', '3 1'], ['-7 // 2, -7 % 2', '-4 1'], ['7 // -2, 7 % -2', '-4 -1'], ['-7 // -2, -7 % -2', '3 -1'], ['6 // -3, 6 % -3', '-2 0']]);
});

test('大きな数の // と % も、途中で桁があふれない', () => {
  prints([['-9007199254740991 // 3, -9007199254740991 % 3', '-3002399751580331 2'], ['9007199254740991 // -2, 9007199254740991 % -2', '-4503599627370496 -1']]);
});

test('文字列の足し算とくり返し', () => {
  prints([['"ab" + "cd"', 'abcd'], ['"ab" * 3', 'ababab'], ['3 * "★"', '★★★'], ['"a" * 0', ''], ['"a" * -2', ''], ['"" * 999999999999', '']]);
});

test('比較: 連結した比較と、型が違うときの等しさ', () => {
  prints([['1 < 2, 2 <= 2, 3 > 4, 4 >= 5', 'True True False False'], ['1 == 1, 1 != 1', 'True False'], ['1 < 2 < 3', 'True'], ['3 > 2 > 2', 'False'], ['1 == "1", 1 != "1"', 'False True'], ['True == 1, False == 0', 'True True'], ['"a" == "a"', 'True']]);
});

test('and / or / not は Python と同じ値と優先順位', () => {
  prints([['0 or 5', '5'], ['3 and 4', '4'], ['0 and 4', '0'], ['"" or "なし"', 'なし'], ['not 0', 'True'], ['not 1 == 2', 'True'], ['True or False and False', 'True'], ['not True or True', 'True']]);
  // 左で決まるときは、右を評価しない
  prints([['False and nothing', 'False'], ['True or 1 // 0', 'True']]);
});

test('変数: 代入・上書き・複合代入', () => {
  assert.equal(out('x = 3\nx = x + 2\nprint(x)'), '5\n');
  assert.equal(out('x = 10\nx += 5\nx -= 3\nx *= 2\nprint(x)'), '24\n');
  assert.equal(out('s = "a"\ns += "b"\ns *= 2\nprint(s)'), 'abab\n');
  assert.equal(out('_a1 = 1\nA1 = 2\nprint(_a1, A1)'), '1 2\n');
  assert.equal(out('constructor = 1\n__proto__ = 2\ntoString = 3\nprint(constructor, __proto__, toString)'), '1 2 3\n');
});

test('if / elif / else は、最初に当てはまる1つだけを実行する', () => {
  const source = (n) => `n = ${n}\nif n > 10:\n    print("大")\nelif n > 5:\n    print("中")\nelif n > 0:\n    print("小")\nelse:\n    print("なし")\nprint("終")`;
  for (const [n, want] of [[11, '大'], [10, '中'], [3, '小'], [0, 'なし']]) assert.equal(out(source(n)), `${want}\n終\n`);
  assert.equal(out('if False:\n    print(1)\nprint(2)'), '2\n');
});

test('for と range', () => {
  const loop = (args) => out(`for i in range(${args}):\n    print(i)`).split('\n').filter(Boolean).join(' ');
  assert.equal(loop('3'), '0 1 2');
  assert.equal(loop('2, 5'), '2 3 4');
  assert.equal(loop('1, 10, 3'), '1 4 7');
  assert.equal(loop('5, 0, -2'), '5 3 1');
  assert.equal(loop('0'), '');
  assert.equal(loop('5, 2'), '');
  assert.equal(loop('1, 4,'), '1 2 3');
});

test('for の変数は後に残り、途中で変えても回る回数は変わらない', () => {
  assert.equal(out('for i in range(3):\n    i = 100\n    print(i)\nprint(i)'), '100\n100\n100\n100\n');
  assert.equal(out('n = 3\nfor i in range(n):\n    n = 10\nprint(i, n)'), '2 10\n');
});

test('入れ子のブロックと、空行・コメント・改行コード', () => {
  const source = '# 九九の一部\r\nfor a in range(1, 3):\r\n\r\n    for b in range(1, 3):  # 内側\r\n  # 字下げの浅いコメント\r\n        if a == b:\r\n            print(a, b)\r\n    print("-")\r\n';
  assert.equal(out(source), '1 1\n-\n2 2\n-\n');
  assert.equal(out(''), '');
  assert.equal(out('\n  # コメントだけ\n'), '');
});

test('文法エラーは行番号つきで、何も実行しない', () => {
  errors([
    ['print("a"', /閉じられていません/],
    ['print("a)', /文字列が閉じられていません/],
    ['print "a"', /かっこ/],
    ['print(1))', /1行に1つ/],
    ['print(1) print(2)', /1行に1つ/],
    ['x = ', /式が足りない/],
    ['x', /命令になっていません/],
    ['1 + 2', /命令になっていません/],
    ['if 1 = 1:\n    print(1)', /「:」が必要/],
    ['if 1\n    print(1)', /「:」が必要/],
    ['if 1: print(1)', /改行して/],
    ['if 1:\nprint(1)', /字下げ/, 2],
    ['  print(1)', /よけい/],
    ['x = 1\n    print(x)', /よけい/, 2],
    ['if 1:\n    print(1)\n  print(2)', /そろっていません/, 3],
    ['if 1:\n\tprint(1)', /半角スペース/, 2],
    ['else:\n    print(1)', /命令になっていません/],
    ['for i in 5:\n    print(i)', /range/],
    ['for i in "range"(3):\n    print(i)', /range/],
    ['for i in range():\n    print(i)', /1〜3個/],
    ['for print in range(3):\n    x = 1', /変数名/],
  ]);
  assert.equal(run('print(1)\nprint(').output, '');
});

test('対応していない書き方は、理由を示して止める', () => {
  errors([
    ['print(7 / 2)', /\/\//],
    ['print(2 ** 3)', /使えません/],
    ['x = 8\nx //= 2', /使えません/, 2],
    ['print(1.5)', /整数だけ/],
    ['print(007)', /使えません/],
    ['print(1abc)', /使えません/],
    ['while True:\n    print(1)', /while/],
    ['import os', /import/],
    ['def f():\n    print(1)', /def/],
    ['print(len("a"))', /print と range/],
    ['x = range(3)', /ここでは使えません/],
    ['print = 1', /かっこ/],
    ['range = 1', /変数名/],
    ['x = 1\nprint(f"{x}")', /f文字列/, 2],
    ['print("\\q")', /使えません/],
    ['print（"a"）', /半角/],
    ['x　= 1', /半角/],
    ['合計 = 1', /半角/],
    ['print([1, 2])', /使えません/],
    ['x = 1; y = 2', /使えません/],
  ]);
});

test('実行時エラーは、そこまでの表示を残して止まる', () => {
  const r = run('print(1)\nprint(x)\nprint(2)');
  assert.equal(r.output, '1\n');
  assert.equal(r.error.line, 2);
  errors([
    ['print(x)', /まだ作られていません/],
    ['x += 1', /まだ作られていません/],
    ['print(1 // 0)', /0で割る/],
    ['print(1 % 0)', /0で割る/],
    ['print("a" + 1)', /計算できません/],
    ['print("a" - "b")', /計算できません/],
    ['print(True + 1)', /計算できません/],
    ['print(-"a")', /付けられません/],
    ['print("a" < 1)', /大小/],
    ['for i in range("3"):\n    print(i)', /数を入れます/],
    ['for i in range(1, 5, 0):\n    print(i)', /0にできません/],
  ]);
});

test('ループは上限で止まる', () => {
  const huge = run('for i in range(1000000000000):\n    x = i');
  assert.match(huge.error.message, /超えたので止めました/);
  assert.match(run('for i in range(1000):\n    for j in range(1000):\n        x = j').error.message, /超えた/);
  // 中身が実行されない if だけでも、回数は数える
  assert.match(run('for i in range(1000000000):\n    if False:\n        x = 1').error.message, /超えた/);
  assert.equal(out(`for i in range(${LIMITS.steps / 2 - 1}):\n    x = i\nprint(x)`), `${LIMITS.steps / 2 - 2}\n`);
});

test('表示・文字列・数の大きさにも上限がある', () => {
  const many = run('for i in range(1000):\n    print(i)');
  assert.match(many.error.message, /表示が多すぎる/);
  assert.equal(many.output.split('\n').length - 1, LIMITS.lines);
  assert.match(run(`s = "a" * ${LIMITS.string}\nfor i in range(9):\n    print(s)`).error.message, /表示が多すぎる/);
  assert.equal(out(`print("a" * ${LIMITS.string})`).length, LIMITS.string + 1);
  errors([
    [`print("a" * ${LIMITS.string + 1})`, /文字列は/],
    ['print("a" * 1000000000000)', /文字列は/],
    ['s = "a"\nfor i in range(20):\n    s += s', /文字列は/, 3],
    ['x = 10\nfor i in range(20):\n    x *= x', /大きすぎます/, 3],
    ['print(9007199254740992)', /大きすぎます/],
  ]);
});

test('長すぎるコードや深すぎる入れ子は、例外を外に出さず止める', () => {
  errors([
    [`#${'a'.repeat(LIMITS.source)}`, /文字まで/],
    [`print(${'('.repeat(900)}1${')'.repeat(900)})`, /深すぎます/],
    [`print(${'-'.repeat(1900)}1)`, /深すぎます/],
    [`print(${'not '.repeat(450)}1)`, /深すぎます/],
  ]);
  assert.equal(out(`print(${'1+'.repeat(900)}1)`), '901\n');
});

test('書かれた構文の一覧（お題の条件に使う）', () => {
  const found = features(parse('for i in range(2):\n    if i:\n        x = 1\n    elif x:\n        print(x)\n    else:\n        x = 2'));
  assert.deepEqual([...found].sort(), ['elif', 'else', 'for', 'if', 'print', 'var']);
  assert.deepEqual([...run('print("for if x = 1")').features], ['print']);
});
