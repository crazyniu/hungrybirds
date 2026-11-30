#!/bin/bash
# 上架图：每张都由 Codex 整张画出来，文字也画在图里（全部用 AI 直接生成，不要自己拼）。
# 需求在 store/briefs/<套>/*.txt（每个画面 × 语言一份，tools/store/briefs.py 写的），开头的「# ref: 路径」是附给 Codex 的参照图（这几行不发）。
# 出到 art/raw/store/<套>/（不进仓库），再用 tools/store/export.py 缩放成商店尺寸放进 store/images/。
# 用法：./store/gen.sh [名字…]               正式那套（posters）
#       KIND=backup ./store/gen.sh [名字…]    备用那套
# 已出过的跳过；要重画某张就删掉 art/raw/store/<套>/<名字>.png 再跑。别的语言照英文成品重画，所以先出 *_en，看过没问题再出别的。
cd "$(dirname "$0")/.."
KIND=${KIND:-posters}
OUT=art/raw/store/$KIND
BRIEFS=store/briefs/$KIND
JOBS=${JOBS:-5}
mkdir -p "$OUT/work"
run() {
  k="$1"
  [ -s "$OUT/$k.png" ] && { echo "skip $k"; return; }
  refs=()
  while read -r r; do
    [ -n "$r" ] || continue
    [ -s "$r" ] || { echo "缺参照 $r（$k）"; return; }
    refs+=("--image=$PWD/$r")
  done < <(sed -nE 's/^# ref: *//p' "$BRIEFS/$k.txt")
  for try in 1 2 3; do
    # -C：在自己的空文件夹里跑，Codex 随手存的东西不会落进仓库
    codex exec -C "$OUT/work" --skip-git-repo-check --sandbox workspace-write "${refs[@]}" -- "$(grep -v '^# ref:' "$BRIEFS/$k.txt")" < /dev/null > "$OUT/$k.log" 2>&1
    # 路径里不会有空格、括号、反引号、方括号（Codex 有时把路径写成 Markdown 链接）
    p=$(grep -o "/[^][ ()\`]*/generated_images/[^][ ()\`]*\.png" "$OUT/$k.log" | tail -1)
    [ -n "$p" ] && [ ! -f "$p" ] && p=""
    # 日志里没写图的路径：按会话号找这次出的图，取最后一张
    if [ -z "$p" ]; then
      sid=$(grep -o "session id: [0-9a-f-]*" "$OUT/$k.log" | head -1 | cut -d' ' -f3)
      [ -n "$sid" ] && p=$(ls -t "$HOME/.codex/generated_images/$sid/"*.png 2>/dev/null | head -1)
    fi
    [ -n "$p" ] || continue
    # 比例不对（竖图要 9:16、置顶大图要 2:1，画成别的比例导出时会裁掉字）：重画，最多三次
    if python3 -c "
import sys; from PIL import Image
w, h = Image.open('$p').size
sys.exit(0 if ('$k'.startswith('feature') and 1.8 < w / h < 2.3) or (not '$k'.startswith('feature') and 0.52 < w / h < 0.6) else 1)"; then
      cp "$p" "$OUT/$k.png"
      break
    fi
  done
  echo "done $k $([ -s "$OUT/$k.png" ] && echo ok || echo FAIL)"
}
export -f run
export OUT BRIEFS
if [ $# -gt 0 ]; then names="$*"; else names=$(ls "$BRIEFS"/*.txt | xargs -n1 basename | sed 's/\.txt$//'); fi
echo $names | tr ' ' '\n' | xargs -P "$JOBS" -I{} bash -c 'run {}'
