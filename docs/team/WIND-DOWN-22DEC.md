# Session C: lanes wound down, 22 December 2026

The founder asked for fewer agents. Homes with creation (`t22-world`) is the one lane that stays.
The other lanes are queued in this order: garments, commerce, backend. Controls' remainder goes to the HUD agent.
Each lane's own note is `docs/team/handoff/<lane>.md` on its branch.

| Lane | Branch tip | State |
| --- | --- | --- |
| garments | `3cc610e49` | Ended. Suit and jacket wait for the merged walk. Nothing is released to players. |
| backend | `07b326355` | Ended. All money switches off. Full suite, build, browser and real Postgres not run on the tip. |
| design | `c3831df7a` | Ended. Router patch sent to the coordinator. The last creation changes are WIP and unfilmed. |
| controls | `bb935154e` | Ended. For the HUD agent, after motion and HUD land. `first-minute.spec` does not pass yet. |
| commerce | `bc853e507` | Ended. The shop works for one player on one device. The pill fix is a patch on that branch, not in its code. |
| motion | `0f7592cef` | Ended in the second cut. `d1a462085` is what was joined; after it only patches, a draft script and the note. |

## Not in the lanes' own notes

- **garments:** walking, a green patch of the Freeloader's cardigan shows through the denim jacket's sleeve
  (`docs/screens/t22-garments/15b-denim-jacket-walking.jpg`), besides the notch in the right cuff.
- **backend:** the branch adds `supabase/migrations/20261222140000_roomate_homes.sql`. It has NOT been applied to the
  hosted project, and its header says to apply it only on the founder's word. It sits in `migrations`, not `pending`,
  so anyone who applies that folder to the hosted project would apply it too. The coordinator has ruled: it moves to `pending`
  as the first commit of whoever takes the lane up. Not done yet.
- **design:** on base `40b6a2d44` the Router patch conflicts in `map/ui/CityMap.tsx` only, in the effect that holds Escape.
- **controls:** at 390x844 the "Learn to interact" card covers the raccoon from the chest down
  (`docs/screens/t22-controls/first-minute/play-20s-390x844.jpg`). Keep `thiefIsFed.test.ts` unless
  `sceneWaits.test.ts` covers the same case.

## Queued for homes, after the bedroom

- **Night drinks:** the coordinator said yes. Take `docs/team/patches/commerce-night-drinks.patch` from `t22-commerce`,
  and add the test it lacks. Not part of the 22 December joining round.

## Lag

Motion's list is in `docs/team/handoff/motion.md` on `t22-motion`; the raw numbers are in `docs/team/lag/` here.
