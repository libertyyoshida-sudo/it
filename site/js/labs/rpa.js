// 手順カード。vba は VBA の行、rpa は RPA ツールの部品に置きかえた言い方
const CARDS = {
  open: { text: '売上ファイルを開く', vba: 'Set wb = Workbooks.Open(folder & "売上.xlsx")', rpa: 'ファイルを開く: 売上.xlsx' },
  openBranch: { text: '支店のファイルを開く', vba: 'Set wb = Workbooks.Open(folder & branch & ".xlsx")', rpa: 'ファイルを開く: 支店名.xlsx' },
  copy: { text: '売上の表をコピー', vba: 'wb.Worksheets(1).Range("A2:B10").Copy', rpa: '範囲をコピー: A2〜B10' },
  paste: { text: '集計表に値を貼り付け', vba: 'out.Range("A2").PasteSpecial xlPasteValues', rpa: '値を貼り付け: 集計の A2' },
  append: { text: '集計表の末尾に貼り付け', vba: 'out.Cells(out.Rows.Count, 1).End(xlUp).Offset(1).PasteSpecial xlPasteValues', rpa: '値を貼り付け: 集計の最後の行の下' },
  close: { text: '支店のファイルを閉じる', vba: 'wb.Close SaveChanges:=False', rpa: 'ファイルを閉じる: 保存しない' },
  total: { text: '合計を計算する', vba: 'out.Range("D1").Formula = "=SUM(B:B)"', rpa: '数式を入力: D1 に B列の合計' },
  save: { text: '集計表を保存する', vba: 'ThisWorkbook.Save', rpa: 'ファイルを保存する' },
  each: { text: '支店ごとにくり返す', vba: 'For Each branch In Array("東京", "大阪", "福岡")', rpa: 'くり返し開始: 支店の一覧', opens: true },
  next: { text: 'くり返しはここまで', vba: 'Next branch', rpa: 'くり返し終了', closes: true },
  missing: { text: 'もしファイルが無ければ', vba: 'If Dir(folder & "売上.xlsx") = "" Then', rpa: '条件分岐: ファイルが存在しない', opens: true },
  notify: { text: '担当者に知らせる', vba: 'MsgBox "売上.xlsx がありません"', rpa: 'メッセージを表示する' },
  quit: { text: 'そこで作業を終える', vba: 'Exit Sub', rpa: 'フローを終了する' },
  endif: { text: '条件分岐はここまで', vba: 'End If', rpa: '条件分岐の終了', closes: true },
};

export const cardOf = (id) => CARDS[id];

/** 並べたカードから、VBA と RPA の手順を字下げつきで作る */
export function outline(ids, key) {
  let depth = 0;
  return ids.map((id) => {
    const card = CARDS[id];
    if (card.closes) depth = Math.max(0, depth - 1);
    const line = '    '.repeat(depth) + card[key];
    if (card.opens) depth += 1;
    return line;
  });
}

// 末尾に追記する手順は、2回実行しても重複しないように先に前回の行を消す
const withClear = (ids, key, line) => [...(ids.includes('append') ? [line] : []), ...outline(ids, key)];

export const toRpa = (ids) => withClear(ids, 'rpa', '範囲を消去: 集計の A・B列の2行目以降').map((l) => l.trim());

export function toVba(ids) {
  const body = withClear(ids, 'vba', 'out.Range("A2:B" & out.Rows.Count).ClearContents').map((l) => `    ${l}`);
  return ['Sub 毎朝の集計()', '    Dim wb, out, folder, branch', '    folder = ThisWorkbook.Path & "\\"', '    Set out = ThisWorkbook.Worksheets("集計")', ...body, 'End Sub'].join('\n');
}

export function check(step, ids) {
  const at = step.answer.findIndex((id, i) => ids[i] !== id);
  if (at < 0 && ids.length === step.answer.length) return { ok: true, message: '手順ができました。自動で実行します。' };
  if (at < 0) return { ok: false, message: '余分なカードがあります。' };
  return { ok: false, message: ids.length <= at ? 'まだ手順が足りません。' : `${at + 1}番目を見直そう。その前に必要な作業はないかな？` };
}

