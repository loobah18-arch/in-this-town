#!/usr/bin/env bash
# One-command driver for the whole GitHub pipeline (local terminal or cron).
# Builds the PUSHED tip of the branch in GitHub Actions: Kokoro voice -> word
# timings -> check stills -> 16-shard render -> loudness stitch -> measure gate.
#
# Usage:
#   tools/make_film.sh [--branch feature/giant-reel-loop] [--mode full|stills] [--out DIR]
#   GITHUB_REPO=owner/repo tools/make_film.sh
# Requires: gh (authenticated), python3, ffmpeg/ffprobe for the local re-check.
set -euo pipefail

BRANCH="feature/giant-reel-loop"
MODE="full"
REPO="${GITHUB_REPO:-loobah18-arch/in-this-town}"
OUT="out/automation/$(date +%Y%m%d-%H%M%S)"

while [ $# -gt 0 ]; do
  case "$1" in
    --branch) BRANCH="$2"; shift 2 ;;
    --mode) MODE="$2"; shift 2 ;;
    --out) OUT="$2"; shift 2 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done
[ "$MODE" = full ] || [ "$MODE" = stills ] || { echo "mode must be full|stills" >&2; exit 2; }
command -v gh >/dev/null || { echo "gh CLI is required and must be authenticated" >&2; exit 1; }

echo "== dispatch render.yml mode=$MODE ref=$BRANCH repo=$REPO (builds the pushed tip)"
gh workflow run render.yml -R "$REPO" --ref "$BRANCH" -f mode="$MODE"

RUN_ID=""
for _ in 1 2 3 4 5 6; do
  sleep 5
  RUN_ID=$(gh run list -R "$REPO" --branch "$BRANCH" --workflow render.yml --limit 1 --json databaseId --jq '.[0].databaseId' 2>/dev/null || true)
  [ -n "$RUN_ID" ] && break
done
[ -n "$RUN_ID" ] || { echo "could not find the dispatched run" >&2; exit 1; }
echo "== run $RUN_ID: https://github.com/$REPO/actions/runs/$RUN_ID"

gh run watch "$RUN_ID" -R "$REPO" --exit-status --interval 30

mkdir -p "$OUT"
if [ "$MODE" = full ]; then
  gh run download "$RUN_ID" -R "$REPO" -n police-story-cartoon -D "$OUT"
  echo "== local re-check of the downloaded film"
  python3 tools/measure_video.py "$OUT/final.mp4" --assert-targets
  echo "DONE film -> $OUT/final.mp4"
else
  gh run download "$RUN_ID" -R "$REPO" -n check-stills -D "$OUT"
  echo "DONE stills -> $OUT"
fi
