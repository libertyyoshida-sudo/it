import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appmap, TREE, FILES, FLOW, FLOW_ANSWER, LAYERS } from '../site/js/labs/appmap.js';
import { checkOrder } from '../site/js/labs/webmap.js';
import { CARDS } from '../site/js/content/index.js';

test('どの問題も正解が選択肢の中にあり、理由が書いてある', () => {
  for (const step of appmap.steps.filter((s) => s.questions)) {
    for (const q of step.questions) {
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.choices.length, q.text);
      assert.equal(new Set(q.choices).size, q.choices.length, q.text);
      assert.ok(q.why.length > 5, q.text);
    }
  }
});

test('フォルダの木: ファイルには拡張子・役割・読み手があり、秘密の .env だけは Git に入れない', () => {
  assert.ok(TREE[0].folder);
  for (const f of FILES) for (const k of ['ext', 'role', 'reader']) assert.ok(f[k], `${f.path}.${k}`);
  assert.deepEqual(FILES.filter((f) => !f.commit).map((f) => f.path), ['.env']);
  for (const ext of ['.html', '.css', '.js', '.py', '.sql', '.md']) assert.ok(FILES.some((f) => f.ext === ext), ext);
});

test('画面からDBまでの流れは、全部の段を正しい順で並べると正解', () => {
  assert.deepEqual([...FLOW_ANSWER].sort(), Object.keys(FLOW).sort());
  assert.equal(checkOrder(FLOW_ANSWER, FLOW_ANSWER).ok, true);
  assert.equal(checkOrder(FLOW_ANSWER, ['click', 'server']).ok, false);
  assert.ok(LAYERS.some((l) => /INSERT/.test(l.code)));
});

test('ラボが参照する教材カードがあり、言語と開発の話題を覆っている', () => {
  const ids = new Set(CARDS.map((c) => c.id));
  for (const id of appmap.cards) assert.ok(ids.has(id), id);
  const text = CARDS.filter((c) => c.id.startsWith('fe-lang') || c.id.startsWith('fe-proj') || c.id.startsWith('fe-web') || c.id.startsWith('fe-db-')).map((c) => `${c.title}${c.mania}`).join('');
  for (const word of ['Python', 'TypeScript', 'Java', 'C#', '.NET', 'Swift', 'Kotlin', 'Flutter', 'Electron', 'HTML', 'プレースホルダ', 'ORM', 'マイグレーション', '.csproj', 'VS Code', 'Xcode', '.env']) {
    assert.ok(text.includes(word), word);
  }
});
