// コーディング練習の入力補完。1文字目から、命令・ひな形・自分で作った変数を候補に出す（DOMに依存しない純粋関数）
// ひな形の書き方: \t は字下げ1段、\n は改行、¦ は確定後のカーソルの位置

const SNIPPETS = {
  python: [
    ['print', 'print(¦)'],
    ['if', 'if ¦:\n\t'],
    ['elif', 'elif ¦:\n\t'],
    ['else', 'else:\n\t¦'],
    ['for', 'for i in range(1, ¦):\n\t'],
    ['range', 'range(¦)'],
    ['in', 'in '],
    ['and', 'and '],
    ['or', 'or '],
    ['not', 'not '],
    ['True', 'True'],
    ['False', 'False'],
  ],
  js: [
    ['console.log', 'console.log(¦);'],
    ['let', 'let ¦ = '],
    ['const', 'const ¦ = '],
    ['if', 'if (¦) {\n\t\n}'],
    ['else if', 'else if (¦) {\n\t\n}'],
    ['else', 'else {\n\t¦\n}'],
    ['for', 'for (let i = 1; i <= ¦; i++) {\n\t\n}'],
    ['while', 'while (¦) {\n\t\n}'],
    ['Math.floor', 'Math.floor(¦)'],
    ['repeat', 'repeat(¦)'],
    ['true', 'true'],
    ['false', 'false'],
  ],
  java: [
    ['System.out.println', 'System.out.println(¦);'],
    ['int', 'int ¦ = '],
    ['String', 'String ¦ = '],
    ['boolean', 'boolean ¦ = '],
    ['if', 'if (¦) {\n\t\n}'],
    ['else if', 'else if (¦) {\n\t\n}'],
    ['else', 'else {\n\t¦\n}'],
    ['for', 'for (int i = 1; i <= ¦; i++) {\n\t\n}'],
    ['while', 'while (¦) {\n\t\n}'],
    ['repeat', 'repeat(¦)'],
    ['true', 'true'],
    ['false', 'false'],
  ],
  cs: [
    ['Console.WriteLine', 'Console.WriteLine(¦);'],
    ['int', 'int ¦ = '],
    ['string', 'string ¦ = '],
    ['bool', 'bool ¦ = '],
    ['var', 'var ¦ = '],
    ['if', 'if (¦)\n{\n\t\n}'],
    ['else if', 'else if (¦)\n{\n\t\n}'],
    ['else', 'else\n{\n\t¦\n}'],
    ['for', 'for (int i = 1; i <= ¦; i++)\n{\n\t\n}'],
    ['while', 'while (¦)\n{\n\t\n}'],
    ['true', 'true'],
    ['false', 'false'],
  ],
  pseudo: [
    ['出力', '出力(¦)'],
    ['整数型', '整数型: ¦'],
    ['文字列型', '文字列型: ¦'],
    ['論理型', '論理型: ¦'],
    ['整数型の配列', '整数型の配列: ¦ ← {}'],
    ['要素数', '要素数(¦)'],
    ['return', 'return '],
    ['if', 'if (¦)\n\t\nendif'],
    ['elseif', 'elseif (¦)\n\t'],
    ['else', 'else\n\t¦'],
    ['endif', 'endif'],
    ['for', 'for (i を 1 から ¦ まで 1 ずつ増やす)\n\t\nendfor'],
    ['endfor', 'endfor'],
    ['while', 'while (¦)\n\t\nendwhile'],
    ['endwhile', 'endwhile'],
    ['do', 'do\n\t¦\nwhile ()'],
    ['mod', 'mod '],
    ['and', 'and '],
    ['or', 'or '],
    ['not', 'not '],
    ['true', 'true'],
    ['false', 'false'],
  ],
};
// ローマ字や読みで打ち始めても、日本語の命令が出るようにする
const READINGS = { 出力: ['shutsu', 'syutu', 'output', 'しゅつ'], 整数型: ['seisu', 'int', 'せい'], 文字列型: ['moji', 'string', 'もじ'], 論理型: ['ronri', 'bool', 'ろん'] };

const WORD = /[A-Za-z_$.][A-Za-z0-9_$.]*$|[ぁ-んァ-ヶー一-龠]+$/u;
const NAME = /\b[A-Za-z_][A-Za-z0-9_]*\b/g;
const QUOTES = { python: `"'`, js: `"'\``, java: '"', cs: '"', pseudo: '"' };

/** 行の終わりが文字列の中かどうか。開いた引用符と同じ種類で閉じるまでを文字列とみなし、\ の次の文字は飛ばす */
export function inString(lang, line) {
  let open = '';
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i];
    if (open) {
      if (c === '\\') i += 1;
      else if (c === open) open = '';
    } else if (QUOTES[lang].includes(c)) {
      open = c;
    }
  }
  return open !== '';
}
const LIMIT = 6;

