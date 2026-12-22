#!/bin/bash
# The frozen page `drive-strip.ts` shoots: about 25 seconds, public files linked rather than copied.
#   DRIVE_DIST=<dir> tools/stills/drive-build.sh
#   DRIVE_DIST=<dir> pnpm --filter @roomate/client exec vite preview \
#     --config "$PWD/tools/stills/drive.vite.config.mjs" --port 22915 --strictPort
set -e
here="$(cd "$(dirname "$0")/../.." && pwd)"
export DRIVE_DIST="${DRIVE_DIST:-/tmp/roomate-drive-dist}"
export NODE_ENV=development NODE_OPTIONS=--max-old-space-size=4096
cd "$here"
pnpm --filter @roomate/client exec vite build --mode development --config "$here/tools/stills/drive.vite.config.mjs"
for from in "$here"/apps/client/public/*; do
  to="$DRIVE_DIST/$(basename "$from")"
  if [ -d "$from" ] && [ -d "$to" ]; then cp -rs "$from/." "$to/"; else ln -sfn "$from" "$to"; fi
done
echo "built $DRIVE_DIST"
