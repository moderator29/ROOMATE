#!/usr/bin/env bash
# Two game server processes on this machine, sharing presence and the
# matchmaking driver through a throwaway Redis and one directory of purses,
# with one group of bots per server. Prints each bot group's result. Short on
# purpose: the machine is shared. Run it through tools/dev/heavy.sh.
#
#   tools/dev/heavy.sh tools/load/run-two.sh [seconds] [flats per bot group] [places per bot group]
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
seconds="${1:-12}"
flats="${2:-60}"
places="${3:-0}"
area="${LOAD_AREA:-mainland/riverside/market-row}"
redis_port=2617
ports="2610 2611"
work="$(mktemp -d)"
pids=""
trap 'kill $pids 2>/dev/null || true; rm -rf "$work"' EXIT

redis-server --port "$redis_port" --save "" --appendonly no --dir "$work" >/dev/null 2>&1 &
pids="$pids $!"
sleep 1

cd "$root/apps/server"
for port in $ports; do
  PORT="$port" REDIS_URL="redis://localhost:$redis_port" PUBLIC_ADDRESS="localhost:$port" \
    PURSE_DIR="$work/purses" ROOM_CREATES_PER_MINUTE=100000 \
    node --import tsx src/index.ts >"$work/server-$port.log" 2>&1 &
  pids="$pids $!"
done
for port in $ports; do
  for _ in $(seq 1 60); do
    if curl -fs "http://localhost:$port/health" >/dev/null 2>&1; then break; fi
    sleep 0.5
  done
done

cd "$root"
bots=""
for port in $ports; do
  node --import tsx tools/load/bots.ts --url "http://localhost:$port" \
    --flats "$flats" --per 4 --places "$places" --area "$area" --seconds "$seconds" \
    >"$work/bots-$port.json" 2>"$work/bots-$port.err" &
  bots="$bots $!"
done
wait $bots || true
for port in $ports; do
  echo "== bots asked of $port: flats $flats, places $places, $seconds s"
  cat "$work/bots-$port.json"
  head -c 600 "$work/bots-$port.err"
  echo "-- server $port log tail"
  grep -v "^\s*$" "$work/server-$port.log" | grep -iv "colyseus\|sponsor\|github\|cloud\|___\|\\\\" | tail -4
done
