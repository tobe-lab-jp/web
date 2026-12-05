# To be. Lab Web
https://tobe-lab-jp.github.io/web/

| 場所 | 役割 |
|---|---|
| content/*.json | 内容データ（Pages CMS で編集） |
| .pages.yml | Pages CMS の入力画面の定義 |
| *.html, styles.css, site.js, layout.js, sponsors-render.js | 見た目 |
| scripts/build.js | 入力チェック・画像縮小・HTML 生成 → dist/ |
| .github/workflows/deploy.yml | 自動公開 |
| preview.command | ダブルクリックで手元確認（初回は確認の上、Node.js を .node フォルダに取得） |

- 編集する人: docs/更新のしかた.md
- 切り替え手順: docs/公開手順.md
- 経過と未解決: docs/改善メモ.md

画像つきの手順書: `docs/manual/update_guide.pdf`
