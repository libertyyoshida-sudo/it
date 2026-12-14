import { LIMITS } from './minipy.js';
import { LANGS, LANG_IDS } from './langs.js';
import { suggest, accept, enterTarget } from './complete.js';

export const NEEDS = LANGS.python.names;
const INDENT = '    ';

const lines = (s) => {
  const list = s.split('\n').map((l) => l.trimEnd());
  while (list.length && !list.at(-1)) list.pop();
  return list;
};

/** 自動採点。行末の空白と最後の空行は、ちがいと数えない */
export function judge(step, result, lang = LANGS[step.lang || 'python']) {
  if (result.error) return { ok: false, message: `${result.error.line}行目: ${result.error.message}` };
  const got = lines(result.output);
  const want = lines(step.expected);
  if (!got.length) return { ok: false, message: `まだ何も表示されていません。${lang.print} を使おう。` };
  const at = want.findIndex((l, i) => l !== got[i]);
  if (at >= 0) return { ok: false, message: at < got.length ? `${at + 1}行目の表示がお手本と違います。` : `表示が足りません（${want.length}行のうち${got.length}行）。` };
  if (got.length > want.length) return { ok: false, message: `表示が多いです（お手本は${want.length}行）。` };
  const missing = step.use.filter((f) => !result.features.has(f));
  if (missing.length) return { ok: false, message: `結果は合っています。${missing.map((f) => lang.names[f]).join('・')} を使って書いてみよう。` };
  return { ok: true, message: '正解！' };
}

