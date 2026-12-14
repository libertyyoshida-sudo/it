// コードを書く欄の部品: 入力の候補（タップか Tab で確定）、Enter の字下げ、記号ボタン、字下げボタン。
// スマホでは、画面のキーボードの上に候補バーを浮かせる（CSS の --kb に、キーボードにかくれている高さを入れる）。
import { LIMITS } from './minipy.js';
import { suggest, accept, enterTarget } from './complete.js';

/**
 * h: 要素を作る関数 / getLang: 今の言語の設定（langs.js の1つ） / langId: complete.js に渡す言語の名前
 * onInput: 中身が変わったとき / onRun: Ctrl（⌘）+Enter が押されたとき
 */
export function codeEditor({ h, getLang, langId, onInput = () => {}, onRun = () => {} }) {
  const editor = h('textarea', { class: 'editor', rows: '10', maxlength: LIMITS.source, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', translate: 'no', 'aria-label': 'コード' });
  const hints = h('div', { class: 'row suggest', role: 'listbox', 'aria-label': '入力の候補' });
  const symbols = h('div', { class: 'row symbols' });
  const indent = h('button', { type: 'button', class: 'btn' }, '字下げを入れる');
  let options = [];
  hints.hidden = true;

  // 画面を離れて欄が外れたら、この listener は自分で外す（開き直すたびに増えないように）
  const follow = () => {
    const vv = window.visualViewport;
    if (!hints.isConnected && hints.dataset.seen) {
      vv?.removeEventListener('resize', follow);
      vv?.removeEventListener('scroll', follow);
      return;
    }
    if (hints.isConnected) hints.dataset.seen = '1';
    const covered = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    hints.style.setProperty('--kb', `${Math.round(covered)}px`);
  };
  window.visualViewport?.addEventListener('resize', follow);
  window.visualViewport?.addEventListener('scroll', follow);

  const changed = () => onInput(editor.value);
  const showHints = () => {
    options = document.activeElement === editor && editor.selectionStart === editor.selectionEnd
      ? suggest(langId(), editor.value.slice(0, editor.selectionStart), editor.value) : [];
    hints.replaceChildren(...options.map((item, i) => {
      const b = h('button', { type: 'button', class: `hint${i ? '' : ' first'}${item.kind === 'name' ? ' name' : ''}`, role: 'option', translate: 'no' }, item.label);
      for (const type of ['pointerdown', 'mousedown']) b.addEventListener(type, (e) => e.preventDefault());
      b.addEventListener('click', () => choose(item));
      return b;
    }));
    hints.hidden = !options.length;
    follow();
  };
  const choose = (item) => {
    const r = accept(editor.value, editor.selectionStart, item, getLang().unit);
    editor.value = r.value;
    editor.setSelectionRange(r.cursor, r.cursor);
    changed();
    editor.focus();
    showHints();
  };
  const insert = (text) => {
    editor.setRangeText(text, editor.selectionStart, editor.selectionEnd, 'end');
    changed();
  };

  editor.addEventListener('input', () => {
    changed();
    showHints();
  });
  for (const type of ['click', 'keyup', 'focus', 'pointerup', 'touchend']) editor.addEventListener(type, (e) => {
    if (type !== 'keyup' || !['Enter', 'Tab', 'Escape'].includes(e.key)) showHints();
  });
  editor.addEventListener('blur', () => {
    hints.hidden = true;
  });
  editor.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Escape' && options.length) {
      e.preventDefault();
      options = [];
      hints.hidden = true;
      return;
    }
    if (e.key === 'Tab' && !e.shiftKey) {
      // 候補があれば1番目を確定、無ければ字下げを入れる（エディタの外へは Shift+Tab で移れる）
      e.preventDefault();
      if (options.length) choose(options[0]);
      else insert(getLang().unit);
      return;
    }
    if (e.key !== 'Enter') return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      onRun();
      return;
    }
    e.preventDefault();
    if (editor.selectionStart !== editor.selectionEnd) {
      // 選んだ範囲があるときは、ふつうのエディタと同じく改行で置きかえる
      insert(`\n${getLang().indent(editor.value.slice(0, editor.selectionStart))}`);
      showHints();
      return;
    }
    const target = enterTarget(editor.value, editor.selectionStart);
    editor.setSelectionRange(target.pos, target.pos);
    if (target.newline) insert(`\n${getLang().indent(editor.value.slice(0, target.pos))}`);
    showHints();
  });
  indent.addEventListener('click', () => {
    insert(getLang().unit);
    editor.focus();
  });

  return {
    editor, hints, symbols, indent,
    /** 記号ボタンを、今の言語のものに入れかえる */
    drawSymbols() {
      symbols.replaceChildren(...(getLang().symbols || []).map((sym) => h('button', { type: 'button', class: 'btn quiet', onclick: () => {
        insert(sym === 'mod' ? ' mod ' : sym);
        editor.focus();
      } }, sym)));
    },
  };
}
