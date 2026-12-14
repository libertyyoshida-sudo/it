import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scorePrompt, scoreTask, rank,TASKS, ELEMENTS, CATEGORIES, TOOL_FILTERS, filterTasks, sortTasks, groupTasks, currentCategories } from '../site/js/dojo.js';
import { STAGE_IDS } from '../site/js/stages.js';

test('空や一言のプロンプトは低い点', () => {
  assert.ok(scorePrompt('').score < 20);
  assert.equal(rank(scorePrompt('メール書いて').score).label, 'C');
});

test('お手本はすべて S ランク（6要素がそろう）', () => {
  for (const t of TASKS) {
    const r = scorePrompt(t.sample);
    assert.equal(r.missing.length, 0, `${t.id}: ${r.missing.map((m) => m.label).join(',')}`);
    assert.equal(rank(r.score).label, 'S', t.id);
  }
});

test('足りない要素を教えてくれる', () => {
  const r = scorePrompt('あなたは営業のプロです。新商品の紹介文を作成してください。');
  const missing = r.missing.map((m) => m.id);
  assert.ok(r.hits.includes('role') && r.hits.includes('task'));
  assert.ok(missing.includes('format'));
});

test('お題のIDは重複せず、ステージが正しい', () => {
  assert.equal(new Set(TASKS.map((t) => t.id)).size, TASKS.length);
  for (const t of TASKS) assert.ok(STAGE_IDS.includes(t.stage), t.id);
  assert.equal(ELEMENTS.length, 6);
});

test('お題には category と 1〜3 の level がある', () => {
  const ids = CATEGORIES.map((c) => c.id);
  for (const t of TASKS) {
    assert.ok(ids.includes(t.category), t.id);
    assert.ok([1, 2, 3].includes(t.level), t.id);
  }
});

const checked = { checks: [{ id: 'source', label: '出典', hint: '', re: /(出典|URL)/ }, { id: 'date', label: '時点', hint: '', re: /時点/ }] };

test('scoreTask: 追加チェックの達成と未達成を分ける。点数は scorePrompt と同じ', () => {
  const text = 'あなたは調査の専門家です。料金を出典つきの表にしてください。';
  const { checks, ...base } = scoreTask(checked, text);
  assert.deepEqual(checks.hits, ['source']);
  assert.deepEqual(checks.missing.map((c) => c.id), ['date']);
  assert.deepEqual(base, scorePrompt(text));
});

test('scoreTask: checks のないお題は追加チェックが空', () => {
  assert.deepEqual(scoreTask({}, '出典を教えて').checks, { hits: [], missing: [] });
});

test('どのお題にも追加チェックが2つあり、お手本はすべて達成し、空欄は未達成', () => {
  for (const t of TASKS) {
    assert.equal(new Set(t.checks.map((c) => c.id)).size, 2, t.id);
    assert.ok(t.checks.every((c) => c.label && c.hint && !c.re.global), t.id);
    assert.deepEqual(scoreTask(t, t.sample).checks.missing.map((c) => c.id), [], t.id);
    assert.deepEqual(scoreTask(t, '').checks.hits, [], t.id);
  }
});

const task = (id, tool,category = 'chat', level = 1, stage = 'ip') => ({ id, tool, category, level, stage });
const ids = (list) => list.map((t) => t.id);

test('filterTasks: tool の文字列に含まれるお題だけを残す', () => {
  const list = [task('a', 'ChatGPT / Gemini'), task('b', 'Claude Code（CLAUDE.md）/ Codex'), task('c', 'Meta AI'), task('d', 'Claude')];
  assert.deepEqual(ids(filterTasks(list, 'all')), ['a', 'b', 'c', 'd']);
  assert.deepEqual(ids(filterTasks(list, 'gemini')), ['a']);
  assert.deepEqual(ids(filterTasks(list, 'claude')), ['b', 'd']);
  assert.deepEqual(ids(filterTasks(list, 'agent')), ['b']);
  assert.deepEqual(ids(filterTasks(list, 'meta')), ['c']);
  assert.ok(TOOL_FILTERS.every((f) => Array.isArray(f.words)));
});

test('sortTasks: level 順、同じ level はステージ順。元の配列は変えない', () => {
  const list = [task('a', '', 'chat', 2, 'ip'), task('b', '', 'chat', 1, 'fe'), task('c', '', 'chat', 1, 'ip')];
  assert.deepEqual(ids(sortTasks(list)), ['c', 'b', 'a']);
  assert.deepEqual(ids(list), ['a', 'b', 'c']);
});

test('groupTasks: カテゴリ順にまとめ、鍵つきを分けて挑戦済みを数える', () => {
  const list = [task('a', '', 'work', 1, 'ip'), task('b', '', 'chat', 1, 'g'), task('c', '', 'chat', 2, 'ip')];
  const groups = groupTasks(list, ['ip'], { c: 0 });
  assert.deepEqual(groups.map((g) => [g.id, g.tried, g.total, ids(g.open), ids(g.locked)]),
    [['chat', 1, 2, ['c'], ['b']], ['work', 0, 1, ['a'], []]]);
});

test('currentCategories: お題がある最後の開放ステージのカテゴリを返す', () => {
  const list = [task('a', '', 'work', 1, 'ip'), task('b', '', 'agent', 1, 'genai'), task('c', '', 'chat', 1, 'genai')];
  assert.deepEqual(currentCategories(list, ['school', 'ip']), ['work']);
  assert.deepEqual(currentCategories(list, ['ip', 'genai', 'g']), ['agent', 'chat']);
  assert.deepEqual(currentCategories(list, ['school']), []);
});

