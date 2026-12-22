#!/bin/bash
# hold.sh <plan> <live secs> <WxH> <limit secs> : runs inside the lock with its own server, both ended with it
S=$STILLS_DIR; W=$STILLS_TREE
free -m | awk '/Mem/{print "avail",$7}'
for i in $(seq 20); do a=$(free -m | awk '/Mem/{print $7}'); [ $a -gt 5000 ] && break; sleep 2; done
if [ $a -le 5000 ]; then echo "short of memory: $a"; exit 75; fi
cd $W/apps/client; NODE_OPTIONS=--max-old-space-size=2048 timeout -k 5 $(( $4 + 5 )) npx vite --port 5207 --strictPort > $S/vite.log 2>&1 &
v=$!
for i in $(seq 60); do curl -s -o /dev/null -m 2 http://127.0.0.1:5207/ && break; sleep .5; done
cd $W; timeout -k 5 $4 npx tsx tools/stills/shoot.ts $S/$1.json --live $2 ${CLOCK:-} --size $3 --out $S/raw
echo "exit $?"; kill $v; wait $v 2>/dev/null
