#!/usr/bin/env bash
# Preflight for this branch: type-check + physics self-check. Run before pushing film changes.
set -euo pipefail
cd "$(dirname "$0")/.."
node node_modules/typescript/bin/tsc --noEmit
node tools/run-ts.mjs tools/check_ballistic.ts
echo "check.sh OK"
