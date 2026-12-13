// 表計算の小さな計算器（字句解析 → 再帰下降）。eval は使わない。
// 対応: 数値・文字列・セル（$つき）・範囲、+ - * / & 、比較、SUM / IF / XLOOKUP
class FormulaError extends Error {}
const fail = (code) => { throw new FormulaError(code); };

const TOKEN = /\s*(?:(\d+(?:\.\d+)?)|"([^"]*)"|(\$?[A-Z]\$?[1-9]\d?)(?![A-Z0-9])|([A-Z]+)(?=\s*\()|(<=|>=|<>|[-+*/&=<>(),:]))/iy;

function tokenize(text) {
  const tokens = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length) {
    const m = TOKEN.exec(text);
    if (!m) fail('#NAME?');
    const [, num, str, ref, name, op] = m;
    if (num != null) tokens.push({ type: 'value', value: Number(num) });
    else if (str != null) tokens.push({ type: 'value', value: str });
    else if (ref) tokens.push({ type: 'ref', value: ref.replaceAll('$', '').toUpperCase() });
    else if (name) tokens.push({ type: 'name', value: name.toUpperCase() });
    else tokens.push({ type: 'op', value: op });
  }
  return tokens;
}

/** 全角で打っても通るようにそろえる */
export const normalize = (input) => String(input).normalize('NFKC').replace(/[“”]/g, '"').trim();

function parse(tokens) {
  let i = 0;
  const peek = (v) => tokens[i]?.type === 'op' && tokens[i].value === v;
  const take = (v) => (peek(v) ? (i++, true) : false);
  const need = (v) => take(v) || fail('#ERROR!');
  const binary = (next, ops) => () => {
    let node = next();
    while (tokens[i]?.type === 'op' && ops.includes(tokens[i].value)) node = { op: tokens[i++].value, left: node, right: next() };
    return node;
  };
  const primary = () => {
    if (take('-')) return { op: '-', left: { value: 0 }, right: primary() };
    if (take('(')) {
      const node = expr();
      need(')');
      return node;
    }
    const t = tokens[i++];
    if (t?.type === 'value') return { value: t.value };
    if (t?.type === 'ref') {
      if (!take(':')) return { ref: t.value };
      const end = tokens[i++];
      if (end?.type !== 'ref') fail('#ERROR!');
      return { range: [t.value, end.value] };
    }
    if (t?.type === 'name') {
      need('(');
      const args = [];
      if (!take(')')) {
        do args.push(expr()); while (take(','));
        need(')');
      }
      return { call: t.value, args };
    }
    return fail('#ERROR!');
  };
  const term = binary(primary, ['*', '/']);
  const sum = binary(term, ['+', '-']);
  const join = binary(sum, ['&']);
  const expr = binary(join, ['=', '<>', '<', '>', '<=', '>=']);
  const tree = expr();
  if (i < tokens.length) fail('#ERROR!');
  return tree;
}

function expand([from, to]) {
  const cols = [from, to].map((r) => r.charCodeAt(0)).sort((a, b) => a - b);
  const rows = [from, to].map((r) => Number(r.slice(1))).sort((a, b) => a - b);
  const out = [];
  for (let r = rows[0]; r <= rows[1]; r++) for (let c = cols[0]; c <= cols[1]; c++) out.push(String.fromCharCode(c) + r);
  return out;
}

// 空のセルは null。計算では0、数字の形をした文字は数にする
const number = (v) => {
  if (v === null) return 0;
  if (typeof v === 'number') return v;
  return typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : fail('#VALUE!');
};
const text = (v) => (v === null ? '' : typeof v === 'boolean' ? String(v).toUpperCase() : String(v));
// 比較は Excel と同じ順（数値 < 文字 < 論理値）。文字は大文字と小文字を区別しない
const rank = (v) => ['number', 'string', 'boolean'].indexOf(typeof v);
function order(a, b) {
  const blank = (other) => ({ number: 0, boolean: false })[typeof other] ?? '';
  const x = a ?? blank(b);
  const y = b ?? blank(a);
  if (rank(x) !== rank(y)) return rank(x) - rank(y);
  const [m, n] = typeof x === 'string' ? [x.toLowerCase(), y.toLowerCase()] : [x, y];
  return m < n ? -1 : m > n ? 1 : 0;
}
const same = (a, b) => order(a, b) === 0;

