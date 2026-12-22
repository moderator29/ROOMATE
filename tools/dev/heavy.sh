#!/usr/bin/env bash
# Runs a heavy command (typecheck, lint, test, e2e, build) in one of a few
# shared slots, so many lanes on one machine do not run out of memory at once.
# First come, first served: whoever waits longest gets the next free slot.
# Usage: tools/dev/heavy.sh pnpm typecheck
set -u
slots="${ROOMATE_HEAVY_SLOTS:-2}"
dir="${TMPDIR:-/tmp}/roomate-heavy"
mkdir -p "$dir"
# Only the head of the line looks for a slot; the rest sleep on this lock.
exec 8>"$dir/line.lock"
flock 8
while true; do
  for i in $(seq 1 "$slots"); do
    exec 9>"$dir/slot-$i.lock"
    if flock -n 9; then
      exec 8>&-
      "$@"
      code=$?
      flock -u 9
      exit "$code"
    fi
  done
  sleep 1 8>&- 9>&-
done
