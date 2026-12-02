# Lake or Fake? — カナダ変な湖クイズ 設計メモ

作成: 2026-12-03 / 設計・レビュー: Claude / 実装: Codex

## 1. コンセプト

カナダには This Lake、Stupid Lake、Big Ass Lake のように、ふざけているとしか思えない名前の湖が**公式に登録されて**実在する。
一方で「それっぽいのに存在しない名前」もある（例: Hello Lake と Bye Lake は実在するのに Goodbye Lake は無い）。

このギャップを遊びにする。プレイヤーは湖の名前を見て **「実在（OFFICIAL）」か「フェイク（FAKE）」か** を当てる。
答えたあとに「本当に登録されている証拠（州・名称決定日・地図・政府DBへのリンク）」が出るのがこのゲームの気持ちよさ。

- 対象: 日本語話者（UIは日本語、湖名は英語・仏語の公式表記のまま、直訳を添える）
- 1プレイ 2〜3分、スマホ片手で遊べる
- 「デイリー（毎日同じ10問）」で結果をシェアでき、「図鑑」で収集欲を刺激する

## 2. データの出典と方針

### 出典
- **CGNDB（Canadian Geographical Names Database / カナダ地名データベース）**、Natural Resources Canada 提供
- API: `https://geogratis.gc.ca/services/geoname/en/geonames.json?q=<検索語>&num=<件数>`（無料・APIキー不要・CORS `*`）
- 個別: `https://geogratis.gc.ca/services/geoname/en/geonames/<ID>.json`（人間向けは `.html`）
- ライセンス: Open Government Licence – Canada。表示文言（必須）:
  「Contains information licensed under the Open Government Licence – Canada.」＋ https://open.canada.ca/en/open-government-licence-canada へのリンク

### 収録データ（`data/source/`、Claude がキュレーション済み）
| ファイル | 内容 |
|---|---|
| `real.json` | 実在の変な湖 134件。`name`（公式表記）/`ja`（直訳）/`category`/`cgndbId`/`note?` |
| `fake.json` | フェイク湖 111件。`name`/`ja`/`category`/`rivals`（元ネタになった実在湖の name 配列） |
| `specials.json` | 特別問題 11問（4択・3択） |

- 実在湖は **CGNDB で status=official かつ concise=LAKE** のものだけ。同名が複数ある場合は名称決定日が最も古いものを代表IDにした（一部は意図的に指定）。
- `note` は出典で裏が取れた事実のみ（座標・決定日から計算できるもの、Pekwach…の意味など）。**由来の作り話は書かない。**
- フェイクは CGNDB に存在しないことを検証済み。さらに次の「惜しい実在」も除外済み:
  - 仏語の言い換え（例: Hockey Lake は無いが `Lac du Hockey` が実在 → 除外）
  - Pond（池）など湖タイプの地物で固有部が一致するもの（例: `Foolish Pond` → Foolish Lake 除外）

### ビルド時検証スクリプト（`npm run data`、実装は Codex）
`scripts/build-data.mjs` が `data/source/*.json` を読み、CGNDB に問い合わせて `src/data/lakes.json` を生成する。生成物はコミットする（CI はネットワークに依存しない）。

- 実在湖: `geonames/<ID>.json` を取得し、`name` 完全一致・`status.code=official`・`concise.code=LAKE` を確認。違えば **エラー終了**。
  `province`（コード→英略称）、`latitude`/`longitude`/`bbox`/`decision`/`location` を保存。
  さらに `q=<name>&num=1000` で同名の公式湖の数 `sameNameCount` を数える。
