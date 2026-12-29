#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
npm install --prefix "$tmp" pg@8.16.3 --no-audit --no-fund --ignore-scripts
NODE_PATH="$tmp/node_modules" node scripts/test-db.cjs
