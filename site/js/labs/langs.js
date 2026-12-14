// コーディング練習で選べる言語。どれも自前の読み取り部分と minipy.js の実行部分で動く（eval は使わない）
import { run, PYTHON } from './minipy.js';
import { parseC, braceIndent, JS_LANG, JAVA_LANG, CS_LANG } from './cfamily.js';
import { parsePseudo, pseudoIndent, PSEUDO_LANG } from './pseudo.js';

const colonIndent = (before) => {
  const line = before.slice(before.lastIndexOf('\n') + 1);
  const indent = line.match(/^ */)[0];
  return /:\s*(#.*)?$/.test(line) ? `${indent}    ` : indent;
};

export const LANGS = {
  python: {
    label: 'Python', icon: '🐍', print: 'print',
    names: { var: '変数', for: 'for', if: 'if', elif: 'elif', else: 'else', while: 'while' },
    run: (source) => run(source),
    indent: colonIndent, unit: '    ',
    note: '使えるのは 変数・if / elif / else・for と range・print。「:」で改行すると自動で字下げします。',
  },
  js: {
    label: 'JavaScript', icon: '🌐', print: 'console.log',
    names: { var: '変数（let）', for: 'for', if: 'if', elif: 'else if', else: 'else', while: 'while' },
    run: (source) => run(source, (s) => parseC(s, 'js'), JS_LANG),
    indent: braceIndent, unit: '  ',
    note: '使えるのは let / const・if / else if / else・for・while・console.log。整数だけで、割り算の商は Math.floor(a / b)、文字のくり返しは "★".repeat(3)。',
  },
  java: {
    label: 'Java', icon: '☕', print: 'System.out.println',
    names: { var: '変数（int など）', for: 'for', if: 'if', elif: 'else if', else: 'else', while: 'while' },
    run: (source) => run(source, (s) => parseC(s, 'java'), JAVA_LANG),
    indent: braceIndent, unit: '  ',
    note: 'main メソッドの中身だけを書きます。型は int・String・boolean。文の終わりに「;」。表示は System.out.println（値は1つ、+ でつなぐ）。',
  },
  cs: {
    label: 'C#', icon: '🎮', print: 'Console.WriteLine',
    names: { var: '変数（int など）', for: 'for', if: 'if', elif: 'else if', else: 'else', while: 'while' },
    run: (source) => run(source, (s) => parseC(s, 'cs'), CS_LANG),
    indent: (before) => braceIndent(before, '    '), unit: '    ',
    note: 'Program.cs にそのまま書く形（トップレベルステートメント）です。型は int・string・bool と var。文の終わりに「;」。表示は Console.WriteLine（値は1つ。$"{a} {b}" の文字列補間か + でつなぐ）。',
  },
  pseudo: {
    label: '擬似言語', icon: '📝', print: '出力',
    names: { var: '変数', for: 'for', if: 'if', elif: 'elseif', else: 'else', while: 'while', array: '配列', func: '関数（○ で定義して return で返す）' },
    run: (source) => run(source, parsePseudo, PSEUDO_LANG),
    indent: pseudoIndent, unit: '  ',
    note: '基本情報技術者試験（科目B）の書き方です。代入は ←、変数は「整数型: x」と宣言、if…endif・for…endfor・while…endwhile。← × ÷ ≠ ≦ ≧ は <- * / != <= >= でも入力できます。試験に表示の命令はないため、このラボでは 出力(…) を、また文字列どうしの + を足しています。÷ は整数の商（試験では問題文の定義に従います）。',
    symbols: ['←', '×', '÷', 'mod', '≠', '≦', '≧', '[', ']', '{', '}', '○'],
  },
};
export const LANG_IDS = Object.keys(LANGS);
export { PYTHON };