- フェイク: 固有部（name から generic 語 `lake/lakes/lac/lacs/pond/ponds/étang/étangs` と冠詞 `du/de/des/la/le/l'/d'/the/of` を除き、小文字・アクセント除去）で `q=<固有部>&num=1000` を検索し
  - 任意の地物で name が完全一致 → **エラー**
  - concise=LAKE の地物で固有部が一致 → **エラー**
  - concise=LAKE で固有部を単語として含む → 警告表示（人がレビュー）
  - 固有部を含む公式地物を最大3件 `nearMisses` に保存（例: Hamburger Lake → `Hamburger Hill`(MTN, NL)）。表示用の「ちなみに」ネタ。
- 特別問題: `ask=real` は選択肢のうち実在がちょうど1つ、`ask=fake` は架空がちょうど1つであることを検証。`custom` は `refs` が実在に含まれること。
- `rivals` の各要素が real.json に存在することを検証。
- 並列数4、タイムアウト30秒、3回リトライ（指数バックオフ）。User-Agent に個人情報を入れない。
- 出力に `verifiedAt`（YYYY-MM-DD）を入れる。

### 生成データのスキーマ（`src/data/lakes.json`）
```jsonc
{
  "verifiedAt": "2026-12-03",
  "real": [{
    "id": "GBAWC", "name": "Stupid Lake", "ja": "バカ湖", "category": "insult",
    "province": "MB", "lat": 0, "lon": 0, "bbox": [w, s, e, n],
    "decision": "1978-02-09", "location": "...", "sameNameCount": 1, "note": "..."
  }],
  "fake": [{
    "name": "Goodbye Lake", "ja": "グッバイ湖", "category": "pointer",
    "rivals": ["Bye Lake", "Farewell Lake"],
    "nearMisses": [{ "id": "...", "name": "...", "concise": "MTN", "province": "NL" }]
  }],
  "specials": [ /* specials.json をそのまま */ ]
}
```

## 3. ゲーム設計

### モード
| モード | 内容 |
|---|---|
| デイリー | 日付（JST）シードで全員同じ10問。1日1回の記録をシェア用に保存。2回目以降は「練習」として遊べるが記録は上書きしない。番号は 2026-12-03 を #1 とする通し番号 |
| フリープレイ | 毎回ランダムの10問。図鑑で未発見の湖が出やすい（重み3倍） |
| 図鑑 | 出会った実在湖のコレクション、見破ったフェイク一覧 |
| 湖名チェッカー | 好きな名前を入れると CGNDB にライブ問い合わせ。「Banana Lake も実在するの!?」を自分で発見できる |

### 1ラウンド = 10問（固定パターン）
```
Q1 単発  Q2 単発  Q3 単発  Q4 3択「本物はどれ？」
Q5 単発  Q6 単発  Q7 3択「ニセモノはどれ？」  Q8 単発  Q9 単発
Q10 特別問題（ファイナル・得点2倍）
```
- **単発**（7問）: 名前1つ →「実在」or「フェイク」。7問中の実在は3か4（ランダム）で、偏りで読めないようにする。
- **3択・本物はどれ？**: 実在1＋フェイク2。50%の確率で「フェイクとその rivals の実在」を同居させる（Goodbye vs Bye のような対決）。
- **3択・ニセモノはどれ？**: 実在2＋フェイク1。同上の対決ルール。
- **特別問題**: `specials.json` から1問。選択肢の表示順はシャッフル。
- ラウンド内で同じ湖名は二度出さない（特別問題の選択肢・refs に出る湖も他の問題から除外）。
- 乱数はシード付き（mulberry32 + 文字列ハッシュ）。デイリーのシードは `daily-YYYY-MM-DD`（JST）。

### 出題時の表示
- 湖名（大きく、地形図の湖ラベル風に青のイタリック体）
- その下に「直訳：バカ湖」（日本人が笑いどころを掴めるように、回答前から見せる）
- 州や日付は**回答前は出さない**（フェイクには州が無いのでヒントになってしまう）

