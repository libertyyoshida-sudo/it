// 科目B（擬似言語）の練習問題。ITパスポートレベルから、基本情報技術者試験・科目Bで出る形までを5段階で並べる。
// trace: コードを読んで、表示される結果を選ぶ（科目Bの中心の力）。正解は tests で実際に実行して確かめている。
// write: 自分で書く。お手本と同じ表示になれば正解。
// who: 解説をするキャラ（hinata=やさしい例え / kernel=本物の用語 / mirai=実務）
export const LEVELS = [
  { id: 'l1', name: 'Lv.1 流れを読む', exam: 'ITパスポートのレベル', desc: '順次・分岐・くり返し。上から1行ずつ、変数の中身を追いかけます。' },
  { id: 'l2', name: 'Lv.2 くり返しと条件', exam: 'ITパスポート〜基本情報の入口', desc: 'while、二重のくり返し、倍数やあまりの判定。' },
  { id: 'l3', name: 'Lv.3 配列', exam: '基本情報技術者', desc: '要素番号は1から。合計・最大値・並べかえの土台です。' },
  { id: 'l4', name: 'Lv.4 関数と再帰', exam: '基本情報技術者', desc: '○ で定義して、return で値を返す。自分自身を呼ぶ再帰も。' },
  { id: 'l5', name: 'Lv.5 科目Bの本番', exam: '基本情報技術者 科目B', desc: '探索・ソート・度数分布。試験に出る定番アルゴリズムを、読んで・書いて身につけます。' },
];

