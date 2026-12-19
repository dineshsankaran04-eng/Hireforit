#!/usr/bin/env bash
# Proves a backup can be restored: decrypts it, restores it into a fresh, empty
# local Supabase database and compares row counts with the ones taken at backup time.
# Needs: supabase CLI, Docker, psql, gpg. Env: BACKUP_PASSPHRASE.
# Usage: restore-check.sh <backup file>. Stops any local Supabase stack it starts.
set -euo pipefail
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE is not set}"
backup="$(realpath "${1:?Usage: restore-check.sh <backup file>}")"
here="$(cd "$(dirname "$0")" && pwd)"

work="$(mktemp -d)"
cleanup() {
  (cd "$work/project" 2>/dev/null && supabase stop --no-backup >/dev/null 2>&1) || true
  rm -rf "$work"
}
trap cleanup EXIT

mkdir -p "$work/files" "$work/project"
gpg --batch --pinentry-mode loopback --passphrase-fd 3 --decrypt "$backup" 3<<<"$BACKUP_PASSPHRASE" |
  tar -xzf - -C "$work/files"

# A fresh, empty Supabase project: same Postgres and auth schemas as hosted, no app tables.
cd "$work/project"
supabase init --yes >/dev/null 2>&1 || supabase init >/dev/null
supabase start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor,realtime,postgres-meta,mailpit >/dev/null
db="postgresql://postgres:postgres@127.0.0.1:54322/postgres"

psql "$db" --single-transaction -v ON_ERROR_STOP=1 -q \
  -f "$work/files/roles.sql" \
  -f "$work/files/schema.sql" \
  -c "set session_replication_role = replica" \
  -f "$work/files/data.sql" >/dev/null

psql "$db" -At -v ON_ERROR_STOP=1 -f "$here/counts.sql" > "$work/restored.txt"
if diff -u "$work/files/counts.txt" "$work/restored.txt"; then
  echo "Restore check passed: every table has the same number of rows as at backup time."
  cat "$work/restored.txt"
else
  echo "Restore check FAILED: row counts differ (above)." >&2
  exit 1
fi
