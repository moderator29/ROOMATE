#!/bin/sh
# Session C's whole hand without a browser: 0.2 s late, trembling, pushing 45 degrees past when he drifts.
# From the repository's root:  sh docs/team/patches/hand/run.sh
#   KINDS=old,abs,new  the reading of 23 December (built in), one always true on the picture, and this tree's own HeldBasis (default)
#   LENS=still         a lens that never turns, for the proof;   TOW=no  the stick's centre stays where the thumb landed
#   LEG=bathroom,bathroom-home,kitchen,bedroom-b,study    PH=6 tremble phases for each of the five starts
#   TRACE=hand0.15/0   every frame of one run: name, metres aside, phase
# hand0, hand, hand6 tremble 0, 4 and 6 px; thumb and thumb4 do not push further. PASS is 150 frames or fewer, 0 against, under 0.5 m.
T=apps/client/src/scene/camera/zwhole.test.ts
cp docs/team/patches/hand/whole.test.ts.txt $T
npx vitest run --silent=false $T 2>&1 | grep -E 'WHOLE|phase|^[0-9]+ |rror'
rm -f $T
