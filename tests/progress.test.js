import { test } from 'node:test';
import assert from 'node:assert/strict';
import { streak, levelInfo, stageProgress, unlockedStages, currentStage, planSession, ratingOf, weakDomains, shuffleChoices, dayKey, labList, groupLabsByStage } from '../site/js/progress.js';
import { CARDS } from '../site/js/content/index.js';
import { STAGE_IDS, UNLOCK_RATIO } from '../site/js/stages.js';

const learned = (now = 0) => ({ due: now + 86400000, interval: 1, ease: 2.5, reps: 1, lapses: 0 });

test('dayKey はローカル日付を YYYY-MM-DD にする', () => {
  assert.equal(dayKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('連続日数: 今日未学習でも昨日までの連続を保ち、途切れたら0', () => {
  assert.equal(streak(['2026-12-11', '2026-12-12', '2026-12-13'], '2026-12-13'), 3);
  assert.equal(streak(['2026-12-11', '2026-12-12'], '2026-12-13'), 2);
  assert.equal(streak(['2026-12-10'], '2026-12-13'), 0);
  assert.equal(streak(['2026-02-28', '2026-03-01'], '2026-03-01'), 2);
});

test('レベルは経験値で上がり、次のレベルまでの量を返す', () => {
  assert.equal(levelInfo(0).level, 1);
  assert.equal(levelInfo(40).level, 2);
  assert.equal(levelInfo(160).level, 3);
  const lv = levelInfo(100);
  assert.ok(lv.into >= 0 && lv.into < lv.need);
  assert.equal(typeof levelInfo(1e6).title, 'string');
});

test('最初は ITパスポートだけ開いていて、60%こなすと次が開く', () => {
  assert.deepEqual(unlockedStages(CARDS, {}), ['school', 'ip']);
  const ip = CARDS.filter((c) => c.stage === 'ip');
  const need = Math.ceil(ip.length * UNLOCK_RATIO);
  const st = Object.fromEntries(ip.slice(0, need - 1).map((c) => [c.id, learned()]));
  assert.deepEqual(unlockedStages(CARDS, st), ['school', 'ip']);
  st[ip[need - 1].id] = learned();
  assert.deepEqual(unlockedStages(CARDS, st), ['school', 'ip', 'sg', 'sc']);
  assert.deepEqual(unlockedStages(CARDS, {}, { all: true }), STAGE_IDS);
});

test('教材が増えて割合が下がっても、到達したステージや学んだステージは閉じない', () => {
  const sg = CARDS.find((c) => c.stage === 'sg');
  assert.deepEqual(unlockedStages(CARDS, { [sg.id]: learned() }), ['school', 'ip', 'sg', 'sc']);
  assert.deepEqual(unlockedStages(CARDS, {}, { keep: ['fe'] }), ['school', 'ip', 'sg', 'sc', 'fe']);
  assert.deepEqual(unlockedStages(CARDS, {}, { keep: [null, 'no-such'] }), ['school', 'ip']);
});

test('手前のステージが60%未満でも、維持したステージを60%こなせば次が開く', () => {
  const sg = CARDS.filter((c) => c.stage === 'sg');
  const st = Object.fromEntries(sg.slice(0, Math.ceil(sg.length * UNLOCK_RATIO)).map((c) => [c.id, learned()]));
  assert.deepEqual(unlockedStages(CARDS, st), ['school', 'ip', 'sg', 'sc', 'fe']);
  assert.deepEqual(unlockedStages(CARDS, st, { keep: ['sg'] }), ['school', 'ip', 'sg', 'sc', 'fe']);
});

test('stageProgress は覚えた数を数える', () => {
  const ip = CARDS.filter((c) => c.stage === 'ip');
  const p = stageProgress(CARDS, { [ip[0].id]: learned() });
  assert.equal(p.ip.learned, 1);
  assert.equal(p.ip.total, ip.length);
});

test('5分なら5問。期限の来た復習を優先し、残りを新しいカードで埋める', () => {
  const now = 10 * 86400000;
  const ip = CARDS.filter((c) => c.stage === 'ip');
  const states = { [ip[3].id]: { ...learned(), due: now - 1 }, [ip[4].id]: { ...learned(), due: now + 99999 } };
  const q = planSession(CARDS, states, now, { minutes: 5, unlocked: ['ip'] });
  assert.equal(q.length, 5);
  assert.equal(q[0], ip[3].id);
  assert.ok(!q.includes(ip[4].id), '期限前の復習は出さない');
  assert.equal(new Set(q).size, q.length);
});

test('開いていないステージのカードは出さず、分野で絞れる', () => {
  const q = planSession(CARDS, {}, 0, { minutes: 60, unlocked: ['ip'] });
  assert.ok(q.every((id) => id.startsWith('ip-')));
  const net = planSession(CARDS, {}, 0, { minutes: 60, unlocked: ['ip', 'sg', 'fe'], focus: 'network' });
  assert.ok(net.length > 0 && net.every((id) => CARDS.find((c) => c.id === id).domain === 'network'));
});

const study = (stage, n) => Object.fromEntries(CARDS.filter((c) => c.stage === stage).slice(0, n).map((c) => [c.id, { ...learned(), due: 99 * 86400000 }]));
const stagesOf = (ids) => ids.map((id) => CARDS.find((c) => c.id === id).stage);
const enough = (stage) => Math.ceil(CARDS.filter((c) => c.stage === stage).length * UNLOCK_RATIO);

test('新しいカードは今のステージを中心に、前のステージを4枚に1枚まで混ぜる', () => {
  const q = planSession(CARDS, study('ip', enough('ip')), 0, { minutes: 5, unlocked: ['ip', 'sg'] });
  assert.deepEqual(stagesOf(q), ['sg', 'sg', 'sg', 'sg', 'ip']);
  // 前のステージの割合が下がっていても、開いている一番先が中心
  const grown = planSession(CARDS, study('ip', 3), 0, { minutes: 5, unlocked: ['ip', 'sg'] });
  assert.deepEqual(stagesOf(grown), ['sg', 'sg', 'sg', 'sg', 'ip']);
});

test('復習があって新しい枠が少ない日も、前のステージを1枚は混ぜる', () => {
  const now = 100 * 86400000;
  const states = study('ip', enough('ip'));
  for (const id of Object.keys(states).slice(0, 2)) states[id] = { ...states[id], due: 0 };
  const q = planSession(CARDS, states, now - 86400000 * 2, { minutes: 5, unlocked: ['ip', 'sg'] });
  assert.deepEqual(stagesOf(q), ['ip', 'ip', 'sg', 'sg', 'ip']);
});

test('経験者モードは、5枚学ぶまで先のステージに中心を移さない', () => {
  const plan = (n) => planSession(CARDS, { ...study('ip', 3), ...study('e', n) }, 0, { minutes: 5, unlocked: STAGE_IDS, expert: true });
  assert.deepEqual(stagesOf(plan(1)), ['ip', 'ip', 'ip', 'ip', 'school']);
  assert.equal(stagesOf(plan(5))[0], 'e');
});

test('記録がなければ全解放でも最初のステージから。今のステージが尽きたら前のステージで埋める', () => {
  const first = planSession(CARDS, {}, 0, { minutes: 5, unlocked: STAGE_IDS, expert: true });
  assert.deepEqual(stagesOf(first), ['ip', 'ip', 'ip', 'ip', 'school']);
  const done = { ...study('ip', 3), ...study('sg', CARDS.filter((c) => c.stage === 'sg').length) };
  const q = planSession(CARDS, done, 0, { minutes: 5, unlocked: ['ip', 'sg'] });
  assert.deepEqual(stagesOf(q), ['ip', 'ip', 'ip', 'ip', 'ip']);
});

test('基礎ステージは最初から開き、解放の条件にならない。本編の未学習分より後に混ぜる', () => {
  const done = study('school', CARDS.filter((c) => c.stage === 'school').length);
  assert.deepEqual(unlockedStages(CARDS, done), ['school', 'ip']);
  const q = planSession(CARDS, study('ip', enough('ip')), 0, { minutes: 5, unlocked: ['school', 'ip', 'sg'] });
  assert.deepEqual(stagesOf(q), ['sg', 'sg', 'sg', 'sg', 'ip']);
});

test('ラボ一覧はステージ順で、開いているかと終えたステップ数が分かる', () => {
  const lab = (id, stage) => ({ id, stage, steps: [{ id: 'a' }, { id: 'b' }] });
  const list = labList([lab('x', 'cloud'), lab('y', 'ip')], { y: ['a', 'gone'] }, ['school', 'ip']);
  assert.deepEqual(list.map((v) => [v.lab.id, v.open, v.cleared]), [['y', true, 1], ['x', false, 0]]);
});

test('ratingOf: 不正解は again、正解は good、楽勝は easy', () => {
  assert.equal(ratingOf({ correct: false }), 'again');
  assert.equal(ratingOf({ correct: true }), 'good');
  assert.equal(ratingOf({ correct: true, easy: true }), 'easy');
});

test('weakDomains は間違いの多い分野から返す', () => {
  const [a, b] = CARDS.filter((c) => c.domain === 'network');
  const sec = CARDS.find((c) => c.domain === 'security');
  const st = { [a.id]: { ...learned(), lapses: 2 }, [b.id]: { ...learned(), lapses: 1 }, [sec.id]: { ...learned(), lapses: 1 } };
  assert.equal(weakDomains(CARDS, st)[0], 'network');
});

test('shuffleChoices は正解の位置を追跡する', () => {
  let seed = 0.37;
  const rng = () => (seed = (seed * 9301 + 0.49297) % 1);
  for (let i = 0; i < 20; i++) {
    const r = shuffleChoices(['a', 'b', 'c', 'd'], 2, rng);
    assert.equal(r.choices[r.answer], 'c');
    assert.equal(new Set(r.choices).size, 4);
  }
});

test('寄り道コースは after のステージが開くと開き、本編の解放と現在地に影響しない', () => {
  const sc = CARDS.filter((c) => c.stage === 'sc');
  const all = Object.fromEntries(sc.map((c) => [c.id, learned()]));
  // 学んだコースは開いたままだが、それだけで本編は先に進まない
  assert.deepEqual(unlockedStages(CARDS, all), ['school', 'ip', 'sc']);
  assert.equal(currentStage(['school', 'ip', 'sg', 'sc']), 'sg');
  assert.equal(currentStage(['sc']), 'sc');
});

test('寄り道コースの新しいカードは、そのコースを選んだときだけ出る。復習はいつでも出る', () => {
  const stageOf = (id) => CARDS.find((c) => c.id === id).stage;
  const mixed = planSession(CARDS, {}, 0, { minutes: 120, unlocked: ['school', 'ip', 'sg', 'sc'] });
  assert.ok(mixed.every((id) => stageOf(id) !== 'sc'));
  const only = planSession(CARDS, {}, 0, { minutes: 5, unlocked: ['sc'] });
  assert.equal(only.length, 5);
  assert.ok(only.every((id) => stageOf(id) === 'sc'));
  const [card] = CARDS.filter((c) => c.stage === 'sc');
  const due = planSession(CARDS, { [card.id]: { ...learned(), due: 0 } }, 1, { minutes: 5, unlocked: ['school', 'ip', 'sg', 'sc'] });
  assert.equal(due[0], card.id);
});

test('groupLabsByStage: ステージごとにまとめ、全ステップを終えた数を数える', () => {
  const lab = (id, stage) => ({ id, stage, steps: [{ id: 'a' }, { id: 'b' }] });
  const list = labList([lab('x', 'cloud'), lab('y', 'ip'), lab('z', 'ip')], { y: ['a', 'b'], z: ['a'] }, ['school', 'ip']);
  const groups = groupLabsByStage(list);
  assert.deepEqual(groups.map((g) => [g.stage, g.open, g.done, g.total]), [['ip', true, 1, 2], ['cloud', false, 0, 1]]);
  assert.deepEqual(groups[0].labs.map((l) => l.lab.id), ['y', 'z']);
  assert.deepEqual(groupLabsByStage([]), []);
});