### 回答後の種明かし（このゲームの主役）
- スタンプ演出: 実在は緑の丸スタンプ「OFFICIAL / 実在」、フェイクは赤の「FAKE / 架空」を**湖名カードの右上に押す**（3択・特別問題は正解の選択肢カードに押す。文章が正答の特別問題は「CORRECT / 正答」）。スクロールせずに正誤が見える。種明かしパネルには「正解！」「ざんねん…」と詳細。不正解で選んだ選択肢は赤枠
- 実在の場合:
  - 州（日本語名＋略称）、名称決定日、所在（location）、`sameNameCount > 1` なら「カナダ全土に同名の公式な湖が N か所」
  - `note` があれば表示
  - 「🗺 地図」ボタン → その場に OpenStreetMap の埋め込み地図（`https://www.openstreetmap.org/export/embed.html?bbox=...&layer=mapnik`）を**押したときだけ**読み込む。bbox は湖の範囲を各辺30%広げたもの。マーカーは付けない（OSM 上の湖名ラベルが見えるのが「証拠」になるため）。下に openstreetmap.org へのリンク
  - 「📜 公式データ」→ `https://geogratis.gc.ca/services/geoname/en/geonames/<ID>.html`（新しいタブ）
- フェイクの場合:
  - 「カナダ地名データベースに該当なし（verifiedAt 時点）」
  - rivals から最大2件「でも、こっちは実在 → Bye Lake（バイバイ湖・オンタリオ州）」
  - nearMisses から最大2件「ちなみに Hamburger Hill（山・ニューファンドランド・ラブラドール州）は実在」
- 3択・特別問題: 全選択肢に ✓実在 / ✗架空 と直訳・州を表示。特別問題は `explain` も表示
- 「次へ」ボタン（Enter キーでも可）

### 得点
- 正解 +100、連続正解ボーナス +20 ×（連続数−1）、上限 +100
- Q10 は（基本点＋ボーナス）×2
- 表示の主役は「正解数 X/10」。得点はおまけ。

### 称号（称号自体が実在の湖）
| 正解数 | 称号 |
|---|---|
| 0–3 | Useless Lake 級（役立たず） |
| 4–5 | Odd Lake 級（変な人） |
| 6–7 | Okay Lake 級（まあまあ） |
| 8–9 | Eureka Lake 級（ひらめき） |
| 10 | Pekwachnamaykoskwaskwaypinwanik Lake 級（伝説） |
結果画面で「この称号の湖も実在します」と公式データへのリンクを添える。

### 結果画面
- X/10、得点、称号、絵文字グリッド（🟩正解 🟥不正解）
- そのラウンドの全問の振り返り（名前・直訳・実在/架空）
- 「結果をシェア」: Web Share API → 非対応ならクリップボードにコピー＋ X(Twitter) の intent リンク
  ```
  Lake or Fake? カナダ変な湖クイズ デイリー#12
  8/10 🟩🟩🟥🟩🟩🟩🟥🟩🟩🟩
  称号: Eureka Lake級
  https://toshtosh2024.github.io/canada-lake-or-fake/
  ```
  フリープレイは「デイリー#N」を「フリープレイ」に。
- 「もう一度」「図鑑へ」「タイトルへ」

### 図鑑
- 「発見した実在の湖 23 / 134」プログレスバー
- カテゴリタブ（すべて / 指示語・あいさつ / 悪口・失敗 / 気分 / なぞ・名無し / からだ / 食べもの / お酒 / 日用品 / 暦・行事 / 人・お金 / ファンタジー / 不穏 / 長い名前）
- 発見済み: 名前・直訳・州・決定日・地図リンク・公式データリンク
- 未発見: 「？？？ Lake」とカテゴリのみ
- 「見破ったフェイク」一覧（正解・不正解問わず種明かしを見たもの）
- 出題された湖は正誤に関係なく「発見」扱い

