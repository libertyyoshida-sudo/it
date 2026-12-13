// 画面はすべて架空。会社は実在せず、ドメインは例示用に予約された .example を使う
// parts: bad が true のものが見つける対象。それ以外は「それだけでは判断できない」部分
export function judge(found, step, partId) {
  const part = step.parts.find((p) => p.id === partId);
  if (!part) return { found, part: null, done: false };
  const next = part.bad && !found.includes(partId) ? [...found, partId] : found;
  return { found: next, part, done: step.parts.every((p) => !p.bad || next.includes(p.id)) };
}

export const phishing = {
  id: 'phishing',
  stage: 'sg',
  title: 'フィッシングを見抜け',
  cards: ['ip-phishing', 'sg-targeted', 'sg-mail'],
  steps: [
    {
      id: 'mail',
      title: 'メール',
      task: '銀行（正式なドメインは nekomaru-bank.example）からのメール。怪しい所を押そう',
      parts: [
        { id: 'from', label: '差出人', text: 'ねこまる銀行 <info@nekomaru-bank.secure-check.example>', bad: true, why: '表示される名前は自由に付けられます。アドレスの「@」より後ろが、正式なドメインと違います。' },
        { id: 'subject', label: '件名', text: '【緊急】24時間以内に確認しないと口座を停止します', bad: true, why: '期限と脅しで急がせるのは典型的な手口です。' },
        { id: 'greet', label: '本文', text: 'お客様各位　いつもご利用ありがとうございます。', why: '丁寧なあいさつは本物にも偽物にもあります。これだけでは判断できません。' },
        { id: 'link', label: 'リンクの行き先', text: 'https://nekomaru-bank.login.example.net/verify', bad: true, why: '持ち主を表すのは右側の「example.net」です。左に銀行名があっても別の相手です。' },
        { id: 'sign', label: '署名', text: 'ねこまる銀行 お客様サポート', why: '署名は誰でも書けます。本物らしさの根拠にはなりません。' },
      ],
      hinata: '「急いで！」と言われたら、いったん深呼吸。あわてさせるのが相手の作戦だよ。',
      kernel: '実在の組織を装い、認証情報などを盗む手口がフィッシングじゃ。差出人の表示は偽装できる。',
      mirai: 'メールのリンクは押さず、ブックマークした公式サイトや公式アプリから確認しましょう。',
    },
    {
      id: 'site',
      title: 'サイト',
      task: 'リンク先のログイン画面（正式は nekomaru-bank.example）。怪しい所を押そう',
      parts: [
        { id: 'url', label: 'アドレス', text: '🔒 https://nekomaru-bank.login.example.net/verify', bad: true, why: '鍵マークは通信の暗号化を示すだけです。ドメインは銀行のものではありません。' },
        { id: 'logo', label: 'ロゴ', text: '🐱 ねこまる銀行', why: '見た目やロゴは簡単にまねできます。本物かの判断には使えません。' },
        { id: 'pin', label: '入力欄', text: 'ログインID・パスワード・暗証番号・確認番号表の全部の数字', bad: true, why: '金融機関がID・パスワードなどをメールやSMSで問い合わせることはありません。リンク先で暗証番号や確認番号を求められても、入力しないでください。' },
        { id: 'timer', label: 'お知らせ', text: '残り 02:59　時間内に入力してください', bad: true, why: 'カウントダウンで考える時間を奪っています。' },
      ],
      hinata: 'そっくりな見た目でも、住所（ドメイン）が違えば別のお店だよ。',
      kernel: 'フィッシングサイトも証明書を取得でき、https と鍵マークは表示されうる。',
      mirai: '入力してしまったら、すぐに正しい窓口へ連絡し、パスワードを変えます。同じパスワードの他のサービスも変更します。',
    },
    {
      id: 'sms',
      title: 'SMS',
      task: '宅配の不在通知。怪しい所を押そう',
      parts: [
        { id: 'sender', label: '送信元', text: '090-0000-0000', why: '番号だけでは本物かどうか判断できません。不正アプリに感染した他人のスマホから届くこともあります。' },
        { id: 'body', label: '本文', text: 'お荷物をお届けしましたが不在でした。', why: 'よくある文面です。ここだけでは判断できません。' },
        { id: 'link', label: 'リンク', text: 'http://soramame-delivery.example.org/x7q', bad: true, why: '突然届くSMSのリンクは開かないこと。公式アプリや公式サイトから確認します。' },
        { id: 'app', label: '続きの案内', text: '確認には専用アプリのインストールが必要です', bad: true, why: 'SMSのリンクからアプリを入れさせるのは危険な手口です。' },
      ],
      hinata: '心当たりがあると、つい押したくなるよね。押す前に公式アプリで確認しよう。',
      kernel: 'SMSを使うフィッシングはスミッシングと呼ばれる。不正アプリの導入を狙う例もある。',
      mirai: '社内で不審なSMSを受けたら、開かずに情報システム担当へ共有しましょう。',
    },
    {
      id: 'boss',
      title: '社長',
      task: '社長からの急な送金依頼。怪しい所を押そう',
      parts: [
        { id: 'from', label: '差出人', text: '社長 <president.office@freemail.example>', bad: true, why: '会社のドメインではないアドレスから届いています。' },
        { id: 'money', label: '依頼', text: '本日15時までに、新しい口座へ送金してください。', bad: true, why: '急ぎの送金と口座の変更は、特に慎重な確認が必要です。' },
        { id: 'secret', label: '追記', text: '内密の案件なので、誰にも相談しないでください。', bad: true, why: '相談させないのは、確認されると困るからです。' },
        { id: 'greet', label: 'あいさつ', text: 'お疲れさまです。', why: '社内らしいあいさつは、調べれば誰でもまねできます。' },
      ],
      hinata: '「内緒で」「急いで」がそろったら、いちど誰かに相談しようね。',
      kernel: '経営者や取引先になりすまして送金させる手口は、ビジネスメール詐欺（BEC）と呼ばれる。',
      mirai: '送金や口座変更は、メールに書かれた連絡先ではなく、以前から知っている番号で本人に確認し、複数人で承認します。',
    },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let found = [];

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => { step = s; open(); } }));
    const task = h('h2', { class: 'q' });
    const count = h('p', { class: 'sub' });
    const screen = h('div', { class: 'screen' });
    const result = h('div', { role: 'status' });
    const talk = h('div', {});

    const draw = () => {
      this.steps.forEach((s, i) => {
        tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
        tabs[i].classList.toggle('on', s === step);
        tabs[i].setAttribute('aria-pressed', String(s === step));
      });
      count.textContent = `見つけた怪しい所: ${found.length} / ${step.parts.filter((p) => p.bad).length}`;
    };
    const open = () => {
      found = [];
      task.textContent = step.task;
      result.replaceChildren();
      screen.replaceChildren(...step.parts.map((p) => {
        const button = h('button', { type: 'button', class: 'part' }, h('small', {}, p.label), h('span', {}, p.text));
        button.addEventListener('click', () => {
          const r = judge(found, step, p.id);
          found = r.found;
          button.classList.add(p.bad ? 'found' : 'safe');
          // 理由は押した場所に出す（スマホでも画面外にならない）
          if (!button.querySelector('em')) button.append(h('em', {}, `${p.bad ? '🔍 怪しい！' : '決め手になりません。'}${p.why}`));
          const gained = r.done ? api.complete(step.id) : 0;
          if (r.done && !result.childElementCount) {
            result.append(h('div', { class: 'feedback ok' },
              h('p', {}, `全部見つけました！怪しい所が無くても、本物とは限りません。${gained ? `　+${gained} XP` : ''}`)));
          }
          draw();
        });
        return button;
      }));
      talk.replaceChildren(...['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])));
      draw();
    };
    open();
    el.append(
      h('div', { class: 'goal-picker' }, tabs), task, count, screen, result, talk,
      h('p', { class: 'note' }, '画面はすべて架空の練習用です。入力欄はなく、何も送信しません。'));
  },
};
