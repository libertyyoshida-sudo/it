// JavaScript・Java・C# の小さなサブセット。文字列を読んで minipy.js と同じ形の木を作る（eval は使わない）。
// 使えるのは 変数・if / else if / else・for・while・表示（console.log / System.out.println / Console.WriteLine）だけ。
import { fail, LIMITS } from './minipy.js';

export const JS_LANG = { bool: ['true', 'false'], repeat: false, concat: true, strict: true, stringEq: true, scoped: true };
export const JAVA_LANG = { bool: ['true', 'false'], repeat: false, concat: true, strict: true, stringEq: false, scoped: true, noShadow: true };
// C# の bool は True / False と表示され、文字列は == で中身を比べられる
export const CS_LANG = { bool: ['True', 'False'], repeat: false, concat: true, strict: true, stringEq: true, scoped: true, noShadow: true };

const DIALECTS = {
  js: {
    name: 'JavaScript',
    eq: ['===', '!=='],
    wrongEq: { '==': '===', '!=': '!==' },
    semicolon: false,
    quotes: /^["']/,
    reserved: ['var', 'function', 'return', 'class', 'import', 'export', 'new', 'this', 'null', 'undefined', 'break', 'continue', 'switch', 'do', 'try', 'catch', 'throw', 'async', 'await', 'of', 'in'],
  },
  java: {
    name: 'Java',
    eq: ['==', '!='],
    wrongEq: { '===': '==', '!==': '!=' },
    semicolon: true,
    quotes: /^"/,
    reserved: ['var', 'public', 'private', 'static', 'void', 'class', 'return', 'new', 'null', 'break', 'continue', 'switch', 'do', 'try', 'catch', 'throw', 'final', 'double', 'float', 'long', 'char', 'import'],
    types: ['int', 'String', 'boolean'],
    print: 'System.out.println(...)',
  },
  cs: {
    name: 'C#',
    eq: ['==', '!='],
    wrongEq: { '===': '==', '!==': '!=' },
    semicolon: true,
    quotes: /^"/,
    reserved: ['public', 'private', 'static', 'void', 'class', 'return', 'new', 'null', 'break', 'continue', 'switch', 'do', 'try', 'catch', 'throw', 'const', 'double', 'float', 'long', 'char', 'decimal', 'using', 'namespace', 'foreach'],
    types: ['int', 'string', 'bool', 'var', 'String'], // String は string の別名（System.String）
    print: 'Console.WriteLine(...)',
    interp: true,
  },
};
DIALECTS.js.print = 'console.log(...)';
const ESCAPES = { n: '\n', t: '\t', '\\': '\\', "'": "'", '"': '"' };
const TOKEN = /[ \t]+|\/\/.*|([0-9][A-Za-z0-9_.]*)|([A-Za-z_$][A-Za-z0-9_$]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(===|!==|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|%=|[+\-*/%<>=!(){};,.])/y;

function tokenize(source, d) {
  const tokens = [];
  let line = 0;
  for (const text of source.split(/\r\n?|\n/)) {
    line += 1;
    let first = true;
    TOKEN.lastIndex = 0;
    while (TOKEN.lastIndex < text.length) {
      const at = TOKEN.lastIndex;
      if (d.interp && text.startsWith('$"', at)) {
        // C# の文字列補間 $"合計 {total}"。{ } の中身は、あとで式として読む
        let i = at + 2;
        while (i < text.length && text[i] !== '"') i += text[i] === '\\' ? 2 : 1;
        if (i >= text.length) fail(line, '文字列が閉じられていません');
        tokens.push({ t: 'interp', v: text.slice(at + 2, i), line, nl: first });
        first = false;
        TOKEN.lastIndex = i + 1;
        continue;
      }
      const m = TOKEN.exec(text);
      if (!m) {
        const c = text[at];
        if (c === '`') fail(line, 'テンプレート文字列（`）はこのラボでは使えません。+ でつなぎます');
        if (c === '"' || c === "'") fail(line, '文字列が閉じられていません');
        if (/\s/.test(c)) fail(line, '全角スペースやタブは使えません');
        if (c.codePointAt(0) > 127) fail(line, `「${c}」は使えません。記号・数字・変数名は半角で書きます`);
        fail(line, `「${c}」は使えません`);
      }
      const [, num, name, str, op] = m;
      const push = (t, v) => {
        tokens.push({ t, v, line, nl: first });
        first = false;
      };
      if (num !== undefined) {
        if (!/^(0|[1-9][0-9]*)$/.test(num)) fail(line, `「${num}」は使えません（整数だけ）`);
        if (!Number.isSafeInteger(Number(num))) fail(line, '数が大きすぎます');
        push('num', Number(num));
      } else if (name !== undefined) {
        if (d.reserved.includes(name)) fail(line, `「${name}」はこのラボでは使えません`);
        push('name', name);
      } else if (str !== undefined) {
        if (!d.quotes.test(str)) fail(line, `${d.name} の文字列は " " で囲みます（' ' は1文字の char 用）`);
        push('str', str.slice(1, -1).replace(/\\(.)/g, (_, c) => (Object.hasOwn(ESCAPES, c) ? ESCAPES[c] : fail(line, `\\${c} は使えません`))));
      } else if (op !== undefined) {
        push('op', op);
      }
    }
  }
  tokens.push({ t: 'eof', line: Math.max(line, 1), nl: true });
  return tokens;
}

export function parseC(source, dialect) {
  const d = DIALECTS[dialect];
  if (source.length > LIMITS.source) fail(1, `コードは${LIMITS.source}文字までです`);
  let tokens = tokenize(source, d);
  const declared = new Set();
  let pos = 0;
  let depth = 0;
  const peek = (k = 0) => tokens[pos + k];
  const next = () => tokens[pos++];
  const is = (v, k = 0) => peek(k).t !== 'str' && peek(k).t !== 'interp' && peek(k).v === v;
  const accept = (v) => (is(v) ? next() : null);
  const acceptAny = (ops) => (ops.some((o) => is(o)) ? next() : null);
  const expect = (v, message) => accept(v) || fail(peek().line, message);
  const nest = (fn) => {
    if (++depth > LIMITS.depth) fail(peek().line, '入れ子が深すぎます');
    const node = fn();
    depth -= 1;
    return node;
  };
  const end = () => {
    if (accept(';')) return;
    if (d.semicolon) fail(peek(-1).line, '文の終わりに「;」が必要です');
    if (!peek().nl && !is('}')) fail(peek().line, '1行に1つの文を書くか、「;」で区切ります');
  };
  const known = (token) => {
    if (!declared.has(token.v)) fail(token.line, dialect === 'js' ? `変数 ${token.v} は let か const で宣言してから使います` : `変数 ${token.v} は int ${token.v} = 0; のように型を付けて宣言してから使います`);
    return token.v;
  };

  const MUL = { '*': '*', '/': dialect === 'js' ? '/' : 'quot', '%': 'rem' };
  const primary = () => {
    const token = next();
    if (token.t === 'num' || token.t === 'str') return { type: 'value', value: token.v };
    if (token.t === 'interp') return interpolation(token);
    if (token.t === 'name' && (token.v === 'true' || token.v === 'false')) return { type: 'value', value: token.v === 'true' };
    if (dialect === 'js' && token.t === 'name' && token.v === 'Math') {
      if (!accept('.') || !accept('floor') || !accept('(')) fail(token.line, 'Math は Math.floor(a / b) の形だけ使えます');
      const arg = nest(expr);
      expect(')', '「)」が足りません');
      // Math.floor(a / b) は、小数を経由せずに切り下げの商（Python の // と同じ）として計算する
      return arg.type === 'binary' && arg.op === '/' ? { ...arg, op: '//' } : arg;
    }
    if (token.t === 'name') {
      if (is('(') || (is('.') && !is('repeat', 1))) fail(token.line, `${token.v} は使えません（このラボの関数は表示だけです）`);
      return { type: 'name', name: known(token), line: token.line };
    }
    if (token.t === 'op' && token.v === '(') {
      const node = nest(expr);
      expect(')', '「)」が足りません');
      return node;
    }
    return fail(token.line, '式が足りないか、書き方が正しくありません');
  };
  const unescape = (raw, line) => raw.replace(/\\(.)/g, (_, e) => (Object.hasOwn(ESCAPES, e) ? ESCAPES[e] : fail(line, `\\${e} は使えません`)));
  // $"合計 {total} 円" を、"合計 " と total と " 円" の連結として読む（{{ と }} は { と } の文字）
  const interpolation = (token) => {
    let node = { type: 'value', value: '' };
    const add = (part) => {
      node = { type: 'binary', op: 'concat', left: node, right: part, line: token.line };
    };
    const raw = token.v;
    let literal = '';
    const flush = () => {
      if (literal) add({ type: 'value', value: unescape(literal, token.line) });
      literal = '';
    };
    for (let i = 0; i < raw.length; i += 1) {
      const c = raw[i];
      if ((c === '{' || c === '}') && raw[i + 1] === c) {
        literal += c;
        i += 1;
      } else if (c === '}') {
        fail(token.line, '「}」を文字として書くときは }} と書きます');
      } else if (c === '{') {
        const close = raw.indexOf('}', i);
        if (close < 0) fail(token.line, '{ に対応する } がありません');
        flush();
        const saved = [tokens, pos];
        tokens = tokenize(raw.slice(i + 1, close), d).map((t) => ({ ...t, line: token.line }));
        pos = 0;
        if (peek().t === 'eof') fail(token.line, '{ } の中に式を書きます');
        add(nest(expr));
        if (peek().t !== 'eof') fail(token.line, '{ } の中の式の書き方が正しくありません');
        [tokens, pos] = saved;
        i = close;
      } else {
        literal += c;
        if (c === '\\') literal += raw[++i] ?? '';
      }
    }
    flush();
    return node;
  };
  const postfix = () => {
    let node = primary();
    while (is('.')) {
      const { line } = next();
      if (!accept('repeat')) fail(line, '「.」のあとに使えるのは repeat(回数) だけです');
      expect('(', 'repeat(回数) の形で書きます');
      const times = nest(expr);
      expect(')', '「)」が足りません');
      node = { type: 'binary', op: 'repeat', left: node, right: times, line };
    }
    return node;
  };
  const unary = () => {
    const token = acceptAny(['!', '-', '+']);
    if (!token) return postfix();
    const arg = nest(unary);
    return token.v === '!' ? { type: 'not', arg, line: token.line } : { type: 'unary', op: token.v, arg, line: token.line };
  };
  const binary = (ops, operand, map = {}) => () => {
    let node = operand();
    let token;
    while ((token = acceptAny(ops))) node = { type: 'binary', op: map[token.v] || token.v, left: node, right: operand(), line: token.line };
    return node;
  };
  const mul = binary(['*', '/', '%'], unary, MUL);
  const add = binary(['+', '-'], mul);
  const relation = () => {
    const left = add();
    const token = acceptAny(['<', '>', '<=', '>=']);
    return token ? { type: 'compare', first: left, rest: [{ op: token.v, right: add(), line: token.line }] } : left;
  };
  const equality = () => {
    let node = relation();
    for (;;) {
      const wrong = acceptAny(Object.keys(d.wrongEq));
      if (wrong) fail(wrong.line, dialect === 'js' ? `JavaScript では ${d.wrongEq[wrong.v]} を使います（${wrong.v} は型を変換してから比べるため）` : `Java の比較は ${d.wrongEq[wrong.v]} です`);
      const token = acceptAny(d.eq);
      if (!token) return node;
      node = { type: 'compare', first: node, rest: [{ op: token.v.startsWith('!') ? '!=' : '==', right: relation(), line: token.line }] };
    }
  };
  const expr = binary(['||'], binary(['&&'], equality, { '&&': 'and' }), { '||': 'or' });

  const args = () => {
    const list = [];
    while (!is(')')) {
      list.push(expr());
      if (!accept(',')) break;
    }
    expect(')', '「)」か「,」が足りません');
    return list;
  };
  const body = () => {
    if (!is('{')) fail(peek().line, '処理は { } で囲みます');
    const { line } = next();
    return nest(() => {
      const list = [];
      while (!is('}')) {
        if (peek().t === 'eof') fail(line, '「{」に対応する「}」が足りません');
        list.push(statement());
      }
      next();
      return list;
    });
  };
  const condition = (word) => {
    expect('(', `${word} の条件は ( ) で囲みます`);
    const test = expr();
    expect(')', '「)」が足りません');
    return test;
  };
  // 宣言・代入・i++ など（for のかっこの中でも使う）
  const simple = () => {
    const token = peek();
    const { line } = token;
    const isType = d.types?.includes(token.v) && peek(1).t === 'name';
    if (isType || (dialect === 'js' && (token.v === 'let' || token.v === 'const'))) {
      next();
      const nameToken = next();
      if (nameToken.t !== 'name' || ['let', 'const', ...(d.types || [])].includes(nameToken.v)) fail(line, '変数名は半角の英字で始めます');
      const kind = d.types ? token.v : null;
      let value = null;
      if (accept('=')) value = expr();
      else if (dialect === 'js' || token.v === 'var') fail(line, `${token.v} ${nameToken.v} = 値 の形で、最初の値も書きます`);
      declared.add(nameToken.v);
      return { type: 'assign', name: nameToken.v, declare: kind || token.v, isConst: token.v === 'const', op: '=', value, line };
    }
    if (d.types && token.t === 'name' && peek(1).t === 'name') fail(line, `型は ${d.types.join('・')} が使えます（${token.v} は使えません）`);
    if (token.t !== 'name') fail(line, 'この行は文になっていません');
    const name = known(next());
    const step = acceptAny(['++', '--']);
    if (step) return { type: 'assign', name, op: `${step.v[0]}=`, value: { type: 'value', value: 1 }, line };
    const op = acceptAny(['=', '+=', '-=', '*=', '/=', '%=']);
    if (!op) fail(line, `「${name}」の行が文になっていません（代入は =）`);
    const mapped = op.v === '=' ? '=' : `${MUL[op.v[0]] || op.v[0]}=`;
    return { type: 'assign', name, op: mapped, value: expr(), line };
  };
  const statement = () => {
    const token = peek();
    const { line } = token;
    if (accept('if')) {
      const branches = [{ test: condition('if'), body: body() }];
      let orelse = null;
      while (accept('else')) {
        if (accept('if')) branches.push({ test: condition('else if'), body: body() });
        else {
          orelse = body();
          break;
        }
      }
      return { type: 'if', branches, orelse, line };
    }
    if (accept('elif') || accept('elseif')) fail(line, `${d.name} では else if と書きます`);
    if (accept('for')) {
      expect('(', 'for は for (初期化; 条件; 更新) { } の形で書きます');
      const init = is(';') ? null : simple();
      expect(';', 'for のかっこの中は「;」で3つに区切ります');
      const test = expr();
      expect(';', 'for のかっこの中は「;」で3つに区切ります');
      const update = simple();
      expect(')', '「)」が足りません');
      return { type: 'cfor', init, test, update, body: body(), line };
    }
    if (accept('while')) return { type: 'while', test: condition('while'), body: body(), line };
    if (dialect === 'js' && is('console')) {
      next();
      if (!accept('.') || !accept('log') || !accept('(')) fail(line, '表示は console.log(...) と書きます');
      const list = args();
      end();
      return { type: 'print', args: list, line };
    }
    if (dialect === 'java' && is('System')) {
      next();
      if (!accept('.') || !accept('out') || !accept('.') || !accept('println') || !accept('(')) fail(line, '表示は System.out.println(...) と書きます');
      const list = args();
      if (list.length > 1) fail(line, 'println に渡せる値は1つです。a + " " + b のように + でつなぎます');
      end();
      return { type: 'print', args: list, line };
    }
    if (dialect === 'cs' && is('Console')) {
      next();
      if (!accept('.') || !accept('WriteLine') || !accept('(')) fail(line, '表示は Console.WriteLine(...) と書きます');
      const list = args();
      if (list.length > 1) fail(line, 'WriteLine に渡せる値は1つです。$"{a} {b}" のように文字列補間を使うか、+ でつなぎます');
      end();
      return { type: 'print', args: list, line };
    }
    if (token.t === 'name' && ['print', 'printf', 'console', 'System', 'Console'].includes(token.v)) fail(line, `表示は ${d.print} です`);
    const node = simple();
    end();
    return node;
  };

  const program = [];
  while (peek().t !== 'eof') {
    if (is('}')) fail(peek().line, '「}」が多すぎます');
    program.push(statement());
  }
  return program;
}

/** Enter を押したあとの字下げ。「{」で終わる行の次は1段深くする */
export function braceIndent(before, unit = '  ') {
  const line = before.slice(before.lastIndexOf('\n') + 1);
  const indent = line.match(/^ */)[0];
  return /\{\s*(\/\/.*)?$/.test(line) ? indent + unit : indent;
}
