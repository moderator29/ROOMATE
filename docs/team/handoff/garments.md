# Garments: handoff (22 December 2026)

Branch `t22-garments`, on the base at `2a251fca1`. The merged walk
(`ff6dd6d0f`) is **not** in it. `released` is off for every garment. Nothing
here is on sale or worn in a real game.

The long version, round by round, is `docs/team/garments-report.md`. How the
tools are run is `tools/garments/README.md`. Pictures are in
`docs/screens/t22-garments/`.

## Scores

Cloth (line 3 of the level) was the lowest line every time. Below 8 is off `fits`.

### Suit (`full-suit`)

Pictures: standing `13a-suit-final-standing-1-of-2.jpg`, `13b-…-2-of-2.jpg`;
walking `14a-suit-final-walking-1-of-2.jpg`, `14b-…-2-of-2.jpg`. All were shot
**before** the neck sheet was fixed.

| Body                                           | Standing               | Walking                                   | On `fits`                     |
| ---------------------------------------------- | ---------------------- | ----------------------------------------- | ----------------------------- |
| Freeloader, Crypto Degen, Rider, Nurse, Banker | 8                      | 7 (the slit, fixed since, not shot again) | yes, until the one last shoot |
| Student                                        | 8                      | 7, dark armhole, fur on the cuff          | no                            |
| Tech Bro                                       | 7, stepped back collar | 7, fur on the cuffs                       | no                            |
| Cook                                           | 6, shin fur at the hem | 6                                         | no                            |
| Boss Lady                                      | 5.5, hem opens behind  | not shot                                  | no                            |

The other eleven bodies are off by measure or by eye; `packages/content/src/liftedFits.ts` says
why for each. The coordinator's rule: the five are shot once more on the merged walk, and any under
8 then is off for good.

### Denim jacket (`denim-jacket`)

Pictures: `15a-denim-jacket-standing.jpg`, `15b-denim-jacket-walking.jpg`,
close up `15c-…-close-standing.jpg`, `15d-…-close-walking.jpg`.

| Body                                     | Standing                         | Walking                                             | On `fits` |
| ---------------------------------------- | -------------------------------- | --------------------------------------------------- | --------- |
| Musician, Nurse, Rider, Tech Bro, Banker | 8                                | 7, a notch in the right cuff                        | no        |
| Student                                  | 8                                | 7, the notch, and his cardigan through the shoulder | no        |
| Crypto Degen                             | 5, headphones torn by the collar | 5                                                   | no        |
| Gym Bro                                  | 6, ruff through the shoulders    | 6                                                   | no        |

### T-shirt (`faded-tee`)

5 on the Freeloader, Student, Gym Bro and Musician: ragged sleeve ends and
armholes. `16-faded-tee-standing-not-ready.jpg`. Walking was shot on the
Freeloader and Student only, and is no better. On nobody.

### Never scored close up

`smart-trousers` and `work-shirt` (on nobody). `bare-feet` still lists six
bodies by measure, the Boss Lady among them: look at it before it is used.

## The collar slit and the neck sheet

A thin dark slit stood out each side of the suit's back collar. It was the dark
sheet that closes the neck hole (`plugCollar`, `tools/garments/lib/cap.ts`).
Two causes, the first the larger:

1. **It was cut too big.** Its edge took the nearest cloth corner in a band of
   heights, not the cloth at its own height, and stood 12 to 35 mm outside.
2. **It was held stiff** by the chest bone while the collar moved.

Proved by moving only the sheet: weights alone took about 31 mm to 19, the
size as well took it to 0.0 on all five, idle and walk
(`apps/client/src/scene/liftedStride.test.ts`; five of five fail on the old file).
That is measured on the walk before `ff6dd6d0f`, and not yet seen in a picture.

## Done

- The suit's hem, nape and neck sheet.
- The jacket cut again: shaded collar, back of the collar, six buttons.
- What is under an open front: `apps/client/src/scene/liftedFront.ts`.
- A cuff's edge known by its corners (`clothGrid.ts`), for open garments only.
  The suit has the same gap and was left alone on purpose.

## Not done, in order

1. **The suit's last shoot**, after the merged walk. Look at the armholes too:
   the edge is ragged at the shoulder in the stride. Smooth them only if the
   five are not at 8 without it.
2. **The notch in the jacket's right cuff.** Same place on five bodies, in the
   stride only. The cause is not known. Ruled out: how far up and how thin the
   arm goes in, and uneven weights in the cuff. Next look: draw the jacket
   alone in that frame, with no body, to say whether it is the cloth or him.
3. **The jacket over a shirt**, below.
4. **The T-shirt's sleeves.** A dark lining makes them worse: the inside of the
   sleeve is modelled.
5. **Seated frames.** Only the Freeloader's sofa sit is accepted by motion.
6. Trousers, then shoes.

## Starting the jacket over a shirt

`outer` is not on this branch. Today jacket and shirt both sit in `body`, so
only one is worn, and the pair has **never been seen together**.

1. Bring in `8ae47a0a3` (the slot on the wire, `packages/shared` and the
   server) and `5edceae40` (commerce's side; it is a merge commit, so take
   the branch it is on, do not cherry-pick it).
2. In `packages/content/src/liftedModels.ts` give `denim-jacket`
   `slots: ['outer']`, and take out the dev stand-in `wearOver`
   (`LiftedGarment.tsx`, `GarmentSheet.tsx`).
3. In `tools/garments/specs.ts` put the six bodies back in the jacket's
   `onlyFor`, run `pnpm tsx tools/garments/fits.ts`. The game dresses nobody who
   is not listed, and a shoot of him times out.
4. Shoot it over the T-shirt. The inner garment's cuffs keep their dark ends
   (`relayer` in `LiftedGarment.tsx`).

## Waiting for the merged walk

- The suit's last shoot, and the jacket's walking score.
- `CharacterRig.tsx` and `DevRoutes.tsx` conflict with `ff6dd6d0f`. Motion is
  resolving the old bodies commits; only `35330c5b6` (the lifted suit drawn on
  any raccoon) is this lane's. Do not merge before motion's hash is given.
- After any merge look at `kit/Price.tsx`: git doubles `Coin` without a conflict.

## Checks

Run on this tree, in one queued job:

- eslint on the garment files: 0 errors.
- Whole-repo `pnpm typecheck`: 0 errors.
- vitest on `tools/guards`, `tools/garments`, `packages/content` and
  `apps/client/src/scene`: 2150 of 2150.
- New tests on the code before them: the neck sheet 5 of 5 fail, the jacket 4
  of 4 fail.

The `fits` lists were emptied while that job was on its typecheck, before its
tests began. It changed data only, no types. After it, only a comment in
`specs.ts` and the documents changed.

Not run: the browser specs, the build, the server's and the sim's tests, any
phone. No frame rate is claimed.
