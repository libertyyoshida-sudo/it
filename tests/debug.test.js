import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { debug, answerOf, traceOf, isFixed, splitCode, LANGS, LOOP, SLOT } from '../site/js/labs/debug.js';

const variants = (s) => [s.bug, ...s.choices];

test('Python・JavaScript・SQLが4問ずつあり、解説がそろっている', () => {
  for (const [lang] of LANGS) assert.equal(debug.steps.filter((s) => s.lang === lang).length, 4, lang);
  assert.equal(debug.steps.length, 12);
  for (const s of debug.steps) {
    for (const k of ['title', 'task', 'hinata', 'kernel', 'mirai']) assert.ok(s[k].length >= 3, `${s.id}.${k}`);
    assert.equal(splitCode(s).length, 2, s.id);
    assert.equal(new Set(variants(s).map((v) => v.text)).size, s.choices.length + 1, s.id);
    for (const v of variants(s)) for (const row of v.rows) assert.equal(row.length, s.cols.length, `${s.id}: ${v.text}`);
  }
});

test('正解だけが目的の結果になる', () => {
  for (const s of debug.steps) {
    const { out } = answerOf(s);
    assert.notEqual(out, LOOP, s.id);
    assert.deepEqual(variants(s).filter((v) => v.out === out), [answerOf(s)], s.id);
    assert.equal(traceOf(s, null), s.bug);
    assert.equal(isFixed(s, null), false);
    assert.equal(isFixed(s, s.answer), true);
  }
});

test('JavaScriptの結果データは、実際の動きと一致する', () => {
  const format = (v) => (Array.isArray(v) ? `[${v.join(', ')}]` : String(v));
  for (const s of debug.steps.filter((x) => x.lang === 'js')) {
    for (const v of variants(s)) {
      const logs = [];
      const context = { console: { log: (x) => logs.push(format(x)) } };
      const exec = () => runInNewContext(s.code.replace(SLOT, () => v.text), context, { timeout: 500 });
      if (v.out === LOOP) assert.throws(exec, /timed out|string length/, `${s.id}: ${v.text}`);
      else {
        exec();
        assert.deepEqual(logs, [v.out], `${s.id}: ${v.text}`);
      }
    }
  }
});
