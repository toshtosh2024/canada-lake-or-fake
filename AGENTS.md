# AGENTS.md

- 仕様は `docs/design.md` が正。迷ったら設計メモに従い、設計と違うことをしたら最終報告に明記する。
- `data/source/*.json` はキュレーション済みの原本。内容（湖名・直訳・rivals・特別問題）を勝手に変更しない。問題を見つけたら報告する。
- 有料API・APIキーが必要なサービスは使わない。外部通信は CGNDB（geogratis.gc.ca）、OpenStreetMap 埋め込み、Google Fonts のみ。
- コードは TypeScript strict。UIフレームワークは使わない（素の DOM）。
- 作業後は `npm test` と `npm run build` が通ること。
- git commit はしない（レビュー後に Claude がコミットする）。
