/** URLからホスト名を取り出す。ドメイン名の形でなければ null */
export function hostOf(url) {
  const text = String(url).trim();
  let host;
  try {
    // ブラウザと同じ解釈にする（例: 「\」は「/」扱い）。自前の文字列分割はしない
    const parsed = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    host = parsed.hostname;
  } catch {
    return null;
  }
  return /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(host) ? host : null;
}

// 説明用の架空のIPアドレス。203.0.113.0/24 は文書の例示用に予約されている（RFC 5737）
export function exampleIp(host) {
  const sum = [...host].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 254, 0);
  return `203.0.113.${sum + 1}`;
}

const DEVICES = [
  { id: 'pc', name: 'あなたの端末', x: 35, y: 110, text: 'ブラウザが動いている場所です。URLを読み取り、通信を始めます。' },
  { id: 'router', name: 'ルーター', x: 120, y: 110, text: '別のネットワークへの中継役です。宛先のIPアドレスを見て、次の送り先を決めます。' },
  { id: 'dns', name: 'DNSサーバ', x: 205, y: 35, text: '「www.example.com」のような名前から、IPアドレスを調べて答えます。' },
  { id: 'web', name: 'Webサーバ', x: 285, y: 110, text: 'ページのデータを持っていて、要求を受けると返します。' },
];

export const packet = {
  id: 'packet',
  stage: 'ip',
  title: 'パケットの旅',
  cards: ['ip-dns', 'ip-ip', 'ip-https'],
  steps: [
    {
      id: 'url',
      title: 'URL',
      action: 'URLを読み取る',
      result: (host) => `行き先の名前は「${host}」です。`,
      hinata: 'URLは手紙の宛名みたいなもの。まず「どこの誰に送るか」の部分を読み取るんだよ。',
      kernel: 'URLはスキーム・ホスト名・パスなどから成る。https がスキーム、www.example.com がホスト名じゃ。',
      mirai: 'メールやSMSのリンクは押さず、ブックマークした公式サイトから開きましょう。似たドメイン名もあり、見た目では判断しにくいためです。',
    },
    {
      id: 'dns',
      title: 'DNS',
      action: '住所を問い合わせる',
      trip: 'go-dns',
      result: (host, ip) => `DNSの答え: ${host} → ${ip}`,
      hinata: '名前だけでは届かないの。電話帳で番号を調べるように、DNSに住所（IPアドレス）を聞くんだ。',
      kernel: 'DNSによる名前解決じゃ。結果はTTLの間キャッシュされ、毎回問い合わせるとは限らん。',
      mirai: 'サイトにつながらないときは nslookup で名前解決できるかを確かめると、原因を切り分けられます。',
    },
    {
      id: 'request',
      title: '要求',
      action: 'ページを要求する',
      trip: 'go-request',
      result: (host, ip) => `${ip} のサーバへ「ページをください」と送りました。`,
      hinata: '住所が分かったら、小包（パケット）を送るよ。途中のルーターがバケツリレーしてくれるんだ。',
      kernel: 'データはパケットに分割され、多数のルーターを経由する（図は1台に簡略化）。HTTPSではTLSで内容を暗号化する。',
      mirai: 'パスワードや個人情報は、ブックマークから開いた公式サイトで入力しましょう。入力する前に、本当に必要な手続きかも確認します。',
    },
    {
      id: 'response',
      title: '応答',
      action: '返事を受け取る',
      trip: 'go-response',
      result: (host) => `200 OK: ${host} のページが届きました。`,
      hinata: 'サーバから返事の小包が戻ってきたら、ブラウザが組み立てて画面にするよ。',
      kernel: 'HTTPレスポンスはステータスコードを持つ。200は成功、404は未検出、500はサーバ内部の誤りじゃ。',
      mirai: '不具合を報告するときは、表示されたエラー番号を添えると、調査がぐっと早くなります。',
    },
  ],
  mount(el, api) {
    const { h, svg } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];

    const input = h('input', { type: 'text', class: 'lab-input', value: 'https://www.example.com/', 'aria-label': 'URL', autocomplete: 'off', spellcheck: 'false' });
    const info = h('div', { class: 'quote', role: 'status' });
    const show = (d) => { info.textContent = `${d.name}: ${d.text}`; };
    const nodes = DEVICES.map((d) => {
      const g = svg('g', { class: 'lab-device' },
        svg('circle', { class: 'lab-node', cx: d.x, cy: d.y, r: 18 }),
        svg('text', { x: d.x, y: d.y + 32 }, d.name));
      g.addEventListener('click', () => show(d));
      return g;
    });
    const layer = svg('g', {});
    const figure = svg('svg', { class: 'lab-figure', viewBox: '0 0 320 150', role: 'img', 'aria-label': '端末からルーターを通ってDNSサーバとWebサーバへつながる図' },
      svg('path', { class: 'lab-wire', fill: 'none', d: 'M35 110H285M120 110L205 35' }), ...nodes, layer);
    const deviceRow = h('div', { class: 'goal-picker' }, DEVICES.map((d) => h('button', { type: 'button', class: 'goal', onclick: () => show(d) }, d.name)));

    const result = h('p', { class: 'sub', role: 'status' });
    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; result.textContent = ''; layer.replaceChildren(); draw(); } }));
    const act = h('button', { type: 'button', class: 'btn btn-primary big' });
    const talk = h('div', {});
    act.addEventListener('click', () => {
      const host = hostOf(input.value);
      if (!host) {
        result.textContent = 'ドメイン名が読み取れません。例: https://www.example.com/';
        return;
      }
      // 作り直すことで、CSSアニメーションを毎回最初から再生する
      if (step.trip) layer.replaceChildren(svg('circle', { class: `packet ${step.trip}`, r: 7 }));
      const gained = api.complete(step.id);
      result.textContent = `${step.result(host, exampleIp(host))}${gained ? `　+${gained} XP` : ''}`;
      draw();
    });

    const draw = () => {
      this.steps.forEach((s, i) => {
        tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
        tabs[i].classList.toggle('on', s === step);
        tabs[i].setAttribute('aria-pressed', String(s === step));
      });
      act.textContent = `▶ ${step.action}`;
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
    };
    draw();
    info.textContent = '図の機器か下のボタンを押すと、役割が分かります。';
    el.append(
      h('div', { class: 'goal-picker' }, tabs), input, figure, act, result, deviceRow, info, talk,
      h('p', { class: 'note' }, 'これは模擬です。実際の通信はしません。IPアドレスは説明用の架空の値です。'));
  },
};
