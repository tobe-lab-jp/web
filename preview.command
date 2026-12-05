#!/bin/zsh -l
# ダブルクリックすると、公開される形のサイトを手元で確認できます
cd "$(dirname "$0")" || exit 1
fail() { echo "$1"; read -k 1 "?キーを押すと閉じます"; exit 1; }

# Node.js はこのフォルダの .node にだけ入れる（Mac 全体の設定は変えない）
NODE_BIN="$PWD/.node/bin"
if ! "$NODE_BIN/node" -v >/dev/null 2>&1; then
  case "$(uname -m)" in
    arm64) ARCH=arm64 ;;
    x86_64) ARCH=x64 ;;
    *) fail "この Mac の種類には対応していません" ;;
  esac
  BASE="https://nodejs.org/dist/latest-v22.x"
  echo "公式サイト nodejs.org から Node.js 22（約50MB）をダウンロードして、"
  echo "このフォルダの .node に入れます。"
  read -q "?よろしいですか？ (y/n) " || { echo; fail "中止しました"; }
  echo
  TMP="$(mktemp -d)" || fail "一時フォルダを作れませんでした"
  curl -fsSL "$BASE/SHASUMS256.txt" -o "$TMP/SHASUMS256.txt" || fail "ダウンロードに失敗しました"
  FILE="$(grep -o "node-v22\.[0-9.]*-darwin-$ARCH\.tar\.gz" "$TMP/SHASUMS256.txt" | head -n 1)"
  [ -n "$FILE" ] || fail "対象のファイルが見つかりません"
  curl -fL --progress-bar "$BASE/$FILE" -o "$TMP/$FILE" || fail "ダウンロードに失敗しました"
  (cd "$TMP" && grep " $FILE\$" SHASUMS256.txt | shasum -a 256 -c -) || fail "ファイルの検証に失敗しました"
  rm -rf .node && mkdir .node && tar -xzf "$TMP/$FILE" -C .node --strip-components 1 || fail "展開に失敗しました"
  rm -rf "$TMP"
fi
export PATH="$NODE_BIN:$PATH"
node -v >/dev/null 2>&1 || fail "Node.js を起動できませんでした"

# 部品はこのフォルダの node_modules にだけ入る（途中で失敗した場合は入れ直す）
if [ ! -f node_modules/.package-lock.json ]; then
  npm ci || fail "部品の取得に失敗しました"
fi
# compare.command から呼ばれたときは、以前の版との比較画面を開く
if [ "$1" = compare ]; then
  node scripts/build.js && node compare/serve.js || fail "失敗しました"
else
  npm run preview || fail "失敗しました"
fi
