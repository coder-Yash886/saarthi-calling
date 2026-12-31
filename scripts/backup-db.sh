#!/usr/bin/env bash
set -euo pipefail

# Daily PostgreSQL schema backup for saarthi_calling
# Usage: DIRECT_URL="postgresql://..." ./scripts/backup-db.sh [output_dir]

if [ -z "${DIRECT_URL:-}" ]; then
  echo "Error: DIRECT_URL is not set." >&2
  exit 1
fi

OUT_DIR="${1:-./backups}"
mkdir -p "$OUT_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${OUT_DIR}/saarthi_calling_${STAMP}.dump"

pg_dump --format=custom --schema=saarthi_calling --file="$OUT_FILE" "$DIRECT_URL"
echo "Backup created: $OUT_FILE"
