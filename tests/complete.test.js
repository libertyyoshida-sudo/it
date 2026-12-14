import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggest, accept, currentWord, enterTarget } from '../site/js/labs/complete.js';
import { LANG_IDS, LANGS } from '../site/js/labs/langs.js';

const labels = (lang, before, source) => suggest(lang, before, source).map((c) => c.label);
// 打ちかけの文字を書いて候補を1つ選んだ結果（カーソル位置に | を入れて返す）
const pickIn = (lang, value, label) => {
  const item = suggest(lang, value).find((c) => c.label === label);
  assert.ok(item, `${lang}: ${value} → ${label}`);
  const r = accept(value, value.length, item, LANGS[lang].unit);
  return `${r.value.slice(0, r.cursor)}|${r.value.slice(r.cursor)}`;
};

test('打ちかけの単語を取り出す', () => {
  assert.equal(currentWord('x = 1\npri'), 'pri');
  assert.equal(currentWord('  console.lo'), 'console.lo');
  assert.equal(currentWord('x = '), '');
  assert.equal(currentWord('整数型: x\n出'), '出');
});

test('1文字目から、その言語の命令が候補に出る', () => {
  assert.deepEqual(labels('python', 'p'), ['print']);
  assert.ok(labels('js', 'c').includes('console.log'));
  assert.ok(labels('js', 'c').includes('const'));
  assert.equal(labels('java', 'S')[0], 'System.out.println');
  assert.equal(labels('cs', 'C')[0], 'Console.WriteLine');
  assert.equal(labels('cs', 'c')[0], 'Console.WriteLine'); // 大文字小文字を問わず
  assert.deepEqual(labels('pseudo', 'end'), ['endif', 'endfor', 'endwhile']);
  assert.equal(labels('pseudo', '出')[0], '出力');
  assert.equal(labels('pseudo', 'sei')[0], '整数型'); // 読みでも
  assert.deepEqual(labels('python', ''), []);
  for (const lang of LANG_IDS) assert.ok(labels(lang, 'i').includes('if'), lang);
});

test('自分で作った変数も候補に出る。いま打っている単語そのものは出さない', () => {
  const src = 'price = 120\ncount = 3\nprint(pr';
  assert.deepEqual(labels('python', src, src), ['print', 'price']);
  assert.deepEqual(labels('python', 'total = 0\ntot'), ['total']);
  assert.deepEqual(labels('python', 'tot'), []);
});

test('文字列の中では候補を出さない', () => {
  assert.deepEqual(labels('python', 'print("pri'), []);
  assert.ok(labels('python', 'print("a", pri').includes('print'));
  assert.deepEqual(labels('python', 'print("it\'s pr'), []);
  assert.ok(labels('python', 'print("it\'s", pr').includes('print'));
  assert.deepEqual(labels('js', 'console.log(\'say "hi" co'), []);
  assert.ok(labels('js', 'let s = "a\\"b"; co').includes('console.log'));
});

test('確定すると、ひな形が入り、カーソルが書く場所へ移る', () => {
  assert.equal(pickIn('python', 'pr', 'print'), 'print(|)');
  assert.equal(pickIn('python', 'f', 'for'), 'for i in range(1, |):\n    ');
  assert.equal(pickIn('js', 'x = 1\nco', 'console.log'), 'x = 1\nconsole.log(|);');
  assert.equal(pickIn('js', '  i', 'if'), '  if (|) {\n    \n  }');
  assert.equal(pickIn('cs', 'fo', 'for'), 'for (int i = 1; i <= |; i++)\n{\n    \n}');
  assert.equal(pickIn('pseudo', 'f', 'for'), 'for (i を 1 から | まで 1 ずつ増やす)\n  \nendfor');
  assert.equal(pickIn('java', 'S', 'System.out.println'), 'System.out.println(|);');
  assert.equal(pickIn('js', '"★".re', 'repeat'), '"★".repeat(|)');
});

test('Enter: 後ろが閉じる記号だけなら行末へ。ひな形の空の行があればそこへ移る', () => {
  const v = 'if (x > 0) {\n  \n}';
  assert.deepEqual(enterTarget(v, 9), { pos: 15, newline: false });
  assert.deepEqual(enterTarget('print(1)', 7), { pos: 8, newline: true });
  assert.deepEqual(enterTarget('if x:', 4), { pos: 5, newline: true });
  assert.deepEqual(enterTarget('ab', 1), { pos: 1, newline: true });
  assert.deepEqual(enterTarget('ab', 2), { pos: 2, newline: true });
  const js = 'for (let i = 1; i <= 10; i++) {\n  \n}';
  assert.deepEqual(enterTarget(js, 23), { pos: js.length - 2, newline: false });
  const ps = 'for (i を 1 から 5 まで 1 ずつ増やす)\n  \nendfor';
  assert.deepEqual(enterTarget(ps, 13), { pos: ps.length - 7, newline: false });
  assert.deepEqual(enterTarget('print("a:")', 7), { pos: 7, newline: true });
  assert.deepEqual(enterTarget('x = a + b', 5), { pos: 5, newline: true });
  const py = 'for i in range(1, 6):\n    ';
  assert.deepEqual(enterTarget(py, 19), { pos: py.length, newline: false });
});
