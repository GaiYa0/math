#!/usr/bin/env bash
# 环境初始化：Rust WASM target、Trunk、wasm-pack、npm 依赖。
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "==> rustup wasm32-unknown-unknown"
rustup target add wasm32-unknown-unknown

if ! command -v trunk >/dev/null 2>&1; then
  echo "==> cargo install trunk"
  cargo install trunk --locked
fi

if ! command -v wasm-pack >/dev/null 2>&1; then
  echo "==> cargo install wasm-pack"
  cargo install wasm-pack --locked
fi

echo "==> npm install"
npm install

echo "==> cargo fetch"
cargo fetch

chmod +x scripts/*.sh 2>/dev/null || true

echo "完成。启动开发：npm run dev 或 ./scripts/dev.sh"
