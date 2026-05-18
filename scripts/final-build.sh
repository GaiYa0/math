#!/usr/bin/env bash
# Phase 9 — 发布构建：Rust WASM（可选）+ Vite 生产包
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
npm run wasm || echo "[final-build] WASM 跳过（wasm-pack 不可用或构建失败；可将 ~/.cargo/bin 加入 PATH 后重试）"
npm run check:rust || true
npm run vite:build
echo "[final-build] OK → frontend/dist"
