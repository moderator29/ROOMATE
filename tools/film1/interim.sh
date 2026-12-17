#!/bin/bash
# Interim Film 1: every captured set in story order, each with its own slice of the full mix.
S=${FILM1_WORK:-/tmp/claude-0/s/645978994928/scratchpad/l2f1}
OUT=${1:-/home/user/ROOMATE/.claude/worktrees/agent-a3430eb1d00d351ee/docs/films/film1-meet-the-roommates-interim.mp4}
mkdir -p $S/cut; rm -f $S/cut/*.mp4; : > $S/cut/list.txt
while read -r n id kind from to; do
  v=$S/seg-$n-$id.mp4; [ -s $v ] || continue
  ss=$(awk "BEGIN{printf \"%.4f\", $from/30}"); d=$(awk "BEGIN{printf \"%.4f\", ($to-$from)/30}")
  nice -n 19 ffmpeg -nostdin -v error -y -i $v -ss $ss -t $d -i $S/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -af "afade=t=in:d=0.04,afade=t=out:st=$(awk "BEGIN{print $d-0.04}"):d=0.04" $S/cut/$n.mp4 && echo "file '$S/cut/$n.mp4'" >> $S/cut/list.txt
done < $S/sets.txt
nice -n 19 ffmpeg -nostdin -v error -y -f concat -safe 0 -i $S/cut/list.txt -c copy -movflags +faststart $OUT
nice -n 19 ffmpeg -nostdin -v error -y -i $OUT -vf "fps=1/3,scale=320:-1,tile=8x16" -frames:v 1 $S/contact-sheet-interim.jpg
echo "$(wc -l < $S/cut/list.txt) sets, $(ffprobe -v error -show_entries format=duration -of csv=p=0 $OUT) s"
