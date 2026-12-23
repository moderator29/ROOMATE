#!/bin/sh
# Headless hands for the stick, run from the repository's root. Leaves its three test files in the tree: never commit them.
# HOLD changes the numbers of STICK_HOLD for one run, as in HOLD=stirred=2,hears=0.067,forgets=10
#   run.sh quick     the tremble's mean line (4 and 6 px, two trembles each) and the bathroom walk of 15
#   run.sh hands     210 walks: ST=late12, points6 or nudge; KINDS=new or old (the revert's reading); TREM=4 or 6 trembles as he steers
P=docs/team/patches/stick
C=apps/client/src
cp $P/tremble.test.ts.txt $C/input/ztremble.test.ts
cp $P/bathroom.test.ts.txt $C/scene/camera/zbathroom.test.ts
cp $P/hands210.test.ts.txt $C/scene/camera/zhands.test.ts
cd apps/client || exit 1
if [ "$1" = quick ]; then
  npx vitest run --silent=false src/input/ztremble.test.ts src/scene/camera/zbathroom.test.ts | grep -E '^MEAN|^HOME|rror'
else
  for st in ${ST:-late12 points6 nudge}; do
    FREE=1 KINDS=${KINDS:-new} ST=$st npx vitest run src/scene/camera/zhands.test.ts | grep rror
    grep arrives /tmp/hands.txt | grep -v living
  done
fi
