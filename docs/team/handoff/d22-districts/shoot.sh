#!/bin/bash
# shoot.sh <out-dir> <sizes> '<shots>' ['<shots>' ...]
# Each quoted group is one hold of the render lock, under three minutes, retried up to three times.
# Start `pnpm --dir apps/client exec vite --port 5271 --strictPort --host 127.0.0.1` first.
cd "$(git rev-parse --show-toplevel)" || exit 1
LOCK=${ROOMATE_RENDER_LOCK:-/tmp/roomate-render.lock}
O=$1; S=$2; shift 2
mkdir -p "$O"
for g in "$@"; do for a in 1 2 3; do
  curl -s -o /dev/null http://127.0.0.1:5271/
  flock -w 7000 "$LOCK" timeout -k 5 175 npx tsx tools/world/shoot-street.ts --base-url http://127.0.0.1:5271 --out "$O" --shots "$g" --sizes "$S" > "$O/shoot.log" 2>&1; c=$?
  grep -E "jpg|crash|Error|closed| s: " "$O/shoot.log"; echo "$g exit $c $(date +%T)"
  [ $c = 0 ] && break
done; done
