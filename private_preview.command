#!/bin/zsh -l
# ダブルクリックすると、今のサイトをパスワード付きにして、確認用のページ（web-preview）に公開します。
# 公開されるのは暗号化したページだけです。公開中の本番サイト（web）には触りません。
cd "$(dirname "$0")" || exit 1
fail() { echo; echo "$1"; read -k 1 "?キーを押すと閉じます"; exit 1; }

OWNER="tobe-lab-jp"
REPO="web-preview"
URL="https://$OWNER.github.io/$REPO/"
PP="$PWD/private-preview"
LOCAL="$PP/repo"

# Node.js（preview.command が入れた .node を優先。なければ Mac にあるものを使う）
[ -x "$PWD/.node/bin/node" ] && export PATH="$PWD/.node/bin:$PATH"
command -v node >/dev/null 2>&1 || fail "Node.js が見つかりません。先に preview.command をダブルクリックして、Node.js を入れてください。"
command -v git >/dev/null 2>&1 || fail "git が見つかりません。"

echo "== 1/5 サイトを作り直します"
[ -f node_modules/.package-lock.json ] || npm ci || fail "部品の取得に失敗しました"
node scripts/build.js || fail "サイトのビルドに失敗しました"

echo "== 2/5 暗号化の部品を準備します"
[ -x "$PP/node_modules/.bin/staticrypt" ] || (cd "$PP" && npm install) || fail "部品の取得に失敗しました"

echo "== 3/5 パスワード"
KC_SERVICE="tobe-lab-preview"
PW="$(security find-generic-password -a "$USER" -s "$KC_SERVICE" -w 2>/dev/null)"
if [ -n "$PW" ]; then
  echo "   Mac のキーチェーンに保存したパスワードを使います。"
  read -t 4 -k 1 "CH?   パスワードを変えたいときは、4秒以内に c を押してください（押さなければ続けます） "; echo
  [ "$CH" = "c" ] && PW=""
fi
if [ -z "$PW" ]; then
  echo "   16文字以上の英数字にしてください。画面には表示されません。運営コアの人に伝えるものです。"
  read -rs "PW?パスワード: "; echo
  read -rs "PW2?もう一度: "; echo
  [ "$PW" = "$PW2" ] || fail "2回の入力が違います。やり直してください。"
  [ ${#PW} -ge 16 ] || fail "短すぎます。16文字以上にしてください。"
  if read -q "?このパスワードを、この Mac のキーチェーンに保存しますか？（次からは聞かれません） (y/n) "; then
    echo
    security add-generic-password -a "$USER" -s "$KC_SERVICE" -w "$PW" -U >/dev/null 2>&1 && echo "   保存しました。" || echo "   保存できませんでした（今回は保存せずに続けます）。"
  else
    echo
  fi
fi
export STATICRYPT_PASSWORD="$PW"
node "$PP/build-preview.js" "$PWD/dist" "$PP/out" || fail "暗号化に失敗しました"
unset STATICRYPT_PASSWORD PW PW2

echo "== 4/5 公開先（$OWNER/$REPO）を準備します"
if [ ! -d "$LOCAL/.git" ]; then
  if ! git ls-remote "https://github.com/$OWNER/$REPO.git" >/dev/null 2>&1; then
    command -v gh >/dev/null 2>&1 || fail "GitHub のリポジトリ $OWNER/$REPO がまだありません。\n  GitHub CLI（gh）を入れて、もう一度このファイルを開いてください（ターミナルで: brew install gh）。\n  または GitHub のサイトで、$OWNER の下に「$REPO」という名前の公開リポジトリ（空のもの）を作ってください。"
    gh auth status >/dev/null 2>&1 || gh auth login || fail "GitHub へのログインに失敗しました"
    read -q "?GitHub に、公開リポジトリ $OWNER/$REPO を新しく作ります。よろしいですか？ (y/n) " || { echo; fail "中止しました"; }
    echo
    gh repo create "$OWNER/$REPO" --public --description "Password-protected preview for the core team" || fail "リポジトリを作れませんでした"
  fi
  git clone "https://github.com/$OWNER/$REPO.git" "$LOCAL" || fail "取得に失敗しました"
fi

echo "== 5/5 暗号化したページを公開します"
rsync -a --delete --exclude .git "$PP/out/" "$LOCAL/" || fail "コピーに失敗しました"
cd "$LOCAL" || fail "フォルダに入れませんでした"
git checkout -B main >/dev/null 2>&1
git add -A
if git diff --cached --quiet; then
  echo "（前回から変わりがないので、push は省きます）"
else
  git commit -q -m "Update preview $(date '+%Y-%m-%d %H:%M')" || fail "commit に失敗しました。git の user.name / user.email が未設定の可能性があります。"
  git push -u origin main || fail "push に失敗しました。GitHub にログインできているか確認してください。"
fi
# 初回だけ Pages をオンにする（すでにオンなら何も起きない）
if command -v gh >/dev/null 2>&1; then
  gh api -X POST "repos/$OWNER/$REPO/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 || true
else
  echo "（gh がないので、GitHub の $REPO の Settings > Pages で、Branch を main / (root) にしてください）"
fi

echo
echo "できました。公開まで1〜2分かかります。"
echo "アドレス: $URL"
echo "パスワードは、運営コアの人に別の方法（メッセージなど）で伝えてください。"
read -k 1 "?キーを押すと閉じます"
