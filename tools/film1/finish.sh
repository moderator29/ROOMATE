#!/bin/bash
S=${FILM1_WORK:-/tmp/claude-0/s/645978994928/scratchpad/l2f1}
W=/home/user/ROOMATE/.claude/worktrees/agent-a3430eb1d00d351ee
rm -f $S/finish.flag
$S/queue.sh $S/order.txt
echo CAPTURE_DONE
[ "$1" = capture ] && exit 0
cd $W
: > $S/all.txt
while read -r n id rest; do f=$(ls $S/seg-*-$id.mp4 2>/dev/null | head -1); [ -n "$f" ] && echo "file '$f'" >> $S/all.txt || echo "MISSING $id"; done < $S/sets.txt
nice -n 19 ffmpeg -v error -y -f concat -safe 0 -i $S/all.txt -c copy docs/films/film1-meet-the-roommates.mp4 && echo JOINED
nice -n 19 npx tsx tools/film1/sound.ts --video docs/films/film1-meet-the-roommates.mp4 2>&1 | tail -3
nice -n 19 ffmpeg -v error -y -i docs/films/film1-meet-the-roommates.mp4 -vf "fps=1/3,scale=320:-1,tile=8x16" -frames:v 1 $S/contact-sheet.jpg && echo SHEET
echo FINISHED
