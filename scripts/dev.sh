#!/usr/bin/env bash
# Trunk 开发服务器（热重载 HTML / Rust / 静态资产）。
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
exec trunk serve
