#!/bin/sh
# 6-hour unattended shift: a pass every 15 minutes (defaults in src/shift.mjs).
# Usage: NIGHT_MODEL=ollama:qwen2.5:3b ./overnight.sh /path/to/repo
set -eu
cd "$(dirname "$0")"
exec node src/shift.mjs overnight "${1:-./sample-service}"
