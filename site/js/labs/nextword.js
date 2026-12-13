// 候補は [単語, 確率(%)]。数字は学習用の作り物で、実際のAIの出力ではない
const WEATHER = [['散歩', 45], ['洗濯', 30], ['ピクニック', 15], ['昼寝', 8], ['冬眠', 2]];

/** temperature で確率の偏りを変える（p^(1/T) を合計1にそろえる。0は最大の1つだけ） */
export function adjust(probs, t) {
  const max = Math.max(...probs);
  if (t <= 0) return probs.map((p, i) => (i === probs.indexOf(max) ? 1 : 0));
  const raised = probs.map((p) => (p / max) ** (1 / t));
  const sum = raised.reduce((a, b) => a + b, 0);
  return raised.map((p) => p / sum);
}

/** r（0以上1未満の乱数）に対応する候補の番号 */
export function pick(probs, r) {
  let acc = 0;
  const i = probs.findIndex((p) => (acc += p) > r);
  return i < 0 ? probs.findLastIndex((p) => p > 0) : i;
}

export function cleared(goal, t, counts) {
  const total = counts.reduce((a, b) => a + b, 0);
  const kinds = counts.filter((n) => n > 0).length;
  if (goal.maxT !== undefined) return t <= goal.maxT && total >= goal.draws;
  return t >= goal.minT && kinds >= goal.words;
}

export const percent = (p) => (p > 0 && p < 0.01 ? '1%未満' : `${Math.round(p * 100)}%`);