/** カーソルの前にある、打ちかけの単語 */
export function currentWord(before) {
  const line = before.slice(before.lastIndexOf('\n') + 1);
  return line.match(WORD)?.[0] ?? '';
}

/** 候補の一覧。打ちかけの単語が無いとき・文字列の中では出さない */
export function suggest(lang, before, source = before) {
  const word = currentWord(before);
  if (!word) return [];
  const line = before.slice(before.lastIndexOf('\n') + 1);
  if (inString(lang, line)) return [];
  const lower = word.toLowerCase();
  const list = [];
  const add = (label, text, kind) => {
    if (list.length < LIMIT && !list.some((c) => c.label === label) && label !== word) list.push({ label, text, kind });
  };
  const snippets = SNIPPETS[lang] || [];
  // 1) 大文字小文字まで合う命令 2) 大文字小文字を問わず合う命令 3) 読みで合う命令 4) 自分で作った変数
  for (const [label, text] of snippets) if (label.startsWith(word)) add(label, text, 'snippet');
  for (const [label, text] of snippets) if (label.toLowerCase().startsWith(lower)) add(label, text, 'snippet');
  for (const [label, text] of snippets) if ((READINGS[label] || []).some((r) => r.startsWith(lower))) add(label, text, 'snippet');
  // 「.」の後ろだけで始まる命令（console.log の log、"★".repeat の repeat）
  const tail = word.includes('.') ? word.slice(word.lastIndexOf('.') + 1) : null;
  if (tail !== null) {
    for (const [label, text] of snippets) if (label.startsWith(word) || (tail && label.startsWith(tail) && !label.includes('.'))) add(label, text, 'snippet');
  }
  const names = new Set();
  const rest = source.slice(0, before.length - word.length) + source.slice(before.length);
  for (const m of rest.matchAll(NAME)) names.add(m[0]);
  const reserved = new Set(snippets.map(([label]) => label));
  for (const name of [...names].sort()) {
    if (name.length >= 2 && !reserved.has(name) && name.toLowerCase().startsWith(lower)) add(name, name, 'name');
  }
  return list;
}

/**
 * 候補を確定する。打ちかけの単語を置きかえ、2行目からは今の行の字下げをそろえる。
 * 戻り値はエディタの新しい中身とカーソルの位置
 */
export function accept(value, cursor, item, unit = '    ') {
  const before = value.slice(0, cursor);
  let word = currentWord(before);
  // 「"★".re」のような「.」の後ろだけを打っているときは、「.」の後ろだけを置きかえる
  if (word.includes('.') && !item.label.includes('.')) word = word.slice(word.lastIndexOf('.') + 1);
  const start = cursor - word.length;
  const line = before.slice(before.lastIndexOf('\n') + 1);
  const indent = line.match(/^ */)[0];
  let text = item.text.replace(/\t/g, unit).replace(/\n/g, `\n${indent}`);
  let caret = text.indexOf('¦');
  if (caret < 0) {
    // ¦ が無いひな形は、最初の空の行（中身を書く場所）か、末尾にカーソルを置く
    const blank = text.indexOf(`\n${indent}${unit}\n`);
    caret = blank >= 0 ? blank + 1 + indent.length + unit.length : text.length;
  } else {
    text = text.replace('¦', '');
  }
  return { value: value.slice(0, start) + text + value.slice(cursor), cursor: start + caret };
}

/**
 * Enter を押したときの動き。カーソルの後ろが「:」「)」「) {」などの閉じる記号だけなら、行末まで進んでから改行する。
 * さらに次の行がひな形の空の行（字下げだけ）なら、改行を足さずにその行の末尾へ移る。
 * 戻り値: { pos: 改行を入れる（または移る）位置, newline: 改行を入れるか }
 */
export function enterTarget(value, cursor) {
  const lineEnd = value.indexOf('\n', cursor) < 0 ? value.length : value.indexOf('\n', cursor);
  const rest = value.slice(cursor, lineEnd);
  const lineStart = value.lastIndexOf('\n', cursor - 1) + 1;
  const head = value.slice(lineStart, cursor);
  // ブロックの始まりの行（if・for・while など）で、後ろに文字列が無ければ、行の途中でも行末へ進む
  const opener = !/["'`]/.test(rest) && (/[{:]\s*$/.test(rest) || (/^\s*(if|elseif|else if|while|for)\b/.test(head) && /\)\s*$/.test(rest)));
  if (cursor === lineEnd || !(/^[\s)\]:;{]*$/.test(rest) || opener)) return { pos: cursor, newline: true };
  const indent = value.slice(lineStart).match(/^ */)[0].length;
  const nextEnd = value.indexOf('\n', lineEnd + 1) < 0 ? value.length : value.indexOf('\n', lineEnd + 1);
  const next = value.slice(lineEnd + 1, nextEnd);
  if (lineEnd < value.length && /^ +$/.test(next) && next.length > indent) return { pos: nextEnd, newline: false };
  return { pos: lineEnd, newline: true };
}
