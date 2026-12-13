// R7 Neonのブランチ: DBのブランチで安全に試す・使わないと止まる・接続文字列は秘密、を体験する
import { stepTabs, talk, cleared } from './kit.js';

export function initDb() {
  return { branches: { main: { parent: null, columns: ['id', 'name', 'email'], rows: 3 } }, current: 'main' };
}
const cloneDb = (db) => ({ branches: Object.fromEntries(Object.entries(db.branches).map(([k, v]) => [k, { ...v, columns: [...v.columns] }])), current: db.current });

/** 今のブランチから新しいブランチを作る（作った時点の中身をそのまま引き継ぐ） */
export function createBranch(db, name) {
  if (Object.hasOwn(db.branches, name)) return db;
  const d = cloneDb(db);
  const from = d.branches[d.current];
  d.branches[name] = { parent: d.current, columns: [...from.columns], rows: from.rows };
  d.current = name;
  return d;
}
export function addColumn(db, col) {
  const d = cloneDb(db);
  const b = d.branches[d.current];
  if (!b.columns.includes(col)) b.columns.push(col);
  return d;
}
export const useBranch = (db, name) => (Object.hasOwn(db.branches, name) ? { ...cloneDb(db), current: name } : db);

/** コンピュートの状態。idleMinutes 以上アクセスがないと停止。停止中のクエリは起動を待つ */
export function compute(lastQueryMin, nowMin, suspendAfter = 5) {
  return nowMin - lastQueryMin >= suspendAfter ? 'suspended' : 'active';
}
export function query(state, nowMin) {
  const before = compute(state.last, nowMin, state.after);
  return { state: { ...state, last: nowMin }, coldStart: before === 'suspended' };
}

export const PLACES = [
  ['env', '.env ファイル（.gitignore 済み）や、ホスティングのシークレット設定', true, '正解。パスワードを含む秘密情報は、Gitに入らない場所に置きます。'],
  ['code', 'ソースコードに直接書く', false, 'Gitの履歴に残り、リポジトリを見た人全員に知られてしまいます。'],
  ['front', 'ブラウザで動く JavaScript に埋め込む', false, '誰でも開発者ツールで読めます。DBにはサーバー側から接続します。'],
  ['readme', 'README に書いてチームに共有', false, 'README は公開されることが多く、履歴にも残ります。'],
];

