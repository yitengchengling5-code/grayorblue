# 青とグレーの境界テスト (Vercel版)

彩度(青の鮮やかさ)と明度(明るさ)の2軸を同時に測るバージョンです。
5段階の明度(25/37/50/63/75%)ごとに独立したステアケース(階段法)を
6回ずつ、合計30回ランダムな順番で出題し、それぞれの明度で
「青」から「グレー」に切り替わる彩度の境界を求めます。

## 構成
- `index.html` — フロントエンド(静的ファイル)
- `api/results.js` — 結果の保存・集計用のサーバーレス関数
- 保存先は Upstash Redis(Vercel Marketplace 経由)

1回の提出データは `[{ L: 25, boundary: 18 }, { L: 37, boundary: 22 }, ...]`
という形の配列です。

## デプロイ手順

**重要**: Vercel KV は2024年末で廃止されたので、現在は Vercel Marketplace から
Upstash Redis を入れる必要があります。

1. このフォルダをGitHubリポジトリにpush、またはVercel CLIで直接デプロイ
   ```
   npm i -g vercel
   vercel
   ```

2. Vercelダッシュボードで対象プロジェクトを開き、Storage タブ →
   「Create Database」→ Marketplace から **Upstash → Serverless Redis** を選択して作成
   (`UPSTASH_REDIS_REST_URL` と `UPSTASH_REDIS_REST_TOKEN` が自動でプロジェクトの
    環境変数に追加されます)

3. 環境変数が反映された状態で再デプロイ
   ```
   vercel --prod
   ```

4. 公開されたURLにアクセスして動作確認。
   `/api/results` に POST すると1件保存、GET すると保存済みの全件が返ります。

## トラブルシューティング

- **「サーバーに接続できず」と表示される**: 高確率で Redis の環境変数が
  プロジェクトに紐付いていません。Vercelダッシュボードの Storage で
  Upstash Redis を作成し、対象プロジェクトに Connect されているか確認してください。
  接続後は再デプロイが必要です。
- デプロイ後のログは Vercel ダッシュボードの Deployments → Functions で
  `api/results` を開くと確認できます。

## 注意点
- `api/results.js` は誰でも叩けるパブリックなエンドポイントです。悪意のある大量アクセス対策(レート制限など)はまだ入っていません。本番で公開する場合は必要に応じて追加してください。
- 保存しているのは明度と境界彩度の数値ペアのみで、個人情報は含まれません。
- 提出件数が5件未満の間は「まだデータが十分に集まっていません」と表示し、他の人との比較は出しません。`index.html` 内の `MIN_SAMPLES` で調整できます。
- 明度レベル(`LIGHTNESS_LEVELS`)を変更する場合、過去に保存されたデータとは明度が一致せず population 側で比較できなくなる点に注意してください。