### 湖名チェッカー
- 入力欄（英語）。`lake/lac/pond` 等を含まなければ末尾に ` Lake` を補う（例: `Banana` → `Banana Lake`）
- 送信ボタンを押したときだけ `geonames.json?q=<名前>&num=500` を fetch（10秒でタイムアウト、AbortController）
- 名前の完全一致（大文字小文字・空白・アポストロフィの違いは無視）で concise=LAKE・official のものを表示: 件数、最大10件（州・決定日・地図・公式リンク）
- 見つからなければ「公式登録なし — この名前の湖はまだカナダに無いようです」＋ 固有部を含む湖を最大5件「似た名前」
- ゲーム収録済みなら「クイズに収録済み」バッジ
- 失敗時は「データベースに接続できませんでした。時間をおいてお試しください」
- 画面下に OGL-Canada の表示

### 遊び方
タイトルから開けるモーダル。初回の第1問のみ「→ 右スワイプで実在 / ← 左スワイプでフェイク（ボタンでもOK）」のヒントを出す。

### 表現上の配慮
- 先住民言語の地名（Pekwach…）は「変な名前」として笑う対象にせず、「カナダで最も長い地名」として紹介する
- Man Drowned Himself Lake 等は淡々と事実のみ表示（茶化す文言を付けない）
- 由来は書かない（出典のある `note` のみ）

## 4. 画面・UI

- モバイルファースト、1カラム、最大幅 480px で中央寄せ。`100dvh`、safe-area 対応、横スクロール禁止
- 単発問題の回答ボタンは画面下部に固定（親指で届く）。高さ 56px 以上、左「✗ フェイク」（赤）右「✓ 実在」（緑）。3択・特別問題の選択肢はプロンプト直下に通常フローで並べる（下部固定にすると画面中央が空白になるため。実装時に変更）
- 横方向のはみ出し禁止: スタンプのアニメーションやスワイプ中のカードがビューポートを広げないよう、`html`/`main` で横方向をクリップする
- 単発問題のカードはスワイプ対応（Pointer Events、`touch-action: pan-y`、幅の30%超 or 速いフリックで確定、傾き＋「実在」「フェイク」のオーバーレイ）。ボタンが常に主、スワイプは補助
- キーボード: ← / F = フェイク、→ / R = 実在、1〜4 = 選択肢、Enter = 次へ
- 進行表示: 「Q3 / 10」と10個のドット（正誤で色が付く）、右上に得点
- ビジュアル:
  - 紙の地形図の雰囲気。背景にうすい等高線パターン（インライン SVG）
  - 色: 紙 `#f6f1e4`、インク `#1d2a33`、湖ブルー `#0e4a6e`、深い湖 `#0a2a3f`、松 `#1f5c45`、実在グリーン `#1e7b4f`、メープルレッド `#c8102e`
  - 湖名: セリフ体イタリック・湖ブルー（カナダの地形図で湖名が青イタリックで書かれるのに倣う）。長い名前は文字数に応じて縮小し `overflow-wrap: anywhere`
  - UI文字: "M PLUS Rounded 1c"（Google Fonts、display=swap、system-ui フォールバック）
  - スタンプは回転＋スケールのアニメーション。`prefers-reduced-motion` で無効化
- アクセシビリティ: 種明かし領域は `aria-live="polite"`、ボタンに明確なラベル、コントラスト確保
- フッター: 出典（CGNDB / OGL-Canada）、地図 © OpenStreetMap contributors、「このゲームはファン制作で、カナダ政府とは無関係です」

## 5. 技術構成

- Vite + TypeScript（strict）+ 素の DOM（フレームワークなし）。Node 24
- テスト: Vitest（ロジックのみ: 乱数・出題生成・得点・称号・デイリー番号・シェア文・チェッカーの名前正規化/完全一致判定）
- 外部通信は CGNDB（チェッカーのみ、ユーザー操作時）と OSM 埋め込み（押したときのみ）と Google Fonts だけ。APIキー不要・無料
- 保存: localStorage（キー `lof:v1:*`）。読み書きは try/catch で囲み、使えなくても遊べる
- `vite.config.ts` は `base: './'`
- 画面切替は hash（`#/`, `#/play`, `#/daily`, `#/zukan`, `#/checker`）。ブラウザの戻るで動くこと

