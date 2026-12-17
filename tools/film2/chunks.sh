#!/bin/bash
cd "$(dirname "$0")/../.."
D=${FILM2_DIR:?set FILM2_DIR to the capture folder}
mkdir -p $D/chunk $D/seg
log(){ echo "$(date +%T) $*" >> $D/log.txt; }
assemble(){
  local shot=$1
  ls $D/chunk/$shot-*.mp4 2>/dev/null | sed "s#^#file '#; s#\$#'#" > $D/chunk/$shot.list
  if [ "$(wc -l < $D/chunk/$shot.list)" = "$(grep -c "^$shot " $D/order.txt)" ]; then
    ffmpeg -nostdin -v error -y -f concat -safe 0 -i $D/chunk/$shot.list -c copy $D/seg/$shot.mp4 && log "assembled $shot"
  fi
}


while read -r shot a b used; do
  out=$D/chunk/$shot-$(printf %05d $a).mp4
  [ -f "$out" ] && { [ -f $D/seg/$shot.mp4 ] || assemble $shot; continue; }
  n=$((b-a))
  if [ "$used" = 0 ]; then
    ffmpeg -nostdin -v error -y -f lavfi -i color=c=black:s=1280x720:r=30 -frames:v $n -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -g 30 -bf 0 -r 30 -movflags +faststart "$out"
    log "filler $shot $a"; assemble $shot; continue
  fi
  stills=$(grep "^$shot " $D/plan.txt | cut -d' ' -f2)
  for attempt in 1 2 3 4; do
    while [ "$(free -g | awk '/Mem:/{print $7}')" -lt 2 ]; do sleep 15; done
    log "start $shot $a-$b try $attempt"
    if flock /tmp/roomate-render-film4.lock timeout 600 nice -n 10 npx tsx tools/film2/render.ts --shot $shot --out "$out" --url http://localhost:27195 --cut-only --frames $a:$b --stills $stills >> $D/render-$shot.log 2>&1 < /dev/null && [ -f "$out" ]; then
      log "done $shot $a-$b"; break
    else
      log "FAIL $shot $a-$b"; rm -f "$out"; sleep 20
    fi
  done
  assemble $shot
done < $D/$1
log "ALL DONE"
