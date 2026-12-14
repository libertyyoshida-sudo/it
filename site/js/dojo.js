// AI道場: 実際に ChatGPT / Claude / Gemini / Claude Code / Codex に渡すプロンプトを書く練習。
// 採点は「良いプロンプトの6要素」が入っているかの目安（純粋関数）。最後は本物のAIで試すのが本番。

import { STAGE_IDS } from './stages.js';

export const ELEMENTS = [
  { id: 'role', label: '役割', hint: '「あなたは〇〇の専門家です」のように立場を決めると、答えの深さと口調がそろいます。', re: /(あなたは|として|の立場|役割|専門家|プロの|ベテラン|you are|act as)/i },
  { id: 'context', label: '背景', hint: '誰が・何のために使うのか。前提が分かるとAIは的外れな答えを減らせます。', re: /(背景|目的|ため|向け|前提|状況|現在|私は|当社|チーム|読者|対象)/ },
  { id: 'task', label: '依頼', hint: '「〇〇してください」と、やってほしいことを1文ではっきり書きましょう。', re: /(して(ください|下さい|ほしい)|しなさい|教えて|作って|書いて|まとめて|レビュー|説明して|提案して|直して|生成|作成)/ },
  { id: 'constraints', label: '条件', hint: '文字数・使ってよい技術・禁止事項などの条件があると、そのまま使える答えになります。', re: /(以内|以下|以上|まで|禁止|しないで|避けて|必ず|条件|制約|ルール|守って|使わず|のみ|だけ)/ },
  { id: 'format', label: '出力形式', hint: '「表で」「箇条書きで」「JSONで」など形を指定すると、仕事にそのまま貼れます。', re: /(表|箇条書き|JSON|json|Markdown|マークダウン|形式|フォーマット|見出し|ステップ|手順で|コードブロック|一覧|CSV|csv)/ },
  { id: 'verify', label: '確かめ方', hint: '「根拠も示して」「分からなければ分からないと言って」で、ハルシネーション（もっともらしい誤り）を減らせます。', re: /(根拠|出典|理由|確認|検証|テスト|分からない|わからない|不明|推測|自信|チェック|質問して)/ },
];

/** プロンプトを採点する。{ score(0-100), hits: id[], missing: element[] } */
export function scorePrompt(text) {
  const t = String(text || '');
  const hits = [];
  const missing = [];
  for (const el of ELEMENTS) (el.re.test(t) ? hits : missing).push(el);
  const lengthOk = t.trim().length >= 40;
  const raw = (hits.length / ELEMENTS.length) * 90 + (lengthOk ? 10 : 0);
  return { score: Math.round(raw), hits: hits.map((e) => e.id), missing, lengthOk };
}

export function rank(score) {
  if (score >= 90) return { label: 'S', comment: 'そのまま仕事で使えるレベル！本物のAIで試してみよう。' };
  if (score >= 70) return { label: 'A', comment: 'かなり良い。足りない要素を1つ足すと答えが安定します。' };
  if (score >= 50) return { label: 'B', comment: '伝わる。でもAIが推測で補う部分がまだ多いです。' };
  return { label: 'C', comment: 'まずは「役割・依頼・出力形式」の3つから足してみよう。' };
}

export const CATEGORIES = [
  { id: 'chat', label: '💬 ChatGPT・Claude・Gemini・Meta AIで' },
  { id: 'agent', label: '🤖 Claude Code・Codex で' },
  { id: 'work', label: '💼 仕事の場面' },
  { id: 'exam', label: '🎓 資格ステージ連動' },
];

export const LEVELS = { 1: 'はじめて', 2: 'ふつう', 3: 'じっくり' };

/** tool の文字列に words のどれかを含むお題を残す。words が空なら全部 */
export const TOOL_FILTERS = [
  { id: 'all', label: 'すべて', words: [] },
  { id: 'chatgpt', label: 'ChatGPT', words: ['ChatGPT'] },
  { id: 'claude', label: 'Claude', words: ['Claude'] },
  { id: 'gemini', label: 'Gemini', words: ['Gemini'] },
  { id: 'meta', label: 'Meta AI', words: ['Meta AI'] },
  { id: 'agent', label: 'Claude Code/Codex', words: ['Claude Code', 'Codex'] },
];