function compute(node, cells, seen) {
  const one = (n) => compute(n, cells, seen);
  const range = (n) => (n?.range ? expand(n.range).map((a) => cellValue(cells, a, seen)) : fail('#VALUE!'));
  if ('value' in node) return node.value;
  if (node.ref) return cellValue(cells, node.ref, seen);
  if (node.range) return fail('#VALUE!');
  if (node.call === 'SUM') {
    // セル参照と範囲の中の文字は足さない
    return node.args.flatMap((a) => {
      if (a.range) return range(a).filter((v) => typeof v === 'number');
      if (a.ref) return [one(a)].filter((v) => typeof v === 'number');
      return [number(one(a))];
    }).reduce((x, y) => x + y, 0);
  }
  if (node.call === 'IF') {
    if (node.args.length < 2 || node.args.length > 3) fail('#ERROR!');
    const [cond, yes, no] = node.args;
    const test = one(cond);
    if (typeof test === 'boolean' ? test : number(test)) return one(yes);
    return no ? one(no) : false;
  }
  if (node.call === 'XLOOKUP') {
    if (node.args.length < 3 || node.args.length > 4) fail('#ERROR!');
    const key = one(node.args[0]);
    const keys = range(node.args[1]);
    const results = range(node.args[2]);
    if (keys.length !== results.length) fail('#VALUE!');
    const at = keys.findIndex((k) => same(k, key));
    if (at >= 0) return results[at];
    return node.args[3] ? one(node.args[3]) : fail('#N/A');
  }
  if (node.call) return fail('#NAME?');
  const a = one(node.left);
  const b = one(node.right);
  switch (node.op) {
    case '+': return number(a) + number(b);
    case '-': return number(a) - number(b);
    case '*': return number(a) * number(b);
    case '/': return number(b) === 0 ? fail('#DIV/0!') : number(a) / number(b);
    case '&': return text(a) + text(b);
    case '=': return same(a, b);
    case '<>': return !same(a, b);
    case '<': return order(a, b) < 0;
    case '>': return order(a, b) > 0;
    case '<=': return order(a, b) <= 0;
    default: return order(a, b) >= 0;
  }
}

function cellValue(cells, address, seen) {
  const raw = cells[address] ?? '';
  if (raw === '') return null;
  if (typeof raw !== 'string' || !raw.startsWith('=')) return raw;
  if (seen.has(address)) fail('#循環参照');
  seen.add(address);
  const value = compute(parse(tokenize(raw.slice(1))), cells, seen);
  seen.delete(address);
  return value;
}

/** セルの表示値。失敗は #NAME? などの文字列にする */
export function evaluate(cells, address) {
  try {
    let v = cellValue(cells, address, new Set());
    // 数式が空のセルを指すときは 0、空のセルそのものは空欄
    if (v === null) v = String(cells[address] ?? '') === '' ? '' : 0;
    if (typeof v === 'number') return Number(v.toPrecision(12));
    return typeof v === 'boolean' ? String(v).toUpperCase() : v;
  } catch (e) {
    if (e instanceof FormulaError) return e.message;
    throw e;
  }
}

/** 数式を下へコピーする。$ のついた行番号は動かさない */
export const shiftDown = (formula, by) =>
  formula.replace(/"[^"]*"|(\$?[A-Z])(\$?)([1-9]\d?)/gi, (m, col, lock, row) => (col === undefined || lock ? m : `${col}${Number(row) + by}`));
