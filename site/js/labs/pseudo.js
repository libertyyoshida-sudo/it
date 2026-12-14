// 基本情報技術者試験（科目B）の擬似言語の小さなサブセット。読んで minipy.js と同じ形の木を作る（eval は使わない）。
// 記述形式は IPA の試験問題冊子の「擬似言語の記述形式」に合わせる。試験に表示命令はないので、このラボでは 出力(…) を足している。
import { fail, LIMITS } from './minipy.js';

// origin: 配列の最初の要素番号。試験の擬似言語では、断りがなければ1から
export const PSEUDO_LANG = { bool: ['true', 'false'], repeat: false, concat: false, strict: false, stringEq: true, origin: 1 };

const TYPES = { 整数型: '整数型', 文字列型: '文字列型', 論理型: '論理型', 整数型の配列: '整数型の配列', 文字列型の配列: '文字列型の配列', 論理型の配列: '論理型の配列' };
// 関数の名前と引数の数（読みはじめる前に集める。呼び出しのほうが先に書かれていてもよい）
let FUNCS = new Map();
// 打ちにくい記号は、半角の書き方でも受け付ける（表示は試験の記号で説明する）
const ALIASES = { '<-': '←', '*': '×', '/': '÷', '!=': '≠', '<=': '≦', '>=': '≧', '≤': '≦', '≥': '≧', '−': '-', '＝': '=', '（': '(', '）': ')', '，': ',' };
const KEYWORDS = new Set(['and', 'or', 'not', 'mod', 'true', 'false']);
const TOKEN = /[ \t\u3000]+|([0-9][A-Za-z0-9_.]*)|(要素数|[A-Za-z_][A-Za-z0-9_]*)|("(?:\\.|[^"\\])*")|(<-|!=|<=|>=|[←×÷≠≦≧≤≥＝（），−+\-*/<>=(),{}\[\]])/y;
const ESCAPES = { n: '\n', '\\': '\\', '"': '"' };

function tokenize(text, line) {
  const tokens = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length) {
    const at = TOKEN.lastIndex;
    const m = TOKEN.exec(text);
    if (!m) {
      const c = text[at];
      if (c === '"') fail(line, '文字列が閉じられていません');
      if (c === "'") fail(line, '文字列は " " で囲みます');
      fail(line, `「${c}」はここでは使えません`);
    }
    const [, num, name, str, op] = m;
    if (num !== undefined) {
      if (!/^(0|[1-9][0-9]*)$/.test(num)) fail(line, `「${num}」は使えません（整数だけ）`);
      if (!Number.isSafeInteger(Number(num))) fail(line, '数が大きすぎます');
      tokens.push({ t: 'num', v: Number(num) });
    } else if (name !== undefined) {
      tokens.push({ t: KEYWORDS.has(name) ? 'kw' : 'name', v: name });
    } else if (str !== undefined) {
      tokens.push({ t: 'str', v: str.slice(1, -1).replace(/\\(.)/g, (_, c) => (Object.hasOwn(ESCAPES, c) ? ESCAPES[c] : fail(line, `\\${c} は使えません`))) });
    } else if (op !== undefined) {
      tokens.push({ t: 'op', v: ALIASES[op] || op });
    }
  }
  tokens.push({ t: 'end' });
  return tokens;
}

