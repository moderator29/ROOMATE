#!/bin/bash
# Draws the Market Row kit on the CPU, no browser and no render lock (about 5 s a view).
# A shape check only: flat paint, no textures, sign text, shadows, road or people. Never proof of the game.
#   bash docs/team/handoff/d22-districts/preview.sh <out-dir> "<eye xyz> <look-at xyz> <fov>" day|night [...more pairs]
set -e
OUT=$(mkdir -p "$1" && cd "$1" && pwd); shift
ROOT=$(git rev-parse --show-toplevel)
KIT="$ROOT/apps/client/src/world/road/StreetFurniture.tsx"
git -C "$ROOT" diff --quiet -- "$KIT" || { echo "commit StreetFurniture.tsx first: this script edits and restores it"; exit 1; }
trap 'rm -f "$ROOT/apps/client/tmp-ras.ts"; git -C "$ROOT" checkout -q -- "$KIT"' EXIT
cp "$ROOT/docs/team/handoff/d22-districts/preview.ts.txt" "$ROOT/apps/client/tmp-ras.ts"
sed -i 's/^function partsOf(/export function partsOf(/; s/^function frameOf(/export function frameOf(/; s/^function lampParts(/export function lampParts(/' "$KIT"
cd "$ROOT/apps/client"
i=0
while [ $# -gt 0 ]; do i=$((i+1)); npx tsx tmp-ras.ts $1 "$OUT/view-$i.png" "$2"; shift 2; done
