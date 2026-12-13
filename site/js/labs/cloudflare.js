// R5 Cloudflareで公開まで: 設定の順番、SSL/TLSモード、Pages・Workers・R2 の使い分けを体験する
import { stepTabs, talk, cleared } from './kit.js';

export const ORDER = [
  { id: 'buy', label: 'ドメインを取得する（例: my-shop.example）' },
  { id: 'ns', label: 'ネームサーバーを Cloudflare に変更する' },
  { id: 'dns', label: 'DNSレコード（CNAME）でサイトの行き先を登録する' },
  { id: 'proxy', label: 'プロキシ（オレンジの雲）を ON にする' },
  { id: 'ssl', label: 'SSL/TLS を Full (strict) にする' },
];
/** 押した順が正しいか。ok: ここまで正しい、done: 全部正しい */
export function checkOrder(seq) {
  const ok = seq.every((id, i) => ORDER[i] && ORDER[i].id === id);
  return { ok, done: ok && seq.length === ORDER.length };
}

/** SSL/TLSモードごとの通り道。オリジンには正しい証明書があり、HTTPをHTTPSへ転送する設定とする */
export function sslPath(mode) {
  switch (mode) {
    case 'off': return { front: false, back: false, verified: false, works: false, note: '訪問者との間でHTTPSが使えず、HTTPSへ転送するサーバーとかみ合いません。どこも暗号化されないので、盗み見や改ざんの危険もあります。' };
    case 'flexible': return { front: true, back: false, verified: false, works: false, note: 'Cloudflare→サーバーがHTTPのため、サーバーがHTTPSへ転送し続けて「リダイレクトが多すぎます」になります。後半も暗号化されていません。' };
    case 'full': return { front: true, back: true, verified: false, works: true, note: '両区間とも暗号化されますが、サーバーの証明書を検証しないため、なりすましに気づけません。' };
    case 'strict': return { front: true, back: true, verified: true, works: true, note: '両区間とも暗号化し、サーバーの証明書も検証します。推奨の設定です。' };
    default: throw new Error(`unknown mode: ${mode}`);
  }
}
export const MODES = [['off', 'Off'], ['flexible', 'Flexible'], ['full', 'Full'], ['strict', 'Full (strict)']];

export const CASES = [
  { id: 'site', text: 'GitHub のリポジトリから、会社の紹介サイト（HTML・CSS）を公開したい', answer: 'pages', why: '静的サイトを Git と連携して公開するなら Pages。PRごとのプレビューURLも出ます。' },
  { id: 'api', text: 'フォームから送られた内容をチェックして、外部APIに転送する小さな処理を動かしたい', answer: 'workers', why: 'サーバー側のプログラムを世界中のエッジで動かすのが Workers です。' },
  { id: 'files', text: 'ユーザーがアップロードした大量の画像や PDF を保管したい', answer: 'r2', why: 'ファイル（オブジェクト）の保管は R2。S3 互換の API で読み書きできます。' },
];
export const SERVICES = [['pages', '📄 Pages'], ['workers', '⚙️ Workers'], ['r2', '🪣 R2']];