/** 1行の一部（式）を読む。declared にない変数はエラー */
function expression(text, line, declared) {
  const tokens = tokenize(text, line);
  let pos = 0;
  let depth = 0;
  const peek = () => tokens[pos];
  const is = (v) => peek().t !== 'str' && peek().v === v;
  const acceptAny = (ops) => (ops.some(is) ? tokens[pos++] : null);
  const nest = (fn) => {
    if (++depth > LIMITS.depth) fail(line, '入れ子が深すぎます');
    const node = fn();
    depth -= 1;
    return node;
  };
  const atom = () => {
    const token = tokens[pos++];
    if (token.t === 'num' || token.t === 'str') return { type: 'value', value: token.v };
    if (token.t === 'kw' && (token.v === 'true' || token.v === 'false')) return { type: 'value', value: token.v === 'true' };
    if (token.t === 'name') {
      if (is('(')) {
        const arity = token.v === '要素数' ? 1 : FUNCS.get(token.v);
        if (arity === undefined) fail(line, `関数 ${token.v} は定義されていません（定義は「○整数型: ${token.v}(整数型: x)」の形で書きます）`);
        pos += 1;
        const args = [];
        if (!is(')')) {
          do args.push(nest(or)); while (acceptAny([',']));
        }
        if (!acceptAny([')'])) fail(line, '「)」が足りません');
        if (args.length !== arity) fail(line, `関数 ${token.v} には引数が${arity}個必要です（${args.length}個書いています）`);
        return { type: 'call', name: token.v, args, line };
      }
      if (token.v === '要素数') fail(line, '要素数 は 要素数(配列の名前) の形で使います');
      if (!declared.has(token.v)) fail(line, `変数 ${token.v} は「整数型: ${token.v}」のように宣言してから使います`);
      return { type: 'name', name: token.v, line };
    }
    if (token.v === '{') {
      const items = [];
      if (!is('}')) {
        do items.push(nest(or)); while (acceptAny([',']));
      }
      if (!acceptAny(['}'])) fail(line, '「}」が足りません');
      return { type: 'array', items, line };
    }
    if (token.v === '(') {
      const node = nest(or);
      if (!acceptAny([')'])) fail(line, '「)」が足りません');
      return node;
    }
    if (token.v === '←') fail(line, '← は代入です。比べるときは = を使います');
    return fail(line, '式が足りないか、書き方が正しくありません');
  };
  // 配列の要素 a[i]（a[i][j] のように続けてもよい）
  const primary = () => {
    let node = atom();
    while (acceptAny(['['])) {
      const index = nest(or);
      if (!acceptAny([']'])) fail(line, '「]」が足りません');
      node = { type: 'index', array: node, index, line };
    }
    return node;
  };
  // 優先順位（高い順）: 単項（not + −）→ × ÷ mod → + − → 関係 → and → or
  const unary = () => {
    const token = acceptAny(['not', '+', '-']);
    if (!token) return primary();
    const arg = nest(unary);
    return token.v === 'not' ? { type: 'not', arg, line } : { type: 'unary', op: token.v, arg, line };
  };
  const binary = (ops, operand, map) => () => {
    let node = operand();
    let token;
    while ((token = acceptAny(ops))) node = { type: 'binary', op: map[token.v], left: node, right: operand(), line };
    return node;
  };
  const mul = binary(['×', '÷', 'mod'], unary, { '×': '*', '÷': 'quot', mod: 'rem' });
  const add = binary(['+', '-'], mul, { '+': '+', '-': '-' });
  const relation = () => {
    const left = add();
    const token = acceptAny(['=', '≠', '<', '>', '≦', '≧']);
    if (!token) return left;
    const op = { '=': '==', '≠': '!=', '≦': '<=', '≧': '>=' }[token.v] || token.v;
    return { type: 'compare', first: left, rest: [{ op, right: add(), line }] };
  };
  const and = binary(['and'], relation, { and: 'and' });
  const or = binary(['or'], and, { or: 'or' });

  const node = or();
  if (peek().t !== 'end') fail(line, peek().v === '←' ? '← は行の先頭の「変数 ← 式」でだけ使います' : '式の書き方が正しくありません');
  return node;
}

