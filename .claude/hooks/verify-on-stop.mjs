#!/usr/bin/env node
// Claude Code の Stop フック: 作業を終える前に `npm run check` を実行する。
// 失敗したら exit 2 で終了を止め、失敗の要点だけを Claude に返す（全ログは返さない＝トークン節約）。
// 変更がないとき、またはこのフックで既に一度止めた後は何もしない（無限ループ防止）。
import { execSync, spawnSync } from 'node:child_process';

let input = '';
for await (const chunk of process.stdin) input += chunk;
let payload = {};
try { payload = JSON.parse(input || '{}'); } catch { /* 入力なしでも動く */ }
if (payload.stop_hook_active) process.exit(0);

const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const changed = execSync('git status --porcelain', { cwd, encoding: 'utf8' }).trim();
if (!changed) process.exit(0);

const r = spawnSync('npm run --silent check', { cwd, encoding: 'utf8', shell: true });
if (r.status === 0) process.exit(0);

const lines = `${r.stdout}\n${r.stderr}`.split('\n')
  .filter((l) => /check-static|^- |not ok|Error|expected|actual|# fail/.test(l))
  .slice(0, 40);
console.error(`npm run check が失敗しています。失敗したテストだけを再実行して直してください:\n${lines.join('\n')}`);
process.exit(2);
