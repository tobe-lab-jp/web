#!/bin/zsh -l
# ダブルクリックすると、この Mac の TeX で手順書の PDF を作り直します
cd "$(dirname "$0")" || exit 1
export PATH="/Library/TeX/texbin:$PATH"
fail() { echo "$1"; read -k 1 "?キーを押すと閉じます"; exit 1; }
command -v lualatex >/dev/null || fail "lualatex が見つかりません。MacTeX をインストールしてください。"
for i in 1 2; do
  lualatex -interaction=nonstopmode -halt-on-error update_guide.tex || fail "PDF の作成に失敗しました。上の表示を確認してください。"
done
open update_guide.pdf
