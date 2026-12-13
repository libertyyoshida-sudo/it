// R4 GitHub Actionsを読む: YAMLの各行の意味を読み、テストが落ちるとマージできない流れを体験する
import { stepTabs, talk, cleared } from './kit.js';

export const YAML = [
  { id: 'name', text: 'name: CI', key: true, why: 'name: ワークフローの名前。Actions の画面やPRのチェック欄に表示されます。' },
  { id: 'on', text: 'on:', key: true, why: 'on: いつ動くか（トリガー）。' },
  { id: 'pr', text: '  pull_request:', key: true, why: 'pull_request: PRが作られたり、更新（push）されたりしたときに動きます。' },
  { id: 'perm', text: 'permissions:', key: true, why: 'permissions: このワークフローに渡す GITHUB_TOKEN の権限。必要最小限に絞ります。' },
  { id: 'read', text: '  contents: read', why: 'コードを読む権限だけ。書き込みはできません。' },
  { id: 'jobs', text: 'jobs:', key: true, why: 'jobs: 実行する仕事の一覧。複数書くと、既定では並行して動きます。' },
  { id: 'test', text: '  test:', why: 'ジョブの名前（ここでは test）。' },
  { id: 'runs', text: '    runs-on: ubuntu-latest', key: true, why: 'runs-on: どのマシンで動かすか。GitHub が用意した Linux の仮想マシンです。' },
  { id: 'steps', text: '    steps:', key: true, why: 'steps: 上から順に実行する手順。どれか1つが失敗すると、そこで止まります。' },
  { id: 'checkout', text: '      - uses: actions/checkout@v4', key: true, why: 'uses: 用意された部品（アクション）を使う。checkout はリポジトリのコードを取ってきます。' },
  { id: 'node', text: '      - uses: actions/setup-node@v4', why: 'Node.js を準備するアクション。' },
  { id: 'npmci', text: '      - run: npm ci', key: true, why: 'run: シェルのコマンドを実行。npm ci は lock ファイルどおりに依存パッケージを入れます。' },
  { id: 'npmtest', text: '      - run: npm test', why: 'テストを実行。失敗するとジョブが赤（失敗）になります。' },
];
export const KEY_LINES = YAML.filter((l) => l.key).map((l) => l.id);
export const allRead = (seen) => KEY_LINES.every((id) => seen.includes(id));

/**
 * CIの流れ。results は各 step の成否（true/false）。失敗した step 以降は実行されない
 * required: ブランチ保護で「このチェックの成功が必須」かどうか
 */
export function pipeline(results, { required = true } = {}) {
  const runs = [];
  for (const [name, ok] of results) {
    runs.push({ name, status: ok ? 'success' : 'failure' });
    if (!ok) break;
  }
  for (const [name] of results.slice(runs.length)) runs.push({ name, status: 'skipped' });
  const passed = runs.every((r) => r.status === 'success');
  return { runs, passed, canMerge: passed || !required };
}

export const actions = {
  id: 'actions',
  stage: 'devtools',
  title: 'GitHub Actionsを読む',
  cards: ['dt-gh-actions-yaml', 'dt-gh-secrets'],
  steps: [
    { id: 'read', title: '読む', hinata: 'YAMLは「いつ・どこで・何をする」の作業メモ。字下げ（スペース）で親子関係を表すよ。',
      kernel: 'YAMLはインデントで構造を表す。タブは使えぬ、スペースだけじゃ。',
      mirai: '他人のリポジトリのワークフローを読むと、その会社の開発のやり方がよく分かります。' },
    { id: 'fail', title: '止める', hinata: 'テストが落ちたら、マージボタンが押せなくなるの。こわれたものが本番に出ないための門番だよ。',
      kernel: 'ブランチ保護のステータスチェック必須設定により、失敗したチェックがあるPRはマージできぬ。',
      mirai: '赤くなったら、まずどの step で落ちたかをログで確認。ログをAIに貼ると原因の当たりがつきます。' },
  ],
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    const tabs = stepTabs(this, api, () => step, (s) => { step = s; open(); });
    const body = h('div', {});
    const talkBox = h('div', {});
    let seen = [];

    const readView = () => {
      const explain = h('div', { class: 'feedback', role: 'status' }, h('p', {}, '行を押すと意味が出ます'));
      const count = h('p', { class: 'sub' });
      const result = h('div', {});
      const drawCount = () => { count.textContent = `大事な行: ${KEY_LINES.filter((id) => seen.includes(id)).length} / ${KEY_LINES.length}`; };
      const lines = h('div', { class: 'yaml' }, YAML.map((l) => {
        const btn = h('button', { type: 'button', class: `yaml-line${seen.includes(l.id) ? ' seen' : ''}` }, h('code', { translate: 'no' }, l.text));
        btn.addEventListener('click', () => {
          if (!seen.includes(l.id)) seen = [...seen, l.id];
          btn.classList.add('seen');
          explain.replaceChildren(h('p', {}, l.why));
          drawCount();
          if (allRead(seen) && !result.childElementCount) { result.append(cleared(api, 'read', 'ワークフローを読めました！')); tabs.draw(); }
        });
        return btn;
      }));
      drawCount();
      return [h('h2', { class: 'q' }, '.github/workflows/ci.yml の行を押して、意味を確かめよう'), lines, explain, count, result];
    };

    const failView = () => {
      const results = [['checkout', true], ['setup-node', true], ['npm ci', true], ['npm test', true]];
      const view = h('div', {});
      const result = h('div', {});
      const draw = () => {
        const p = pipeline(results);
        view.replaceChildren(
          h('ol', { class: 'pipeline' }, p.runs.map((r) => h('li', { class: r.status }, `${r.status === 'success' ? '✅' : r.status === 'failure' ? '❌' : '⏭️'} ${r.name}`))),
          h('div', { class: 'merge-box' },
            h('p', {}, p.passed ? 'すべてのチェックが通りました' : 'CI が失敗しました。必須チェックが通るまでマージできません'),
            h('button', { type: 'button', class: 'btn btn-primary', disabled: !p.canMerge }, 'Merge pull request')));
        if (!p.passed && !result.childElementCount) { result.append(cleared(api, 'fail', 'テストが落ちて、マージボタンが止まりました。これが CI の門番です！')); tabs.draw(); }
      };
      draw();
      return [h('h2', { class: 'q' }, 'わざとテストを失敗させて、マージがどうなるか見てみよう'), view,
        h('div', { class: 'row' },
          h('button', { type: 'button', class: 'btn', onclick: () => { results[3][1] = false; draw(); } }, '💥 npm test を失敗させる'),
          h('button', { type: 'button', class: 'btn', onclick: () => { results[2][1] = false; results[3][1] = true; draw(); } }, '💥 npm ci を失敗させる'),
          h('button', { type: 'button', class: 'btn quiet', onclick: () => { results.forEach((r) => { r[1] = true; }); draw(); } }, '元に戻す')),
        result];
    };

    const open = () => {
      body.replaceChildren(...(step.id === 'read' ? readView() : failView()));
      talkBox.replaceChildren(...talk(api, step));
      tabs.draw();
    };
    open();
    el.append(tabs.node, body, talkBox);
  },
};
