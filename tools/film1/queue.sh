#!/bin/bash
# Film 1 capture, safe to stop and start again at any moment.
#
#   FILM1_WORK=<folder> FILM1_URL=http://127.0.0.1:<port> tools/film1/queue.sh <list>
#
# The list is lines of "n id kind from to" as in sets.txt, and is read again
# before every chunk, so it can be changed while this runs. Each chunk is one
# turn on the shared render lock: at most CHUNK frames or BUDGET seconds,
# whichever comes first. A turn that ran out of time leaves a short chunk and
# the next one starts where it stopped, so a chunk's name is its first frame
# and its length is what is in it. When a set is whole its chunks are joined.
#
# Serve a frozen build (tools/film/freeze.sh, serve.ts), never the dev
# server: a set must be one version of the game from end to end. The build a
# set began on is written down, and a set found half done on another build
# stops the queue rather than being mixed.
W=$(cd "$(dirname "$0")/../.." && pwd)
S=${FILM1_WORK:?the work folder}
URL=${FILM1_URL:?the frozen build address}
LIST=${1:?the list of sets}
LOCK=/tmp/roomate-render.lock
CHUNK=${CHUNK:-100}
BUDGET=${BUDGET:-420}
FREE_MB=2560
cd "$W" || exit 1
say() { echo "$(date -u +%H:%M:%S) $*"; }
frames_in() { ffprobe -v error -count_packets -select_streams v:0 -show_entries stream=nb_read_packets -of csv=p=0 "$1" < /dev/null | tr -dc 0-9; }

# Prints "n id kind from to at" for the next chunk, or nothing when all is done.
next_chunk() {
  local n id kind from to at part got
  while read -r n id kind from to; do
    [ -z "$n" ] && continue
    [ -s "$S/seg-$n-$id.mp4" ] && continue
    at=0
    : > "$S/list-$n.txt"
    while [ $at -lt $((to-from)) ]; do
      part=$S/part-$n-$id-$(printf %05d $at).mp4
      [ -s "$part" ] || break
      got=$(frames_in "$part")
      [ "${got:-0}" -gt 0 ] || { rm -f "$part"; break; }
      echo "file '$part'" >> "$S/list-$n.txt"
      at=$((at+got))
    done
    if [ $at -ge $((to-from)) ]; then
      nice -n 19 ffmpeg -nostdin -v error -y -f concat -safe 0 -i "$S/list-$n.txt" -c copy "$S/seg-$n-$id.mp4" < /dev/null
      say "== $n $id whole: $(frames_in "$S/seg-$n-$id.mp4") of $((to-from)) frames" >&2
      continue
    fi
    echo "$n $id $kind $from $to $at"
    return
  done < "$LIST"
}

fails=0
while true; do
  read -r n id kind from to at < <(next_chunk)
  [ -z "$n" ] && break
  if [ "$(df -m --output=avail "$S" | tail -1)" -lt $FREE_MB ]; then say "STOPPED: disk under $FREE_MB MB"; exit 2; fi
  while [ "$(free -m | awk '/Mem:/{print $7}')" -lt 3000 ]; do sleep 10; done
  build=$(curl -s "$URL/REVISION" | md5sum | cut -c1-12)
  if [ "$at" = 0 ]; then echo "$build" > "$S/build-$n.txt"
  elif [ "$(cat "$S/build-$n.txt" 2>/dev/null)" != "$build" ]; then say "STOPPED: $n $id began on another build"; exit 3; fi
  end=$((at+CHUNK)); [ $end -gt $((to-from)) ] && end=$((to-from))
  part=$S/part-$n-$id-$(printf %05d "$at").mp4
  if [ "$kind" = take ]; then
    where=(--page "film1takes.html?take=$id" --from "$at" --to "$end")
    case $id in street|roof) where+=(--query weather=sleet);; esac
  else
    where=(--from $((from+at)) --to $((from+end)))
  fi
  say "-- $n $id [$at,$end)"
  rm -f "$S/turn.mp4"
  flock $LOCK timeout -k 10 $((BUDGET+120)) nice -n 15 npx tsx tools/film1/render.ts --url "$URL" "${where[@]}" \
    --size 1280x720 --budget "$BUDGET" --out "$S/turn.mp4" < /dev/null 2>&1 | grep -v "GL Driver\|THREE.Clock" | tail -8
  if [ -s "$S/turn.mp4" ]; then
    lum=$(ffmpeg -nostdin -v error -i "$S/turn.mp4" -vf "select='not(mod(n,20))',signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -f null - 2>&1 | grep -o 'YAVG=[0-9.]*' | cut -d= -f2 | sort -n | tail -1)
    if [ "${lum%.*}" -ge 4 ] 2>/dev/null; then mv "$S/turn.mp4" "$part"; fails=0; say "   $(frames_in "$part") frames"; sleep 2; continue; fi
    say "   blank picture (brightest $lum)"
  fi
  fails=$((fails+1)); say "   failed ($fails)"
  [ $fails -ge 6 ] && { say "STOPPED: six failures in a row"; exit 4; }
  sleep 20
done
say "== all done"
