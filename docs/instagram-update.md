# Instagram の投稿の更新

- ホームの Instagram 欄は content/instagram.json の投稿を表示する（url, image, ja, en）。画像は assets/images/posts/ig-<投稿ID>.jpg。
- 2026-12-14: ログインなしの Chrome で投稿ページのスクリーンショットから切り出して作成（1枚目のみ）。ハイライトはログインが必要なため未取得。
- 更新するときは Claude に「インスタの投稿を更新して」と頼む（Claude in Chrome で同じ手順を行う）。
- プロアカウントなので、公式 API で毎日自動取得できる。仕組みは用意した（docs/instagram-auto.md）。Meta 側の設定とトークンの登録が済むまでは、手作業のまま。
