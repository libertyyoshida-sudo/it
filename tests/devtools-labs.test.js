import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initRepo, commit, branch, switchTo, merge, isAncestor, GOALS } from '../site/js/labs/gittravel.js';
import { PUZZLES, conflictText, resolve, hasMarkers } from '../site/js/labs/conflict.js';
import { PRS, tap, allFound, verdictOf } from '../site/js/labs/review.js';
import { YAML, KEY_LINES, allRead, pipeline } from '../site/js/labs/actions.js';
import { ORDER, checkOrder, sslPath, MODES, CASES, SERVICES } from '../site/js/labs/cloudflare.js';
import { ROWS, visibleRows } from '../site/js/labs/supabase.js';
import { initDb, createBranch, addColumn, useBranch, compute, query, PLACES } from '../site/js/labs/neon.js';
import { CARDS } from '../site/js/content/index.js';

test('Git模型: コミット→ブランチ→両方で作業→マージで、各ステップの目標を満たす', () => {
  let r = initRepo();
  assert.equal(GOALS.save(r), false);
  r = commit(commit(r, 'a'), 'b');
  assert.ok(GOALS.save(r));
  r = branch(r, 'feature').repo;
  assert.ok(GOALS.branch(r));
  assert.ok(branch(r, 'feature').error, '同じ名前は作れない');
  r = commit(r, 'f1');
  r = switchTo(r, 'main').repo;
  assert.equal(GOALS.work(r), false, 'main がまだ進んでいない');
  r = commit(r, 'm1');
  assert.ok(GOALS.work(r));
  const m = merge(r, 'feature');
  assert.equal(m.kind, 'merge');
  assert.ok(GOALS.merge(m.repo));
  assert.equal(merge(m.repo, 'feature').kind, 'up-to-date');
});

test('Git模型: 片方だけ進んでいれば早送り（新しいコミットはできない）', () => {
  let r = branch(initRepo(), 'feature').repo;
  r = commit(r, 'f1');
  r = switchTo(r, 'main').repo;
  const m = merge(r, 'feature');
  assert.equal(m.kind, 'fast-forward');
  assert.equal(m.repo.order.length, r.order.length);
  assert.equal(m.repo.branches.main, r.branches.feature);
  assert.ok(isAncestor(m.repo, 'c1', m.repo.branches.main));
  assert.equal(GOALS.merge(m.repo), false, '目標はマージコミットを作ること');
  assert.ok(switchTo(r, 'nope').error);
});

test('コンフリクト: 正解だけが印のない意図どおりのファイルになる', () => {
  for (const p of PUZZLES) {
    assert.ok(hasMarkers(conflictText(p)), p.id);
    for (const c of ['ours', 'theirs', 'both', 'merged']) assert.equal(hasMarkers(resolve(p, c)), false, `${p.id} ${c}`);
    assert.ok(['ours', 'theirs', 'both', 'merged'].includes(p.answer), p.id);
    assert.notDeepEqual(resolve(p, p.answer), resolve(p, p.answer === 'ours' ? 'theirs' : 'ours'), p.id);
  }
  assert.throws(() => resolve(PUZZLES[0], 'x'));
  assert.deepEqual(new Set(PUZZLES.map((p) => p.answer)).size, 3, '答えが偏らない');
});

test('PRレビュー: 問題のあるPRは Request changes、無いPRは Approve', () => {
  assert.deepEqual(PRS.map(verdictOf), ['changes', 'changes', 'approve']);
  const pr = PRS[0];
  let found = [];
  for (const l of pr.lines) found = tap(found, pr, l.id).found;
  assert.ok(allFound(pr, found));
  assert.equal(found.length, pr.lines.filter((l) => l.bad).length);
  assert.equal(tap(found, pr, 'nope').line, null);
  assert.ok(allFound(PRS[2], []));
});

test('Actions: 大事な行を全部読むと完了、失敗した step 以降は実行されずマージできない', () => {
  assert.ok(KEY_LINES.length >= 5);
  assert.equal(allRead(KEY_LINES.slice(1)), false);
  assert.ok(allRead(YAML.map((l) => l.id)));
  const ok = pipeline([['a', true], ['b', true]]);
  assert.deepEqual(ok, { runs: [{ name: 'a', status: 'success' }, { name: 'b', status: 'success' }], passed: true, canMerge: true });
  const ng = pipeline([['a', false], ['b', true]]);
  assert.deepEqual(ng.runs.map((r) => r.status), ['failure', 'skipped']);
  assert.equal(ng.canMerge, false);
  assert.equal(pipeline([['a', false]], { required: false }).canMerge, true);
});

test('Cloudflare: 順番の判定、SSLモード、使い分け', () => {
  assert.deepEqual(checkOrder([]), { ok: true, done: false });
  assert.equal(checkOrder(['ns']).ok, false);
  assert.ok(checkOrder(ORDER.map((o) => o.id)).done);
  const strict = sslPath('strict');
  assert.ok(strict.front && strict.back && strict.verified && strict.works);
  assert.equal(sslPath('flexible').works, false, 'Flexible はHTTPS転送のサーバーでループする');
  assert.equal(sslPath('full').verified, false);
  assert.throws(() => sslPath('x'));
  assert.equal(MODES.length, 4);
  const ids = SERVICES.map(([id]) => id);
  for (const c of CASES) assert.ok(ids.includes(c.answer), c.id);
});

test('Supabase: RLSなしは全部、ポリシーなしは0件、ポリシーありは自分だけ、service_role は素通り', () => {
  assert.equal(visibleRows(ROWS, { rls: false, user: 'aoi' }).length, ROWS.length);
  assert.equal(visibleRows(ROWS, { rls: true, policy: false, user: 'aoi' }).length, 0);
  const mine = visibleRows(ROWS, { rls: true, policy: true, user: 'ren' });
  assert.ok(mine.length > 0 && mine.every((r) => r.user_id === 'ren'));
  assert.equal(visibleRows(ROWS, { rls: true, policy: true, user: 'aoi', key: 'service_role' }).length, ROWS.length);
});

test('Neon: ブランチの変更は本番に影響せず、5分で停止し、次のクエリはコールドスタート', () => {
  let db = createBranch(initDb(), 'dev');
  assert.equal(db.current, 'dev');
  db = addColumn(db, 'phone');
  assert.ok(db.branches.dev.columns.includes('phone'));
  assert.equal(db.branches.main.columns.includes('phone'), false);
  assert.equal(useBranch(db, 'nope'), db);
  assert.equal(createBranch(db, 'dev'), db);
  assert.equal(compute(0, 4), 'active');
  assert.equal(compute(0, 5), 'suspended');
  const r = query({ last: 0, after: 5 }, 6);
  assert.equal(r.coldStart, true);
  assert.equal(query(r.state, 7).coldStart, false);
  assert.equal(PLACES.filter((p) => p[2]).length, 1);
});

test('実務ツールのステージに30枚以上のカードがあり、主要なツールをカバーする', () => {
  const dt = CARDS.filter((c) => c.stage === 'devtools');
  assert.ok(dt.length >= 30);
  for (const w of ['git add', 'rebase', 'Request changes', 'runs-on', 'Full (strict)', 'R2', 'auth.uid()', 'service_role', 'scale to zero', '-pooler', '.env.example']) {
    assert.ok(dt.some((c) => `${c.mania}${c.easy}${c.code || ''}${c.q}${c.choices.join('')}`.includes(w)), w);
  }
});
