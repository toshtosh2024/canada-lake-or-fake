# Lake or Fake? カナダ変な湖クイズ

「This Lake」はカナダに実在する？ 湖名と日本語の直訳を手がかりに、カナダ政府の地名データベースに登録された湖を見分ける全10問のクイズです。回答後に州・名称決定日・地図・公式記録を確認できます。

[GitHub Pages で遊ぶ](https://toshtosh2024.github.io/canada-lake-or-fake/)

## 遊び方

- デイリーは日本時間の午前0時に更新され、全員に同じ10問が出ます。最初の成績を保存し、同じ問題で練習できます。
- フリープレイは毎回ランダム。未発見の湖が出やすくなります。
- 単発問題は左の「✗ フェイク」か右の「✓ 実在」で回答します。左右のスワイプ、← / F、→ / R にも対応します。選択問題は 1〜4、種明かしから次へ進むには Enter を押します。
- 正解は100点。連続正解で20点ずつ最大100点のボーナスが付き、最終問題は得点が2倍になります。
- 結果をシェアしたり、図鑑で出会った湖を振り返ったりできます。プレイ記録は利用中のブラウザに保存します。
- 湖名チェッカーでは好きな名前をライブ検索できます。地図は「地図」を押して開きます。

## データとライセンス

データは Natural Resources Canada 提供の Canadian Geographical Names Database（CGNDB）に基づきます。確認日はタイトル・図鑑・チェッカーの下部に表示します。登録状況は更新される場合があります。

[Contains information licensed under the Open Government Licence – Canada.](https://open.canada.ca/en/open-government-licence-canada)

地図 © OpenStreetMap contributors。このゲームはファン制作で、カナダ政府とは関係ありません。コードのライセンスは [MIT](LICENSE) です。

## 開発と再検証

Node.js 24 で次のコマンドを実行します。

```sh
npm ci
npm run dev       # 開発サーバー
npm test          # ロジック・データのテスト
npm run build     # TypeScript 型検査と dist/ の生成
npm run preview   # ビルドしたサイトをローカルで確認
```

`npm run data` はキュレーション済みの `data/source/*.json` を読み、CGNDB を使って実在湖の公式登録・同名数・フェイク候補などを再検証します。警告は候補の公式地名を確認してください。エラーがなければ確認日とともに `src/data/lakes.json` を更新します。通常のテストとビルドは同梱データを使います。

GitHub Pages の Source を GitHub Actions に設定すると、main への push または workflow_dispatch でテスト・ビルド後に dist/ が公開されます。