/** お題。tool は試す先の目安 */
export const TASKS = [
  {
    id: 'mail',
    stage: 'ip',
    category: 'work',
    level: 1,
    tool: 'ChatGPT / Claude / Gemini',
    title: 'お詫びメールを下書きしてもらう',
    situation: '納品が2日遅れることを取引先に伝えるメールを作りたい。',
    sample: 'あなたは丁寧なビジネス文書のプロです。取引先の担当者向けに、システムの納品が2日遅れることを伝えるお詫びメールを作成してください。背景: テストで不具合が見つかり修正中です。条件: 300字以内、言い訳がましくしない、新しい納品日（6月12日）を必ず入れる。出力形式: 件名と本文を分けて。事実が足りない箇所は推測せず【要確認】と書いてください。',
  },
  {
    id: 'excel',
    stage: 'ip',
    category: 'chat',
    level: 1,
    tool: 'ChatGPT / Gemini',
    title: '表計算の関数を教えてもらう',
    situation: '売上表から「担当者ごとの合計」を出す関数を知りたい。',
    sample: 'あなたはExcelとGoogleスプレッドシートに詳しい講師です。A列に担当者名、C列に売上金額がある表から、担当者ごとの売上合計を出したいです。目的は月次報告です。SUMIFを使う式と、ピボットテーブルを使う手順の2通りを、手順で番号つきで説明してください。条件: 初心者向けに専門用語には一言説明をつける。最後に、式が正しいか確認する方法も教えてください。',
  },
  {
    id: 'review',
    stage: 'fe',
    category: 'work',
    level: 2,
    tool: 'Claude / ChatGPT',
    title: 'コードレビューを頼む',
    situation: '自分で書いたPythonの関数に、バグや読みにくい所がないか見てほしい。',
    sample: 'あなたは経験10年のPythonエンジニアです。以下の関数をレビューしてください。目的: 社内ツールで毎日使うCSV集計です。観点: バグ、境界値（空ファイル・0件）、読みやすさ、計算量。条件: 指摘は重要度の高い順に最大5つ、書き直しは差分が分かるようにコードブロックで。確信が持てない指摘には「推測」と明記してください。\n```python\n# ここにコード\n```',
  },
  {
    id: 'sql',
    stage: 'fe',
    category: 'exam',
    level: 2,
    tool: 'ChatGPT / Claude / Gemini',
    title: 'SQLを書いてもらい、自分で確かめる',
    situation: '注文テーブルから、先月いちばん売れた商品トップ5を出したい。',
    sample: 'あなたはデータベースエンジニアです。PostgreSQLを使っています。テーブル orders(id, product_id, quantity, ordered_at) と products(id, name) があります。目的は営業会議の資料です。先月の販売数量トップ5の商品名と数量を出すSQLを書いてください。条件: 日付は ordered_at で判定し、同数の場合は商品名順。出力形式: SQLのコードブロックと、各句が何をしているかの箇条書き。結果を確認するための小さなテストデータのINSERT文も付けてください。',
  },
  {
    id: 'claude-code',
    stage: 'genai',
    category: 'agent',
    level: 2,
    tool: 'Claude Code / Codex',
    title: 'Claude Code・Codex に機能追加を頼む',
    situation: 'Webアプリに「CSVダウンロード」ボタンを追加してもらいたい。',
    sample: 'あなたはこのリポジトリの開発者です。背景: 管理画面の一覧表を、経理担当がExcelで開けるようにしたい。依頼: 一覧画面に「CSVダウンロード」ボタンを追加してください。条件: 既存のデザインに合わせる、新しい依存パッケージは追加しない、文字化け防止にBOM付きUTF-8にする。進め方: まず変更する予定のファイルと方針を箇条書きで示し、私の確認を待ってから実装してください。最後にテストを追加・実行して、結果を報告してください。',
  },
  {
    id: 'claude-md',
    stage: 'genai',
    category: 'agent',
    level: 3,
    tool: 'Claude Code（CLAUDE.md）/ Codex（AGENTS.md）',
    title: 'AIエージェント用の作業ルールを書く',
    situation: 'リポジトリに CLAUDE.md（Codexなら AGENTS.md）を置いて、毎回同じ説明をしなくて済むようにしたい。',
    sample: 'あなたはこのリポジトリを長く保守してきたテックリードです。新しく参加するAIエージェント向けに CLAUDE.md を作成してください。目的: 毎回の説明を省き、品質をそろえるため。必ず含める項目: プロジェクトの目的、主要コマンド（テスト・ビルド）、ディレクトリ構成、守るルール（秘密情報を置かない・依存追加は相談）。条件: 全体で80行以内、Markdownの見出しと箇条書きで。リポジトリから読み取れない情報は推測で書かず「要記入」としてください。',
  },
  {
    id: 'research',
    stage: 'genai',
    category: 'chat',
    level: 2,
    tool: 'Gemini / ChatGPT（検索あり）/ Claude（検索あり）',
    title: '調べものをAIに頼み、ウソを見抜く',
    situation: '新しいクラウドサービスの料金を比較したいが、AIの答えが古い・間違っている可能性もある。',
    sample: 'あなたはITコンサルタントです。中小企業（社員30名）がファイル共有サービスを選ぶための比較表を作成してください。対象: 3つの主要サービス。比較項目: 月額料金、容量、セキュリティ機能、日本語サポート。条件: 最新の公式ページを検索し、各数値に出典URLと確認日を付ける。出力形式: Markdownの表。確認できなかった項目は空欄にせず「未確認」と書いてください。',
  },
  {
    id: 'ml-plan',
    stage: 'g',
    category: 'exam',
    level: 3,
    tool: 'Claude / ChatGPT',
    title: 'AI導入の企画を壁打ちする',
    situation: '店舗の売上予測にAIを使えるか、上司に提案したい。',
    sample: 'あなたはデータサイエンティストで、AI導入のコンサルタントです。背景: 当社は飲食店10店舗を運営し、過去3年分の日別売上と天気データがあります。目的: 仕入れのムダを減らすための売上予測。依頼: 機械学習で解くときの問題設定（教師あり/回帰など）、必要なデータ、評価指標、リスクを提案してください。条件: 専門用語には一言説明を添える。出力形式: 見出しつきで、最後に上司向けの3行要約。前提が足りない点は質問してください。',
  },
];
export const TASK_BY_ID = Object.fromEntries(TASKS.map((t) => [t.id, t]));

