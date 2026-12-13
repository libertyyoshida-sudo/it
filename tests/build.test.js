import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stamp, versionOf, build } from '../scripts/build-pages.mjs';

test('同梱ファイルへの参照にだけ版番号を付ける', () => {
  assert.equal(stamp(`import { a } from './data.js';`, 'v1'), `import { a } from './data.js?v=v1';`);
  assert.equal(stamp('<script type="module" src="js/app.js"></script>', 'v1'), '<script type="module" src="js/app.js?v=v1"></script>');
  assert.equal(stamp('<link rel="stylesheet" href="styles.css">', 'v1'), '<link rel="stylesheet" href="styles.css?v=v1">');
  assert.equal(stamp("`img/chars/${id}.svg`", 'v1'), "`img/chars/${id}.svg`", 'テンプレート文字列は対象外');
  assert.equal(stamp('"https://example.com/x.js"', 'v1'), '"https://example.com/x.js"');
});

test('内容が変われば版番号も変わる', () => {
  assert.notEqual(versionOf(['a']), versionOf(['b']));
  assert.equal(versionOf(['a']), versionOf(['a']));
});

test('site/ を丸ごと変換して、すべての import に同じ版番号が付く', () => {
  const out = mkdtempSync(join(tmpdir(), 'pg-'));
  const v = build(fileURLToPath(new URL('../site', import.meta.url)), out);
  const html = readFileSync(join(out, 'index.html'), 'utf8');
  assert.ok(html.includes(`js/app.js?v=${v}`));
  assert.ok(html.includes(`styles.css?v=${v}`));
  const app = readFileSync(join(out, 'js/app.js'), 'utf8');
  const imports = [...app.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
  assert.ok(imports.length >= 5);
  for (const i of imports) assert.ok(i.endsWith(`?v=${v}`), i);
});