export const PROBLEMS = [
  // ---- Lv.1 ----
  {
    id: 'l1-swap', level: 'l1', kind: 'trace', title: '値の入れかえ',
    code: '整数型: a ← 3\n整数型: b ← 5\na ← a + b\nb ← a - b\n出力(a, b)',
    ask: '表示されるのは？', choices: ['8 3', '3 5', '8 5', '5 3'], answer: 0,
    who: 'hinata', talk: '1行ずつ、a と b の箱の中身を書き出そう。a ← 8（3+5）、b ← 8 - 5 = 3 になるよ。「←」は右の計算結果を左の箱に入れる、という意味だったね。',
  },
  {
    id: 'l1-branch', level: 'l1', kind: 'trace', title: '分岐のどれに入る？',
    code: '整数型: score ← 70\nif (score ≧ 80)\n  出力("A")\nelseif (score ≧ 60)\n  出力("B")\nelse\n  出力("C")\nendif\n出力("終了")',
    ask: '表示されるのは？', choices: ['A\n終了', 'B\n終了', 'B', 'C\n終了'], answer: 1,
    who: 'hinata', talk: '上から順に聞いていって、最初に当てはまったところだけを実行するよ。70は80以上じゃないけど、60以上だから B。endif のあとの「終了」は、どの場合でも表示されるよ。',
  },
  {
    id: 'l1-loop', level: 'l1', kind: 'trace', title: 'くり返しの合計',
    code: '整数型: i\n整数型: total ← 0\nfor (i を 1 から 4 まで 1 ずつ増やす)\n  total ← total + i × 2\nendfor\n出力(total)',
    ask: '表示されるのは？', choices: ['10', '20', '8', '16'], answer: 1,
    who: 'hinata', talk: 'i が 1, 2, 3, 4 のとき、total に 2, 4, 6, 8 が足される。合計は 20。くり返しは「1回目の値」「最後の回の値」を表にして追うとミスしにくいよ。',
  },
  {
    id: 'l1-sum', level: 'l1', kind: 'write', title: '1から5の合計',
    task: '1から5までの合計を表示しよう（for を使う）',
    starter: '整数型: i\n整数型: total ← 0\n', expected: '15\n', use: ['for'],
    answer: '整数型: i\n整数型: total ← 0\nfor (i を 1 から 5 まで 1 ずつ増やす)\n  total ← total + i\nendfor\n出力(total)',
    who: 'hinata', talk: '貯金箱（total）に1回ずつ足していって、数え終わってから中身を見せる形だよ。出力を endfor の外に書くのがコツ。',
  },
  {
    id: 'l1-odd', level: 'l1', kind: 'write', title: '偶数・奇数の判定',
    task: 'n が偶数なら「偶数」、奇数なら「奇数」と表示しよう（mod を使う）',
    starter: '整数型: n ← 7\n', expected: '奇数\n', use: ['if', 'else'],
    answer: '整数型: n ← 7\nif (n mod 2 = 0)\n  出力("偶数")\nelse\n  出力("奇数")\nendif',
    who: 'hinata', talk: '2で割ったあまりが0なら偶数。比べるときは = を使って、代入の ← と区別するよ。n を 8 に変えても試してみよう。',
  },
  // ---- Lv.2 ----
  {
    id: 'l2-while', level: 'l2', kind: 'trace', title: 'while で2倍',
    code: '整数型: n ← 1\nwhile (n < 20)\n  n ← n × 2\nendwhile\n出力(n)',
    ask: '表示されるのは？', choices: ['16', '20', '32', '40'], answer: 2,
    who: 'hinata', talk: 'n は 1 → 2 → 4 → 8 → 16 と増えて、16 はまだ 20 未満だからもう1回2倍して 32。32 になったところで条件が偽になり、止まるよ。while は「条件を先に確かめる」くり返しなんだ。',
  },
  {
    id: 'l2-count', level: 'l2', kind: 'trace', title: '条件に合う数を数える',
    code: '整数型: i\n整数型: count ← 0\nfor (i を 1 から 10 まで 1 ずつ増やす)\n  if (i mod 3 = 0)\n    count ← count + 1\n  endif\nendfor\n出力(count)',
    ask: '表示されるのは？', choices: ['3', '4', '9', '30'], answer: 0,
    who: 'hinata', talk: '3で割り切れるのは 3, 6, 9 の3個。count は「条件に合うたびに1ずつ増やす」カウンターの定番の形だよ。',
  },
  {
    id: 'l2-nested', level: 'l2', kind: 'trace', title: '二重のくり返し',
    code: '整数型: i\n整数型: j\n整数型: s ← 0\nfor (i を 1 から 3 まで 1 ずつ増やす)\n  for (j を 1 から 2 まで 1 ずつ増やす)\n    s ← s + i × j\n  endfor\nendfor\n出力(s)',
    ask: '表示されるのは？', choices: ['12', '18', '9', '6'], answer: 1,
    who: 'hinata', talk: '外側の i ごとに、内側の j が 1, 2 を回るよ。i=1: 1+2=3、i=2: 2+4=6、i=3: 3+6=9。合計 18。外側1回につき内側が全部まわる、というのが二重ループの動きだね。',
  },
  {
    id: 'l2-digits', level: 'l2', kind: 'write', title: '桁の和',
    task: 'n = 345 の各桁の和（3+4+5）を表示しよう。while と mod、÷ を使う',
    starter: '整数型: n ← 345\n整数型: s ← 0\n', expected: '12\n', use: ['while'],
    answer: '整数型: n ← 345\n整数型: s ← 0\nwhile (n > 0)\n  s ← s + n mod 10\n  n ← n ÷ 10\nendwhile\n出力(s)',
    who: 'kernel', talk: 'n mod 10 で一番下の桁を取り出し、n ÷ 10 で一番下の桁を捨てる。これを n が 0 になるまで続けるのじゃ。試験では ÷ が「商（整数）」なのか「実数」なのかは問題ごとに注記される。このラボは整数だけなので、商（切り捨て）として動く。',
  },
  {
    id: 'l2-multiple', level: 'l2', kind: 'write', title: '3の倍数の合計',
    task: '1から100までのうち、3の倍数だけの合計を表示しよう',
    starter: '整数型: i\n整数型: total ← 0\n', expected: '1683\n', use: ['for', 'if'],
    answer: '整数型: i\n整数型: total ← 0\nfor (i を 1 から 100 まで 1 ずつ増やす)\n  if (i mod 3 = 0)\n    total ← total + i\n  endif\nendfor\n出力(total)',
    who: 'mirai', talk: '「条件に合うものだけを集計する」は、売上の集計や名簿の抽出など実務でもそのまま使う形です。検算は 3 × (1+2+…+33) = 3 × 561 = 1683。',
  },
  // ---- Lv.3 ----
  {
    id: 'l3-index', level: 'l3', kind: 'trace', title: '配列の要素番号',
    code: '整数型の配列: a ← {4, 8, 15, 16}\n出力(a[1] + a[要素数(a)])',
    ask: '表示されるのは？', choices: ['12', '20', '19', '23'], answer: 1,
    who: 'kernel', talk: '科目Bの問題文には「配列の要素番号は 1 から始まる」と注記される。a[1] は 4、要素数(a) は 4 なので a[4] は 16。合計は 20じゃ。多くのプログラミング言語は 0 から始まるので、頭を切りかえよう。',
  },
  {
    id: 'l3-prefix', level: 'l3', kind: 'trace', title: '前の要素を足していく',
    code: '整数型の配列: a ← {1, 2, 3, 4, 5}\n整数型: i\nfor (i を 1 から 4 まで 1 ずつ増やす)\n  a[i + 1] ← a[i + 1] + a[i]\nendfor\n出力(a[5])',
    ask: '表示されるのは？', choices: ['5', '9', '15', '10'], answer: 2,
    who: 'kernel', talk: 'a は {1,2,3,4,5} → {1,3,3,4,5} → {1,3,6,4,5} → {1,3,6,10,5} → {1,3,6,10,15}。更新した値を次の回で使うので、累積和（1から5までの和）の 15 になる。配列は1回ごとに書き直して追うのが確実じゃ。',
  },
  {
    id: 'l3-max', level: 'l3', kind: 'trace', title: '最大値を探す',
    code: '整数型の配列: a ← {3, 9, 4, 7}\n整数型: i\n整数型: max ← a[1]\nfor (i を 2 から 要素数(a) まで 1 ずつ増やす)\n  if (a[i] > max)\n    max ← a[i]\n  endif\nendfor\n出力(max)',
    ask: '表示されるのは？', choices: ['3', '7', '9', '4'], answer: 2,
    who: 'kernel', talk: '「最初の要素を暫定の最大値にして、残りと比べて大きければ入れかえる」定番の形じゃ。max は 3 → 9 になり、その後は 9 より大きい値が無いので変わらない。最初から a[2] で始めると a[1] を見落とす点にも注意。',
  },
  {
    id: 'l3-average', level: 'l3', kind: 'write', title: '合計と平均',
    task: '配列 a の合計と平均を2行で表示しよう（合計 300、平均 75）',
    starter: '整数型の配列: a ← {70, 85, 90, 55}\n整数型: i\n整数型: total ← 0\n', expected: '300\n75\n', use: ['for', 'array'],
    answer: '整数型の配列: a ← {70, 85, 90, 55}\n整数型: i\n整数型: total ← 0\nfor (i を 1 から 要素数(a) まで 1 ずつ増やす)\n  total ← total + a[i]\nendfor\n出力(total)\n出力(total ÷ 要素数(a))',
    who: 'kernel', talk: '要素数(a) を使えば、配列の大きさが変わっても書き直さずに済む。平均は合計 ÷ 要素数。ここでは割り切れる数だけを使っている。',
  },
  {
    id: 'l3-findmax', level: 'l3', kind: 'write', title: '最大値とその位置',
    task: '配列 a の最大値と、その要素番号を「47 2」の形で表示しよう',
    starter: '整数型の配列: a ← {12, 47, 8, 33}\n', expected: '47 2\n', use: ['for', 'array', 'if'],
    answer: '整数型の配列: a ← {12, 47, 8, 33}\n整数型: i\n整数型: pos ← 1\nfor (i を 2 から 要素数(a) まで 1 ずつ増やす)\n  if (a[i] > a[pos])\n    pos ← i\n  endif\nendfor\n出力(a[pos], pos)',
    who: 'mirai', talk: '値そのものでなく「位置（pos）」を覚えておくと、最大値も位置も a[pos] と pos で両方取れます。実務の「一番売れた商品は何番目か」にも使える形です。',
  },
  {
    id: 'l3-reverse', level: 'l3', kind: 'write', title: '逆順に表示',
    task: '配列 a の要素を、うしろから順に1行ずつ表示しよう（4, 3, 2, 1）',
    starter: '整数型の配列: a ← {1, 2, 3, 4}\n整数型: i\n', expected: '4\n3\n2\n1\n', use: ['for', 'array'],
    answer: '整数型の配列: a ← {1, 2, 3, 4}\n整数型: i\nfor (i を 要素数(a) から 1 まで 1 ずつ減らす)\n  出力(a[i])\nendfor',
    who: 'kernel', talk: 'for の「減らす」を使うと、大きい番号から小さい番号へ戻れる。開始を要素数(a)、終わりを 1 にするのがポイントじゃ。',
  },
  // ---- Lv.4 ----
  {
    id: 'l4-twice', level: 'l4', kind: 'trace', title: '関数を重ねて呼ぶ',
    code: '○整数型: twice(整数型: x)\n  return x × 2\n出力(twice(twice(3)))',
    ask: '表示されるのは？', choices: ['6', '12', '9', '3'], answer: 1,
    who: 'kernel', talk: '○ で関数を定義し、return で値を返す。かっこの内側から先に評価されるので、twice(3) = 6 → twice(6) = 12。関数の中の変数は、その関数の中だけのものじゃ。',
  },
  {
    id: 'l4-recursion', level: 'l4', kind: 'trace', title: '再帰でたし算',
    code: '○整数型: sum(整数型: n)\n  if (n = 0)\n    return 0\n  endif\n  return n + sum(n - 1)\n出力(sum(4))',
    ask: '表示されるのは？', choices: ['4', '10', '24', '0'], answer: 1,
    who: 'kernel', talk: 'sum(4) = 4 + sum(3) = 4 + 3 + sum(2) = … = 4+3+2+1+sum(0)。sum(0) が 0 で止まる（終わりの条件）ので、答えは 10。再帰では「終わりの条件があるか」と「呼ぶたびに小さくなっているか」を必ず確かめるのじゃ。',
  },
  {
    id: 'l4-array-arg', level: 'l4', kind: 'trace', title: '配列を渡して合計',
    code: '○整数型: total(整数型の配列: a)\n  整数型: i\n  整数型: s ← 0\n  for (i を 1 から 要素数(a) まで 1 ずつ増やす)\n    s ← s + a[i]\n  endfor\n  return s\n出力(total({1, 2, 3, 4}))',
    ask: '表示されるのは？', choices: ['4', '10', '24', '1'], answer: 1,
    who: 'kernel', talk: '配列も関数に渡せる。関数の中の変数 i と s は、その関数の中だけのもの。ここで合計の処理を関数にしておけば、別の配列にも同じ関数を使い回せる。',
  },
  {
    id: 'l4-bigger', level: 'l4', kind: 'write', title: '大きいほうを返す関数',
    task: '2つの数のうち大きいほうを返す関数 bigger を作り、bigger(4, 9) と bigger(12, 7) の結果を表示しよう',
    starter: '', expected: '9\n12\n', use: ['func'],
    answer: '○整数型: bigger(整数型: a, 整数型: b)\n  if (a > b)\n    return a\n  endif\n  return b\n出力(bigger(4, 9))\n出力(bigger(12, 7))',
    who: 'mirai', talk: '関数は「名前をつけた小さな処理」。1行目は ○戻り値の型: 名前(型: 引数, …) の形で、中身は字下げして書きます。この「字下げ」で関数の終わりが分かります。',
  },
  {
    id: 'l4-gcd', level: 'l4', kind: 'write', title: '最大公約数（ユークリッド）',
    task: '48 と 18 の最大公約数を、再帰の関数 gcd で求めて表示しよう（答えは 6）',
    starter: '', expected: '6\n', use: ['func'],
    answer: '○整数型: gcd(整数型: a, 整数型: b)\n  if (b = 0)\n    return a\n  endif\n  return gcd(b, a mod b)\n出力(gcd(48, 18))',
    who: 'kernel', talk: 'gcd(a, b) は、b が 0 なら a。そうでなければ gcd(b, a を b で割ったあまり) に置きかえる。48,18 → 18,12 → 12,6 → 6,0 で 6。基本情報の定番アルゴリズムじゃ。',
  },
  // ---- Lv.5 ----
  {
    id: 'l5-bubble', level: 'l5', kind: 'trace', title: 'バブルソートの1回目',
    code: '整数型の配列: a ← {5, 3, 4, 1}\n整数型: j\n整数型: tmp\nfor (j を 1 から 3 まで 1 ずつ増やす)\n  if (a[j] > a[j + 1])\n    tmp ← a[j]\n    a[j] ← a[j + 1]\n    a[j + 1] ← tmp\n  endif\nendfor\n出力(a[1], a[2], a[3], a[4])',
    ask: '表示されるのは？', choices: ['1 3 4 5', '3 4 1 5', '3 5 4 1', '5 3 4 1'], answer: 1,
    who: 'kernel', talk: 'となりどうしを比べて、左が大きければ入れかえる。5,3 → 入れかえ（3,5,4,1）、5,4 → 入れかえ（3,4,5,1）、5,1 → 入れかえ（3,4,1,5）。1回の巡回で、いちばん大きい値が右はしに来る。これをくり返すのがバブルソートじゃ。',
  },
  {
    id: 'l5-binary', level: 'l5', kind: 'trace', title: '二分探索',
    code: '整数型の配列: a ← {2, 5, 8, 11, 14, 17, 20}\n整数型: low ← 1\n整数型: high ← 7\n整数型: mid ← 0\nwhile (low ≦ high)\n  mid ← (low + high) ÷ 2\n  if (a[mid] = 14)\n    high ← low - 1\n  elseif (a[mid] < 14)\n    low ← mid + 1\n  else\n    high ← mid - 1\n  endif\nendwhile\n出力(mid)',
    ask: '表示されるのは？', choices: ['4', '5', '6', '7'], answer: 1,
    who: 'kernel', talk: 'mid = (1+7)÷2 = 4 で a[4]=11 は 14 より小さい → low=5。mid = (5+7)÷2 = 6 で a[6]=17 は大きい → high=5。mid = (5+5)÷2 = 5 で a[5]=14 が見つかり、探索を終える。範囲を半分ずつにするので、速く探せる。ただし並んでいる（整列済みの）配列にしか使えぬ。',
  },
  {
    id: 'l5-freq', level: 'l5', kind: 'trace', title: '度数分布',
    code: '整数型の配列: data ← {1, 3, 2, 3, 3, 1}\n整数型の配列: count ← {0, 0, 0}\n整数型: i\nfor (i を 1 から 要素数(data) まで 1 ずつ増やす)\n  count[data[i]] ← count[data[i]] + 1\nendfor\n出力(count[1], count[2], count[3])',
    ask: '表示されるのは？', choices: ['1 2 3', '2 1 3', '3 1 2', '2 3 1'], answer: 1,
    who: 'kernel', talk: 'data の値そのものを、count の要素番号として使うのがコツ。1 が2回、2 が1回、3 が3回出てくるので 2 1 3。アンケートの集計や、文字の出現回数の数えかたに使う形じゃ。',
  },
  {
    id: 'l5-search', level: 'l5', kind: 'write', title: '線形探索',
    task: '配列 a から 9 を探して、見つかった要素番号を表示しよう（見つからなければ 0。答えは 3）',
    starter: '整数型の配列: a ← {7, 3, 9, 5}\n', expected: '3\n', use: ['for', 'array', 'if'],
    answer: '整数型の配列: a ← {7, 3, 9, 5}\n整数型: i\n整数型: pos ← 0\nfor (i を 1 から 要素数(a) まで 1 ずつ増やす)\n  if (a[i] = 9 and pos = 0)\n    pos ← i\n  endif\nendfor\n出力(pos)',
    who: 'kernel', talk: '先頭から順に見て、最初に見つかった位置を覚える。「見つからない」を表す値（ここでは 0。要素番号は1から始まるので 0 は使われない）を最初に入れておくのが定番じゃ。',
  },
  {
    id: 'l5-sort', level: 'l5', kind: 'write', title: 'バブルソート',
    task: '配列 a を小さい順に並べかえて、1行ずつ表示しよう（1,2,3,4,5）',
    starter: '整数型の配列: a ← {5, 3, 4, 1, 2}\n整数型: i\n整数型: j\n整数型: tmp\n', expected: '1\n2\n3\n4\n5\n', use: ['for', 'array', 'if'],
    answer: '整数型の配列: a ← {5, 3, 4, 1, 2}\n整数型: i\n整数型: j\n整数型: tmp\nfor (i を 1 から 要素数(a) - 1 まで 1 ずつ増やす)\n  for (j を 1 から 要素数(a) - i まで 1 ずつ増やす)\n    if (a[j] > a[j + 1])\n      tmp ← a[j]\n      a[j] ← a[j + 1]\n      a[j + 1] ← tmp\n    endif\n  endfor\nendfor\nfor (i を 1 から 要素数(a) まで 1 ずつ増やす)\n  出力(a[i])\nendfor',
    who: 'kernel', talk: '外側の i は「何巡目か」、内側の j は「となりどうしを比べる位置」。i 巡目には右側の i 個がもう確定しているので、内側は 要素数(a) - i まで。入れかえには、値が消えないよう一時置き場（tmp）が要る。',
  },
  {
    id: 'l5-prime', level: 'l5', kind: 'write', title: '素数を数える',
    task: '2から20までの素数の個数を表示しよう（答えは 8個: 2,3,5,7,11,13,17,19）',
    starter: '整数型: n\n整数型: d\n整数型: count ← 0\n論理型: prime\n', expected: '8\n', use: ['for', 'if'],
    answer: '整数型: n\n整数型: d\n整数型: count ← 0\n論理型: prime\nfor (n を 2 から 20 まで 1 ずつ増やす)\n  prime ← true\n  for (d を 2 から n - 1 まで 1 ずつ増やす)\n    if (n mod d = 0)\n      prime ← false\n    endif\n  endfor\n  if (prime)\n    count ← count + 1\n  endif\nendfor\n出力(count)',
    who: 'mirai', talk: '「真偽の旗（prime）を立てて、1つでも割り切れたら降ろす」は、チェック処理の定番です。外側の n ごとに prime を true に戻すのを忘れないこと。',
  },
];

export const PROBLEM_BY_ID = Object.fromEntries(PROBLEMS.map((p) => [p.id, p]));
