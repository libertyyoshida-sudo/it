import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGS } from '../site/js/labs/langs.js';
import { judge } from '../site/js/labs/program.js';
import { subjectb } from '../site/js/labs/subjectb.js';
import { LEVELS, PROBLEMS } from '../site/js/labs/subjectb-data.js';
import { LABS } from '../site/js/labs/index.js';

const pseudo = LANGS.pseudo;
const out = (source) => {
  const r = pseudo.run(source);
  assert.equal(r.error, null, `${source}\n→ ${r.error?.message}`);
  return r.output;
};
const fails = (source, message, line = 1) => {
  const { error } = pseudo.run(source);
  assert.ok(error, `エラーになるはず: ${source}`);
  assert.match(error.message, message, source);
  assert.equal(error.line, line, source);
};

test('配列: 要素番号は1から。読み書き・要素数・二次元', () => {
  assert.equal(out('整数型の配列: a ← {3, 1, 2}\n出力(a[1], a[3], 要素数(a))'), '3 2 3\n');
  assert.equal(out('整数型の配列: a ← {3, 1, 2}\na[2] ← 10\n出力(a[2])'), '10\n');
  assert.equal(out('整数型の配列: m ← {{1, 2}, {3, 4}}\nm[2][1] ← 9\n出力(m[1][2], m[2][1])'), '2 9\n');
  assert.equal(out('整数型の配列: a ← {1, 2, 3}\n整数型: i ← 2\n出力(a[i + 1])'), '3\n');
  assert.equal(out('文字列型の配列: s ← {"a", "b"}\n出力(s[2])'), 'b\n');
});

test('配列のまちがいは、行つきで伝える', () => {
  fails('整数型の配列: a ← {1, 2}\n出力(a[0])', /範囲の外です（1から2まで）/, 2);
  fails('整数型の配列: a ← {1, 2}\n出力(a[3])', /範囲の外/, 2);
  fails('整数型の配列: a ← {1, 2}\na[3] ← 5', /範囲の外/, 2);
  fails('整数型の配列: a ← {1, 2}\na[1] ← "x"', /この配列には数を入れます/, 2);
  fails('整数型の配列: a ← {1, 2}\n出力(a)', /そのまま表示できません/, 2);
  fails('整数型の配列: a ← {1, "x"}', /同じ型/);
  fails('整数型の配列: a', /最初の値を書いて作ります/);
  fails('整数型: n ← 1\n出力(n[1])', /配列だけです/, 2);
  fails('整数型の配列: a ← {1}\n出力(a[1)', /「\]」が足りません/, 2);
  fails('出力(要素数)', /要素数\(配列の名前\)/);
  fails('整数型: n ← 1\n出力(要素数(n))', /配列を入れます/, 2);
});

test('関数: 定義・呼び出し・再帰・手続き', () => {
  assert.equal(out('○整数型: twice(整数型: x)\n  return x × 2\n出力(twice(twice(3)))'), '12\n');
  assert.equal(out('出力(f(4))\n○整数型: f(整数型: n)\n  if (n = 0)\n    return 0\n  endif\n  return n + f(n - 1)'), '10\n');
  assert.equal(out('○show(整数型: n)\n  出力(n)\nshow(3)\n整数型: x ← 5\nshow(x + 1)'), '3\n6\n');
  assert.equal(out('○整数型: total(整数型の配列: a)\n  整数型: i\n  整数型: s ← 0\n  for (i を 1 から 要素数(a) まで 1 ずつ増やす)\n    s ← s + a[i]\n  endfor\n  return s\n出力(total({1, 2, 3}))'), '6\n');
  // 関数の中で宣言した変数は、外には出ない。外で宣言した変数は読める
  assert.equal(out('整数型: base ← 10\n○整数型: add(整数型: x)\n  整数型: t ← x + base\n  return t\n出力(add(5))'), '15\n');
  fails('○整数型: f(整数型: x)\n  整数型: t ← 1\n  return t\n出力(f(1))\n出力(t)', /変数 t は/, 5);
});

test('関数のまちがいは、行つきで伝える', () => {
  fails('○整数型: f(整数型: n)\n  return f(n + 1)\n出力(f(1))', /100回を超えました/, 2);
  fails('○整数型: f(整数型: a, 整数型: b)\n  return a\n出力(f(1))', /引数が2個必要です/, 3);
  fails('出力(g(1))', /関数 g は定義されていません/);
  fails('return 1', /関数の中でだけ/);
  fails('○整数型: f(整数型: n)\n  整数型: t ← n\n出力(f(1))', /return で値を返します/, 3);
  fails('○整数型: f(整数型: n)\n  return "a"\n出力(f(1))', /整数型 を返す約束/, 3);
  fails('○f(整数型: n)\n  return n\nf(1)', /値を返さない約束/, 3);
  fails('○整数型: f(整数型: n)\n出力(1)', /字下げして/);
  fails('○整数型: f(整数型: n)\n  return 1\n○整数型: f(整数型: m)\n  return 2', /すでに定義されています/, 3);
});

