// キーの組み合わせは 'ctrl+meta+alt+shift+キー' の順の文字列にそろえる（meta は Windows キー / ⌘）
const MODS = ['ctrl', 'meta', 'alt', 'shift'];
export const comboOf = (e) => [...MODS.filter((m) => e[`${m}Key`]), e.key.toLowerCase()].join('+');

const LABELS = {
  win: { ctrl: 'Ctrl', meta: 'Win', alt: 'Alt', shift: 'Shift' },
  mac: { ctrl: 'control', meta: '⌘', alt: 'option', shift: 'shift' },
};
export const labelOf = (combo, os) => combo.split('+').map((k) => LABELS[os][k] ?? (k === 'tab' ? 'Tab' : k.toUpperCase())).join(' + ');

export const isCorrect = (task, os, combo) => task[os].includes(combo);

const both = (key) => ({ win: [`ctrl+${key}`], mac: [`meta+${key}`] });
const KEYS = ['c', 'v', 'x', 'z', 'y', 'a', 's', 'f', 'l', 'q', 'tab'];

export const shortcuts = {
  id: 'shortcuts',
  stage: 'ip',
  title: 'ショートカット道場',
  cards: ['ip-os'],
  steps: [
    {
      id: 'clipboard',
      title: 'コピペ',
      tasks: [
        { text: '選んだ文章をコピーする', ...both('c') },
        { text: 'コピーしたものを貼り付ける', ...both('v') },
        { text: '選んだ文章を切り取る', ...both('x') },
      ],
      hinata: 'コピーは「写し」、切り取りは「お引っ越し」。貼り付けで置くんだよ。',
      kernel: 'クリップボードという一時的な置き場を介するのじゃ。新しくコピーすると、通常の貼り付けは新しい内容になる。',
      mirai: '貼り付ける前に、貼り先を確かめましょう。パスワードや個人情報をチャットに貼る事故は防げます。',
    },
    {
      id: 'undo',
      title: '戻す',
      tasks: [
        { text: '直前の操作を取り消す', ...both('z') },
        { text: '取り消した操作をやり直す', win: ['ctrl+y'], mac: ['meta+shift+z'] },
      ],
      hinata: '間違えても大丈夫。「取り消し」で1つ前に戻れるよ。',
      kernel: 'Undo と Redo じゃ。戻せる回数や割り当てはアプリで異なることがある。',
      mirai: '消してしまったと思ったら、閉じる前にまず取り消し。それでもだめなら版の履歴を探します。',
    },
    {
      id: 'edit',
      title: '探す・保存',
      tasks: [
        { text: '画面の中の言葉を検索する', ...both('f') },
        { text: 'ファイルを保存する', ...both('s') },
        { text: 'すべて選択する', ...both('a') },
      ],
      hinata: 'Find（探す）の F、Save（保存）の S、All（全部）の A と覚えると早いよ。',
      kernel: '多くのアプリで共通の割り当てじゃ。OSやアプリの作法に従うことで、学び直しが減る。',
      mirai: '長い資料は、上から読む前に検索。作業の区切りごとに保存する癖をつけましょう。',
    },
    {
      id: 'switch',
      title: '切替・ロック',
      tasks: [
        { text: '別のアプリに切り替える', win: ['alt+tab'], mac: ['meta+tab'], screenOnly: true },
        { text: 'ブラウザの次のタブに移る（Mac は Safari の場合）', win: ['ctrl+tab'], mac: ['ctrl+tab'], screenOnly: true },
        { text: '席を離れる前に画面をロックする', win: ['meta+l'], mac: ['ctrl+meta+q'], screenOnly: true },
      ],
      hinata: '席を立つときは画面にカギ。おうちの戸締まりと同じだね。',
      kernel: 'これらはOSやブラウザが先に受け取るキーじゃ。Webページ側では通常、検知できん。',
      mirai: '画面ロックは今日から使える対策です。短い離席でも必ずロックしましょう。',
    },
  ],
  mount(el, api) {
    const { h } = api;
    let os = /Mac|iPhone|iPad/.test(globalThis.navigator?.userAgent ?? '') ? 'mac' : 'win';
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let at = 0;
    const held = new Set();

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; open(); } }));
    const osButtons = [['win', 'Windows'], ['mac', 'Mac']].map(([id, name]) => ({ id, button: h('button', { type: 'button', class: 'goal', onclick: () => { os = id; open(); } }, name) }));
    const task = h('h2', { class: 'q' });
    const count = h('p', { class: 'sub' });
    const pad = h('div', { class: 'keypad', tabindex: '0', role: 'group', 'aria-label': 'ここを選んでキーを押すか、下の画面キーで答えます' });
    const note = h('p', { class: 'note' });
    const modRow = h('div', { class: 'row' });
    const keyRow = h('div', { class: 'row' });
    const result = h('p', { class: 'sub', role: 'status' });
    const reveal = h('button', { type: 'button', class: 'btn small quiet', onclick: () => { result.textContent = `答え: ${labelOf(step.tasks[at][os][0], os)}`; } }, '答えを見る');
    const talk = h('div', {});

    const draw = () => {
      this.steps.forEach((s, i) => {
        tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
        tabs[i].classList.toggle('on', s === step);
        tabs[i].setAttribute('aria-pressed', String(s === step));
      });
      for (const { id, button } of osButtons) {
        button.classList.toggle('on', id === os);
        button.setAttribute('aria-pressed', String(id === os));
      }
      const finished = at >= step.tasks.length;
      task.textContent = finished ? 'このステップは全部できました！' : step.tasks[at].text;
      count.textContent = `${Math.min(at + 1, step.tasks.length)} / ${step.tasks.length}問`;
      note.textContent = finished ? '' : step.tasks[at].screenOnly ? 'この操作はパソコンが先に受け取るので、下の画面キーで答えてね。' : 'この枠を押してから、実際のキーでも答えられます。';
      pad.textContent = held.size ? `${[...held].map((m) => LABELS[os][m]).join(' + ')} + …` : 'ここを押してキー操作';
      reveal.hidden = finished;
      for (const b of modRow.children) b.setAttribute('aria-pressed', String(held.has(b.dataset.mod)));
    };
    const answer = (combo) => {
      if (at >= step.tasks.length) return;
      held.clear();
      if (!isCorrect(step.tasks[at], os, combo)) {
        result.textContent = `${labelOf(combo, os)} はちがうみたい。`;
        return draw();
      }
      result.textContent = `⭕ ${labelOf(combo, os)}`;
      at += 1;
      if (at === step.tasks.length) {
        const gained = api.complete(step.id);
        if (gained) result.textContent += `　+${gained} XP`;
      }
      draw();
    };
    pad.addEventListener('keydown', (e) => {
      // 修飾キーなしの入力（Tab での移動など）はじゃましない
      if (['Control', 'Meta', 'Alt', 'Shift'].includes(e.key) || !(e.ctrlKey || e.metaKey || e.altKey)) return;
      e.preventDefault();
      if (!e.repeat) answer(comboOf(e));
    });
    const open = () => {
      at = 0;
      held.clear();
      result.textContent = '';
      modRow.replaceChildren(...MODS.map((m) => h('button', {
        type: 'button', class: 'key', 'data-mod': m,
        onclick: () => { if (!held.delete(m)) held.add(m); draw(); },
      }, LABELS[os][m])));
      keyRow.replaceChildren(...KEYS.map((k) => h('button', {
        type: 'button', class: 'key',
        onclick: () => answer([...MODS.filter((m) => held.has(m)), k].join('+')),
      }, k === 'tab' ? 'Tab' : k.toUpperCase())));
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
      draw();
    };
    open();
    el.append(
      h('div', { class: 'goal-picker' }, tabs), h('div', { class: 'goal-picker' }, osButtons.map((b) => b.button)),
      task, count, pad, note, modRow, keyRow, result, reveal, talk);
  },
};
