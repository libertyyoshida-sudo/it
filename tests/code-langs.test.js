import { test } from 'node:test';
import assert from 'node:assert/strict';
import { program, judge, stepsFor } from '../site/js/labs/program.js';
import { LANGS, LANG_IDS } from '../site/js/labs/langs.js';

const runIn = (lang, source) => LANGS[lang].run(source);
const out = (lang, source) => {
  const r = runIn(lang, source);
  assert.equal(r.error, null, `${lang}: ${source}\n→ ${r.error?.message}`);
  return r.output;
};
const err = (lang, source, message, line = 1) => {
  const { error } = runIn(lang, source);
  assert.ok(error, `エラーになるはず: ${source}`);
  assert.match(error.message, message, source);
  assert.equal(error.line, line, source);
};

test('5つの言語それぞれに10問。書き方の例は正解、はじめの状態は不正解', () => {
  assert.deepEqual(LANG_IDS, ['python', 'js', 'java', 'cs', 'pseudo']);
  assert.equal(program.steps.length, 50);
  assert.equal(new Set(program.steps.map((s) => s.id)).size, 50);
  for (const lang of LANG_IDS) {
    for (const s of stepsFor(lang)) {
      for (const k of ['starter', 'answer', 'kernel', 'hinata', 'mirai']) assert.equal(typeof s[k], 'string', `${s.id}.${k}`);
      const ok = judge(s, runIn(lang, s.answer));
      assert.deepEqual(ok, { ok: true, message: '正解！' }, `${s.id}: ${ok.message}`);
      assert.equal(judge(s, runIn(lang, s.starter)).ok, false, s.id);
      assert.ok(s.answer.startsWith(s.starter), s.id);
    }
  }
});

test('Python のお題の記録は、前と同じ id のまま', () => {
  assert.deepEqual(stepsFor('python').map((s) => s.id).slice(0, 3), ['hello', 'var', 'calc']);
  assert.equal(stepsFor('pseudo')[0].id, 'pseudo-hello');
});

test('足りない書き方は、その言語の名前で伝える', () => {
  const [, , , , elif] = stepsFor('js');
  const r = judge(elif, runIn('js', 'console.log("快適")'));
  assert.match(r.message, /if・else if・else を使って/);
  assert.match(judge(stepsFor('pseudo')[0], runIn('pseudo', '')).message, /出力 を使おう/);
});

test('JavaScript: 整数の計算・文字の連結とくり返し・真偽値の表示', () => {
  assert.equal(out('js', 'console.log(Math.floor(17 / 5), 17 % 5, -7 % 2, Math.floor(-7 / 2), 8 / 2)'), '3 2 -1 -4 4\n');
  assert.equal(out('js', 'console.log("合計" + 5, "★".repeat(3), 1 < 2, !true)'), '合計5 ★★★ true false\n');
  assert.equal(out('js', 'let n = 3\nwhile (n > 0) {\n  console.log(n)\n  n--\n}'), '3\n2\n1\n');
  assert.equal(out('js', 'let s = 0; for (let i = 10; i > 0; i -= 3) { s += i; } console.log(s)'), '22\n');
  assert.equal(out('js', 'console.log(1 === 1, "1" === "1", 1 !== 2)'), 'true true true\n');
});

test('JavaScript: よくある間違いを分かる言葉で止める', () => {
  err('js', 'let a = 1\nif (a == 1) {}', /=== を使います/, 2);
  err('js', 'x = 1', /let か const で宣言/);
  err('js', 'const x = 1\nx = 2', /const なので/, 2);
  err('js', 'console.log(7 / 2)', /小数/);
  err('js', 'let a = 1 let b = 2', /1行に1つ/);
  err('js', 'if (true) console.log(1)', /\{ \} で囲みます/);
  err('js', 'console.log(`a`)', /テンプレート文字列/);
  err('js', 'if (1) {\n}', /比べる式/);
  err('js', 'for (let i = 0; i < 99999; i++) {}', /止めました/);
  err('js', 'print(1)', /console\.log/);
});

test('Java: int の割り算は0の方向へ切り捨て、println は値1つ', () => {
  assert.equal(out('java', 'System.out.println(17 / 5 + " " + 17 % 5);\nSystem.out.println(-7 / 2);'), '3 2\n-3\n');
  assert.equal(out('java', 'boolean ok = 3 > 2;\nString s = "a";\nSystem.out.println(s + ok);\nSystem.out.println();'), 'atrue\n\n');
  assert.equal(out('java', 'int x;\nx = 4;\nx *= 2;\nSystem.out.println(x);'), '8\n');
  err('java', 'int x = 5\nSystem.out.println(x);', /「;」が必要/);
  err('java', 'int x = "a";', /int の変数なので、文字列/);
  err('java', 'System.out.println(1, 2);', /値は1つ/);
  err('java', 'double d = 1;', /このラボでは使えません/);
  err('java', 'String s = "a";\nif (s == "a") {}', /equals/, 2);
  err('java', "String s = 'a';", /" " で囲みます/);
  err('java', 'int x;\nSystem.out.println(x);', /まだ値が入っていません/, 2);
});

