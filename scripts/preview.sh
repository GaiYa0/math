#!/usr/bin/env bash
# 预览已构建的 dist/（需先 npm run build）。
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
if [[ ! -f dist/index.html ]]; then
  echo "dist/index.html 不存在，请先运行: npm run build"
  exit 1
fi
echo "静态预览 http://127.0.0.1:${PORT:-4173}  →  Ctrl+C 退出"
exec python3 -m http.server "${PORT:-4173}" --directory dist
