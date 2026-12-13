#!/usr/bin/env node
// GitHub Pages 用の公開物を dist/ に作る。依存パッケージなし。
// site/ をコピーし、HTML・JS・CSS 内の同梱ファイルへの参照に内容のハッシュ（?v=…）を付ける。
// 目的: ブラウザが新旧のファイルを混ぜて読み込み、起動に失敗するのを防ぐ（GitHub Pages は10分キャッシュする）。
import { createHash } from 'node:crypto';
import { cpSync, readFileSync, writeFileSync, readdirSync, statSync, rmSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** ファイル群の内容から短いハッシュを作る（純粋関数） */
export function versionOf(contents) {
  const h = createHash('sha256');
  for (const c of contents) h.update(c);
  return h.digest('hex').slice(0, 10);
}

/** 相対パスの .js / .css / .svg 参照に ?v= を付ける（外部URLや既に付いたものは触らない） */
export function stamp(text, v) {
  return text.replace(/(["'])(\.{0,2}\/?(?:[\w-]+\/)*[\w.-]+\.(?:js|css|svg))\1/g, (m, q, path) => {
    if (/^(?:[a-z]+:)?\/\//i.test(path)) return m;
    return `${q}${path}?v=${v}${q}`;
  });
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

export function build(src, dest) {
  rmSync(dest, { recursive: true, force: true });
  cpSync(src, dest, { recursive: true });
  const files = walk(dest);
  const v = versionOf(files.map((f) => relative(dest, f) + '\0' + readFileSync(f, 'utf8')));
  for (const f of files) {
    if (!['.html', '.js', '.css'].includes(extname(f))) continue;
    writeFileSync(f, stamp(readFileSync(f, 'utf8'), v));
  }
  return v;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const v = build(join(root, 'site'), join(root, 'dist'));
  console.log(`build-pages: dist/ を作成しました（版 ${v}）`);
}
