#!/usr/bin/env bash
# Release 构建 → dist/（见 trunk.toml）
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
exec trunk build --release
