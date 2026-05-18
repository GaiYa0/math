#!/usr/bin/env bash
# Phase 9 — 导出课程提交目录 + 构建产物（不含 node_modules）
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
STAMP=$(date +%Y%m%d-%H%M)
OUT="${ROOT}/export/选题1-成员名单-曲率的本质-${STAMP}"
mkdir -p "$OUT/course-docs" "$OUT/source-mirror"
if [[ -d "${ROOT}/course-submission/选题1-成员名单-曲率的本质" ]]; then
  cp -R "${ROOT}/course-submission/选题1-成员名单-曲率的本质/." "$OUT/course-docs/"
fi
if [[ -d "${ROOT}/frontend/dist" ]]; then
  cp -R "${ROOT}/frontend/dist" "$OUT/frontend-dist"
else
  echo "[export-release] 警告：无 frontend/dist，请先 npm run final-build"
fi
mkdir -p "$OUT/source-mirror"
cp -R "${ROOT}/frontend" "$OUT/source-mirror/"
cp -R "${ROOT}/tests" "$OUT/source-mirror/"
cp -R "${ROOT}/scripts" "$OUT/source-mirror/"
[[ -d "${ROOT}/src" ]] && cp -R "${ROOT}/src" "$OUT/source-mirror/"
cp "${ROOT}/package.json" "${ROOT}/tsconfig.json" "${ROOT}/vitest.config.ts" "$OUT/source-mirror/" 2>/dev/null || true
[[ -f "${ROOT}/Cargo.toml" ]] && cp "${ROOT}/Cargo.toml" "$OUT/source-mirror/"
echo "[export-release] → $OUT"
