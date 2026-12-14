// IAM の許可・拒否を判定するラボ。同じアカウント内の、ID側ポリシーと SCP だけを扱う（リソースベースポリシーは対象外）。
const matches = (pattern, value) => new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*')}$`).test(value);
const hit = (s, request) => matches(s.action, request.action) && matches(s.resource, request.resource);

/** 明示的な拒否 → SCP の上限 → 許可 → 暗黙の拒否、の順に決める */
export function evaluate({ policy, scp = null }, request) {
  if ([...policy, ...(scp || [])].some((s) => s.effect === 'Deny' && hit(s, request))) return { allow: false, reason: 'explicit' };
  if (scp && !scp.some((s) => s.effect === 'Allow' && hit(s, request))) return { allow: false, reason: 'scp' };
  if (policy.some((s) => s.effect === 'Allow' && hit(s, request))) return { allow: true, reason: 'allow' };
  return { allow: false, reason: 'implicit' };
}

export const REASONS = {
  explicit: '明示的な Deny が当たるので拒否。Deny はどの Allow よりも優先されます。',
  scp: 'SCP（組織の上限）に許可がないので拒否。IAMポリシーで許可していても超えられません。',
  allow: 'Deny がなく、Allow が当たるので許可。',
  implicit: 'どの Allow も当たらないので拒否（暗黙の拒否）。',
};

const allow = (action, resource = '*') => ({ effect: 'Allow', action, resource });
const deny = (action, resource = '*') => ({ effect: 'Deny', action, resource });
const FULL = [allow('*')];

const STEPS = [
  {
    id: 'allow', title: '許可がある',
    policy: [allow('s3:GetObject', 'reports/*')], request: { action: 's3:GetObject', resource: 'reports/2026.csv' },
    hinata: '「この棚の書類は読んでいいよ」という札があるから、入れるんだね。',
    kernel: '* はワイルドカードじゃ。reports/* は reports/ 配下の全オブジェクトに当たる。',
    mirai: '許可は、必要な操作と対象に絞って書きましょう。',
  },
  {
    id: 'implicit', title: '書いていない操作',
    policy: [allow('s3:GetObject', 'reports/*')], request: { action: 's3:DeleteObject', resource: 'reports/2026.csv' },
    hinata: '「読んでいい」は「捨てていい」じゃないよね。書いていないことはできないの。',
    kernel: '既定は暗黙の拒否じゃ。許可がなければ拒否される。',
    mirai: '権限エラーが出たら、足りない操作だけを追加しましょう。',
  },
  {
    id: 'explicit', title: 'Allow と Deny',
    policy: [allow('s3:*'), deny('s3:DeleteObject', 'reports/*')], request: { action: 's3:DeleteObject', resource: 'reports/2026.csv' },
    hinata: '「何でもいいよ」と言われても、「これだけはダメ」が勝つんだよ。',
    kernel: '明示的な Deny は、順序に関係なく Allow に優先する。',
    mirai: '消されたら困るデータには、明示的な拒否も検討しましょう。',
  },
  {
    id: 'other', title: '対象がちがう',
    policy: [allow('s3:*'), deny('s3:DeleteObject', 'reports/*')], request: { action: 's3:DeleteObject', resource: 'tmp/work.csv' },
    hinata: '「ダメ」の札は reports の棚だけ。ほかの棚には掛かっていないよ。',
    kernel: 'Deny は Action と Resource の両方が当たるときだけ効くのじゃ。',
    mirai: '拒否の範囲が狭すぎないか、守りたいものを並べて確かめましょう。',
  },
  {
    id: 'scp', title: '組織の上限',
    policy: FULL, scp: [allow('s3:*'), allow('ec2:*')], request: { action: 'iam:CreateUser', resource: 'user/temp' },
    hinata: '部署で「何でもOK」でも、会社の校則の外には出られないの。',
    kernel: 'SCP は権限の上限じゃ。SCP で許可されない操作は、IAM で許可しても実行できぬ。',
    mirai: 'アカウント全体で使わせない操作は、組織の側で止めると漏れがありません。',
  },
  {
    id: 'scp-only', title: 'SCPだけでは足りない',
    policy: [], scp: FULL, request: { action: 'ec2:StartInstances', resource: 'instance/web' },
    hinata: '校則が「やってもいい」でも、担当の許可をもらわないとできないよ。',
    kernel: 'SCP は権限を与えない。ID側などの Allow が別に必要じゃ。',
    mirai: '権限の調査では、上限と付与の両方を順に確認しましょう。',
  },
];

const lines = (list) => (list.length ? list.map((s) => `${s.effect.padEnd(5)}  ${s.action}  →  ${s.resource}`).join('\n') : '（許可も拒否もなし）');

export const iam = {
  id: 'iam',
  stage: 'cloud',
  title: 'IAMの許可・拒否を判定',
  cards: ['aws-iam-eval', 'aws-scp', 'cl-root', 'sg-least', 'sc-access-model'],
  steps: STEPS,
  mount(el, api) {
    const { h } = api;
    let step = this.steps.find((s) => !api.isDone(s.id)) || this.steps[0];

    const tabs = this.steps.map((s) => h('button', { type: 'button', class: 'goal', onclick: () => open(s) }));
    const policy = h('pre', { class: 'code', translate: 'no' });
    const scpLabel = h('p', { class: 'note' }, 'SCP（組織の上限）');
    const scp = h('pre', { class: 'code', translate: 'no' });
    const request = h('h2', { class: 'q' });
    const result = h('p', { class: 'sub', role: 'status' });
    const talk = h('div', {});
    const answers = [['許可される', true], ['拒否される', false]].map(([label, value]) => h('button', { type: 'button', class: 'btn', onclick: () => choose(value) }, label));

    const drawTabs = () => this.steps.forEach((s, i) => {
      tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
      tabs[i].classList.toggle('on', s === step);
      tabs[i].setAttribute('aria-pressed', String(s === step));
    });
    const choose = (value) => {
      const verdict = evaluate(step, step.request);
      const right = value === verdict.allow;
      const gained = right ? api.complete(step.id) : 0;
      result.textContent = right ? `✅ 正解！ ${REASONS[verdict.reason]}${gained ? `　+${gained} XP` : ''}` : '❌ ちがうよ。Deny、SCP、Allow の順に確かめてみよう。';
      talk.replaceChildren(...(right ? ['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])) : []));
      drawTabs();
    };
    const open = (next) => {
      step = next;
      policy.textContent = lines(step.policy);
      scpLabel.hidden = scp.hidden = !step.scp;
      scp.textContent = step.scp ? lines(step.scp) : '';
      request.textContent = `${step.request.action} を ${step.request.resource} に実行できる？`;
      result.textContent = '';
      talk.replaceChildren();
      drawTabs();
    };

    open(step);
    el.append(
      h('div', { class: 'goal-picker' }, tabs),
      h('p', { class: 'note' }, '同じアカウント内の利用者のポリシー（形を簡略化）'), policy, scpLabel, scp,
      request, h('div', { class: 'row' }, answers), result, talk);
  },
};