```
canada-lake-or-fake/
├─ index.html
├─ data/source/{real,fake,specials}.json   # キュレーション済み原本
├─ scripts/build-data.mjs                  # CGNDB 検証 → src/data/lakes.json
├─ src/
│  ├─ main.ts
│  ├─ data/lakes.json                      # 生成物（コミットする）
│  ├─ lib/  rng.ts round.ts scoring.ts daily.ts share.ts storage.ts cgndb.ts labels.ts
│  ├─ ui/   title.ts game.ts result.ts zukan.ts checker.ts howto.ts swipe.ts
│  └─ styles.css
├─ tests/*.test.ts
├─ .github/workflows/deploy.yml
└─ README.md
```

### デプロイ
- 公開リポジトリ `toshtosh2024/canada-lake-or-fake`、GitHub Pages（Source: GitHub Actions）
- `.github/workflows/deploy.yml`: push to main / workflow_dispatch
  - build: `actions/checkout@v7` → `actions/setup-node@v7`（node 24, cache npm）→ `npm ci` → `npm test` → `npm run build` → `actions/configure-pages@v6` → `actions/upload-pages-artifact@v5`（dist）
  - deploy: `actions/deploy-pages@v5`
- 公開URL: https://toshtosh2024.github.io/canada-lake-or-fake/

### ラベル（`src/lib/labels.ts`）
- 州: NL ニューファンドランド・ラブラドール州 / PE プリンスエドワードアイランド州 / NS ノバスコシア州 / NB ニューブランズウィック州 / QC ケベック州 / ON オンタリオ州 / MB マニトバ州 / SK サスカチュワン州 / AB アルバータ州 / BC ブリティッシュコロンビア州 / YT ユーコン準州 / NT ノースウエスト準州 / NU ヌナブト準州
- 地物種別: LAKE 湖・池 / RIV 川 / MTN 山 / BAY 湾 / CAPE 岬 / ISL 島 / SHL 浅瀬 / CHAN 水路 / PARK 公園 / UNP 地名 / FALL 滝 / RAP 早瀬 / VALL 谷 / PLN 平原 / GLAC 氷河 / SEAU 海底地形 / BCH 浜 / CLF 崖 / IR 先住民保留地 / CITY 市 / TOWN 町 / VILG 村 / HAM 集落 / SITE 史跡 / ROAD 道路 / その他「地物」
- カテゴリ: pointer 指示語・あいさつ / insult 悪口・失敗 / mood 気分 / mystery なぞ・名無し / body からだ / food 食べもの / drink お酒 / stuff 日用品 / calendar 暦・行事 / people 人・お金 / fantasy ファンタジー / spooky 不穏 / long 長い名前

## 6. 進め方（Codex への発注単位）

| # | 内容 | 担当 |
|---|---|---|
| T1 | 雛形（Vite+TS+Vitest）、`build-data.mjs`、データ生成、ロジック（lib/）とテスト | Codex |
| T2 | UI 全画面、スワイプ、図鑑、チェッカー、シェア、デプロイ workflow、README | Codex |
| R | 各段階のレビュー（データ検証結果、テスト、ビルド、ヘッドレスブラウザでのモバイル表示確認）と修正依頼 | Claude |
| D | GitHub リポジトリ作成、Pages 有効化、デプロイ確認 | Claude |

## 7. リスク・未決事項
- CGNDB API が落ちている/仕様変更 → ゲーム本体は同梱データで動く。チェッカーのみエラー表示
- CGNDB の登録は今後変わりうる → `verifiedAt` を表示し、`npm run data` で再検証できる
- OSM 埋め込みは低トラフィック前提。押したときだけ読み込む
