# private-preview

運営コアにだけ見せる、パスワード付きの確認用サイトを作る道具です。

## 使い方
リポジトリ直下の `private_preview.command` をダブルクリックします。
1. サイトをビルドする(`npm run build` と同じ)
2. パスワードを聞く(16文字以上。画面には出ません)
3. 各ページに JS と CSS を書き込んでから、ページ全体を StatiCrypt で暗号化する
4. `tobe-lab-jp/web-preview` に push する(最初の1回は、リポジトリの作成と Pages のオンも行う)
5. アドレス: https://tobe-lab-jp.github.io/web-preview/

## ファイル
- `build-preview.js` … 暗号化したページを `out/` に作る(JS/CSS を書き込んでから暗号化)
- `package.json` … StatiCrypt を入れるためのもの
- `out/` `repo/` `node_modules/` `.staticrypt.json` … 自動で作られる(git には入れない)
- `.staticrypt.json` には「塩(salt)」が入ります。これを消すと、保存済みの「パスワードを覚える」が全員無効になります。

## 守られるもの / 守られないもの
- 守られる: ページの文章、データ(JS)、スタイル。どれも暗号化したページの中にあるだけで、別のファイルとしては置かれない。
- 守られない: 画像(`assets/`)。URL を知っている人は見られる(検索には出ないが、秘密ではない)。
- パスワードは全員共通。漏れたら止められないので、パスワードを変えて公開し直す。
- 検索エンジンには `robots.txt` で載らないようにしている。

## 注意
- `dev_sitemap` などのブランチを GitHub に push しないこと(暗号化前の中身が公開される)。push するのは `web-preview` の暗号化済みファイルだけ。
- 本番サイト(`tobe-lab-jp/web`)には触らない。

## 状況
- 2026-12-14: 作成。ブラウザで、パスワードの入力、間違い時の表示、別ページへの引き継ぎ(パスワードを覚える)を確認した。
  `private_preview.command` 自体はまだ一度も実行していない(GitHub への push とリポジトリ作成は未確認)。
