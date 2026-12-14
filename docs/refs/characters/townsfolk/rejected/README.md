# Rejected: the dog, 10 December 2026

`dog-full.glb` and `dog-far.glb` are what 51 Meshy credits bought on
10 December, kept here as evidence rather than deleted, and kept **out of
`apps/client/public/`** so a megabyte of unused binary is not shipped on
every deploy.

They are unusable. `../dog.png`, the crop the founder's townsfolk sheet
gave us, draws a dog **standing on four legs**, and
`tools/meshy/make-characters.ts` rigs every character as a biped on the
Mixamo skeleton, because every clip in the library is authored for that
rig. The generator folded a quadruped upright: the result is a shapeless
brown mass with no muzzle, no ears and no silhouette. It failed the model
contract's shoulder check at 8.6° against a 5° tolerance while the four
townsfolk from the same run came out within 0.7°, and it was the largest
thing on the street in `docs/screens/street/day-market-stalls-844x390.jpg`
on the morning of 11 December.

The dog is **held back, not cancelled.** The founder asked for dogs by name
and `docs/world/places.json` gives five of its regulars to them — a
bartender, a trainer, an attendant, a grounds worker and a server, all jobs
done standing up. One image unblocks it: a dog drawn **standing on two
legs**, dressed like the townsfolk beside it. The same pipeline, 51 credits.

`docs/DECISIONS.md`, 11 December. `docs/BACKLOG.md` A-069.
