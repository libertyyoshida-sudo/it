// R6 Supabaseでアプリの裏側: RLS のオン・オフとポリシー、anon キーと service_role キーの違いを体験する（通信はしない）
import { stepTabs, talk, cleared } from './kit.js';

export const ROWS = [
  { id: 1, user_id: 'aoi', task: '牛乳を買う' },
  { id: 2, user_id: 'aoi', task: '企画書を出す' },
  { id: 3, user_id: 'ren', task: '歯医者の予約' },
  { id: 4, user_id: 'ren', task: '給与明細を確認（他人に見られたくない）' },
];

/**
 * ログイン中の user が anon / service_role キーで SELECT したとき見える行
 * rls: RLSが有効か、policy: 「auth.uid() = user_id」のSELECTポリシーがあるか
 */
export function visibleRows(rows, { rls, policy, user, key = 'anon' }) {
  if (key === 'service_role' || !rls) return rows;
  if (!policy) return [];
  return rows.filter((r) => r.user_id === user);
}

export const supabase = {
  id: 'supabase',
  stage: 'devtools',
  title: 'Supabaseでアプリの裏側',
  cards: ['dt-sb-postgres', 'dt-sb-auth', 'dt-sb-policy', 'dt-sb-storage-edge'],
  steps: [
    { id: 'open', title: 'RLSなし', task: 'aoi さんでログインして、todos テーブルを読んでみよう（RLSはまだ無効）',
      hinata: 'あれれ、他の人のメモまで全部見えちゃう…。これが「RLSなし」の怖さだよ。',
      kernel: 'anon キーはブラウザに配る前提の公開鍵じゃ。RLSが無効なテーブルは、そのキーを持つ誰からでも読める。',
      mirai: 'Supabaseの事故で多いのがこれ。テーブルを作ったら、まずRLSを有効にしましょう。' },
    { id: 'deny', title: '既定で拒否', task: 'RLS を有効にして、もう一度読んでみよう（ポリシーはまだ無し）',
      hinata: '鍵をかけたら、今度は自分のメモまで見えなくなった！「誰に見せるか」のルールがまだ無いからだよ。',
      kernel: 'RLS有効でポリシーが無ければ既定で全拒否（default deny）。許可したいものだけをポリシーで開けるのじゃ。',
      mirai: '「データが出てこない」と思ったら、まずRLSとポリシーを疑うのが調査のコツです。' },
    { id: 'policy', title: 'ポリシー', task: '「自分のTODOだけ見る」ポリシーを追加して、aoi さんと ren さんを切り替えて確かめよう',
      hinata: 'やっと、自分のメモだけが見えるようになったね。ren さんでログインすると、ren さんのメモだけ！',
      kernel: 'USING (auth.uid() = user_id) は「行の user_id がログイン中のIDと同じ行だけ」を意味する。',
      mirai: '書き込み（INSERT / UPDATE）用のポリシーも同じように必要です。WITH CHECK で「他人のIDで書き込めない」ようにします。' },
    { id: 'keys', title: 'キー', task: 'ブラウザで動くアプリに書いてよいキーはどっち？',
      hinata: 'service_role は「全部の部屋を開けられるマスターキー」。お客さんの手元に置いたら大変！',
      kernel: 'service_role キーは RLS を素通りする。サーバー側（Edge Functions など）だけで使うのじゃ。',
      mirai: 'もし service_role キーを公開してしまったら、すぐにキーを再発行しましょう。' },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    const tabs = stepTabs(this, api, () => step, (s) => { step = s; open(); });
    const body = h('div', {});
    const talkBox = h('div', {});

    const tableView = () => {
      const st = { rls: step.id !== 'open', policy: false, user: 'aoi', sawBoth: new Set() };
      const sql = h('pre', { class: 'code', translate: 'no' });
      const out = h('div', {});
      const msg = h('div', { role: 'status' });
      const controls = h('div', {});
      const run = () => {
        const rows = visibleRows(ROWS, st);
        sql.textContent = [
          st.rls ? 'alter table todos enable row level security;' : '-- RLS は無効',
          st.policy ? 'create policy "自分のTODOだけ見る" on todos\n  for select using (auth.uid() = user_id);' : '',
          `-- ${st.user} でログイン中（anon キー）`, 'select * from todos;'].filter(Boolean).join('\n');
        out.replaceChildren(rows.length
          ? h('table', { class: 'mini-table' }, h('tr', {}, h('th', {}, 'id'), h('th', {}, 'user_id'), h('th', {}, 'task')),
            ...rows.map((r) => h('tr', { class: r.user_id === st.user ? 'mine' : 'others' }, h('td', {}, String(r.id)), h('td', {}, r.user_id), h('td', {}, r.task))))
          : h('p', { class: 'sub' }, '（0件。1行も返ってきません）'));
        const others = rows.some((r) => r.user_id !== st.user);
        if (step.id === 'open' && others) msg.replaceChildren(cleared(api, 'open', '他の人の行まで見えてしまいました。これがRLSなしの状態です。'));
        if (step.id === 'deny' && st.rls && !st.policy && rows.length === 0) msg.replaceChildren(cleared(api, 'deny', 'ポリシーが無いと、何も見えません（既定で拒否）。'));
        if (step.id === 'policy' && st.rls && st.policy && !others && rows.length) {
          st.sawBoth.add(st.user);
          if (st.sawBoth.size === 2) msg.replaceChildren(cleared(api, 'policy', 'どちらのユーザーも、自分の行だけが見えました！'));
        }
        tabs.draw();
      };
      const toggle = (label, key) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st[key], onchange: (e) => { st[key] = e.target.checked; run(); } }), label);
      controls.append(
        step.id !== 'open' ? toggle('RLS を有効にする', 'rls') : null,
        step.id === 'policy' ? toggle('ポリシー「自分のTODOだけ見る」を追加', 'policy') : null,
        h('div', { class: 'goal-picker' }, ['aoi', 'ren'].map((u) => h('button', { type: 'button', class: 'goal', onclick: () => { st.user = u; run(); } }, `👤 ${u} でログイン`))),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn btn-primary', onclick: run }, '▶ SELECT を実行')));
      sql.textContent = '-- ボタンを押して実行';
      return [h('h2', { class: 'q' }, step.task), controls, sql, out, msg];
    };

    const keysView = () => {
      const msg = h('div', { role: 'status' });
      const pick = (key) => {
        const rows = visibleRows(ROWS, { rls: true, policy: true, user: 'aoi', key });
        if (key === 'anon') msg.replaceChildren(cleared(api, 'keys', `正解！ anon キーなら RLS が効き、aoi さんには自分の ${rows.length} 件だけが見えます。`));
        else msg.replaceChildren(h('div', { class: 'feedback ng' }, h('p', {}, `❌ service_role キーは RLS を素通りし、全員の ${rows.length} 件が見えてしまいます。ブラウザに置いたら誰でも抜き取れます。`)));
        tabs.draw();
      };
      return [h('h2', { class: 'q' }, step.task),
        h('div', { class: 'choices' },
          h('button', { type: 'button', class: 'choice', onclick: () => pick('anon') }, h('span', { class: 'mark', 'aria-hidden': 'true' }, 'A'), 'anon（公開用）キー'),
          h('button', { type: 'button', class: 'choice', onclick: () => pick('service_role') }, h('span', { class: 'mark', 'aria-hidden': 'true' }, 'B'), 'service_role キー')), msg];
    };

    const open = () => {
      body.replaceChildren(...(step.id === 'keys' ? keysView() : tableView()));
      talkBox.replaceChildren(...talk(api, step));
      tabs.draw();
    };
    open();
    el.append(tabs.node, body, talkBox, h('p', { class: 'note' }, 'Supabase の仕組みを簡略化した模型で、実際の通信はしません。キーの名前や画面は変わることがあるので、公式ドキュメントも確認してください。'));
  },
};