// かっこ・波かっこ・角かっこの外の「,」で区切る（文字列の中の「,」は区切らない）
function splitTop(text) {
  const parts = [];
  let depth = 0;
  let quote = false;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === '"' && text[i - 1] !== '\\') quote = !quote;
    if (quote) continue;
    if ('({[（'.includes(c)) depth += 1;
    if (')}]）'.includes(c)) depth -= 1;
    if ((c === ',' || c === '，') && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

function list(text, line, declared) {
  const parts = splitTop(text);
  if (parts.length === 1 && !parts[0].trim()) return [];
  return parts.map((p) => expression(p, line, declared));
}

// 注釈（「/*」から「*/」まで と 「//」から行末まで）を消す。" " の中の記号は文字としてそのまま残す
export function stripComments(raw, line) {
  let text = '';
  let quote = false;
  for (let i = 0; i < raw.length; i += 1) {
    const c = raw[i];
    if (quote) {
      text += c;
      if (c === '\\') text += raw[++i] ?? '';
      else if (c === '"') quote = false;
    } else if (c === '"') {
      quote = true;
      text += c;
    } else if (raw.startsWith('//', i)) {
      break;
    } else if (raw.startsWith('/*', i)) {
      const close = raw.indexOf('*/', i + 2);
      if (close < 0) fail(line, '注釈 /* */ は同じ行で閉じます');
      text += ' ';
      i = close + 1;
    } else {
      text += c;
    }
  }
  return text;
}

// ○整数型: 名前(整数型: x, 整数型の配列: a)  ← 戻り値の型は、値を返さない関数なら省ける
const DEF = /^[○〇]\s*(?:(\S+?)\s*[:：]\s*)?([A-Za-z_][A-Za-z0-9_]*)\s*[(（](.*)[)）]$/;

function parameters(text, line) {
  if (!text.trim()) return [];
  return text.split(/[,，]/).map((part) => {
    const m = part.trim().match(/^(\S+?)\s*[:：]\s*([A-Za-z_][A-Za-z0-9_]*)$/);
    if (!m || !TYPES[m[1]]) fail(line, '引数は「整数型: x」の形で、「,」で区切って書きます');
    return { name: m[2], kind: TYPES[m[1]] };
  });
}

const FOR = /^([A-Za-z_][A-Za-z0-9_]*)\s*を\s*(.+?)\s*から\s*(.+?)\s*まで\s*(.+?)\s*ずつ\s*(増やす|減らす)$/;
const OPENERS = { if: 'endif', while: 'endwhile', for: 'endfor', do: 'while' };

export function parsePseudo(source) {
  if (source.length > LIMITS.source) fail(1, `コードは${LIMITS.source}文字までです`);
  let declared = new Set();
  const lines = source.split(/\r\n?|\n/).map((raw, i) => {
    const text = stripComments(raw, i + 1);
    return { text: text.trim(), line: i + 1, indent: text.match(/^[ \t\u3000]*/)[0].length };
  });
  FUNCS = new Map();
  for (const { text, line } of lines) {
    const def = text.match(DEF);
    if (!def) continue;
    if (FUNCS.has(def[2]) || def[2] === '要素数') fail(line, `関数 ${def[2]} はすでに定義されています`);
    FUNCS.set(def[2], parameters(def[3], line).length);
  }
  let inFunction = false;
  let pos = 0;
  let depth = 0;
  const words = (text) => text.match(/^(\S+?)\s*(?=\(|（|$|\s)/)?.[1] ?? '';
  const paren = (rest, line, word) => {
    const m = rest.match(/^[(（](.*)[)）]$/);
    if (!m) fail(line, `${word} の条件は ( ) で囲みます（例: ${word} (x > 0)）`);
    return m[1];
  };

  // stops: このブロックを終わらせる語。見つけたら、その行を読まずに返す
  const block = (stops, opener, until = false) => {
    if (++depth > LIMITS.depth) fail(lines[pos - 1]?.line ?? 1, '入れ子が深すぎます');
    const body = [];
    for (;;) {
      if (pos >= lines.length) {
        if (!opener) break;
        fail(opener.line, `${opener.word} に対応する ${OPENERS[opener.word]} がありません`);
      }
      const { text, line, indent } = lines[pos];
      if (!text) {
        pos += 1;
        continue;
      }
      if (until && indent === 0) break; // 関数の中身は、字下げしてある行まで
      const word = words(text);
      if (stops.includes(word)) break;
      if (['endif', 'endwhile', 'endfor', 'elseif', 'else'].includes(word)) fail(line, `${word} に対応する始まりがありません`);
      pos += 1;
      body.push(...[statement(text, line, word)].flat());
    }
    depth -= 1;
    return body;
  };

  const statement = (text, line, word) => {
    const rest = text.slice(word.length).trim();
    if (/^[○〇]/.test(text)) {
      if (inFunction || depth > 1) fail(line, '関数の定義は、プログラムのいちばん外側に書きます');
      const m = text.match(DEF);
      if (!m) fail(line, '関数は「○整数型: max(整数型: a, 整数型: b)」の形で定義します');
      if (m[1] && !TYPES[m[1]]) fail(line, `${m[1]} はこのラボでは使えません（戻り値の型は 整数型・文字列型・論理型）`);
      const params = parameters(m[3], line);
      const outer = declared;
      declared = new Set([...outer, ...params.map((q) => q.name)]);
      inFunction = true;
      const body = block([], null, true);
      inFunction = false;
      declared = outer;
      if (!body.length) fail(line, '関数の中身は、字下げして次の行から書きます');
      return { type: 'def', name: m[2], params, ret: m[1] ? TYPES[m[1]] : null, body, line };
    }
    const typeMatch = text.match(/^(\S+?)\s*[:：]\s*(.*)$/);
    if (typeMatch && /型(の配列)?$/.test(typeMatch[1])) {
      const kind = TYPES[typeMatch[1]];
      if (!kind) fail(line, `${typeMatch[1]} はこのラボでは使えません（整数型・文字列型・論理型と、その配列）`);
      const items = splitTop(typeMatch[2]);
      const nodes = items.map((item) => {
        const m = item.trim().match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(?:(?:←|<-)\s*(.+))?$/);
        if (!m) fail(line, '宣言は「整数型: x」か「整数型: x ← 0」の形で書きます（変数名は半角英字）');
        if (KEYWORDS.has(m[1]) || OPENERS[m[1]]) fail(line, `${m[1]} は変数名に使えません`);
        if (/配列$/.test(kind) && !m[2]) fail(line, '配列は「整数型の配列: a ← {0, 0, 0}」のように、最初の値を書いて作ります');
        const value = m[2] ? expression(m[2], line, declared) : null;
        if (/配列$/.test(kind) && value.type !== 'array' && value.type !== 'name' && value.type !== 'call') fail(line, '配列には {1, 2, 3} の形で値を入れます');
        declared.add(m[1]);
        return { type: 'assign', name: m[1], declare: kind, op: '=', value, line };
      });
      return nodes;
    }
    if (word === 'if') {
      const branches = [{ test: expression(paren(rest, line, 'if'), line, declared), body: block(['elseif', 'else', 'endif'], { word, line }) }];
      let orelse = null;
      for (;;) {
        const { text: t, line: l } = lines[pos];
        const w = words(t);
        pos += 1;
        if (w === 'endif') break;
        if (w === 'elseif') branches.push({ test: expression(paren(t.slice(w.length).trim(), l, 'elseif'), l, declared), body: block(['elseif', 'else', 'endif'], { word, line }) });
        else if (orelse) fail(l, 'else は1つの if に1回だけです');
        else {
          if (t !== 'else') fail(l, 'else の行には else だけを書きます');
          orelse = block(['elseif', 'else', 'endif'], { word, line });
        }
      }
      return { type: 'if', branches, orelse, line };
    }
    if (word === 'while') {
      const test = expression(paren(rest, line, 'while'), line, declared);
      const body = block(['endwhile'], { word, line });
      pos += 1;
      return { type: 'while', test, body, line };
    }
    if (word === 'do') {
      if (rest) fail(line, 'do の行には do だけを書きます');
      const body = block(['while'], { word, line });
      const { text: t, line: l } = lines[pos];
      pos += 1;
      return { type: 'do', body, test: expression(paren(t.slice(5).trim(), l, 'while'), l, declared), line };
    }
    if (word === 'for') {
      const m = paren(rest, line, 'for').trim().match(FOR);
      if (!m) fail(line, 'for は「for (i を 1 から 10 まで 1 ずつ増やす)」の形で書きます');
      const [, name, from, to, by, dir] = m;
      if (!declared.has(name)) fail(line, `変数 ${name} は「整数型: ${name}」のように宣言してから使います`);
      const up = dir === '増やす';
      const node = {
        type: 'cfor',
        init: { type: 'assign', name, op: '=', value: expression(from, line, declared), line },
        test: { type: 'compare', first: { type: 'name', name, line }, rest: [{ op: up ? '<=' : '>=', right: expression(to, line, declared), line }] },
        update: { type: 'assign', name, op: up ? '+=' : '-=', value: expression(by, line, declared), line },
        body: block(['endfor'], { word, line }),
        line,
      };
      pos += 1;
      return node;
    }
    if (word === 'return') {
      if (!inFunction) fail(line, 'return は関数の中でだけ使えます');
      return { type: 'return', value: rest ? expression(rest, line, declared) : null, line };
    }
    if (word === '出力' || /^出力[(（]/.test(text)) {
      const m = text.match(/^出力\s*[(（](.*)[)）]$/);
      if (!m) fail(line, '表示は 出力(式) の形で書きます');
      return { type: 'print', args: list(m[1], line, declared), line };
    }
    const element = text.match(/^([A-Za-z_][A-Za-z0-9_]*\s*\[.*\])\s*(?:←|<-)\s*(.+)$/);
    if (element) {
      const target = expression(element[1], line, declared);
      if (target.type !== 'index') fail(line, '← の左側は「変数」か「配列の要素 a[i]」です');
      return { type: 'aset', array: target.array, index: target.index, value: expression(element[2], line, declared), line };
    }
    const assign = text.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*(?:←|<-)\s*(.+)$/);
    if (assign) {
      if (!declared.has(assign[1])) fail(line, `変数 ${assign[1]} は「整数型: ${assign[1]}」のように宣言してから使います`);
      return { type: 'assign', name: assign[1], op: '=', value: expression(assign[2], line, declared), line };
    }
    if (/^[A-Za-z_][A-Za-z0-9_]*\s*(=|:=)/.test(text)) fail(line, '代入は ← で書きます（= は「等しい」を調べる記号です）');
    if (/^(print|console|System)/.test(text)) fail(line, 'このラボの擬似言語では、表示は 出力(式) です');
    const callee = text.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*[(（]/);
    if (callee && FUNCS.has(callee[1])) return { type: 'callstmt', call: expression(text, line, declared), line };
    return fail(line, 'この行は命令になっていません');
  };

  const program = block([], null);
  return program;
}

/** Enter を押したあとの字下げ。if・elseif・else・for・while・do の行の次は1段深くする */
export function pseudoIndent(before) {
  const line = before.slice(before.lastIndexOf('\n') + 1);
  const indent = line.match(/^ */)[0];
  return /^\s*(?:(?:if|elseif|else|for|while|do)\b|[○〇])/.test(line) ? `${indent}  ` : indent;
}