test('擬似言語: 宣言・←・if…endif・for…endfor・while・do…while', () => {
  const src = [
    '整数型: i, total ← 0 // 注釈',
    'for (i を 1 から 10 まで 1 ずつ増やす)',
    '  total ← total + i',
    'endfor',
    '出力(total, 17 ÷ 5, 17 mod 5, total ≠ 55)',
    '/* 注釈 */ 整数型: n ← 3',
    'while (n > 0)',
    '  n ← n - 1',
    'endwhile',
    'do',
    '  n ← n + 2',
    'while (n < 5)',
    '出力(n)',
    'for (i を 5 から 1 まで 2 ずつ減らす)',
    '  if (i = 5)',
    '    出力("五")',
    '  elseif (not (i ≧ 3) and true)',
    '    出力("一")',
    '  else',
    '    出力(i)',
    '  endif',
    'endfor',
  ].join('\n');
  assert.equal(out('pseudo', src), '55 3 2 false\n6\n五\n3\n一\n');
  assert.equal(out('pseudo', '整数型: x <- 2 * 3 / 2\nx <- x + 1\n出力(x, x != 4, x >= 4)'), '4 false true\n');
});

test('擬似言語: 宣言忘れ・= での代入・閉じ忘れを止める', () => {
  err('pseudo', 'x ← 1', /宣言してから/);
  err('pseudo', '整数型: x\nx = 1', /代入は ←/, 2);
  err('pseudo', 'if (1 > 0)\n  出力(1)', /endif がありません/);
  err('pseudo', 'endfor', /始まりがありません/);
  err('pseudo', '整数型: i\nfor (i = 1 to 3)\nendfor', /1 ずつ増やす/, 2);
  err('pseudo', '整数型: s ← "a"', /整数型 の変数なので、文字列/);
  err('pseudo', '実数型: r', /使えません/);
  err('pseudo', 'print(1)', /出力/);
});

test('Enter 後の字下げは、言語ごとのブロックの始まりで深くする', () => {
  assert.equal(LANGS.js.indent('if (x) {'), '  ');
  assert.equal(LANGS.java.indent('  for (int i = 0; i < 3; i++) {  // 注釈'), '    ');
  assert.equal(LANGS.js.indent('console.log("{")'), '');
  assert.equal(LANGS.pseudo.indent('  for (i を 1 から 3 まで 1 ずつ増やす)'), '    ');
  assert.equal(LANGS.pseudo.indent('出力(1)'), '');
  assert.equal(LANGS.python.indent('if x:'), '    ');
});

test('JavaScript と Java の変数は { } ごとのブロックスコープ', () => {
  assert.equal(out('js', 'let x = 1\nif (true) {\n  let x = 2\n  console.log(x)\n}\nconsole.log(x)'), '2\n1\n');
  assert.equal(out('js', 'for (let i = 1; i <= 2; i++) {\n  for (let i = 1; i <= 2; i++) {\n    console.log(i)\n  }\n}'), '1\n2\n1\n2\n');
  assert.equal(out('js', 'let t = 0\nfor (let i = 0; i < 3; i++) {\n  const d = i * 2\n  t += d\n}\nconsole.log(t)'), '6\n');
  assert.equal(out('java', 'int s = 0;\nfor (int i = 1; i <= 2; i++) {\n  for (int j = 1; j <= 2; j++) {\n    s += i * j;\n  }\n}\nSystem.out.println(s);'), '9\n');
  err('js', 'if (true) {\n  let y = 1\n}\nconsole.log(y)', /まだ作られていません/, 4);
  err('js', 'let a = 1\nlet a = 2', /すでに宣言/, 2);
  err('js', 'let x = 1\nif (true) {\n  let x = x + 1\n}', /まだ値が入っていません/, 3);
  err('cs', 'var y = y + 1;', /宣言してから/);
  err('java', 'int i = 0;\nfor (int i = 1; i < 3; i++) {}', /外側と同じ名前/, 2);
});

test('repeat は文字列の変数にも使える', () => {
  assert.equal(out('js', 'let s = "★"\nconsole.log(s.repeat(3))'), '★★★\n');
  assert.equal(out('java', 'String s = "ab";\nSystem.out.println(s.repeat(2));'), 'abab\n');
  err('js', 'let s = "a"\nconsole.log(s.length)', /使えません/, 2);
});

test('擬似言語の注釈は、" " の中では消さない', () => {
  assert.equal(out('pseudo', '出力("/*hello*/", "// でも文字") /* 注釈 */ // 注釈'), '/*hello*/ // でも文字\n');
  assert.equal(out('pseudo', '出力("/*")'), '/*\n');
  err('pseudo', '出力(1) /* 閉じない', /同じ行で閉じます/);
});

test('C#: 文字列補間・var・True/False の表示・int の割り算', () => {
  assert.equal(out('cs', 'int a = 17;\nint b = 5;\nConsole.WriteLine($"{a / b} {a % b} {-7 / 2}");'), '3 2 -3\n');
  assert.equal(out('cs', 'var ok = 3 > 2;\nstring s = "x";\nConsole.WriteLine($"{ok} {{s}} {s}");\nConsole.WriteLine(s == "x");\nConsole.WriteLine("合計" + 5);'), 'True {s} x\nTrue\n合計5\n');
  assert.equal(out('cs', 'String t = "a";\nfor (int i = 0; i < 2; i++)\n{\n    t += "b";\n}\nConsole.WriteLine(t);'), 'abb\n');
  err('cs', 'var x = 1;\nx = "a";', /int の変数なので、文字列/, 2);
  err('cs', 'Console.WriteLine(1, 2);', /文字列補間/);
  err('cs', 'int x = 1\nConsole.WriteLine(x);', /「;」が必要/);
  err('cs', 'Console.WriteLine($"{}");', /式を書きます/);
  err('cs', 'Console.WriteLine($"a}");', /}}/);
  err('cs', 'int i = 0;\nfor (int i = 0; i < 2; i++) {}', /外側と同じ名前/, 2);
  err('cs', 'var x;', /最初の値/);
  err('cs', 'print(1);', /Console\.WriteLine/);
  assert.equal(LANGS.cs.indent('for (int i = 0; i < 3; i++) {'), '    ');
});
