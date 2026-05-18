#!/usr/bin/env bash
# 输出到 frontend/pkg-wasm（勿放 public：Vite 禁止对 public 内文件做动态 import）
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# wasm-pack 内部会调用 cargo；从 Finder/GUI/npm 启动时常缺少 ~/.cargo/bin
export PATH="${HOME}/.cargo/bin:${PATH}"

MODE="${1:-release}"
OUT="frontend/pkg-wasm"

resolve_wasm_pack() {
  if command -v wasm-pack >/dev/null 2>&1; then
    command -v wasm-pack
    return 0
  fi
  local c="${HOME}/.cargo/bin/wasm-pack"
  if [[ -x "$c" ]]; then
    echo "$c"
    return 0
  fi
  return 1
}

WP="$(resolve_wasm_pack)" || {
  echo "[wasm] 未找到 wasm-pack。"
  echo ""
  echo "请先安装（任选其一）："
  echo "  curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh"
  echo "  cargo install wasm-pack"
  echo "  brew install wasm-pack"
  echo ""
  echo "若已安装但仍报错，请将 Cargo 目录加入 PATH，例如："
  echo "  export PATH=\"\$HOME/.cargo/bin:\$PATH\""
  exit 1
}

if ! command -v cargo >/dev/null 2>&1; then
  echo "[wasm] 未找到 cargo。wasm-pack 必须通过 Cargo 编译 Rust → WASM。"
  echo ""
  echo "请先安装 Rust（rustup）："
  echo "  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh"
  echo ""
  echo "安装后执行（或新开终端）："
  echo "  source \"\$HOME/.cargo/env\""
  echo "  rustup target add wasm32-unknown-unknown"
  exit 1
fi

if command -v rustup >/dev/null 2>&1; then
  rustup target add wasm32-unknown-unknown >/dev/null 2>&1 || true
fi

mkdir -p "${ROOT}/${OUT}"

if [[ "$MODE" == "debug" ]]; then
  exec "$WP" build . --target web --out-dir "$OUT" --dev
else
  exec "$WP" build . --target web --out-dir "$OUT" --release
fi