export const nextword = {
  id: 'nextword',
  stage: 'genai',
  title: 'AIの次の単語',
  cards: ['ga-llm', 'ga-temperature'],
  steps: [
    {
      id: 'predict',
      title: '予想',
      task: '「昔々、あるところに、おじいさんと」の次に来る確率がいちばん高いのは？',
      cands: [['犬', 3], ['おばあさん', 90], ['ロボット', 1.5], ['孫', 5], ['税理士', 0.5]],
      choices: [{ label: '犬' }, { label: 'おばあさん' }, { label: 'ロボット' }],
      answer: 1,
      why: '正解！ AIは続きの候補に確率をつけて、そこから1つを選びます。',
      hinata: 'しりとりみたいに、「次に来そうな言葉」を1つずつつなげて文章を作っているんだよ。',
      kernel: 'LLMはトークン列を受け取り、次のトークンの確率分布を出力する。トークンは単語より細かい単位のこともあるのじゃ。',
      mirai: '前の文が具体的なほど、続きの候補はしぼられます。依頼には背景と目的を書きましょう。',
    },
    {
      id: 'low',
      title: '低い温度',
      task: 'temperatureを0.2以下にして、10回以上選んでみよう',
      sentence: '今日はいい天気なので、',
      cands: WEATHER,
      goal: { maxT: 0.2, draws: 10 },
      why: 'いちばん確率の高い言葉に、ほぼ集中しました。',
      hinata: 'temperatureは冒険心のつまみ。低いと、いつも手がたい言葉を選ぶよ。',
      kernel: 'temperatureはソフトマックス前のロジットを割る値じゃ。小さいほど分布が尖り、出力は安定する。',
      mirai: '社内文書の要約や分類のように、毎回そろえたい作業は低めが向きます。ただし同じ答えでも、正しいとは限りません。',
    },
    {
      id: 'high',
      title: '高い温度',
      task: 'temperatureを1.5以上にして、3種類以上の言葉を出そう',
      sentence: '今日はいい天気なので、',
      cands: WEATHER,
      goal: { minT: 1.5, words: 3 },
      why: '確率の差が小さくなり、いろいろな言葉が出ました。',
      hinata: '高くすると、意外な言葉も選ばれやすくなるよ。アイデア出しに便利！',
      kernel: '大きいほど分布は平坦になる。上位の候補だけに絞る top-p という設定もあるぞ。',
      mirai: '企画やキャッチコピーの案出しは高めも試せます。設定できる範囲や有無は、使うサービスで確認しましょう。',
    },
    {
      id: 'context',
      title: '文脈',
      task: '「バター」がいちばん出やすいのは、どの文の続き？',
      choices: [
        { label: 'おにぎりの中に入れるのは', cands: [['梅', 45], ['鮭', 40], ['昆布', 13], ['バター', 1.5], ['靴下', 0.5]] },
        { label: '焼きたてのトーストに塗るのは', cands: [['バター', 65], ['ジャム', 27], ['はちみつ', 7], ['梅', 0.7], ['靴下', 0.3]] },
        { label: '雨の日に持っていくのは', cands: [['傘', 90], ['タオル', 6], ['長靴', 3], ['バター', 0.6], ['靴下', 0.4]] },
      ],
      answer: 1,
      why: '正解！ 前の文が変わると、次の言葉の確率も変わります。',
      hinata: '同じ言葉でも、前の話しだいで「ありそう度」が変わるんだね。',
      kernel: 'モデルは文脈全体を条件として次のトークンの確率を計算する。Attention が文脈の関係をとらえるのじゃ。',
      mirai: 'AIには前提を渡しましょう。「経理部の新人向けに」と添えるだけで、答えの方向が変わります。',
    },
    {
      id: 'truth',
      title: '事実',
      task: '「架空の町・あおば市の市長の名字は」の続き。確率がいちばん高い「佐藤」は、事実？',
      cands: [['佐藤', 38], ['鈴木', 30], ['高橋', 18], ['田中', 11], ['不明', 3]],
      show: true,
      choices: [{ label: '確率が高いから事実' }, { label: '事実とは限らない' }],
      answer: 1,
      why: '正解！ 架空の町に市長はいません。それでも、もっともらしい続きは作れてしまいます。',
      hinata: 'AIは「ありそうな言葉」を選ぶから、知らないことも自信ありげに言うことがあるの。',
      kernel: '事実と異なる内容をもっともらしく出力する現象をハルシネーションという。確率の高さは正しさの保証ではない。',
      mirai: '固有名詞・数字・日付は、公式の資料で確かめてから使いましょう。',
    },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; open(); } }));
    const task = h('h2', { class: 'q' });
    const body = h('div', {});
    const result = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});

    const drawTabs = () => this.steps.forEach((s, i) => {
      tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
      tabs[i].classList.toggle('on', s === step);
      tabs[i].setAttribute('aria-pressed', String(s === step));
    });
    const finish = () => {
      const gained = api.complete(step.id);
      result.textContent = `${step.why}${gained ? `　+${gained} XP` : ''}`;
      drawTabs();
    };
    const bars = (words, probs) => words.map((word, i) => {
      const bar = h('i', {});
      bar.style.setProperty('--w', `${probs[i] * 100}%`);
      return h('li', {}, h('span', {}, word), h('span', { class: 'track', 'aria-hidden': 'true' }, bar), h('span', {}, percent(probs[i])));
    });
    const chart = (list, cands) => list.replaceChildren(...bars(cands.map((c) => c[0]), cands.map((c) => c[1] / 100)));

    const quiz = () => {
      const list = h('ul', { class: 'probs' });
      if (step.show) chart(list, step.cands);
      const choose = (i) => {
        const cands = step.choices[i].cands || step.cands;
        if (!step.show) chart(list, [...cands].sort((a, b) => b[1] - a[1]));
        if (i === step.answer) finish();
        else result.textContent = '❌ もう一度考えてみよう。';
      };
      return [h('div', { class: 'row' }, step.choices.map((c, i) => h('button', { type: 'button', class: 'btn small', onclick: () => choose(i) }, c.label))), result, list];
    };

    const sampling = () => {
      const words = step.cands.map((c) => c[0]);
      const base = step.cands.map((c) => c[1] / 100);
      let t = 1;
      let counts = words.map(() => 0);
      const label = h('strong', {});
      const list = h('ul', { class: 'probs' });
      const made = h('p', { class: 'q' });
      const tally = h('p', { class: 'note' });
      const draw = (last) => {
        label.textContent = `temperature: ${t.toFixed(1)}`;
        list.replaceChildren(...bars(words, adjust(base, t)));
        made.textContent = `${step.sentence}${last ?? '……'}`;
        const total = counts.reduce((a, b) => a + b, 0);
        tally.textContent = total ? `${total}回の結果: ${words.map((w, i) => `${w} ${counts[i]}`).filter((_, i) => counts[i]).join(' ／ ')}` : 'まだ選んでいません。';
      };
      const run = (times) => {
        let last;
        for (let n = 0; n < times; n++) {
          last = pick(adjust(base, t), Math.random());
          counts[last] += 1;
        }
        draw(words[last]);
        if (cleared(step.goal, t, counts)) finish();
      };
      const slider = h('input', {
        type: 'range', class: 'lab-slider', min: '0', max: '2', step: '0.1', value: '1', 'aria-label': 'temperature',
        oninput: () => {
          t = Number(slider.value);
          counts = words.map(() => 0);
          result.textContent = '';
          draw();
        },
      });
      draw();
      return [
        label, slider, list, made,
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn btn-primary', onclick: () => run(1) }, '次の単語を選ぶ'),
          h('button', { type: 'button', class: 'btn', onclick: () => run(10) }, '10回まとめて選ぶ')),
        tally, result,
      ];
    };

    const open = () => {
      result.textContent = '';
      task.textContent = step.task;
      body.replaceChildren(...(step.goal ? sampling() : quiz()), h('p', { class: 'note' }, '確率は学習用に作った例で、実際のAIの数字ではありません。', step.goal && 'この画面の temperature 0 は、いつも1番の候補を選びます。実際のサービスでは、0でも同じ答えになるとは限りません。'));
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
      drawTabs();
    };
    open();
    el.append(h('div', { class: 'goal-picker' }, tabs), task, body, talk);
  },
};
