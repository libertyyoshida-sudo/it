#!/usr/bin/env node
// 公開サイト（site/）とリポジトリ全体の静的セキュリティ検査。依存パッケージなし。
// - site/ の危険なAPI（innerHTML, eval 等）と外部URL読み込みを禁止
// - index.html に CSP があることを確認
// - リポジトリ全体で秘密情報らしき文字列を検出
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist']);
const TEXT_EXT = new Set(['.js', '.mjs', '.ts', '.html', '.css', '.json', '.md', '.yml', '.yaml', '.txt', '']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (TEXT_EXT.has(extname(name))) out.push(p);
  }
  return out;
}

const errors = [];
const fail = (file, msg) => errors.push(`${relative(ROOT, file)}: ${msg}`);

// 1) site/ のコード規則
const SITE_RULES = [
  [/\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML\s*\(/, 'innerHTML 系は禁止（textContent を使う）'],
  [/\beval\s*\(|new\s+Function\s*\(/, 'eval / new Function は禁止'],
  [/document\.write\s*\(/, 'document.write は禁止'],
  [/\bfetch\s*\(|XMLHttpRequest|WebSocket\s*\(|sendBeacon/, 'フェーズ1のモックは外部通信をしない'],
  [/<script(?![^>]*\bsrc=)[^>]*>/i, 'インラインscriptは禁止（CSPで弾かれる）'],
  [/\son[a-z]+\s*=\s*["']/i, 'HTMLのインラインイベント属性は禁止'],
  [/(src|href)\s*=\s*["']\s*(https?:)?\/\//i, '外部ドメインからの読み込みは禁止（すべて同梱する）'],
];
for (const f of walk(join(ROOT, 'site'))) {
  const text = readFileSync(f, 'utf8');
  for (const [re, msg] of SITE_RULES) {
    if (extname(f) !== '.html' && (msg.includes('インライン'))) continue;
    if (re.test(text)) fail(f, msg);
  }
}
const html = readFileSync(join(ROOT, 'site/index.html'), 'utf8');
const csp = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/);
if (!csp) fail(join(ROOT, 'site/index.html'), 'CSP の meta がない');
else {
  for (const need of ["default-src 'none'", "script-src 'self'", "base-uri 'none'", "form-action 'none'"]) {
    if (!csp[1].includes(need)) fail(join(ROOT, 'site/index.html'), `CSP に ${need} がない`);
  }
  if (/unsafe-inline|unsafe-eval/.test(csp[1])) fail(join(ROOT, 'site/index.html'), 'CSP に unsafe-* がある');
}

// 2) 秘密情報らしき文字列（リポジトリ全体）
const SECRET_RULES = [
  [/sk-ant-[A-Za-z0-9_-]{20,}/, 'Anthropic APIキーらしき文字列'],
  [/AKIA[0-9A-Z]{16}/, 'AWSアクセスキーらしき文字列'],
  [/AIza[0-9A-Za-z_-]{35}/, 'Google APIキーらしき文字列'],
  [/GOCSPX-[0-9A-Za-z_-]{20,}/, 'Google OAuthクライアントシークレットらしき文字列'],
  [/gh[pousr]_[A-Za-z0-9]{36,}/, 'GitHubトークンらしき文字列'],
  [/rnd_[A-Za-z0-9]{20,}/, 'Render APIキーらしき文字列'],
  [/postgres(ql)?:\/\/[^\s:@/]+:[^\s@/]+@/, 'パスワードつきDB接続文字列'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, '秘密鍵'],
];
const SELF = fileURLToPath(import.meta.url);
for (const f of walk(ROOT)) {
  if (f === SELF) continue;
  const text = readFileSync(f, 'utf8');
  for (const [re, msg] of SECRET_RULES) if (re.test(text)) fail(f, msg);
}

if (errors.length) {
  console.error(`check-static: ${errors.length} 件の問題\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log('check-static: OK');
