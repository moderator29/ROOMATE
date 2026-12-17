#!/bin/bash
# Film 1 recapture: each set in chunks of at most CHUNK frames, each chunk one
# browser run under the shared render lock, then the chunks joined per set.
W=/home/user/ROOMATE/.claude/worktrees/agent-a3430eb1d00d351ee
S=${FILM1_WORK:-/tmp/claude-0/s/645978994928/scratchpad/l2f1}
LOCK=/tmp/roomate-render.lock
CHUNK=100
cd $W
wait_mem() { q=0; while [ $q -lt 2 ]; do if [ "$(free -g | awk '/Mem:/{print $7}')" -lt 3 ]; then q=0; else q=$((q+1)); fi; sleep 10; done; }
while read -r n id kind from to; do
  out=$S/seg-$n-$id.mp4
  [ -s "$out" ] && continue
  len=$((to-from)); parts=()
  for ((a=0; a<len; a+=CHUNK)); do
    b=$((a+CHUNK)); [ $b -gt $len ] && b=$len
    part=$S/part-$n-$id-$(printf %05d $a).mp4; parts+=("$part")
    for try in 1 2 3 4 5 6; do
      [ -s "$part" ] && break
      wait_mem
      echo "== $n $id [$a,$b) try $try $(date -u +%H:%M:%S)"
      if [ "$kind" = take ]; then
        q=""; case $id in street|roof) q="--query weather=sleet";; esac
        flock $LOCK nice -n 10 npx tsx tools/film1/render.ts --url http://127.0.0.1:27143 --page "film1takes.html?take=$id" $q --size 1280x720 --from $a --to $b --out $part < /dev/null 2>&1 | grep -v "GL Driver\|THREE.Clock" | tail -3
      else
        flock $LOCK nice -n 10 npx tsx tools/film1/render.ts --url http://127.0.0.1:27143 --size 1280x720 --from $((from+a)) --to $((from+b)) --out $part < /dev/null 2>&1 | grep -v "GL Driver\|THREE.Clock" | tail -3
      fi
      if [ -s "$part" ]; then
        got=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$part" < /dev/null)
        lum=$(ffmpeg -nostdin -v error -i "$part" -vf "select='not(mod(n,20))',signalstats,metadata=print:key=lavfi.signalstats.YAVG" -f null - 2>&1 | grep -o 'YAVG=[0-9.]*' | cut -d= -f2 | sort -n | tail -1)
        if [ "$got" != "$((b-a))" ] || [ "${lum%.*}" -lt 4 ] 2>/dev/null; then echo "== bad chunk frames=$got maxY=$lum"; mv "$part" "$part.bad"; fi
      fi
      [ -s "$part" ] || { echo "== failed, waiting"; sleep 30; }
    done
  done
  printf "file '%s'\n" "${parts[@]}" > $S/list-$n.txt
  nice -n 19 ffmpeg -v error -y -f concat -safe 0 -i $S/list-$n.txt -c copy $out < /dev/null && echo "== $n $id joined $(date -u +%H:%M:%S)"
done < ${1:-$S/sets.txt}
echo "== all done $(date -u +%H:%M:%S)"
