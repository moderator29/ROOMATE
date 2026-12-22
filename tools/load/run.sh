#!/usr/bin/env bash
# For each scenario: start one fresh game server on a load-test port, run the
# bots against it, print the result, stop the server. A fresh server each
# time, because an emptied flat stays open for five minutes and would be
# counted against the next scenario. Short on purpose: the machine is shared.
# Run it through tools/dev/heavy.sh.
#
#   tools/dev/heavy.sh tools/load/run.sh [port] [seconds] "flats:places ..."
#
# LOAD_PER sets the players in each flat (4 unless said). Server switches are
# taken from the environment: ROOM_SERVER_FLATMATES=1 tools/load/run.sh ...
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
port="${1:-2610}"
seconds="${2:-15}"
scenarios="${3:-25:0 100:0 200:0 0:10}"
area="${LOAD_AREA:-mainland/riverside/market-row}"
server=""
trap '[ -n "$server" ] && kill "$server" 2>/dev/null || true' EXIT

for scenario in $scenarios; do
  flats="${scenario%%:*}"
  places="${scenario##*:}"
  cd "$root/apps/server"
  PORT="$port" ROOM_CREATES_PER_MINUTE=100000 node --import tsx src/index.ts \
    >/tmp/roomate-load-server.log 2>&1 &
  server=$!
  for _ in $(seq 1 60); do
    if curl -fs "http://localhost:$port/health" >/dev/null 2>&1; then break; fi
    sleep 0.5
  done
  cd "$root"
  echo "== flats $flats, places $places, $seconds s"
  node --import tsx tools/load/bots.ts --url "http://localhost:$port" \
    --flats "$flats" --per "${LOAD_PER:-4}" --places "$places" --area "$area" --seconds "$seconds" || true
  kill "$server" 2>/dev/null || true
  wait "$server" 2>/dev/null || true
  server=""
  sleep 1
done
