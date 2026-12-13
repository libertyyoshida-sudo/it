// R1 Gitの時間旅行: コミット・ブランチ・切り替え・マージを図で体験する。Gitの動きを小さな純粋関数で再現する
import { stepTabs, talk, cleared } from './kit.js';

export function initRepo() {
  return { commits: { c1: { parents: [], branch: 'main', msg: '最初のコミット' } }, order: ['c1'], branches: { main: 'c1' }, head: 'main', log: ['git init', 'git commit -m "最初のコミット"'] };
}
const clone = (r) => ({ commits: { ...r.commits }, order: [...r.order], branches: { ...r.branches }, head: r.head, log: [...r.log] });

/** a が b の祖先（または同じ）か */
export function isAncestor(repo, a, b) {
  const stack = [b];
  const seen = new Set();
  while (stack.length) {
    const id = stack.pop();
    if (id === a) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...repo.commits[id].parents);
  }
  return false;
}

export function commit(repo, msg) {
  const r = clone(repo);
  const id = `c${r.order.length + 1}`;
  r.commits[id] = { parents: [r.branches[r.head]], branch: r.head, msg };
  r.order.push(id);
  r.branches[r.head] = id;
  r.log.push(`git commit -m "${msg}"`);
  return r;
}

export function branch(repo, name) {
  if (Object.hasOwn(repo.branches, name)) return { repo, error: `ブランチ ${name} はもうあります` };
  const r = clone(repo);
  r.branches[name] = r.branches[r.head];
  r.head = name;
  r.log.push(`git switch -c ${name}`);
  return { repo: r };
}

export function switchTo(repo, name) {
  if (!Object.hasOwn(repo.branches, name)) return { repo, error: `ブランチ ${name} はありません` };
  const r = clone(repo);
  r.head = name;
  r.log.push(`git switch ${name}`);
  return { repo: r };
}

/** 今のブランチに name を取り込む。kind: 'up-to-date' | 'fast-forward' | 'merge' */
export function merge(repo, name) {
  if (!Object.hasOwn(repo.branches, name) || name === repo.head) return { repo, error: '取り込む相手のブランチを選んでください' };
  const ours = repo.branches[repo.head];
  const theirs = repo.branches[name];
  if (isAncestor(repo, theirs, ours)) return { repo, kind: 'up-to-date' };
  const r = clone(repo);
  r.log.push(`git merge ${name}`);
  if (isAncestor(repo, ours, theirs)) {
    r.branches[r.head] = theirs;
    return { repo: r, kind: 'fast-forward' };
  }
  const id = `c${r.order.length + 1}`;
  r.commits[id] = { parents: [ours, theirs], branch: r.head, msg: `${name} をマージ` };
  r.order.push(id);
  r.branches[r.head] = id;
  return { repo: r, kind: 'merge' };
}

/** main から数えたコミット数 */
const countFrom = (repo, tip) => {
  let n = 0;
  const seen = new Set();
  const stack = [tip];
  while (stack.length) {
    const id = stack.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    n++;
    stack.push(...repo.commits[id].parents);
  }
  return n;
};

export const GOALS = {
  save: (r) => r.head === 'main' && countFrom(r, r.branches.main) >= 3,
  branch: (r) => Object.hasOwn(r.branches, 'feature') && r.head === 'feature',
  work: (r) => Object.hasOwn(r.branches, 'feature') && r.head === 'main'
    && !isAncestor(r, r.branches.feature, r.branches.main) && !isAncestor(r, r.branches.main, r.branches.feature),
  merge: (r) => Object.hasOwn(r.branches, 'feature') && r.head === 'main' && isAncestor(r, r.branches.feature, r.branches.main) && r.commits[r.branches.main].parents.length === 2,
};

const MSGS = ['見出しを追加', 'ボタンの色を変更', 'ログイン画面を作成', '入力チェックを追加', '文言を修正', 'テストを追加'];

