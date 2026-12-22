#!/bin/bash
# try.sh <plan> <secs> [WxH] : queues a hold; short of memory gives the lock back and queues again, five times
S=$STILLS_DIR
for n in 1 2 3 4 5; do $S/live.sh $1 $2 $3; [ $? -eq 75 ] || break; sleep 60; done
