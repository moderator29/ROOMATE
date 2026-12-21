#!/bin/bash
# Freezes the film pages into a folder the renderer can be served from, so a
# merge or an edit cannot change the game half way through a set.
# Usage: tools/film/freeze.sh <folder>
# Then:  npx tsx tools/film/serve.ts <folder> <port>
set -e
cd "$(dirname "$0")/../.."
out=$(realpath -m "${1:?a folder to build into}")
(cd apps/client && ../../tools/dev/heavy.sh npx vite build --config vite.film.config.ts --outDir "$out")
# Hard links: the public files take no extra disk.
cp -aln apps/client/public/. "$out"/
git rev-parse HEAD > "$out/REVISION"
git status --porcelain >> "$out/REVISION"
echo "frozen $(head -1 "$out/REVISION") in $out"
