#!/usr/bin/env bash
# Phase 9 — 最终验收：类型 / 单测 / 架构数学巡检 / Vite 产物
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
npm run check:types
npm run test
npm run audit:final
npm run check:vite
echo "[final-check] OK"