export const cloudflare = {
  id: 'cloudflare',
  stage: 'devtools',
  title: 'Cloudflareで公開まで',
  cards: ['dt-cf-records', 'dt-cf-ssl', 'dt-cf-pages', 'dt-cf-r2-waf'],
  steps: [
    { id: 'order', title: '順番', hinata: 'お店を開くなら、まず住所（ドメイン）を決めて、看板の案内（DNS）を出して、警備（プロキシ・暗号化）をつけるの。',
      kernel: 'ネームサーバーを Cloudflare に向けると、そのドメインのDNSを Cloudflare が権威サーバーとして応答するようになる。プロキシONのレコードは Cloudflare のIPを返すのじゃ。',
      mirai: 'ネームサーバーの変更は、反映まで時間がかかることがあります。公開日の直前ではなく、前もって済ませましょう。' },
    { id: 'ssl', title: '暗号化', hinata: '荷物はお客さん→Cloudflare→お店の2区間を運ばれるよ。両方に鍵をかけて、お店が本物かも確かめよう。',
      kernel: 'Flexible はオリジンへ平文HTTP。Full は暗号化するが証明書を検証せぬ。Full (strict) で初めて検証まで行うのじゃ。',
      mirai: '「リダイレクトが多すぎます」で開かないサイトは、まず SSL/TLS モードを確認しましょう。' },
    { id: 'which', title: '使い分け', hinata: '同じ Cloudflare でも、置き場（R2）、看板つきのお店（Pages）、働く人（Workers）で役割が違うよ。',
      kernel: 'Pages は静的アセットの配信とGit連携、Workers はエッジで動く JavaScript などの実行環境、R2 は S3 互換のオブジェクトストレージじゃ。',
      mirai: '小さなWebアプリなら「Pages（画面）＋ Workers（API）＋ R2（ファイル）＋ 外部DB（Neon など）」という組み合わせがよく使われます。' },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    const tabs = stepTabs(this, api, () => step, (s) => { step = s; open(); });
    const body = h('div', {});
    const talkBox = h('div', {});

    const orderView = () => {
      let seq = [];
      const list = h('ol', { class: 'plain' });
      const msg = h('div', { role: 'status' });
      const shuffled = [ORDER[2], ORDER[4], ORDER[0], ORDER[3], ORDER[1]];
      const buttons = shuffled.map((o) => h('button', { type: 'button', class: 'choice', onclick: () => {
        if (seq.includes(o.id)) return;
        const r = checkOrder([...seq, o.id]);
        if (!r.ok) { msg.replaceChildren(h('div', { class: 'feedback ng' }, h('p', {}, `「${o.label}」はまだ早いかも。その前にやることがあります。`))); return; }
        seq = [...seq, o.id];
        list.append(h('li', {}, `✅ ${o.label}`));
        msg.replaceChildren();
        if (r.done) { msg.replaceChildren(cleared(api, 'order', '公開までの順番どおりに設定できました！')); tabs.draw(); }
      } }, o.label));
      return [h('h2', { class: 'q' }, '自分のサイトを Cloudflare 経由で公開しよう。やる順に押してね'), h('div', { class: 'choices' }, buttons), list, msg];
    };

    const sslView = () => {
      const fig = h('div', { class: 'ssl-path' });
      const msg = h('div', { role: 'status' });
      const seg = (label, on, extra = '') => h('span', { class: `seg ${on ? 'lock' : 'open'}` }, `${on ? '🔒' : '🔓'} ${label}${extra}`);
      const pick = (mode) => {
        const p = sslPath(mode);
        fig.replaceChildren(h('span', { class: 'node' }, '🙂 ブラウザ'), seg('暗号化', p.front), h('span', { class: 'node' }, '🟠 Cloudflare'),
          seg(p.back ? '暗号化' : 'HTTP', p.back, p.verified ? '＋証明書を検証' : ''), h('span', { class: 'node' }, '🖥️ サーバー'));
        const best = mode === 'strict';
        msg.replaceChildren(best ? cleared(api, 'ssl', p.note) : h('div', { class: `feedback ${p.works ? '' : 'ng'}` }, h('p', {}, `${p.works ? '⚠️ 動くけれど…' : '❌ サイトが開きません'}　${p.note}`)));
        tabs.draw();
      };
      return [h('h2', { class: 'q' }, 'SSL/TLS のモードを選んで、通り道の鍵を確かめよう（サーバーには正しい証明書があります）'),
        h('div', { class: 'goal-picker' }, MODES.map(([id, label]) => h('button', { type: 'button', class: 'goal', onclick: () => pick(id) }, label))), fig, msg];
    };

    const whichView = () => {
      const got = new Set();
      const msg = h('div', { role: 'status' });
      const rows = CASES.map((c) => {
        const out = h('p', { class: 'sub' });
        return h('div', { class: 'case' }, h('p', {}, c.text),
          h('div', { class: 'goal-picker' }, SERVICES.map(([id, label]) => h('button', { type: 'button', class: 'goal', onclick: () => {
            const ok = id === c.answer;
            out.textContent = `${ok ? '⭕' : '❌'} ${ok ? c.why : 'ほかのサービスの方が向いています。'}`;
            if (ok) got.add(c.id);
            if (got.size === CASES.length && !msg.childElementCount) { msg.append(cleared(api, 'which', '使い分けはばっちりです！')); tabs.draw(); }
          } }, label))), out);
      });
      return [h('h2', { class: 'q' }, 'どのサービスを使う？'), ...rows, msg];
    };

    const open = () => {
      body.replaceChildren(...({ order: orderView, ssl: sslView, which: whichView }[step.id])());
      talkBox.replaceChildren(...talk(api, step));
      tabs.draw();
    };
    open();
    el.append(tabs.node, body, talkBox, h('p', { class: 'note' }, 'Cloudflare の考え方を簡略化した模型です。画面の名前や手順は変わることがあるので、実際の設定は公式ドキュメントで確認してください。'));
  },
};
