// ステージ（資格の流れ）と分野。順番どおりに自然とレベルアップする。
export const STAGES = [
  { id: 'school', name: '基礎（学校の情報・パソコン）', short: '基礎', icon: '🎒', goal: '小・中・高の情報とパソコンの基本をおさらい（最初から開いています）' },
  { id: 'ip', name: 'ITパスポート', short: 'iパス', icon: '🌱', goal: '社会人のITの常識。用語を自分の言葉で説明できる' },
  { id: 'sg', name: '情報セキュリティマネジメント', short: '情報セキュ', icon: '🛡️', goal: '攻撃の手口を知り、組織と自分を守る判断ができる' },
  { id: 'sc', after: 'sg', name: '情報処理安全確保支援士（上級コース）', short: '支援士', icon: '🔐', goal: '守る仕組みを技術で説明し、事故の調査と対策を主導できる。寄り道コースで、情報セキュリティマネジメントが開くと使えます' },
  { id: 'fe', name: '基本情報技術者', short: '基本情報', icon: '🛠️', goal: 'エンジニアの土台。アルゴリズム・DB・ネットワークを手で動かせる' },
  { id: 'devtools', name: '実務ツール（Git・GitHub・Backlog・Cloudflare・Supabase・Neon）', short: '実務ツール', icon: '🧰', goal: 'Gitでチーム開発し、Backlogで仕事を管理し、GitHub・Cloudflare・Supabase・Neonでアプリを公開・運用できる' },
  { id: 'cloud', name: 'クラウド実務（AWS・GCP）', short: 'クラウド', icon: '☁️', goal: 'AWS・GCPの基本サービスを選んで、安全に動かせる' },
  { id: 'genai', name: '生成AIパスポート', short: '生成AI', icon: '✨', goal: 'ChatGPT・Claude・Gemini・Claude Code・Codexを安全に使いこなす' },
  { id: 'g', name: 'G検定', short: 'G検定', icon: '🧠', goal: 'ディープラーニングを仕事にどう活かすか判断できる' },
  { id: 'e', name: 'E資格', short: 'E資格', icon: '🔬', goal: 'ディープラーニングを数式と実装で理解する' },
];
export const STAGE_BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s]));
export const STAGE_IDS = STAGES.map((s) => s.id);
/** 順番に解放していく本編（と基礎）。after を持つ寄り道コースは含まない */
export const MAIN_IDS = STAGES.filter((s) => !s.after).map((s) => s.id);
/** 最初から開いている本編の入口。これより前の基礎ステージは寄り道で、解放の条件にならない */
export const START_STAGE = 'ip';

export const DOMAINS = {
  basics: '基礎理論',
  hardware: 'ハードウェア',
  software: 'ソフトウェア・OS',
  algo: 'アルゴリズム',
  program: 'プログラミング',
  db: 'データベース',
  network: 'ネットワーク',
  security: 'セキュリティ',
  dev: '開発・マネジメント',
  pm: 'プロジェクト管理・職種',
  cloud: 'クラウド',
  tools: '実務ツール',
  automation: '自動化（VBA・RPA）',
  webdev: 'Web開発サービス',
  strategy: 'ストラテジ・法務',
  aitools: 'AIツール活用',
  genai: '生成AIのしくみ',
  ml: '機械学習',
  dl: 'ディープラーニング',
  math: '数学',
};

/** 次のステージを開ける条件: 前のステージのカードのうちこの割合を1回以上正解 */
export const UNLOCK_RATIO = 0.6;
