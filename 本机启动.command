#!/bin/bash
# 与本机试玩尽量使用同一网址。未安装 Node.js 时直接打开独立版。
set -e
cd "$(dirname "$0")"
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if command -v node >/dev/null 2>&1 && [ -f dist/index.html ] && [ -f tools/play.mjs ]; then
  exec node tools/play.mjs --open
fi
if [ -f 孤魂岛.html ]; then
  echo '打开双击离线版。与本机网址的进度相互独立，可从「本机存档」迁移。'
  exec /usr/bin/open "$PWD/孤魂岛.html"
fi
echo '请完整解压运行包，或在源码工程中执行 npm ci 和 npm run release。'
exit 1