/** Enter を押したあとの行の字下げ。「:」で終わる行の次は1段深くする */
export function nextIndent(before) {
  const line = before.slice(before.lastIndexOf('\n') + 1);
  const indent = line.match(/^ */)[0];
  return /:\s*(#.*)?$/.test(line) ? indent + INDENT : indent;
}

const STEPS = [
  {
    id: 'hello',
    title: 'はじめの表示',
    task: '「こんにちは」と表示しよう',
    starter: '',
    expected: 'こんにちは\n',
    use: [],
    answer: 'print("こんにちは")',
    hinata: 'print は「画面に書いて」というお願い。文字は " " で囲むと、そのまま書いてくれるよ。',
    kernel: '引用符で囲んだ値が文字列リテラルじゃ。囲まなければ、変数名として解釈される。',
    mirai: 'プログラムが思い通りに動かないときは、途中の値を表示して確かめましょう。',
  },
  {
    id: 'var',
    title: '変数',
    task: '120円の商品を3個。price と count という変数を作って、合計の金額を表示しよう',
    starter: '',
    expected: '360\n',
    use: ['var'],
    answer: 'price = 120\ncount = 3\nprint(price * count)',
    hinata: '変数は名前のついた箱。price の箱に120を入れておけば、名前で呼び出せるよ。',
    kernel: '= は代入じゃ。右辺を評価した結果を、左辺の名前に結び付ける。掛け算は * と書く。',
    mirai: '単価や税率は、式に直接書かず変数にまとめると、直す場所が1か所で済みます。',
  },
  {
    id: 'calc',
    title: '商とあまり',
    task: '17個のお菓子を5人で分けます。1人分の個数とあまりを「3 2」の形で表示しよう',
    starter: 'sweets = 17\npeople = 5\n',
    expected: '3 2\n',
    use: ['var'],
    answer: 'sweets = 17\npeople = 5\nprint(sweets // people, sweets % people)',
    hinata: '// は「何個ずつ配れる？」、% は「いくつ残る？」だよ。print の中は「,」で区切って並べられるの。',
    kernel: '// は切り下げ除算、% は剰余じゃ。Python の / は小数の結果を返す（このラボでは扱わぬ）。',
    mirai: 'ページ分けや当番の割り振りは、商とあまりで計算できます。',
  },
  {
    id: 'if',
    title: 'if と else',
    task: 'score が60以上なら「合格」、そうでなければ「不合格」と表示しよう',
    starter: 'score = 75\n',
    expected: '合格\n',
    use: ['if', 'else'],
    answer: 'score = 75\nif score >= 60:\n    print("合格")\nelse:\n    print("不合格")',
    hinata: '「もし〜なら」が if、「ちがったら」が else。行の終わりの「:」と、次の行の字下げを忘れずにね。',
    kernel: 'Python は字下げでブロックを表す。>= は「以上」で、境界の値を含むのじゃ。',
    mirai: 'score を59や60に変えて、境目で正しく分かれるかも試しましょう。',
  },
  {
    id: 'elif',
    title: 'elif',
    task: 'temp が30以上なら「暑い」、20以上なら「快適」、それ以外は「寒い」と表示しよう',
    starter: 'temp = 28\n',
    expected: '快適\n',
    use: ['if', 'elif', 'else'],
    answer: 'temp = 28\nif temp >= 30:\n    print("暑い")\nelif temp >= 20:\n    print("快適")\nelse:\n    print("寒い")',
    hinata: '上から順に聞いていって、最初に当てはまったところだけを実行するよ。',
    kernel: 'elif の条件は、前の条件がすべて偽のときに限り評価される。順序が結果を左右するのじゃ。',
    mirai: '料金区分や評価ランクは、条件を大きい順（か小さい順）に並べると漏れに気づきやすくなります。',
  },
  {
    id: 'for',
    title: 'くり返し',
    task: 'for を使って、1から5までを1行ずつ表示しよう',
    starter: '',
    expected: '1\n2\n3\n4\n5\n',
    use: ['for'],
    answer: 'for i in range(1, 6):\n    print(i)',
    hinata: 'range(1, 6) は「1から、6の手前まで」。5まで出したいときは6と書くよ。',
    kernel: 'range(a, b) は a 以上 b 未満の半開区間じゃ。for はその値を順に変数へ代入する。',
    mirai: 'くり返しを書いたら、最初の回と最後の回の値を確かめましょう。',
  },
  {
    id: 'sum',
    title: '合計',
    task: '1から10までの合計を表示しよう（for と変数を使う）',
    starter: 'total = 0\n',
    expected: '55\n',
    use: ['for', 'var'],
    answer: 'total = 0\nfor i in range(1, 11):\n    total += i\nprint(total)',
    hinata: '貯金箱（total）に1枚ずつ入れていくイメージ。数え終わってから中身を見せてね。',
    kernel: 'total += i は total = total + i と同じ結果じゃ。print の字下げを外せば、ループの後に1回だけ実行される。',
    mirai: '合計は別の方法でも検算を。1〜10なら (1+10)×10÷2＝55 です。',
  },
  {
    id: 'even',
    title: '偶数だけ',
    task: '1から10のうち、偶数だけを1行ずつ表示しよう（for と if を使う）',
    starter: '',
    expected: '2\n4\n6\n8\n10\n',
    use: ['for', 'if'],
    answer: 'for i in range(1, 11):\n    if i % 2 == 0:\n        print(i)',
    hinata: '2で割ってあまりが0なら偶数。くり返しの中で、1つずつ確かめるよ。',
    kernel: '== は比較、= は代入じゃ。for の中の if は、字下げをもう1段深くする。',
    mirai: '一覧から条件に合うものを抜き出す処理は、実務の集計でよく使います。',
  },
  {
    id: 'stairs',
    title: '星の階段',
    task: '★を1個、2個、3個、4個と、4行の階段にして表示しよう',
    starter: '',
    expected: '★\n★★\n★★★\n★★★★\n',
    use: ['for'],
    answer: 'for i in range(1, 5):\n    print("★" * i)',
    hinata: '文字に数をかけると、その回数だけ並ぶの。"★" * 3 は ★★★ だよ。',
    kernel: '文字列 * 整数は反復じゃ。文字列 + 整数は型が合わず、エラーになる。',
    mirai: '手軽な棒グラフとして、件数の目安を表示するときにも使えます。',
  },
  {
    id: 'fizzbuzz',
    title: 'FizzBuzz',
    task: '1から15まで表示。ただし3の倍数は Fizz、5の倍数は Buzz、両方の倍数は FizzBuzz',
    starter: '',
    expected: '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz\n',
    use: ['for', 'if', 'else'],
    answer: 'for i in range(1, 16):\n    if i % 15 == 0:\n        print("FizzBuzz")\n    elif i % 3 == 0:\n        print("Fizz")\n    elif i % 5 == 0:\n        print("Buzz")\n    else:\n        print(i)',
    hinata: 'いちばん厳しい条件（両方の倍数）から先に聞くのがコツだよ。',
    kernel: '3と5の公倍数は15の倍数じゃ。i % 3 == 0 を先に書くと、15は Fizz で確定してしまう。',
    mirai: '条件が重なる業務ルールは、優先順位を先に決めてから書きましょう。',
  },
];

// Python 以外の言語の書き方。ひなた先輩・ミライの話は共通で、言語ごとに違う部分（書き方の例・カーネル博士の解説）だけをここに置く
const ALT = {
  hello: {
    js: { starter: '', answer: 'console.log("こんにちは");', hinata: 'console.log は「画面（コンソール）に書いて」というお願い。文字は " " で囲むよ。', kernel: 'console は実行環境が用意するオブジェクト、log はそのメソッドじゃ。末尾の ; は省略もできるが、付ける流儀が多い。' },
    java: { starter: '', answer: 'System.out.println("こんにちは");', hinata: 'System.out.println は「1行書いて改行して」というお願い。長いけど、決まり文句として覚えよう。', kernel: 'System クラスの静的フィールド out（標準出力）の println メソッドじゃ。Java では文の終わりの ; は省略できぬ。' },
    cs: { starter: '', answer: 'Console.WriteLine("こんにちは");', hinata: 'Console.WriteLine は「1行書いて改行して」というお願い。C# では文の終わりに ; を付けるよ。', kernel: 'Console クラスの静的メソッド WriteLine じゃ。C# 9 以降は、Program.cs に Main メソッドを書かずに文を並べられる（トップレベルステートメント）。' },
    pseudo: { starter: '', answer: '出力("こんにちは")', hinata: '擬似言語は、試験のために日本語まじりで書くプログラム。表示は、このラボだけの 出力(…) を使うよ。', kernel: '試験の擬似言語には表示の命令がない。問題では、関数の戻り値や変数の値を追跡して答えるのじゃ。' },
  },
  var: {
    js: { starter: '', answer: 'let price = 120;\nlet count = 3;\nconsole.log(price * count);', kernel: 'let は再代入できる変数、const は再代入できない定数を宣言する。値を変えないなら const を選ぶのが定石じゃ。' },
    java: { starter: '', answer: 'int price = 120;\nint count = 3;\nSystem.out.println(price * count);', kernel: 'Java は静的型付け。int は整数の型で、宣言した型と違う値は入れられぬ（コンパイルの時点で誤りになる）。' },
    cs: { starter: '', answer: 'int price = 120;\nint count = 3;\nConsole.WriteLine(price * count);', kernel: 'C# は静的型付けじゃ。var price = 120; と書けば、右辺から int と推論される。型が消えるわけではない。' },
    pseudo: { starter: '', answer: '整数型: price ← 120\n整数型: count ← 3\n出力(price × count)', kernel: '擬似言語では「型名: 変数名」で宣言し、← で代入する。掛け算は ×、= は「等しい」の比較じゃ。' },
  },
  calc: {
    js: { starter: 'let sweets = 17;\nlet people = 5;\n', answer: 'let sweets = 17;\nlet people = 5;\nconsole.log(Math.floor(sweets / people), sweets % people);', hinata: 'JavaScript の / は小数まで計算するの。何個ずつかは Math.floor（切り捨て）で整数にするよ。', kernel: 'JavaScript の数は浮動小数点数じゃ。% は剰余で、符号は割られる数にそろう（Python とは負の数で違う）。' },
    java: { starter: 'int sweets = 17;\nint people = 5;\n', answer: 'int sweets = 17;\nint people = 5;\nSystem.out.println(sweets / people + " " + sweets % people);', hinata: 'Java の int どうしの / は、最初から「何個ずつ」の整数になるよ。2つ並べるときは " " をはさんで + でつなぐの。', kernel: 'int どうしの除算は 0 の方向へ切り捨てる。文字列と数の + は、数を文字列に変換して連結するのじゃ。' },
    cs: { starter: 'int sweets = 17;\nint people = 5;\n', answer: 'int sweets = 17;\nint people = 5;\nConsole.WriteLine($"{sweets / people} {sweets % people}");', hinata: 'int どうしの / は「何個ずつ」の整数になるよ。$"…{式}…" と書くと、{ } の中の値を文字の中に埋め込めるの。', kernel: '$ を付けた文字列は文字列補間じゃ。int の除算は 0 の方向へ切り捨て、% は剰余で符号は割られる数にそろう。' },
    pseudo: { starter: '整数型: sweets ← 17\n整数型: people ← 5\n', answer: '整数型: sweets ← 17\n整数型: people ← 5\n出力(sweets ÷ people, sweets mod people)', hinata: '÷ で「何個ずつ」、mod で「いくつ残る」。mod は試験でもよく出るよ。', kernel: 'mod は剰余算じゃ。試験では ÷ の結果の扱いを問題文で定めることが多い。このラボでは整数の商にしておる。' },
  },
  if: {
    js: { starter: 'let score = 75;\n', answer: 'let score = 75;\nif (score >= 60) {\n  console.log("合格");\n} else {\n  console.log("不合格");\n}', hinata: '条件は ( ) で囲んで、実行する中身は { } で囲むよ。', kernel: '{ } がブロックを表す。字下げは見やすさのためで、文法上の意味はない（Python との大きな違い）。' },
    java: { starter: 'int score = 75;\n', answer: 'int score = 75;\nif (score >= 60) {\n  System.out.println("合格");\n} else {\n  System.out.println("不合格");\n}', hinata: '条件は ( ) で囲んで、実行する中身は { } で囲むよ。', kernel: 'Java の if の条件は boolean 型でなければならぬ。if (score) のような書き方はコンパイルエラーじゃ。' },
    cs: { starter: 'int score = 75;\n', answer: 'int score = 75;\nif (score >= 60)\n{\n    Console.WriteLine("合格");\n}\nelse\n{\n    Console.WriteLine("不合格");\n}', hinata: '条件は ( ) で、中身は { } で囲むよ。C# では { を次の行に書く書き方がよく使われるの。', kernel: 'C# の if の条件は bool 型でなければならぬ。{ を改行して書くのは .NET の標準的なコーディング規約の流儀じゃ。' },
    pseudo: { starter: '整数型: score ← 75\n', answer: '整数型: score ← 75\nif (score ≧ 60)\n  出力("合格")\nelse\n  出力("不合格")\nendif', hinata: 'if の終わりには endif。どこまでが if の中か、はっきり分かるね。', kernel: '擬似言語の「以上」は ≧ じゃ。if は endif で閉じる。字下げは読みやすさのためである。' },
  },
  elif: {
    js: { starter: 'let temp = 28;\n', answer: 'let temp = 28;\nif (temp >= 30) {\n  console.log("暑い");\n} else if (temp >= 20) {\n  console.log("快適");\n} else {\n  console.log("寒い");\n}', kernel: 'else if は「else の中に if がある」形じゃ。前の条件が偽のときだけ評価される。' },
    java: { starter: 'int temp = 28;\n', answer: 'int temp = 28;\nif (temp >= 30) {\n  System.out.println("暑い");\n} else if (temp >= 20) {\n  System.out.println("快適");\n} else {\n  System.out.println("寒い");\n}', kernel: 'else if は「else の中に if がある」形じゃ。前の条件が偽のときだけ評価される。' },
    cs: { starter: 'int temp = 28;\n', answer: 'int temp = 28;\nif (temp >= 30)\n{\n    Console.WriteLine("暑い");\n}\nelse if (temp >= 20)\n{\n    Console.WriteLine("快適");\n}\nelse\n{\n    Console.WriteLine("寒い");\n}', kernel: 'else if は「else の中に if がある」形じゃ。値で分けるだけなら switch 式という書き方もある（このラボでは扱わぬ）。' },
    pseudo: { starter: '整数型: temp ← 28\n', answer: '整数型: temp ← 28\nif (temp ≧ 30)\n  出力("暑い")\nelseif (temp ≧ 20)\n  出力("快適")\nelse\n  出力("寒い")\nendif', kernel: '擬似言語では elseif と1語で書く。上から順に評価し、最初に真になった処理だけを実行するのじゃ。' },
  },
  for: {
    js: { starter: '', answer: 'for (let i = 1; i <= 5; i++) {\n  console.log(i);\n}', hinata: 'for ( 始め; 続ける条件; 1回ごとにすること ) の3つを書くよ。i++ は「1増やす」。', kernel: '初期化式・条件式・更新式の3部構成じゃ。条件式は毎回の実行の前に評価される。' },
    java: { starter: '', answer: 'for (int i = 1; i <= 5; i++) {\n  System.out.println(i);\n}', hinata: 'for ( 始め; 続ける条件; 1回ごとにすること ) の3つを書くよ。i++ は「1増やす」。', kernel: '初期化式・条件式・更新式の3部構成じゃ。int i はこの for の中だけで有効な変数である。' },
    cs: { starter: '', answer: 'for (int i = 1; i <= 5; i++)\n{\n    Console.WriteLine(i);\n}', hinata: 'for ( 始め; 続ける条件; 1回ごとにすること ) の3つを書くよ。i++ は「1増やす」。', kernel: '初期化式・条件式・更新式の3部構成じゃ。配列やリストを順に回すなら foreach もよく使う。' },
    pseudo: { starter: '整数型: i\n', answer: '整数型: i\nfor (i を 1 から 5 まで 1 ずつ増やす)\n  出力(i)\nendfor', hinata: '「i を 1 から 5 まで 1 ずつ増やす」と、日本語で書けるよ。終わりは endfor。', kernel: '擬似言語の for は「まで」の値を含む。Python の range(1, 6) と同じ範囲じゃ。' },
  },
  sum: {
    js: { starter: 'let total = 0;\n', answer: 'let total = 0;\nfor (let i = 1; i <= 10; i++) {\n  total += i;\n}\nconsole.log(total);', kernel: 'total += i は total = total + i と同じ結果じゃ。console.log を } の後に書けば、ループの後に1回だけ実行される。' },
    java: { starter: 'int total = 0;\n', answer: 'int total = 0;\nfor (int i = 1; i <= 10; i++) {\n  total += i;\n}\nSystem.out.println(total);', kernel: 'total += i は total = total + i と同じ結果じゃ。total は for の外で宣言しておかぬと、ループの後で使えぬ。' },
    cs: { starter: 'int total = 0;\n', answer: 'int total = 0;\nfor (int i = 1; i <= 10; i++)\n{\n    total += i;\n}\nConsole.WriteLine(total);', kernel: 'total += i は total = total + i と同じ結果じゃ。C# では、外側にある変数と同じ名前の変数を内側で宣言するとエラーになる。' },
    pseudo: { starter: '整数型: total ← 0\n', answer: '整数型: total ← 0\n整数型: i\nfor (i を 1 から 10 まで 1 ずつ増やす)\n  total ← total + i\nendfor\n出力(total)', kernel: '擬似言語に += はない。total ← total + i と書く。科目Bでは、こうした変数の値の移り変わりを追う問題が多いのじゃ。' },
  },
  even: {
    js: { starter: '', answer: 'for (let i = 1; i <= 10; i++) {\n  if (i % 2 === 0) {\n    console.log(i);\n  }\n}', kernel: '=== は型と値の両方が等しいかを調べる。== は型を変換してから比べるので、思わぬ結果になりやすい。' },
    java: { starter: '', answer: 'for (int i = 1; i <= 10; i++) {\n  if (i % 2 == 0) {\n    System.out.println(i);\n  }\n}', kernel: 'Java の == は数の比較に使う。= は代入で、if (i % 2 = 0) はコンパイルエラーになる。' },
    cs: { starter: '', answer: 'for (int i = 1; i <= 10; i++)\n{\n    if (i % 2 == 0)\n    {\n        Console.WriteLine(i);\n    }\n}', kernel: 'C# の == は、数の比較にも、string の中身の比較にも使える（Java とは違う点じゃ）。' },
    pseudo: { starter: '整数型: i\n', answer: '整数型: i\nfor (i を 1 から 10 まで 1 ずつ増やす)\n  if (i mod 2 = 0)\n    出力(i)\n  endif\nendfor', kernel: '擬似言語では、比較の「等しい」は = 、代入は ← じゃ。記号の意味がほかの言語と違うので注意せよ。' },
  },
  stairs: {
    js: { starter: '', answer: 'for (let i = 1; i <= 4; i++) {\n  console.log("★".repeat(i));\n}', hinata: '"★".repeat(3) で ★★★ になるよ。', kernel: 'repeat は文字列のメソッドじゃ。"★" * 3 は数として計算しようとして NaN になる。' },
    java: { starter: '', answer: 'for (int i = 1; i <= 4; i++) {\n  System.out.println("★".repeat(i));\n}', hinata: '"★".repeat(3) で ★★★ になるよ。', kernel: 'String.repeat は Java 11 で入ったメソッドじゃ。String は変更できない（不変）ので、新しい文字列が返る。' },
    cs: { starter: 'string s = "";\n', answer: 'string s = "";\nfor (int i = 1; i <= 4; i++)\n{\n    s += "★";\n    Console.WriteLine(s);\n}', hinata: '空っぽの文字 s に、1回ごとに ★ を1つずつ足していくよ。', kernel: 'string は不変なので += のたびに新しい文字列ができる。大量に連結するなら StringBuilder を使うのが定石じゃ。' },
    pseudo: { starter: '文字列型: s ← ""\n', answer: '文字列型: s ← ""\n整数型: i\nfor (i を 1 から 4 まで 1 ずつ増やす)\n  s ← s + "★"\n  出力(s)\nendfor', hinata: '空っぽの文字 s に、1回ごとに ★ を1つずつ足していくよ。', kernel: '文字列どうしの + はこのラボで足した書き方じゃ。試験では、文字列の扱いは問題ごとに説明される。' },
  },
  fizzbuzz: {
    js: { starter: '', answer: 'for (let i = 1; i <= 15; i++) {\n  if (i % 15 === 0) {\n    console.log("FizzBuzz");\n  } else if (i % 3 === 0) {\n    console.log("Fizz");\n  } else if (i % 5 === 0) {\n    console.log("Buzz");\n  } else {\n    console.log(i);\n  }\n}', kernel: '3と5の公倍数は15の倍数じゃ。i % 3 === 0 を先に書くと、15は Fizz で確定してしまう。' },
    java: { starter: '', answer: 'for (int i = 1; i <= 15; i++) {\n  if (i % 15 == 0) {\n    System.out.println("FizzBuzz");\n  } else if (i % 3 == 0) {\n    System.out.println("Fizz");\n  } else if (i % 5 == 0) {\n    System.out.println("Buzz");\n  } else {\n    System.out.println(i);\n  }\n}', kernel: '3と5の公倍数は15の倍数じゃ。i % 3 == 0 を先に書くと、15は Fizz で確定してしまう。' },
    cs: { starter: '', answer: 'for (int i = 1; i <= 15; i++)\n{\n    if (i % 15 == 0)\n    {\n        Console.WriteLine("FizzBuzz");\n    }\n    else if (i % 3 == 0)\n    {\n        Console.WriteLine("Fizz");\n    }\n    else if (i % 5 == 0)\n    {\n        Console.WriteLine("Buzz");\n    }\n    else\n    {\n        Console.WriteLine(i);\n    }\n}', kernel: '3と5の公倍数は15の倍数じゃ。i % 3 == 0 を先に書くと、15は Fizz で確定してしまう。' },
    pseudo: { starter: '整数型: i\n', answer: '整数型: i\nfor (i を 1 から 15 まで 1 ずつ増やす)\n  if (i mod 15 = 0)\n    出力("FizzBuzz")\n  elseif (i mod 3 = 0)\n    出力("Fizz")\n  elseif (i mod 5 = 0)\n    出力("Buzz")\n  else\n    出力(i)\n  endif\nendfor', kernel: '3と5の公倍数は15の倍数じゃ。i mod 3 = 0 を先に書くと、15は Fizz で確定してしまう。' },
  },
};

/** 言語ごとのお題。Python は今までの id のまま、ほかの言語は「言語-id」で記録する */
export function stepsFor(lang) {
  if (lang === 'python') return STEPS.map((s) => ({ ...s, lang }));
  return STEPS.map((s) => ({ ...s, ...ALT[s.id][lang], title: s.id === 'elif' ? LANGS[lang].names.elif : s.title, id: `${lang}-${s.id}`, base: s.id, lang }));
}

const ALL_STEPS = LANG_IDS.flatMap(stepsFor);
let lastLang = 'python'; // 開き直しても、選んだ言語のまま

export const program = {
  id: 'program',
  stage: 'school',
  title: 'はじめてのプログラム（言語を選べる）',
  cards: ['school-j1-variable', 'ip-algo', 'fe-python', 'fe-code-loop'],
  steps: ALL_STEPS,
  mount(el, api) {
    const { h } = api;
    let lang = lastLang;
    let list = stepsFor(lang);
    let step = list.find((s) => !api.isDone(s.id)) || list[0];
    const drafts = new Map();

    const langButtons = LANG_IDS.map((id) => h('button', { type: 'button', class: 'goal', onclick: () => pick(id) }));
    const tabs = list.map((s, i) => h('button', { type: 'button', class: 'goal', onclick: () => open(list[i]) }));
    const task = h('h2', { class: 'q' });
    const expected = h('pre', { class: 'code', translate: 'no' });
    const editor = h('textarea', { class: 'editor', rows: '10', maxlength: LIMITS.source, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', translate: 'no', 'aria-label': 'コード' });
    const start = h('button', { type: 'button', class: 'btn btn-primary' }, '▶ 実行する');
    const indent = h('button', { type: 'button', class: 'btn' }, '字下げを入れる');
    const reset = h('button', { type: 'button', class: 'btn quiet' }, '最初に戻す');
    const symbols = h('div', { class: 'row symbols' });
    // 入力補完の候補バー。タップか Tab で確定（ボタンを押してもエディタからフォーカスを外さない）
    const hints = h('div', { class: 'row suggest', role: 'listbox', 'aria-label': '入力の候補' });
    let options = [];
    hints.hidden = true;
    const note = h('p', { class: 'note' });
    const output = h('pre', { class: 'code', translate: 'no' });
    const result = h('p', { class: 'sub', role: 'status' });
    const sample = h('pre', { translate: 'no' });
    const answer = h('details', { class: 'sample' }, h('summary', {}, '書き方の例を見る'), sample);
    const talk = h('div', {});

    const drawTabs = () => {
      LANG_IDS.forEach((id, i) => {
        const done = stepsFor(id).filter((s) => api.isDone(s.id)).length;
        langButtons[i].textContent = `${LANGS[id].icon} ${LANGS[id].label} ${done}/${list.length}`;
        langButtons[i].classList.toggle('on', id === lang);
        langButtons[i].setAttribute('aria-pressed', String(id === lang));
      });
      list.forEach((s, i) => {
        tabs[i].textContent = `${api.isDone(s.id) ? '✅' : `${i + 1}.`} ${s.title}`;
        tabs[i].classList.toggle('on', s === step);
        tabs[i].setAttribute('aria-pressed', String(s === step));
      });
    };
    const showHints = () => {
      options = document.activeElement === editor && editor.selectionStart === editor.selectionEnd
        ? suggest(lang, editor.value.slice(0, editor.selectionStart), editor.value) : [];
      hints.replaceChildren(...options.map((item, i) => {
        const b = h('button', { type: 'button', class: `hint${i ? '' : ' first'}${item.kind === 'name' ? ' name' : ''}`, role: 'option', translate: 'no' }, item.label);
        // ボタンを押してもエディタからフォーカスを外さない（外れるとキーボードが閉じて候補も消える）
        for (const type of ['pointerdown', 'mousedown']) b.addEventListener(type, (e) => e.preventDefault());
        b.addEventListener('click', () => choose(item));
        return b;
      }));
      hints.hidden = !options.length;
      follow();
    };
    // スマホでは画面のキーボードが候補バーをおおってしまう。見えている範囲（visualViewport）の下はしに合わせて、候補バーを浮かせる
    // 画面を離れて欄が外れたら、この listener は自分で外す（開き直すたびに増えないように）
    const follow = () => {
      const vv = window.visualViewport;
      if (!hints.isConnected && hints.dataset.seen) {
        vv?.removeEventListener('resize', follow);
        vv?.removeEventListener('scroll', follow);
        return;
      }
      if (hints.isConnected) hints.dataset.seen = '1';
      const covered = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
      hints.style.setProperty('--kb', `${Math.round(covered)}px`);
    };
    window.visualViewport?.addEventListener('resize', follow);
    window.visualViewport?.addEventListener('scroll', follow);
    const choose = (item) => {
      const r = accept(editor.value, editor.selectionStart, item, LANGS[lang].unit);
      editor.value = r.value;
      editor.setSelectionRange(r.cursor, r.cursor);
      drafts.set(step.id, editor.value);
      editor.focus();
      showHints();
    };
    const insert = (text) => {
      editor.setRangeText(text, editor.selectionStart, editor.selectionEnd, 'end');
      drafts.set(step.id, editor.value);
    };
    const execute = () => {
      const r = LANGS[lang].run(editor.value);
      const verdict = judge(step, r);
      const gained = verdict.ok ? api.complete(step.id) : 0;
      output.textContent = r.output || '（表示なし）';
      result.textContent = `${verdict.ok ? '✅' : '❌'} ${verdict.message}${gained ? `　+${gained} XP` : ''}`;
      talk.replaceChildren(...(verdict.ok ? ['hinata', 'kernel', 'mirai'].map((who) => api.bubble(who, step[who])) : []));
      drawTabs();
    };
    const open = (next) => {
      step = next;
      task.textContent = step.task;
      expected.textContent = step.expected;
      editor.value = drafts.get(step.id) ?? step.starter;
      output.textContent = '（まだ実行していません）';
      result.textContent = '';
      sample.textContent = step.answer;
      answer.open = false;
      talk.replaceChildren();
      drawTabs();
    };
    const pick = (id) => {
      lang = id;
      lastLang = id;
      const at = list.indexOf(step);
      list = stepsFor(id);
      note.textContent = `${LANGS[id].note}　1文字打つと候補が出ます（タップか Tab で確定、Esc で閉じる）。Ctrl（⌘）+Enter でも実行できます。`;
      symbols.replaceChildren(...(LANGS[id].symbols || []).map((sym) => h('button', { type: 'button', class: 'btn quiet', onclick: () => {
        insert(sym === 'mod' ? ' mod ' : sym);
        editor.focus();
      } }, sym)));
      open(list[Math.max(at, 0)]);
    };

    editor.addEventListener('input', () => {
      drafts.set(step.id, editor.value);
      showHints();
    });
    for (const type of ['click', 'keyup', 'focus', 'pointerup', 'touchend']) editor.addEventListener(type, (e) => {
      if (type !== 'keyup' || !['Enter', 'Tab', 'Escape'].includes(e.key)) showHints();
    });
    editor.addEventListener('blur', () => {
      hints.hidden = true;
    });
    editor.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Escape' && options.length) {
        e.preventDefault();
        options = [];
        hints.hidden = true;
        return;
      }
      if (e.key === 'Tab' && !e.shiftKey) {
        // 候補があれば1番目を確定、無ければ字下げを入れる（エディタの外へは Shift+Tab で移れる）
        e.preventDefault();
        if (options.length) choose(options[0]);
        else insert(LANGS[lang].unit);
        return;
      }
      if (e.key !== 'Enter') return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        execute();
        return;
      }
      e.preventDefault();
      if (editor.selectionStart !== editor.selectionEnd) {
        // 選んだ範囲があるときは、ふつうのエディタと同じく改行で置きかえる
        insert(`\n${LANGS[lang].indent(editor.value.slice(0, editor.selectionStart))}`);
        showHints();
        return;
      }
      const target = enterTarget(editor.value, editor.selectionStart);
      editor.setSelectionRange(target.pos, target.pos);
      if (target.newline) insert(`\n${LANGS[lang].indent(editor.value.slice(0, target.pos))}`);
      showHints();
    });
    start.addEventListener('click', execute);
    indent.addEventListener('click', () => {
      insert(LANGS[lang].unit);
      editor.focus();
    });
    reset.addEventListener('click', () => {
      drafts.delete(step.id);
      open(step);
    });

    pick(lang);
    el.append(
      h('p', { class: 'note' }, '練習する言語'), h('div', { class: 'goal-picker' }, langButtons),
      h('div', { class: 'goal-picker' }, tabs), task,
      h('p', { class: 'note' }, '目標の表示（これと同じになれば正解）'), expected,
      note, editor, hints, symbols, h('div', { class: 'row' }, start, indent, reset),
      h('p', { class: 'note' }, '実行結果'), output, result, answer, talk);
  },
};
