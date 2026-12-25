#!/bin/bash
# Local macOS preview. Build output and database state stay in this project.
set -euo pipefail
cd "$(dirname "$0")"
export PATH="/Applications/Postgres.app/Contents/Versions/latest/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
export JAVA_HOME="$(/usr/libexec/java_home -v 21)"
export PATH="$JAVA_HOME/bin:$PATH"
umask 077
mkdir -p .local
state="$PWD/.local"
export PGHOST=127.0.0.1 PGPORT=55476 PGUSER=merchant
export DB_USER=merchant DB_URL=jdbc:postgresql://127.0.0.1:55476/orderflow
export PORT=8282 DEMO_ENABLED=true BIND_ADDRESS=127.0.0.1 COOKIE_SECURE=false
if pg_ctl -D "$state/db" status >/dev/null 2>&1; then
  if curl -fsS "http://127.0.0.1:$PORT/api/session" | grep -q '"csrf"'; then
    echo "OrderFlow is already running at http://127.0.0.1:$PORT"
    exit 0
  fi
fi
if [ ! -f "$state/preview.jar" ] || [ ! -f frontend/dist/index.html ] || [ "${REBUILD:-0}" = 1 ]; then
  mvn_bin="$(command -v mvn || true)"
  if [ -z "$mvn_bin" ]; then
    for bin in "$HOME"/.m2/wrapper/dists/apache-maven-3.9.*/*/*/bin/mvn; do
      if [ -x "$bin" ]; then mvn_bin="$bin"; fi
    done
  fi
  if [ -z "$mvn_bin" ]; then echo "Maven 3.9 is required."; exit 1; fi
  (cd frontend && npm ci --no-fund && npm run build)
  (cd backend && "$mvn_bin" -B -ntp -DskipTests package)
  cp backend/target/order-flow-1.0.0.jar "$state/preview.jar"
fi
if [ ! -f "$state/db/PG_VERSION" ]; then
  openssl rand -hex 32 > "$state/password"
  initdb -D "$state/db" --encoding=UTF8 --locale=C -U merchant --auth=scram-sha-256 --pwfile="$state/password"
fi
export DB_PASSWORD="$(cat "$state/password")"
if ! pg_ctl -D "$state/db" status >/dev/null 2>&1; then
  pg_ctl -D "$state/db" -l "$state/db.log" -o "-p $PGPORT -h 127.0.0.1 -k ''" start
fi
trap 'pg_ctl -D "$state/db" stop -m fast || true' EXIT
if ! PGPASSWORD="$DB_PASSWORD" psql -d postgres -tAc "select 1 from pg_database where datname='orderflow'" | grep -q 1; then
  PGPASSWORD="$DB_PASSWORD" createdb orderflow
fi
echo "Visit http://127.0.0.1:$PORT after startup. Press Control-C to stop."
java -jar "$state/preview.jar" --spring.web.resources.static-locations=file:./frontend/dist/