test('お題は、5段階にそろっていて、選択肢と正解が実際の実行結果と合う', () => {
  assert.equal(LEVELS.length, 5);
  assert.equal(new Set(PROBLEMS.map((p) => p.id)).size, PROBLEMS.length);
  for (const l of LEVELS) {
    const list = PROBLEMS.filter((p) => p.level === l.id);
    assert.ok(list.some((p) => p.kind === 'trace') && list.some((p) => p.kind === 'write'), `${l.id}: 読む問題と書く問題の両方`);
    assert.ok(list.length >= 5, l.id);
  }
  for (const p of PROBLEMS) {
    assert.ok(LEVELS.some((l) => l.id === p.level), p.id);
    assert.ok(['hinata', 'kernel', 'mirai'].includes(p.who), p.id);
    assert.ok(p.talk.length > 20, p.id);
    if (p.kind === 'trace') {
      assert.equal(new Set(p.choices).size, p.choices.length, `${p.id}: 選択肢の重なり`);
      assert.ok(p.answer >= 0 && p.answer < p.choices.length, p.id);
      assert.equal(out(p.code).trimEnd(), p.choices[p.answer], `${p.id}: 正解が実行結果と違う`);
      // まちがいの選択肢は、どれも実行結果と違う
      p.choices.forEach((c, i) => i !== p.answer && assert.notEqual(c, out(p.code).trimEnd(), p.id));
    } else {
      assert.deepEqual(judge(p, pseudo.run(p.answer), pseudo), { ok: true, message: '正解！' }, `${p.id}: お手本が正解にならない`);
      assert.equal(judge(p, pseudo.run(p.starter), pseudo).ok, false, `${p.id}: はじめの状態で正解になる`);
      assert.ok(p.answer.startsWith(p.starter), p.id);
    }
  }
});

test('ラボとして登録され、手順がお題と1対1', () => {
  assert.ok(LABS.includes(subjectb));
  assert.deepEqual(subjectb.steps.map((s) => s.id), PROBLEMS.map((p) => p.id));
});

test('擬似言語の足りない書き方は、その言語の名前で伝える', () => {
  const p = PROBLEMS.find((x) => x.id === 'l3-average');
  const r = pseudo.run('整数型の配列: a ← {70, 85, 90, 55}\n整数型: i\n整数型: total ← 0\n出力(300)\n出力(75)');
  assert.match(judge(p, r, pseudo).message, /for を使って書いてみよう/);
});

test('擬似言語の Enter: ○ の行の次も、1段深くなる', async () => {
  const { pseudoIndent } = await import('../site/js/labs/pseudo.js');
  assert.equal(pseudoIndent('○整数型: f(整数型: x)'), '  ');
  assert.equal(pseudoIndent('  return x'), '  ');
  assert.equal(pseudoIndent('if (x > 0)'), '  ');
});

test('宣言は、かっこの外のカンマだけで区切る（配列や関数の引数のカンマで切らない）', () => {
  assert.equal(out('整数型: x ← 1\n整数型: y ← 2\n整数型: z ← 3\n整数型の配列: a ← {x, y, z}\n出力(a[1], a[2], a[3])'), '1 2 3\n');
  assert.equal(out('○整数型: add3(整数型: a, 整数型: b, 整数型: c)\n  return a + b + c\n整数型: x ← 1\n整数型: y ← 2\n整数型: z ← 3\n整数型: s ← add3(x, y, z)\n出力(s)'), '6\n');
  assert.equal(out('整数型: a ← 1, b ← 2\n出力(a + b)'), '3\n');
  assert.equal(out('文字列型: s ← "a, b", t ← "c"\n出力(s, t)'), 'a, b c\n');
});

test('配列の要素の型も、宣言した型と合わせる', () => {
  fails('整数型の配列: a ← {"abc"}', /整数型の配列 の変数なので、文字列の配列は入れられません/);
  fails('文字列型の配列: a ← {1, 2}', /文字列型の配列 の変数なので、数の配列/);
  fails('整数型の配列: m ← {{1}, {"x"}}', /整数型の配列/);
  fails('○整数型の配列: f(整数型の配列: a)\n  return a\n出力(要素数(f({"a"})))', /文字列の配列/, 3);
  fails('○整数型の配列: f()\n  return {"a"}\n出力(要素数(f()))', /文字列の配列は返せません/, 3);
  assert.equal(out('○整数型の配列: f(整数型の配列: a)\n  return a\n出力(要素数(f({1, 2})))'), '2\n');
  assert.equal(out('整数型の配列: m ← {{1, 2}, {3, 4}}\n出力(m[2][2])'), '4\n');
});