export function filterTasks(tasks, toolId) {
  const words = TOOL_FILTERS.find((f) => f.id === toolId)?.words ?? [];
  return words.length ? tasks.filter((t) => words.some((w) => t.tool.includes(w))) : tasks;
}

/** やさしい順、同じ level はステージ順 */
export const sortTasks = (tasks) => [...tasks].sort((a, b) => a.level - b.level || STAGE_IDS.indexOf(a.stage) - STAGE_IDS.indexOf(b.stage));

/** カテゴリごとにまとめる。お題のないカテゴリは出さない */
export function groupTasks(tasks, unlocked, best) {
  return CATEGORIES.map((c) => {
    const list = sortTasks(tasks.filter((t) => t.category === c.id));
    return {
      ...c,
      total: list.length,
      tried: list.filter((t) => best[t.id] != null).length,
      open: list.filter((t) => unlocked.includes(t.stage)),
      locked: list.filter((t) => !unlocked.includes(t.stage)),
    };
  }).filter((g) => g.total > 0);
}

/** 開いているステージのうち、お題がある最後のステージのカテゴリ */
export function currentCategories(tasks, unlocked) {
  const last = STAGE_IDS.findLast((s) => unlocked.includes(s) && tasks.some((t) => t.stage === s));
  return [...new Set(tasks.filter((t) => t.stage === last).map((t) => t.category))];
}
