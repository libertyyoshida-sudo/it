// 科目Bトレーニング: 擬似言語を、ITパスポートレベルから基本情報技術者・科目Bの本番レベルまで、5段階で練習する。
// 読んで結果を選ぶ「トレース」と、自分で書く「ライティング」。問題は subjectb-data.js。
import { LANGS } from './langs.js';
import { judge } from './program.js';
import { codeEditor } from './editor.js';
import { LEVELS, PROBLEMS } from './subjectb-data.js';

const lang = LANGS.pseudo;
const WHO = { hinata: 'hinata', kernel: 'kernel', mirai: 'mirai' };

export const subjectb = {
  id: 'subjectb',
  stage: 'school',
  title: '科目B 擬似言語トレーニング（レベル別）',
  cards: ['ip-algo', 'school-j1-array', 'school-j1-search', 'school-j1-sort', 'fe-binsearch', 'fe-sort', 'fe-recursion'],
  steps: PROBLEMS.map((p) => ({ id: p.id, title: p.title })),
  mount(el, api) {
    const { h } = api;
    let level = LEVELS.find((l) => PROBLEMS.filter((p) => p.level === l.id).some((p) => !api.isDone(p.id))) || LEVELS[0];
    let problem = PROBLEMS.find((p) => p.level === level.id && !api.isDone(p.id)) || PROBLEMS.find((p) => p.level === level.id);
    const drafts = new Map();

    const levelButtons = LEVELS.map((l) => h('button', { type: 'button', class: 'goal', onclick: () => openLevel(l) }));
    const intro = h('p', { class: 'note' });
    const tabs = h('div', { class: 'goal-picker' });
    const title = h('h2', { class: 'q' });
    const body = h('div', {});
    const talk = h('div', {});

    const inLevel = () => PROBLEMS.filter((p) => p.level === level.id);
    const drawTabs = () => {
      LEVELS.forEach((l, i) => {
        const all = PROBLEMS.filter((p) => p.level === l.id);
        levelButtons[i].textContent = `${l.name} ${all.filter((p) => api.isDone(p.id)).length}/${all.length}`;
        levelButtons[i].classList.toggle('on', l === level);
        levelButtons[i].setAttribute('aria-pressed', String(l === level));
      });
      intro.textContent = `${level.exam}　${level.desc}`;
      tabs.replaceChildren(...inLevel().map((p, i) => {
        const b = h('button', { type: 'button', class: `goal${p === problem ? ' on' : ''}`, onclick: () => open(p) },
          `${api.isDone(p.id) ? '✅' : `${i + 1}.`} ${p.kind === 'trace' ? '👀' : '✍️'} ${p.title}`);
        b.setAttribute('aria-pressed', String(p === problem));
        return b;
      }));
    };
    const praise = (p, extra) => {
      const gained = api.complete(p.id);
      talk.replaceChildren(h('div', { class: 'feedback ok', role: 'status' }, h('p', {}, `${extra}${gained ? `　+${gained} XP` : ''}`)), api.bubble(WHO[p.who], p.talk));
      drawTabs();
    };

    // 読んで結果を選ぶ
    const traceView = (p) => {
      const result = h('p', { class: 'sub', role: 'status' });
      return [
        h('p', { class: 'note' }, 'このコードを、上から1行ずつ追いかけよう。変数の中身を紙に書くとミスしにくいよ。'),
        h('pre', { class: 'code', translate: 'no' }, p.code),
        h('p', { class: 'note' }, p.ask),
        h('div', { class: 'choices' }, p.choices.map((c, n) => h('button', { type: 'button', class: 'btn choice', translate: 'no', onclick: () => {
          if (n === p.answer) {
            result.textContent = '';
            praise(p, '⭕ 正解！');
          } else {
            result.textContent = '❌ もう一度。1行ずつ、変数の中身を書き出してみよう。';
          }
        } }, c))),
        result,
      ];
    };

    // 自分で書く
    const writeView = (p) => {
      const ed = codeEditor({ h, getLang: () => lang, langId: () => 'pseudo', onInput: (v) => drafts.set(p.id, v), onRun: () => execute() });
      const output = h('pre', { class: 'code', translate: 'no' }, '（まだ実行していません）');
      const result = h('p', { class: 'sub', role: 'status' });
      const start = h('button', { type: 'button', class: 'btn btn-primary' }, '▶ 実行する');
      const reset = h('button', { type: 'button', class: 'btn quiet' }, '最初に戻す');
      const execute = () => {
        const r = lang.run(ed.editor.value);
        const verdict = judge({ use: p.use, expected: p.expected }, r, lang);
        output.textContent = r.output || '（表示なし）';
        result.textContent = `${verdict.ok ? '✅' : '❌'} ${verdict.message}`;
        if (verdict.ok) praise(p, '正解！');
      };
      ed.editor.value = drafts.get(p.id) ?? p.starter;
      ed.drawSymbols();
      start.addEventListener('click', execute);
      reset.addEventListener('click', () => {
        drafts.delete(p.id);
        open(p);
      });
      return [
        h('p', { class: 'note' }, p.task),
        h('p', { class: 'note' }, '目標の表示（これと同じになれば正解）'), h('pre', { class: 'code', translate: 'no' }, p.expected),
        h('p', { class: 'note' }, `${lang.note}　1文字打つと候補が出ます（タップか Tab で確定）。`),
        ed.editor, ed.hints, ed.symbols, h('div', { class: 'row' }, start, ed.indent, reset),
        h('p', { class: 'note' }, '実行結果'), output, result,
        h('details', { class: 'sample' }, h('summary', {}, '書き方の例を見る'), h('pre', { translate: 'no' }, p.answer)),
      ];
    };

    const open = (p) => {
      problem = p;
      title.textContent = p.title;
      body.replaceChildren(...(p.kind === 'trace' ? traceView(p) : writeView(p)));
      talk.replaceChildren();
      drawTabs();
    };
    const openLevel = (l) => {
      level = l;
      open(inLevel().find((p) => !api.isDone(p.id)) || inLevel()[0]);
    };

    open(problem);
    el.append(
      h('p', { class: 'note' }, '擬似言語は、基本情報技術者試験（科目B）で使われる、試験のための書き方です。配列の要素番号は、試験の問題文の注記どおり 1 から始まります。'),
      h('p', { class: 'note' }, 'レベル'), h('div', { class: 'goal-picker' }, levelButtons), intro, tabs, title, body, talk);
  },
};
