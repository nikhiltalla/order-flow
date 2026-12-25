#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${TEST_DB_URL:?Use an isolated PostgreSQL test database}"
: "${DB_PASSWORD:?Provide the test database password}"
if [ "$TEST_DB_URL" = "${DB_URL:-}" ]; then
  echo "Choose a separate test database." >&2
  exit 2
fi
"${MVN:-mvn}" -B -ntp -f backend/pom.xml verify
(cd frontend && npm ci && npm test && npm run build)
docker compose config -q
if [ "${RUN_BROWSER:-0}" = 1 ]; then
  (cd frontend && npm run e2e)
fi
