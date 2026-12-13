export const toggleBit = (value, weight) => value ^ weight;
export const toBinary = (value) => value.toString(2).padStart(8, '0');

export function asciiOf(value) {
  if (value > 127) return { char: null, note: 'ASCIIの範囲外（0〜127まで）' };
  if (value === 32) return { char: ' ', note: '空白（スペース）' };
  if (value < 32 || value === 127) return { char: null, note: '制御文字（画面に出ない指示）' };
  return { char: String.fromCharCode(value), note: '文字' };
}

export const hexColor = (rgb) => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;

const GOALS = {
  number: ([v]) => v === 5,
  max: ([v]) => v === 255,
  ascii: ([v]) => v === 65,
  color: (rgb) => hexColor(rgb) === '#FF8000',
};
export const goalMet = (stepId, rgb) => Object.hasOwn(GOALS, stepId) && GOALS[stepId](rgb);

const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1];
const CHANNELS = ['赤（R）', '緑（G）', '青（B）'];

export const binary = {
  id: 'binary',
  stage: 'ip',
  title: '2進数スイッチ',
  cards: ['ip-bit'],
  steps: [
    {
      id: 'number',
      title: '数',
      task: 'スイッチを使って「5」を作ろう',
      hinata: '右から1・2・4・8…の「おもり」が並んでいるよ。ONにしたおもりを足した数が答え！',
      kernel: '各桁の重みは2のべき乗じゃ。5は4＋1、すなわち 00000101 となる。',
      mirai: '表計算ソフトで =DEC2BIN(5,8) と入力して、スイッチの並びと比べてみましょう。',
    },
    {
      id: 'max',
      title: '最大値',
      task: '8個で作れるいちばん大きい数にしよう',
      hinata: '全部のおもりを乗せたらいくつになるかな？0もあるから、数の種類は1つ多いんだ。',
      kernel: '8bitは2^8＝256通り。符号なし整数なら0〜255。一般にnビットの最大値は2^n−1じゃ。',
      mirai: 'IPv4アドレスは8ビットの数を4つ並べたものです。「192.168.1.300」のような値は誤りだと気づけます。',
    },
    {
      id: 'ascii',
      title: '文字',
      task: '文字「A」を表示させよう（Aは65番）',
      hinata: '文字にも出席番号があるの。コンピュータは番号で覚えていて、画面に出すときに文字にするんだよ。',
      kernel: 'ASCIIは7bitの文字コードで128文字。Aは65（16進で41）、aは97、数字の0は48じゃ。',
      mirai: '文字化けは、保存と読み込みで文字コードが違うと起きます。CSVを渡すときは文字コード（UTF-8など）も伝えましょう。',
    },
    {
      id: 'color',
      title: '色',
      task: 'オレンジ（赤255・緑128・青0）を作ろう',
      hinata: '赤・緑・青の3つのライトを混ぜるよ。それぞれの明るさをスイッチ8個で決めるんだ。',
      kernel: '24bitカラーはRGB各8bit。256^3＝16,777,216色。16進表記では #FF8000 と書く。',
      mirai: '資料の色は「#FF8000」のようなカラーコードで共有すると、誰が作っても同じ色になります。',
    },
  ],
  mount(el, api) {
    const { h, svg } = api;
    const rgb = [0, 0, 0];
    let channel = 0;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; channel = 0; status.textContent = ''; draw(); } }));
    const task = h('h2', { class: 'q' });
    const channels = CHANNELS.map((name, i) => h('button', { type: 'button', class: 'goal', onclick: () => { channel = i; draw(); } }, name));
    const channelRow = h('div', { class: 'goal-picker' }, channels);
    const switches = WEIGHTS.map((w) => {
      const bit = h('b', {});
      const button = h('button', { type: 'button', class: 'bit', role: 'switch', 'aria-label': `${w}の位` }, bit, h('small', {}, w));
      button.addEventListener('click', () => {
        rgb[channel] = toggleBit(rgb[channel], w);
        const gained = goalMet(step.id, rgb) ? api.complete(step.id) : 0;
        status.textContent = goalMet(step.id, rgb) ? `できた！${gained ? ` +${gained} XP` : ''}` : '';
        draw();
      });
      return { w, button, bit };
    });
    const number = h('b', {});
    const char = h('b', {});
    const charNote = h('span', {});
    const swatch = svg('svg', { class: 'bit-swatch', viewBox: '0 0 10 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('rect', { width: 10, height: 10 }));
    const code = h('span', {});
    const status = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});

    const draw = () => {
      const value = rgb[channel];
      this.steps.forEach((s, i) => {
        tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
        tabs[i].classList.toggle('on', s === step);
        tabs[i].setAttribute('aria-pressed', String(s === step));
      });
      task.textContent = step.task;
      channelRow.hidden = step.id !== 'color';
      channels.forEach((b, i) => {
        b.classList.toggle('on', i === channel);
        b.setAttribute('aria-pressed', String(i === channel));
      });
      for (const { w, button, bit } of switches) {
        const on = (value & w) !== 0;
        button.setAttribute('aria-checked', String(on));
        bit.textContent = on ? '1' : '0';
      }
      const ascii = asciiOf(value);
      number.textContent = String(value);
      char.textContent = ascii.char ?? '―';
      charNote.textContent = ascii.note;
      swatch.style.setProperty('--rgb', hexColor(rgb));
      code.textContent = `${hexColor(rgb)}（${rgb.join(', ')}）`;
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
    };
    draw();
    el.append(
      h('div', { class: 'goal-picker' }, tabs), task, channelRow,
      h('div', { class: 'bits' }, switches.map((s) => s.button)),
      h('div', { class: 'big-stats' },
        h('div', {}, number, h('span', {}, '数（10進）')),
        h('div', {}, char, charNote),
        h('div', {}, swatch, code)),
      status, talk);
  },
};
