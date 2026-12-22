#!/usr/bin/env bash
# Apply every migration to a fresh database on a plain Postgres, then run the
# SQL tests against it. Postgres stands in for Supabase through
# supabase-stub.sql, which carries the roles and auth functions the
# migrations and policies use.
#
#   PGHOST=... PGPORT=... PGUSER=postgres tools/db/test.sh
#
# CI runs this against a postgres service container (.github/workflows/ci.yml).
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
db="roomate_test_$$"

psql -v ON_ERROR_STOP=1 -q -d postgres -c "create database $db" >/dev/null
trap 'psql -q -d postgres -c "drop database if exists $db" >/dev/null' EXIT

psql -v ON_ERROR_STOP=1 -q -d "$db" -f "$here/supabase-stub.sql" >/dev/null
for migration in "$root"/supabase/migrations/*.sql; do
  psql -v ON_ERROR_STOP=1 -q -d "$db" -f "$migration" >/dev/null 2>&1 \
    || { echo "migration failed: $migration"; psql -v ON_ERROR_STOP=1 -q -d "$db" -f "$migration"; exit 1; }
done

status=0
for test in "$here"/*.test.sql; do
  echo "== $(basename "$test")"
  psql -v ON_ERROR_STOP=1 -q -o /dev/null -d "$db" -f "$test" 2>&1 | sed 's/^psql:[^ ]* NOTICE:  /  /' || status=1
done

# The game server's Postgres purse store, run against this same database as
# the least-privilege role the server will use. Only where the JavaScript
# toolchain is installed (CI sets PURSE_STORE_TEST=1).
if [ "${PURSE_STORE_TEST:-}" = "1" ]; then
  echo "== purse and home stores (apps/server/src/purse and home, postgresStore.test.ts)"
  psql -v ON_ERROR_STOP=1 -q -d "$db" -c \
    "do \$\$ begin if not exists (select 1 from pg_roles where rolname = 'purse_ci') then create role purse_ci login password 'purse_ci' in role roomate_game; end if; end \$\$;" >/dev/null
  PURSE_TEST_DATABASE_URL="postgres://purse_ci:purse_ci@${PGHOST:-localhost}:${PGPORT:-5432}/$db" \
    pnpm exec vitest run apps/server/src/purse/postgresStore.test.ts \
      apps/server/src/home/postgresStore.test.ts || status=1
fi
exit "$status"
