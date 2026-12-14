// 変数・if・for・print だけの小さな Python 風言語。文字列を解析して木にし、自前でたどる（eval は使わない）。
// 対応する書き方は Python と同じ結果にし、それ以外はエラーにする。
export const LIMITS = { source: 2000, depth: 50, steps: 10000, lines: 200, output: 5000, string: 1000, calls: 100, array: 500 };

export class MiniError extends Error {
  constructor(line, message) {
    super(message);
    this.line = line;
  }
}
export const fail = (line, message) => {
  throw new MiniError(line, message);
};

const KEYWORDS = new Set(['if', 'elif', 'else', 'for', 'in', 'and', 'or', 'not', 'True', 'False']);
const RESERVED = new Set(['while', 'def', 'return', 'class', 'import', 'from', 'break', 'continue', 'pass', 'None', 'is', 'lambda', 'try', 'except', 'finally', 'raise', 'with', 'as', 'global', 'nonlocal', 'del', 'yield', 'assert', 'async', 'await']);
const BUILTINS = new Set(['print', 'range']);
const ESCAPES = { n: '\n', t: '\t', '\\': '\\', "'": "'", '"': '"' };
const TOKEN = /[ \t]+|#.*|([0-9][A-Za-z0-9_.]*)|([A-Za-z_][A-Za-z0-9_]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\*\*=?|\/\/=|==|!=|<=|>=|\+=|-=|\*=|\/\/|[+\-*/%<>=(),:])/y;

function readString(raw, line) {
  return raw.slice(1, -1).replace(/\\(.)/g, (_, c) => {
    if (!Object.hasOwn(ESCAPES, c)) fail(line, `\\${c} は使えません`);
    return ESCAPES[c];
  });
}