export const gittravel = {
  id: 'git-travel',
  stage: 'devtools',
  title: 'Gitの時間旅行',
  cards: ['dt-git-three', 'dt-git-flow', 'dt-git-merge-rebase', 'dt-git-fetch-pull'],
  steps: [
    { id: 'save', title: 'セーブ', task: 'main ブランチで2回コミットして、セーブポイントを3つにしよう',
      hinata: 'コミットはゲームのセーブポイント。こまめにセーブすれば、いつでも戻れるよ。',
      kernel: 'コミットは親を指すスナップショット。ブランチ名は最新コミットを指す付箋にすぎぬ。',
      mirai: '「1つの目的が終わったら1コミット」が目安です。' },
    { id: 'branch', title: 'ブランチ', task: 'feature ブランチを作って、そこへ移ろう',
      hinata: 'ブランチはパラレルワールド。本物（main）を汚さずに、安心して試せるの。',
      kernel: 'git switch -c は付箋を1枚増やして HEAD をそちらへ移すだけ。コミットはまだ増えぬ。',
      mirai: '作業を始める前に、必ずブランチを切る。これがチーム開発の第一歩です。' },
    { id: 'work', title: '作業', task: 'feature ブランチでコミットしてから main に戻り、main でも1回コミットしよう（2人が別々に進む状態）',
      hinata: '自分が作業している間に、仲間も main を進めることがあるよ。道が2本に分かれたね。',
      kernel: '分岐した2本の履歴は、共通の祖先を持つ。これがマージの基準点になるのじゃ。',
      mirai: '長く分かれたままだと衝突が増えます。こまめに main を取り込みましょう。' },
    { id: 'merge', title: 'マージ', task: 'main にいる状態で feature をマージして、2本の道を1本にしよう',
      hinata: '分かれた道が合流！合流地点のコミットは、親が2人いるんだよ。',
      kernel: '両方が進んでいれば3方向マージでマージコミットができる。片方しか進んでいなければ早送り（fast-forward）じゃ。',
      mirai: '実務ではGitHubのPRで「Merge」ボタンを押すのが、この操作にあたります。' },
  ],
  mount(el, api) {
    const { h, svg } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];
    let repo = initRepo();
    const tabs = stepTabs(this, api, () => step, (s) => { step = s; open(); });
    const task = h('h2', { class: 'q' });
    const figure = h('div', { class: 'git-graph' });
    const where = h('p', { class: 'sub', role: 'status' });
    const cmds = h('pre', { class: 'code', translate: 'no' });
    const result = h('div', {});
    const talkBox = h('div', {});
    const note = h('p', { class: 'sub' });

    const draw = () => {
      const lanes = Object.keys(repo.branches);
      const laneOf = (id) => Math.max(0, lanes.indexOf(repo.commits[id].branch));
      const pos = Object.fromEntries(repo.order.map((id, i) => [id, { x: 30 + i * 52, y: 28 + laneOf(id) * 46 }]));
      const width = Math.max(320, 60 + repo.order.length * 52 + 80);
      const height = 40 + lanes.length * 46;
      const g = svg('svg', { viewBox: `0 0 ${width} ${height}`, width: '100%', role: 'img', 'aria-label': 'コミットの図' });
      for (const id of repo.order) {
        for (const p of repo.commits[id].parents) g.append(svg('line', { x1: pos[p].x, y1: pos[p].y, x2: pos[id].x, y2: pos[id].y, class: 'git-edge' }));
      }
      for (const id of repo.order) {
        const c = repo.commits[id];
        g.append(svg('circle', { cx: pos[id].x, cy: pos[id].y, r: 11, class: `git-node lane${laneOf(id)}${c.parents.length === 2 ? ' merge' : ''}` }, svg('title', {}, c.msg)));
      }
      lanes.forEach((name, i) => {
        const tip = pos[repo.branches[name]];
        const label = `${name}${repo.head === name ? '（HEAD）' : ''}`;
        g.append(svg('text', { x: tip.x + 16, y: tip.y + 4 + (i && repo.branches[name] === repo.branches[lanes[0]] ? 14 : 0), class: `git-label${repo.head === name ? ' head' : ''}` }, label));
      });
      figure.replaceChildren(g);
      where.textContent = `いま: ${repo.head} ブランチ ／ コミット ${repo.order.length} 個`;
      cmds.textContent = repo.log.slice(-6).join('\n');
      if (GOALS[step.id](repo) && !result.childElementCount) {
        result.append(cleared(api, step.id, 'できました！図とコマンドの対応を見比べてみよう。'));
        const next = this.steps[this.steps.indexOf(step) + 1];
        if (next) result.append(h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { step = next; open(); } }, `つづけて「${next.title}」へ →`));
      }
      tabs.draw();
    };
    const act = (fn) => {
      const r = fn();
      note.textContent = r.error ? `⚠️ ${r.error}` : r.kind === 'fast-forward' ? '早送り（fast-forward）：付箋が前に進んだだけで、新しいコミットはできません。' : r.kind === 'up-to-date' ? 'もう取り込み済みです。' : r.kind === 'merge' ? 'マージコミット（親が2つ）ができました。' : '';
      repo = r.repo;
      draw();
    };
    const other = () => Object.keys(repo.branches).find((b) => b !== repo.head);
    const buttons = h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => act(() => ({ repo: commit(repo, MSGS[(repo.order.length - 1) % MSGS.length]) })) }, '💾 コミット'),
      h('button', { type: 'button', class: 'btn', onclick: () => act(() => branch(repo, 'feature')) }, '🌿 feature を作る'),
      h('button', { type: 'button', class: 'btn', onclick: () => act(() => switchTo(repo, other() || repo.head)) }, '🔀 ブランチを切り替え'),
      h('button', { type: 'button', class: 'btn', onclick: () => act(() => merge(repo, other())) }, '🔗 相手をマージ'),
      h('button', { type: 'button', class: 'btn quiet', onclick: () => { repo = initRepo(); result.replaceChildren(); note.textContent = ''; draw(); } }, '最初から'));
    const open = () => {
      task.textContent = step.task;
      result.replaceChildren();
      talkBox.replaceChildren(...talk(api, step));
      draw();
    };
    open();
    el.append(tabs.node, task, figure, where, buttons, note, h('h3', {}, '実際のコマンド'), cmds, result, talkBox,
      h('p', { class: 'note' }, '本物のGitの動きを簡略化した模型です（rebase やリモートは扱いません）。'));
  },
};