export const neon = {
  id: 'neon',
  stage: 'devtools',
  title: 'Neonのブランチ',
  cards: ['dt-neon-serverless', 'dt-neon-branch', 'dt-neon-pooling', 'dt-env'],
  steps: [
    { id: 'branch', title: 'ブランチ', task: '本番（main）から dev ブランチを作り、dev にだけ phone 列を足そう。main は変わらないかな？',
      hinata: 'Gitのブランチみたいに、データベースも「コピーの世界」を一瞬で作れるの。失敗しても本番は無事だよ。',
      kernel: 'コピーオンライトなので、ブランチ作成時にデータを丸ごと複製するわけではない。変更があった部分だけが別に記録されるのじゃ。',
      mirai: '列の追加などのマイグレーションは、まずブランチで試してから本番へ。PRごとにDBブランチを作る運用もできます。' },
    { id: 'sleep', title: 'おやすみ', task: '時計を進めて、データベースが眠る（停止する）様子を見よう。そのあとクエリを送ってみよう',
      hinata: '誰も来ないお店は、電気を消しておやすみ。お客さんが来たら、すぐ起きてくれるよ。',
      kernel: '一定時間アクセスがないとコンピュートがサスペンドする（scale to zero）。次のクエリは起動を待つため、少し遅れる（コールドスタート）。',
      mirai: '止まるまでの時間は設定やプランで変わります。実際の値は公式ドキュメントで確認しましょう。' },
    { id: 'secret', title: '接続文字列', task: 'パスワード入りの接続文字列（postgresql:// で始まるもの）を、どこに置く？',
      hinata: '接続文字列は「住所＋合言葉」。合言葉が入っているから、人に見せちゃダメなの。',
      kernel: '接続文字列にはロールのパスワードが含まれる。漏えいしたらパスワードを再設定するのじゃ。',
      mirai: 'サーバーレス環境から大量に接続するなら、プーリング用の接続文字列（ホスト名に -pooler）を使います。' },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    const tabs = stepTabs(this, api, () => step, (s) => { step = s; open(); });
    const body = h('div', {});
    const talkBox = h('div', {});

    const branchView = () => {
      let db = initDb();
      const fig = h('div', { class: 'db-branches' });
      const msg = h('div', { role: 'status' });
      const draw = () => {
        fig.replaceChildren(...Object.entries(db.branches).map(([name, b]) => h('div', { class: `db-box${db.current === name ? ' on' : ''}` },
          h('strong', {}, `${name === 'main' ? '🏭' : '🧪'} ${name}${db.current === name ? '（いま操作中）' : ''}`),
          h('p', { class: 'sub' }, b.parent ? `${b.parent} から作成` : '本番'),
          h('code', { translate: 'no' }, `users(${b.columns.join(', ')})`), h('p', { class: 'sub' }, `${b.rows} 行`))));
        const dev = db.branches.dev;
        if (dev && dev.columns.includes('phone') && !db.branches.main.columns.includes('phone') && !msg.childElementCount) {
          msg.append(cleared(api, 'branch', 'dev にだけ列が増え、本番（main）はそのままです！'));
          tabs.draw();
        }
      };
      draw();
      return [h('h2', { class: 'q' }, step.task), fig,
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn', onclick: () => { db = createBranch(db, 'dev'); draw(); } }, '🌿 dev ブランチを作る'),
          h('button', { type: 'button', class: 'btn', onclick: () => { db = useBranch(db, db.current === 'main' ? 'dev' : 'main'); draw(); } }, '🔀 操作するブランチを切り替え'),
          h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { db = addColumn(db, 'phone'); draw(); } }, '➕ いまのブランチに phone 列を追加')),
        msg];
    };

    const sleepView = () => {
      let st = { last: 0, after: 5 };
      let now = 0;
      let slept = false;
      const fig = h('div', { class: 'compute' });
      const log = h('ul', { class: 'plain' });
      const msg = h('div', { role: 'status' });
      const draw = () => {
        const c = compute(st.last, now, st.after);
        if (c === 'suspended') slept = true;
        fig.replaceChildren(h('span', { class: `compute-icon ${c}` }, c === 'active' ? '⚡' : '💤'),
          h('span', {}, `${now}分後 ／ コンピュート: ${c === 'active' ? '動作中' : '停止中（データは保存されたまま）'}`));
      };
      draw();
      return [h('h2', { class: 'q' }, step.task), fig,
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn', onclick: () => { now += 1; draw(); } }, '⏩ 1分進める'),
          h('button', { type: 'button', class: 'btn btn-primary', onclick: () => {
            const r = query(st, now);
            st = r.state;
            log.append(h('li', {}, `${now}分: SELECT → ${r.coldStart ? '起動を待ってから返事（コールドスタート）' : 'すぐ返事'}`));
            draw();
            if (r.coldStart && slept && !msg.childElementCount) { msg.append(cleared(api, 'sleep', '眠っていたDBが、クエリで起きました！')); tabs.draw(); }
          } }, '🔎 クエリを送る')),
        log, msg, h('p', { class: 'note' }, 'この模型では5分で停止します。')];
    };

    const secretView = () => {
      const msg = h('div', { role: 'status' });
      return [h('h2', { class: 'q' }, step.task),
        h('div', { class: 'choices' }, PLACES.map(([id, label, ok, why], i) => h('button', { type: 'button', class: 'choice', onclick: () => {
          msg.replaceChildren(ok ? cleared(api, 'secret', why) : h('div', { class: 'feedback ng' }, h('p', {}, `❌ ${why}`)));
          tabs.draw();
        } }, h('span', { class: 'mark', 'aria-hidden': 'true' }, 'ABCD'[i]), label))), msg];
    };

    const open = () => {
      body.replaceChildren(...({ branch: branchView, sleep: sleepView, secret: secretView }[step.id])());
      talkBox.replaceChildren(...talk(api, step));
      tabs.draw();
    };
    open();
    el.append(tabs.node, body, talkBox, h('p', { class: 'note' }, 'Neon の仕組みを簡略化した模型で、実際の通信はしません。'));
  },
};
