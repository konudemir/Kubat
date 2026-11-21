#!/usr/bin/env bash
# Apply every migration to a fresh scratch database (with a stub of Supabase's
# auth schema/roles) and run the SQL tests in supabase/tests/*.test.sql.
# Each test raises an exception on failure, so this exits non-zero.
#
#   PGHOST=localhost PGPORT=5432 PGUSER=postgres bash supabase/tests/run.sh
#
# Never point this at the real project: it DROPS and recreates $TEST_DB.
set -euo pipefail
cd "$(dirname "$0")/../.."
TEST_DB="${TEST_DB:-kubat_test}"
PSQL=(psql -v ON_ERROR_STOP=1 -q -X)

"${PSQL[@]}" -d postgres -c "drop database if exists $TEST_DB" >/dev/null
# Roles are cluster-wide: recreate them for a clean run.
"${PSQL[@]}" -d postgres -c "drop role if exists anon; drop role if exists authenticated; drop role if exists service_role;" >/dev/null 2>&1 || true
"${PSQL[@]}" -d postgres -c "create database $TEST_DB" >/dev/null
"${PSQL[@]}" -d "$TEST_DB" -f supabase/tests/stub_supabase.sql >/dev/null

for f in supabase/migrations/*.sql; do
  echo "migrate  $(basename "$f")"
  "${PSQL[@]}" -d "$TEST_DB" -f "$f" >/dev/null
done

for f in supabase/tests/*.test.sql; do
  echo "test     $(basename "$f")"
  "${PSQL[@]}" -d "$TEST_DB" -f "$f"
done
echo "SQL tests passed"
