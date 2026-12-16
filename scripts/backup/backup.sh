#!/usr/bin/env bash
# Encrypted backup of the hosted database (docs/DEPLOYMENT.md, "Backups").
# Needs: supabase CLI, Docker, psql, gpg.
# Env: SUPABASE_DB_URL (session pooler connection string), BACKUP_PASSPHRASE.
# Writes <out dir>/hireforit-<date>.tar.gz.gpg containing roles.sql, schema.sql,
# data.sql and counts.txt (row counts used by the restore check).
set -euo pipefail
: "${SUPABASE_DB_URL:?SUPABASE_DB_URL is not set}"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE is not set}"

out="${1:-backup}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$out"

supabase db dump --remote="$SUPABASE_DB_URL" --role-only -f "$work/roles.sql"
supabase db dump --remote="$SUPABASE_DB_URL" -f "$work/schema.sql"
# Data of the app (public) and accounts (auth). Storage metadata is left out: images
# live in the bucket itself, and the bucket is recreated by its migration.
supabase db dump --remote="$SUPABASE_DB_URL" --data-only --use-copy -s public,auth -f "$work/data.sql"
psql "$SUPABASE_DB_URL" -At -v ON_ERROR_STOP=1 -f "$(dirname "$0")/counts.sql" > "$work/counts.txt"

file="$out/hireforit-$(date -u +%Y-%m-%dT%H%MZ).tar.gz.gpg"
tar -czf - -C "$work" roles.sql schema.sql data.sql counts.txt |
  gpg --batch --yes --pinentry-mode loopback --passphrase-fd 3 \
    --symmetric --cipher-algo AES256 -o "$file" 3<<<"$BACKUP_PASSPHRASE"
echo "Backup written: $file ($(du -h "$file" | cut -f1))"
cat "$work/counts.txt"