export const rpa = {
  id: 'rpa',
  stage: 'ip',
  title: 'VBA・RPA 体験',
  cards: ['ip-dx'],
  steps: [
    {
      id: 'order',
      title: '手順',
      task: '毎朝の手作業を順番に並べよう（売上を写して合計し、保存）',
      pool: ['total', 'copy', 'save', 'open', 'paste'],
      answer: ['open', 'copy', 'paste', 'total', 'save'],
      hinata: '自動化の第一歩は、いつもの作業を言葉にして順番に並べることだよ。',
      kernel: 'VBA は Office の操作を記述するプログラミング言語じゃ。マクロの記録でコードのひな形を作ることもできる。',
      mirai: '自動化する前に、手順書を1枚書きましょう。誰がやっても同じになる作業が、最初の候補です。',
    },
    {
      id: 'loop',
      title: 'くり返し',
      task: '3つの支店の表を、1つの集計表にまとめよう',
      pool: ['append', 'next', 'close', 'total', 'openBranch', 'save', 'each', 'copy'],
      answer: ['each', 'openBranch', 'copy', 'append', 'close', 'next', 'total', 'save'],
      hinata: '支店が3つでも30でも、「1つ分の手順」をくり返せばいいんだ。',
      kernel: 'For Each は、集まりの要素を1つずつ取り出して処理する。End(xlUp) は下から上へたどって、値のある最後のセルを見つける。空欄のない列を基準にするのじゃ。',
      mirai: '対象の一覧は、コードに直接書くより表で管理すると、支店が増えても直さずに済みます。',
    },
    {
      id: 'error',
      title: '例外',
      task: 'ファイルが無い朝にも困らないようにしよう',
      pool: ['open', 'quit', 'total', 'endif', 'paste', 'missing', 'save', 'copy', 'notify'],
      answer: ['missing', 'notify', 'quit', 'endif', 'open', 'copy', 'paste', 'total', 'save'],
      hinata: '「もしも」のときに、だまって間違えないのが大事。まず知らせて止まろう。',
      kernel: 'Dir はファイルが見つからないと空文字列を返す。異常時は処理を進めず、通知して終了するのじゃ。',
      mirai: '自動化には、止まったときの連絡先と手作業に戻す手順も用意しましょう。作った人しか直せない状態を避けます。',
    },
    {
      id: 'fit',
      title: '見極め',
      task: 'RPAに向く作業はどれ？ 全部に答えよう',
      items: [
        { text: '毎朝、同じ画面の数値を表に転記する', fit: true, why: '手順が決まっていて、くり返しが多い作業は向いています。' },
        { text: '苦情の内容に応じて、対応方針を決める', fit: false, why: '毎回の判断が必要な作業は、人が決める部分を残します。' },
        { text: '数百件の請求データと入金データを突き合わせる', fit: true, why: '規則がはっきりした大量の照合は向いています。例外は人が確認します。' },
        { text: '画面の作りが頻繁に変わるサイトの操作', fit: false, why: '画面が変わると止まりやすく、直す手間が増えます。' },
      ],
      hinata: '「いつも同じ」なら機械が得意。「その場で考える」なら人の出番だよ。',
      kernel: 'RPA は人の画面操作を再現して定型業務を自動化する。Power Automate などのツールがある。',
      mirai: '自動化の効果は「1回の時間×回数」で見積もり、保守の手間を引いて判断しましょう。',
    },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let chosen = [];
    let timer = null;

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; open(); } }));
    const task = h('h2', { class: 'q' });
    const body = h('div', {});
    const result = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});

    const stop = () => {
      clearInterval(timer);
      timer = null;
    };
    const drawTabs = () => this.steps.forEach((s, i) => {
      tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
      tabs[i].classList.toggle('on', s === step);
      tabs[i].setAttribute('aria-pressed', String(s === step));
    });
    const finish = (text) => {
      const gained = api.complete(step.id);
      result.textContent = `${text}${gained ? `　+${gained} XP` : ''}`;
      drawTabs();
    };

    const sorting = () => {
      const pool = h('div', { class: 'row' });
      const flow = h('ol', { class: 'flow' });
      const vba = h('code', {});
      const steps = h('ol', { class: 'plain' });
      const draw = () => {
        pool.replaceChildren(...step.pool.filter((id) => !chosen.includes(id)).map((id) => h('button', { type: 'button', class: 'btn small', onclick: () => edit([...chosen, id]) }, `＋ ${cardOf(id).text}`)));
        flow.replaceChildren(...chosen.map((id) => h('li', {}, cardOf(id).text)));
        vba.textContent = toVba(chosen);
        steps.replaceChildren(...toRpa(chosen).map((line) => h('li', {}, line)));
      };
      const edit = (next) => {
        stop();
        chosen = next;
        result.textContent = '';
        draw();
      };
      const go = () => {
        stop();
        const r = check(step, chosen);
        result.textContent = r.message;
        draw();
        if (!r.ok) return;
        let i = 0;
        timer = setInterval(() => {
          if (!el.isConnected) return stop();
          if (i < chosen.length) flow.children[i++].classList.add('ran');
          else {
            stop();
            finish('自動実行が終わりました！');
          }
        }, 350);
      };
      draw();
      return [
        pool, h('h3', {}, 'あなたの手順'), flow,
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn btn-primary', onclick: go }, '▶ 自動で実行'),
          h('button', { type: 'button', class: 'btn', onclick: () => edit(chosen.slice(0, -1)) }, '1つ戻す'),
          h('button', { type: 'button', class: 'btn quiet', onclick: () => edit([]) }, '全部消す')),
        result,
        h('h3', {}, 'VBA で書くと'), h('pre', { class: 'code', translate: 'no' }, vba),
        h('h3', {}, 'RPA ツールで組むと'), steps,
        h('p', { class: 'note' }, '画面上の模擬です。VBA は考え方を示す例で、実際に使うときはファイルの場所や表の範囲を合わせて、コピーしたデータで試してください。マクロ入りのブックは .xlsm 形式で保存し、PC内のフォルダーに置きます。末尾に貼り付けるコードは、集計表の A・B列の2行目以降を消してから書き直します。'),
      ];
    };

    const judging = () => {
      const answered = new Set();
      const list = step.items.map((item, i) => {
        const why = h('p', { class: 'sub', role: 'status' });
        const pick = (fit) => {
          const ok = fit === item.fit;
          why.textContent = `${ok ? '⭕' : '❌ もう一度。'} ${ok ? item.why : ''}`;
          if (ok) answered.add(i);
          if (answered.size === step.items.length) finish('全部見極められました！');
        };
        return h('div', { class: 'feedback fit' }, h('strong', {}, item.text),
          h('div', { class: 'row' },
            h('button', { type: 'button', class: 'btn small', onclick: () => pick(true) }, '向いている'),
            h('button', { type: 'button', class: 'btn small', onclick: () => pick(false) }, '向きにくい')),
          why);
      });
      return [...list, result];
    };

    const open = () => {
      stop();
      chosen = [];
      result.textContent = '';
      task.textContent = step.task;
      body.replaceChildren(...(step.items ? judging() : sorting()));
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
      drawTabs();
    };
    open();
    el.append(h('div', { class: 'goal-picker' }, tabs), task, body, talk);
  },
};