export function tokenize(source) {
  const tokens = [];
  const indents = [0];
  let line = 0;
  const push = (t, v) => tokens.push({ t, v, line });
  for (const text of source.split(/\r\n?|\n/)) {
    line += 1;
    if (/^\s*(#.*)?$/.test(text)) continue;
    const indent = text.length - text.replace(/^ +/, '').length;
    if (/\s/.test(text[indent])) fail(line, '字下げは半角スペースで入れてください（タブや全角スペースは使えません）');
    if (indent > indents.at(-1)) {
      indents.push(indent);
      push('indent');
    }
    while (indent < indents.at(-1)) {
      indents.pop();
      push('dedent');
    }
    if (indent !== indents.at(-1)) fail(line, '字下げの幅が、前の行とそろっていません');

    TOKEN.lastIndex = indent;
    let depth = 0;
    while (TOKEN.lastIndex < text.length) {
      const at = TOKEN.lastIndex;
      const m = TOKEN.exec(text);
      if (!m) {
        const c = text[at];
        if (c === '"' || c === "'") fail(line, '文字列が閉じられていません');
        if (c.codePointAt(0) > 127) fail(line, `「${c}」は使えません。記号・数字・変数名は半角で書きます`);
        fail(line, `「${c}」は使えません`);
      }
      const [, num, name, str, op] = m;
      if (num !== undefined) {
        if (!/^(0+|[1-9][0-9]*)$/.test(num)) fail(line, `「${num}」は使えません（整数だけ。先頭の0や小数は不可）`);
        if (!Number.isSafeInteger(Number(num))) fail(line, '数が大きすぎます');
        push('num', Number(num));
      } else if (name !== undefined) {
        if (RESERVED.has(name)) fail(line, `「${name}」はこのラボでは使えません（変数・if・for・print だけ）`);
        push(KEYWORDS.has(name) ? 'kw' : 'name', name);
      } else if (str !== undefined) {
        push('str', readString(str, line));
      } else if (op !== undefined) {
        if (op === '/') fail(line, '「/」は使えません。割り算の商は // 、あまりは % です');
        if (op.startsWith('**') || op === '//=') fail(line, `「${op}」はこのラボでは使えません`);
        if (op === '(') depth += 1;
        if (op === ')') depth -= 1;
        push('op', op);
      }
    }
    if (depth > 0) fail(line, '「(」が閉じられていません（かっこは同じ行で閉じます）');
    push('nl');
  }
  while (indents.length > 1) {
    indents.pop();
    push('dedent');
  }
  push('eof');
  return tokens;
}

export function parse(source) {
  if (source.length > LIMITS.source) fail(1, `コードは${LIMITS.source}文字までです`);
  const tokens = tokenize(source);
  let pos = 0;
  let depth = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];
  const is = (v) => (peek().t === 'op' || peek().t === 'kw') && peek().v === v;
  const accept = (v) => (is(v) ? next() : null);
  const expect = (v, message) => accept(v) || fail(peek().line, message);
  // 候補のうち1つだけを読む（ops.map(accept) だと、続く記号まで読んでしまう）
  const acceptAny = (ops) => (ops.some(is) ? next() : null);
  const endLine = () => (peek().t === 'nl' ? next() : fail(peek().line, '行の書き方が正しくありません（1行に1つの命令を書きます）'));
  const nest = (fn) => {
    if (++depth > LIMITS.depth) fail(peek().line, '入れ子が深すぎます');
    const node = fn();
    depth -= 1;
    return node;
  };

  const atom = () => {
    const token = next();
    if (token.t === 'num' || token.t === 'str') return { type: 'value', value: token.v };
    if (token.t === 'kw' && (token.v === 'True' || token.v === 'False')) return { type: 'value', value: token.v === 'True' };
    if (token.t === 'name') {
      if (BUILTINS.has(token.v)) fail(token.line, `${token.v} はここでは使えません`);
      if (is('(')) fail(token.line, `関数は print と range だけです（${token.v} は使えません）`);
      if (peek().t === 'str') fail(token.line, 'f文字列などは使えません。print("合計", total) のように「,」で並べます');
      return { type: 'name', name: token.v, line: token.line };
    }
    if (token.t === 'op' && token.v === '(') {
      const node = nest(expr);
      expect(')', '「)」が足りません');
      return node;
    }
    return fail(token.line, '式が足りないか、書き方が正しくありません');
  };
  const unary = () => {
    const token = accept('-') || accept('+');
    return token ? { type: 'unary', op: token.v, arg: nest(unary), line: token.line } : atom();
  };
  const binary = (ops, operand) => () => {
    let node = operand();
    let token;
    while ((token = acceptAny(ops))) node = { type: 'binary', op: token.v, left: node, right: operand(), line: token.line };
    return node;
  };
  const arith = binary(['+', '-'], binary(['*', '//', '%'], unary));
  const comparison = () => {
    const first = arith();
    const rest = [];
    let token;
    while ((token = acceptAny(['==', '!=', '<=', '>=', '<', '>']))) rest.push({ op: token.v, right: arith(), line: token.line });
    return rest.length ? { type: 'compare', first, rest } : first;
  };
  const not = () => (accept('not') ? { type: 'not', arg: nest(not) } : comparison());
  const and = binary(['and'], not);
  const expr = binary(['or'], and);

  const args = () => {
    const list = [];
    while (!is(')')) {
      list.push(expr());
      if (!accept(',')) break;
    }
    expect(')', '「)」か「,」が足りません');
    return list;
  };
  const block = () => {
    expect(':', '行の終わりに「:」が必要です');
    if (peek().t !== 'nl') fail(peek().line, '「:」のあとは改行して、次の行を字下げします');
    next();
    if (peek().t !== 'indent') fail(peek().line, '「:」の次の行は字下げします');
    next();
    return nest(() => {
      const body = [];
      while (peek().t !== 'dedent') body.push(statement());
      next();
      return body;
    });
  };
  const variable = (token) => {
    if (token.t !== 'name' || BUILTINS.has(token.v)) fail(token.line, '変数名は半角の英字か _ で始めます（if や print などは使えません）');
    return token.v;
  };
  const statement = () => {
    const token = peek();
    const { line } = token;
    if (token.t === 'indent') fail(line, '字下げがよけいです');
    if (accept('if')) {
      const branches = [{ test: expr(), body: block() }];
      while (accept('elif')) branches.push({ test: expr(), body: block() });
      return { type: 'if', branches, orelse: accept('else') ? block() : null, line };
    }
    if (accept('for')) {
      const name = variable(next());
      expect('in', 'for は「for 変数 in range(...):」の形で書きます');
      const range = next();
      if (range.t !== 'name' || range.v !== 'range' || !accept('(')) fail(line, 'for は「for 変数 in range(...):」の形で書きます');
      const list = args();
      if (list.length < 1 || list.length > 3) fail(line, 'range の数は1〜3個です');
      return { type: 'for', name, args: list, body: block(), line };
    }
    if (token.t === 'name' && token.v === 'print') {
      next();
      expect('(', 'print は print(...) の形で、かっこを付けます');
      const list = args();
      endLine();
      return { type: 'print', args: list, line };
    }
    if (token.t === 'name') {
      const name = variable(next());
      const op = acceptAny(['=', '+=', '-=', '*=']);
      if (!op) fail(line, `「${name}」の行が命令になっていません（代入は =、表示は print）`);
      const value = expr();
      endLine();
      return { type: 'assign', name, op: op.v, value, line };
    }
    return fail(line, 'この行は命令になっていません（else と elif は、if と同じ字下げで書きます）');
  };

  const program = [];
  while (peek().t !== 'eof') program.push(statement());
  return program;
}

/** お題の条件に使う「書かれた構文」の一覧 */
export function features(program, found = new Set()) {
  for (const node of program) {
    found.add({ assign: 'var', cfor: 'for', do: 'while', callstmt: 'call', aset: 'array' }[node.type] || node.type);
    if (node.type === 'def') {
      features(node.body, found);
      found.add('func');
    }
    if (node.type === 'assign' && /配列$/.test(node.declare || '')) found.add('array');
    if (node.type === 'cfor' && node.init) features([node.init], found);
    if (['for', 'cfor', 'while', 'do'].includes(node.type)) features(node.body, found);
    if (node.type === 'if') {
      if (node.branches.length > 1) found.add('elif');
      if (node.orelse) found.add('else');
      for (const b of node.branches) features(b.body, found);
      features(node.orelse || [], found);
    }
  }
  return found;
}

const typeName = (v) => (Array.isArray(v) ? `${v.length ? typeName(v.flat(Infinity)[0] ?? 0) : ''}の配列` : typeof v === 'string' ? '文字列' : typeof v === 'boolean' ? '真偽値' : '数');

/**
 * 言語ごとのちがい。Python 以外の言語は、それぞれの読み取り部分（cfamily.js・pseudo.js）が同じ形の木を作り、ここで実行する。
 * bool: 真偽値の表示 / repeat: 文字列 * 数 で反復 / concat: 文字列 + 何でも で連結 / strict: === のように型もそろえて比べる
 * stringEq: 文字列どうしを == で比べてよいか（Java は equals を使う）
 */
export const PYTHON = { bool: ['True', 'False'], repeat: true, concat: false, strict: false, stringEq: true, origin: 0 };
const KINDS = { int: 'number', String: 'string', string: 'string', boolean: 'boolean', bool: 'boolean', 整数型: 'number', 文字列型: 'string', 論理型: 'boolean', 整数型の配列: 'object', 文字列型の配列: 'object', 論理型の配列: 'object' };
// 値が、宣言した型に合うか。配列は、中の要素（二次元なら、その中の要素）まですべて調べる
const ELEMENT = { 整数型の配列: 'number', 文字列型の配列: 'string', 論理型の配列: 'boolean' };
function fits(kind, v) {
  if (!Object.hasOwn(ELEMENT, kind)) return typeof v === KINDS[kind];
  return Array.isArray(v) && v.every((e) => (Array.isArray(e) ? fits(kind, e) : typeof e === ELEMENT[kind]));
}
// C# の var は、最初の値から型が決まる
const INFER = { number: 'int', string: 'string', boolean: 'bool' };

function integer(n, line) {
  if (!Number.isSafeInteger(n)) fail(line, '数が大きすぎます');
  return n + 0; // -0 を 0 にする
}
function text(s, line) {
  if (s.length > LIMITS.string) fail(line, `文字列は${LIMITS.string}文字までです`);
  return s;
}

function calculate(op, a, b, line, lang = PYTHON) {
  const show = (v) => (typeof v === 'boolean' ? lang.bool[v ? 0 : 1] : String(v));
  if (typeof a === 'number' && typeof b === 'number') {
    if (op === '+') return integer(a + b, line);
    if (op === '-') return integer(a - b, line);
    if (op === '*') return integer(a * b, line);
    if (b === 0) fail(line, '0で割ることはできません');
    // quot・rem は 0 の方向へ切り捨て（Java・C と同じ）。/ は割り切れるときだけ（小数はこのラボでは扱わない）
    if (op === 'quot') return integer(Math.trunc(a / b), line);
    if (op === 'rem') return integer(a % b, line);
    if (op === '/') return a % b === 0 ? integer(a / b, line) : fail(line, '割り切れないので小数になります。このラボは整数だけです（商は Math.floor(a / b)）');
    // Python の // は切り下げ、% の符号は割る数にそろう
    const r = a % b;
    const down = r !== 0 && r < 0 !== b < 0;
    if (op === '%') return integer(down ? r + b : r, line);
    // 先に a - r（絶対値が a 以下）を割ると、大きな数でも途中で桁があふれない
    return integer((a - r) / b - (down ? 1 : 0), line);
  }
  if (op === '+' && typeof a === 'string' && typeof b === 'string') return text(a + b, line);
  if (op === '+' && lang.concat && (typeof a === 'string' || typeof b === 'string')) return text(show(a) + show(b), line);
  if (op === 'concat') return text(show(a) + show(b), line);
  if (op === 'repeat' && typeof a === 'string' && typeof b === 'number') {
    if (b < 0) fail(line, 'repeat の回数はマイナスにできません');
    if (a.length * b > LIMITS.string) fail(line, `文字列は${LIMITS.string}文字までです`);
    return a.repeat(b);
  }
  if (op === '*' && lang.repeat) {
    const [s, n] = typeof a === 'string' ? [a, b] : [b, a];
    if (typeof s === 'string' && typeof n === 'number') {
      if (s.length * n > LIMITS.string) fail(line, `文字列は${LIMITS.string}文字までです`);
      return s === '' || n <= 0 ? '' : s.repeat(n);
    }
  }
  const sign = { quot: '÷', rem: lang.bool[0] === 'True' ? '%' : 'mod' }[op] || op;
  return fail(line, `${typeName(a)}と${typeName(b)}は「${sign}」で計算できません`);
}

function compare(op, a, b, line, lang = PYTHON) {
  if (op === '==' || op === '!=') {
    if (!lang.stringEq && (typeof a === 'string' || typeof b === 'string')) fail(line, 'Java の文字列は == ではなく equals で比べます（このラボでは扱いません）');
    if (lang.strict) {
      const same = typeof a === typeof b && a === b;
      return op === '==' ? same : !same;
    }
    // Python では True == 1、文字列と数はいつも等しくない
    const same = (typeof a === 'string') === (typeof b === 'string') && (typeof a === 'string' ? a === b : Number(a) === Number(b));
    return op === '==' ? same : !same;
  }
  if (typeof a !== 'number' || typeof b !== 'number') fail(line, `大小を比べられるのは数どうしです（${typeName(a)}と${typeName(b)}）`);
  if (op === '<') return a < b;
  if (op === '>') return a > b;
  return op === '<=' ? a <= b : a >= b;
}

// 関数から return で戻るときに投げる（エラーではない）
class Return {
  constructor(value) {
    this.value = value;
  }
}

export function execute(program, output, lang = PYTHON) {
  const origin = lang.origin ?? 0; // 配列の最初の要素番号（擬似言語は1）
  const show = (v, line) => {
    if (Array.isArray(v)) fail(line, '配列はそのまま表示できません。要素を1つずつ（a[1] のように）表示します');
    return typeof v === 'boolean' ? lang.bool[v ? 0 : 1] : String(v);
  };
  const funcs = new Map(program.filter((n) => n.type === 'def').map((n) => [n.name, n]));
  let calls = 0;
  // 変数の置き場所。JavaScript と Java は { } ごとに新しい場所を作る（ブロックスコープ）。Python と擬似言語は1つだけ
  const scope = () => ({ vars: new Map(), kinds: new Map(), consts: new Set() }); // kinds: 型を宣言した変数 → 型名
  let scopes = [scope()];
  const find = (name) => scopes.findLast((sc) => sc.vars.has(name) || sc.kinds.has(name));
  let steps = 0;
  let size = 0;
  const tick = (line) => {
    if (++steps > LIMITS.steps) fail(line, `実行が${LIMITS.steps}回を超えたので止めました。くり返しの回数を確かめよう`);
  };
  const lookup = (name, line) => {
    const sc = find(name);
    if (sc?.vars.has(name)) return sc.vars.get(name);
    return fail(line, sc ? `変数 ${name} にはまだ値が入っていません` : `変数 ${name} はまだ作られていません（文字として表示するなら " " で囲みます）`);
  };
  const store = (name, v, line) => {
    const sc = find(name) || scopes.at(-1);
    const kind = sc.kinds.get(name);
    if (KINDS[kind] && !fits(kind, v)) fail(line, `${name} は ${kind} の変数なので、${typeName(v)}は入れられません`);
    sc.vars.set(name, v);
  };
  const declare = (node) => {
    const top = scopes.at(-1);
    if (lang.scoped && (top.vars.has(node.name) || top.kinds.has(node.name))) fail(node.line, `${node.name} はこのブロックですでに宣言されています`);
    if (lang.noShadow && find(node.name)) fail(node.line, `Java では、外側と同じ名前の変数 ${node.name} を宣言できません`);
    // 先に名前だけを登録してから初期値を計算する（let x = x + 1 は外側の x ではなく、まだ値のない内側の x を読む）
    top.kinds.set(node.name, node.declare);
    top.vars.delete(node.name);
    if (node.isConst) top.consts.add(node.name);
    else top.consts.delete(node.name);
    if (!node.value) return;
    const v = value(node.value);
    if (node.declare === 'var') top.kinds.set(node.name, INFER[typeof v]);
    store(node.name, v, node.line);
  };
  // { } の中を、新しい置き場所で実行する
  const inner = (body) => {
    if (!lang.scoped) return block(body);
    scopes.push(scope());
    block(body);
    return scopes.pop();
  };

  // 配列の要素番号を確かめて、[値, 位置] を返す
  const element = (array, n, line) => {
    if (!Array.isArray(array)) fail(line, `${typeName(array)}に [ ] は付けられません（配列だけです）`);
    if (typeof n !== 'number') fail(line, '要素番号には整数を入れます');
    if (n < origin || n >= array.length + origin) fail(line, `要素番号 ${n} は範囲の外です（${origin}から${array.length + origin - 1}まで）`);
    return [array[n - origin], n - origin];
  };
  const call = (node) => {
    if (node.name === '要素数') {
      const a = value(node.args[0]);
      if (!Array.isArray(a)) fail(node.line, '要素数 には配列を入れます');
      return a.length;
    }
    const f = funcs.get(node.name);
    if (!f) fail(node.line, `関数 ${node.name} は定義されていません`);
    if (node.args.length !== f.params.length) fail(node.line, `関数 ${node.name} には引数が${f.params.length}個必要です（${node.args.length}個渡しています）`);
    const args = node.args.map(value);
    if (++calls > LIMITS.calls) fail(node.line, `関数の呼び出しが${LIMITS.calls}回を超えました。再帰が終わらないか、確かめよう`);
    const saved = scopes;
    scopes = [saved[0], scope()];
    let result;
    try {
      f.params.forEach((p, i) => {
        scopes.at(-1).kinds.set(p.name, p.kind);
        store(p.name, args[i], node.line);
      });
      block(f.body);
    } catch (e) {
      if (!(e instanceof Return)) throw e;
      result = e.value;
    } finally {
      scopes = saved;
      calls -= 1;
    }
    if (f.ret) {
      if (result === undefined) fail(node.line, `関数 ${f.name} は return で値を返します`);
      if (!fits(f.ret, result)) fail(node.line, `関数 ${f.name} は ${f.ret} を返す約束なので、${typeName(result)}は返せません`);
    } else if (result !== undefined) fail(node.line, `関数 ${f.name} は値を返さない約束です`);
    return result;
  };

  const value = (node) => {
    switch (node.type) {
      case 'value': return node.value;
      case 'name': return lookup(node.name, node.line);
      case 'not': return !value(node.arg);
      case 'array': {
        const items = node.items.map(value);
        if (items.length > LIMITS.array) fail(node.line, `配列は${LIMITS.array}個までです`);
        if (items.some((v) => typeof v !== typeof items[0])) fail(node.line, '配列の要素は、すべて同じ型にそろえます');
        return items;
      }
      case 'index': return element(value(node.array), value(node.index), node.line)[0];
      case 'call': return call(node);
      case 'unary': {
        const v = value(node.arg);
        if (typeof v !== 'number') fail(node.line, `${typeName(v)}に「${node.op}」は付けられません`);
        return node.op === '-' ? integer(-v, node.line) : v;
      }
      case 'compare': {
        let left = value(node.first);
        for (const { op, right, line } of node.rest) {
          const r = value(right);
          if (!compare(op, left, r, line, lang)) return false;
          left = r;
        }
        return true;
      }
      default: {
        const left = value(node.left);
        // and / or は Python と同じく、True/False ではなく値そのものを返す
        if (node.op === 'and') return left ? value(node.right) : left;
        if (node.op === 'or') return left || value(node.right);
        return calculate(node.op, left, value(node.right), node.line, lang);
      }
    }
  };

  const truthy = (node, line) => {
    const v = value(node);
    if (lang !== PYTHON && typeof v !== 'boolean') fail(line, '条件には、比べる式（x > 0 など）を書きます');
    return v;
  };
  const loop = (node, test, body, after) => {
    while (test()) {
      tick(node.line);
      inner(body);
      if (after) block([after]);
    }
  };
  const block = (body) => {
    for (const node of body) {
      tick(node.line);
      if (node.type === 'assign') {
        if (node.declare) {
          declare(node);
          continue;
        }
        if (find(node.name)?.consts.has(node.name)) fail(node.line, `${node.name} は const なので、値を変えられません（変えるなら let）`);
        const v = value(node.value);
        store(node.name, node.op === '=' ? v : calculate(node.op.slice(0, -1), lookup(node.name, node.line), v, node.line, lang), node.line);
      } else if (node.type === 'def') {
        continue; // 関数の定義は、はじめに集めてある
      } else if (node.type === 'return') {
        throw new Return(node.value ? value(node.value) : undefined);
      } else if (node.type === 'callstmt') {
        value(node.call);
      } else if (node.type === 'aset') {
        const arr = value(node.array);
        const [old, at] = element(arr, value(node.index), node.line);
        const v = value(node.value);
        if (typeof v !== typeof old) fail(node.line, `この配列には${typeName(old)}を入れます（${typeName(v)}は入れられません）`);
        arr[at] = v;
      } else if (node.type === 'cfor') {
        // for (let i …) の i は、この for の中だけの変数
        if (lang.scoped) scopes.push(scope());
        if (node.init) block([node.init]);
        loop(node, () => truthy(node.test, node.line), node.body, node.update);
        if (lang.scoped) scopes.pop();
      } else if (node.type === 'while') {
        loop(node, () => truthy(node.test, node.line), node.body);
      } else if (node.type === 'do') {
        let first = true;
        loop(node, () => {
          if (!first) return truthy(node.test, node.line);
          first = false;
          return true;
        }, node.body);
      } else if (node.type === 'print') {
        const out = `${node.args.map((a) => show(value(a), node.line)).join(' ')}\n`;
        size += out.length;
        if (output.length >= LIMITS.lines || size > LIMITS.output) fail(node.line, '表示が多すぎるので止めました');
        output.push(out);
      } else if (node.type === 'if') {
        const hit = node.branches.find((b) => (lang === PYTHON ? value(b.test) : truthy(b.test, node.line)));
        inner(hit ? hit.body : node.orelse || []);
      } else {
        const n = node.args.map(value);
        if (n.some((v) => typeof v !== 'number')) fail(node.line, 'range には数を入れます');
        const [start, stop, step] = n.length === 1 ? [0, n[0], 1] : [n[0], n[1], n[2] ?? 1];
        if (step === 0) fail(node.line, 'range の3番目（間隔）は0にできません');
        for (let i = start; step > 0 ? i < stop : i > stop; i += step) {
          tick(node.line);
          store(node.name, i, node.line);
          block(node.body);
        }
      }
    }
  };
  block(program);
}

/** 実行して、表示された文字とエラーを返す。エラーの前に表示した分は残る */
export function run(source, read = parse, lang = PYTHON) {
  const output = [];
  let program = [];
  let error = null;
  try {
    program = read(source);
    execute(program, output, lang);
  } catch (e) {
    if (!(e instanceof MiniError)) throw e;
    error = { line: e.line, message: e.message };
  }
  return { output: output.join(''), error, features: features(program) };
}
