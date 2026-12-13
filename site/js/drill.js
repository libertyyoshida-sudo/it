// サイバー訓練: 攻撃者の手口を体験し、防御側の正しい初動を選ぶ分岐シナリオ（純粋データ＋純粋関数）。
// 攻撃の説明は「仕組みと対策を理解する」ための概要にとどめ、実行可能な手順は書かない。
export const SCENARIOS = [
  {
    id: 'hacker-mail',
    stage: 'sg',
    side: 'attacker',
    title: 'ハッカー視点：標的型メールはこう作られる',
    intro: 'あなたは訓練用の「レッドチーム」。架空の会社「ミナト商事」に、標的型メールで侵入できるかを試します。攻撃者の考え方を知ると、どこで止められるかが見えてきます。',
    start: 'recon',
    nodes: {
      recon: {
        who: 'kernel',
        text: 'まずは偵察じゃ。攻撃者は最初に何を調べると思う？',
        choices: [
          { label: '会社のWebサイトやSNSで、社員の名前・部署・取引先を調べる', next: 'craft', good: true, feedback: '正解。公開情報だけで「誰に、どんな話題で送れば開くか」が分かってしまう。これがOSINT（公開情報の収集）じゃ。' },
          { label: 'いきなり会社のサーバに総当たりでログインを試す', next: 'craft', good: false, feedback: '目立つ攻撃は検知されやすい。標的型攻撃の多くは、静かな偵察から始まるのじゃ。' },
        ],
      },
      craft: {
        who: 'kernel',
        text: '経理部の佐藤さんが、取引先「ヒカリ物流」とやり取りしていると分かった。どんなメールなら開かれやすい？',
        choices: [
          { label: '「ヒカリ物流」を名乗り「請求書の振込先変更のお知らせ」と添付ファイルを送る', next: 'defense', good: true, feedback: 'その通り。実在の取引先・業務に関係する話題・「急ぎ」の雰囲気。この3つがそろうと人はだまされやすい。BEC（ビジネスメール詐欺）の典型じゃ。' },
          { label: '「当選しました！」という件名のメールを全社員に送る', next: 'defense', good: false, feedback: 'ばらまき型は迷惑メールフィルタに止められやすく、怪しまれやすい。標的型は「その人だけに刺さる」内容を作るのが特徴じゃ。' },
        ],
      },
      defense: {
        who: 'hinata',
        text: 'ここで立場を交代！あなたは佐藤さん。そのメールが届いたよ。どうする？',
        choices: [
          { label: 'メールに書かれた電話番号ではなく、前から知っているヒカリ物流の番号に電話して確認する', next: 'end', good: true, feedback: '完璧！メール以外の、すでに知っている連絡手段で確かめるのが、振込先変更詐欺へのいちばんの対策だよ。' },
          { label: '取引先の名前だし、添付を開いて振込先を変更する', next: 'end', good: false, feedback: 'これが攻撃者の狙いどおり…。「振込先の変更」「急ぎ」は、必ず別の手段で確認しようね。' },
          { label: '怪しいので、そのまま削除して誰にも言わない', next: 'end', good: false, feedback: '開かなかったのは良い判断！でも同じメールが他の人にも届いているかもしれない。削除する前に情報システム部門へ報告しよう。' },
        ],
      },
      end: {
        who: 'mirai',
        end: true,
        text: '攻撃者は「偵察→メール作成→配送→開封」と段階を踏みます。防御側は、SNSに業務情報を書きすぎない（偵察を難しくする）、送信ドメイン認証（DMARC）、別経路での確認、すぐ報告、のどこかで止めれば勝ちです。',
      },
    },
  },
  {
    id: 'monday-ransom',
    stage: 'sg',
    side: 'defender',
    title: '防御訓練：月曜朝、ファイルが開けない',
    intro: '月曜の朝9時。共有フォルダのファイルが開けず、拡張子が見慣れないものに変わっている、と同僚から連絡がありました。あなたは情報システム担当です。',
    start: 'first',
    nodes: {
      first: {
        who: 'kernel',
        text: 'ランサムウェアの可能性が高い。最初の一手は？',
        choices: [
          { label: '疑わしい端末をネットワークから切り離し、CSIRT・上長へ報告する', next: 'scope', good: true, feedback: '正しい初動じゃ。拡大を止めることが最優先。電源は切らずに隔離し、証拠（ログやメモリ）を残すのが一般的じゃ。' },
          { label: 'まず全部のPCを再起動して様子を見る', next: 'scope', good: false, feedback: '再起動で証拠が消えたり、暗号化が進んだりする恐れがある。まず隔離と報告じゃ。' },
        ],
      },
      scope: {
        who: 'kernel',
        text: '画面に「身代金を払えばデータを戻す」と表示されている。次は？',
        choices: [
          { label: '被害範囲を調べ、バックアップが無事か（ネットワークから切り離されているか）確認する', next: 'restore', good: true, feedback: 'その通り。オフラインやイミュータブルなバックアップが生きていれば、身代金に頼らず復旧できる。' },
          { label: 'すぐに身代金を払って鍵をもらう', next: 'restore', good: false, feedback: '支払っても復旧の保証はなく、データ公開の脅しが続くこともある。犯罪組織の資金にもなる。専門家・警察に相談しながら判断するのじゃ。' },
        ],
      },
      restore: {
        who: 'hinata',
        text: 'バックアップから復旧できそう！復旧の前に、やっておくべきことは？',
        choices: [
          { label: '侵入経路（VPN機器の脆弱性やフィッシングなど）を特定して塞ぐ', next: 'end', good: true, feedback: 'そう！入口を塞がずに戻すと、また同じ経路から入られちゃうんだ。' },
          { label: 'とにかく急いで元に戻し、原因調査はしない', next: 'end', good: false, feedback: '急ぎたい気持ちは分かるけど、原因を残したままだと再感染しちゃう。根絶してから復旧、が順番だよ。' },
        ],
      },
      end: {
        who: 'mirai',
        end: true,
        text: '流れは「検知→封じ込め（隔離）→根絶（侵入経路を塞ぐ）→復旧→教訓」。個人情報が漏えいした恐れがあれば、個人情報保護委員会への報告や本人への通知が必要になる場合もあります。日ごろの3-2-1バックアップと復元テストが、いざという時の命綱です。',
      },
    },
  },
  {
    id: 'cloud-key',
    stage: 'cloud',
    side: 'defender',
    title: '防御訓練：AWSのアクセスキーを公開してしまった',
    intro: '新人エンジニアが、AWSのアクセスキーを含む設定ファイルを公開リポジトリにpushしてしまいました。公開リポジトリは、攻撃者のボットが常に監視していると考えるべきです。',
    start: 'key',
    nodes: {
      key: {
        who: 'kernel',
        text: '最優先でやることは？',
        choices: [
          { label: '漏れたアクセスキーをすぐに無効化・削除する', next: 'audit', good: true, feedback: '正解じゃ。リポジトリからファイルを消しても、履歴やコピーに残る。キーそのものを無効化しない限り危険は続く。' },
          { label: 'リポジトリからファイルを削除してcommitすれば十分', next: 'audit', good: false, feedback: 'Gitの履歴には残っている上、すでに誰かがコピーしたかもしれん。まずキーの無効化じゃ。' },
        ],
      },
      audit: {
        who: 'kernel',
        text: 'キーは無効化した。次に確認すべきことは？',
        choices: [
          { label: 'CloudTrailでそのキーが使われた操作と、請求額・起動中のリソースを確認する', next: 'prevent', good: true, feedback: 'その通り。不正に起動されたサーバや作られたユーザーが残っていれば、それも削除する必要がある。' },
          { label: 'キーを無効化したので、それ以上の確認は不要', next: 'prevent', good: false, feedback: '無効化までの間に、別の認証情報（新しいIAMユーザーなど）を作られている可能性がある。操作履歴を必ず確認するのじゃ。' },
        ],
      },
      prevent: {
        who: 'mirai',
        text: '再発防止策として最も効果的なのは？',
        choices: [
          { label: '長期のアクセスキーを使わず、IAMロールやSSOの一時的な認証情報を使う。シークレットスキャンも有効にする', next: 'end', good: true, feedback: 'ベストです。そもそも漏れて困る長期キーを持たない設計にし、GitHubのシークレットスキャンなどで誤pushも検知できます。' },
          { label: '新人にもっと気をつけるよう注意する', next: 'end', good: false, feedback: '注意だけでは人は必ずミスをします。仕組みで防ぐのがプロのやり方です。' },
        ],
      },
      end: {
        who: 'mirai',
        end: true,
        text: '「キー無効化→操作履歴と請求の確認→不正リソースの削除→仕組みで再発防止」。AIエージェントに作業させるときも、秘密情報をリポジトリやプロンプトに入れないことが鉄則です。',
      },
    },
  },
];
export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));

/** 選んだ選択肢から次のノードIDと結果を返す */
export function choose(scenario, nodeId, index) {
  const node = scenario.nodes[nodeId];
  const c = node && node.choices ? node.choices[index] : null;
  if (!c) return null;
  return { next: c.next, good: c.good, feedback: c.feedback };
}

/** 正しい選択の数から評価を返す */
export function drillRank(goods, total) {
  const r = total ? goods / total : 0;
  if (r === 1) return { label: 'S', comment: '満点！実戦でも落ち着いて動けそうです。' };
  if (r >= 0.6) return { label: 'A', comment: 'かなり良い判断です。間違えた所の解説をもう一度読みましょう。' };
  return { label: 'B', comment: '本番の前に気づけたのが一番の収穫。もう一度挑戦してみましょう。' };
}

/** 開始から終了までの選択数（最長パス） */
export function stepsOf(scenario) {
  let n = 0;
  let id = scenario.start;
  const seen = new Set();
  while (id && !seen.has(id) && !scenario.nodes[id].end) {
    seen.add(id);
    n += 1;
    id = scenario.nodes[id].choices[0].next;
  }
  return n;
}
