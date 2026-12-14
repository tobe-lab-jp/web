# Instagram の投稿を、毎日自動で取り込む

## しくみ
- `.github/workflows/instagram.yml` が、毎日1回（日本時間の昼前）動く。
- `scripts/fetch-instagram.js` が、Instagram の公式API（Instagram API with Instagram Login）で、最新の投稿を取る。
- 変わったときだけ、`content/instagram.json` と `assets/images/posts/` を更新して、保存し、サイトを作り直す（`deploy.yml` を動かす）。
- 表示は、最新の6件。すでにある投稿の題名（手で書いたもの）は、そのまま残す。新しい投稿の題名は、キャプションの1行目から作る（ハッシュタグとURLは外す）。
- `IG_TOKEN` が未設定のあいだは、何もしないで終わる（失敗にはならない）。

## 最初の設定（1回だけ。Instagram アカウントの管理者がやる）
公式の手順: https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started
1. Meta の開発者サイト（developers.facebook.com）で、アプリを作る（種類は Business）。
2. アプリに「Instagram」を足し、「API setup with Instagram business login」を開く。
3. 対象の Instagram のプロアカウントを、画面の案内どおりに追加して、アクセスを許可する。
4. 同じ画面でアクセストークンを作る（有効期間は60日）。表示された長い文字列をコピーする。
5. GitHub の `tobe-lab-jp/web` → Settings → Secrets and variables → Actions → New repository secret
   - Name: `IG_TOKEN`、Secret: コピーしたトークン
6. Actions タブ → 「Instagramの投稿を取り込む」→ Run workflow で、試しに1回動かす。
トークンは、人に見せたり、チャットに貼ったりしない。

## 動く条件
- `main` に、このワークフロー（`instagram.yml`）が入っていること（自動の実行は、`main` でだけ動く）。
- 公開の設定（Pages）が「GitHub Actions」になっていること。

## 日々のこと
- 毎回、トークンの更新を試す。更新できると、有効期間が60日に延びる。トークンの文字列が変わったときは、ログに警告が出る。その場合は、Secrets の `IG_TOKEN` を新しいものに差し替える。
- 長く止まって、トークンの期限が切れたときは、手順4からやり直す。
- 取り込みが失敗したときは、今のページのまま残る（表示は消えない）。Actions のログに、理由が出る。
- CMS で `instagram` の内容を手で直しても、次の自動取り込みで、最新の6件に置き換わる。

## 確認状況
- 2026-12-14: 擬似のサーバーで、動きを確認した（新しい投稿の追加、動画のサムネイル、既存の題名の保持、使わない画像の削除、トークン未設定のとき、失敗しても表示を残すこと）。
- 本物の Instagram のAPIには、まだ一度もつないでいない。
