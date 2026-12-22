#!/bin/bash
[ $2 -gt 200 ] && export CLOCK=--clock
S=$STILLS_DIR; : > $S/$1.log
flock -w 7000 /tmp/roomate-render.lock $S/hold.sh $1 $2 ${3:-640x360} $(( $2 > 172 ? $2 + 5 : 172 )) >> $S/$1.log 2>&1
