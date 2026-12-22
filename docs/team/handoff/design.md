# Handoff: the design lane (22 December 2026)

Branch `t22-design`. Written as the lane closes. The creation page passes to
the homes lane; this note is meant to be enough on its own.

Creation stands at **8 for the flow as filmed** (the coordinator's score, once
the two filmed faults are filmed again). Target was 8.5.

## Done

- **Creation, step one and the flow**: the raccoon comes in at the front door,
  looks at his box, is named on the wall, acts his vibe, and moves out of the
  hall with his boxes. Lit by one lamp (`docs/DECISIONS.md`, "creation's hall
  is lit by one lamp"). It stays on ink (`docs/design/SYSTEM.md`, section 2).
- **Spinner under reduced motion**: on the base as `33aa179d`.
- **One coin (R mark), sheets that follow the clock**: on the branch.
- **The Router fix**, as one patch: `docs/team/patches/router-leaving-screen.patch`.

## The Router fix

One commit on `ff6dd6d0f`; it applies clean there. It replaces `cd2e3f399`,
which lacked the lost-save half. It is also in this branch's history as
separate commits, so do not apply it on top of `t22-design`.

**What was wrong.** The shell gave the outgoing screen a new key, so it was
unmounted and a fresh copy mounted while it faded: forms flashed back to step
one, 3D stages were rebuilt, and leaving the flat ran a second copy of it.

**The lost save is real.** Two separate faults, each up to 125 ms wide:

1. The second copy of the flat started from the store and saved over the real
   last moment. On the old Router the saved day went backwards in Chromium
   (2280.4447, then 2280.3960).
2. Coming back to the flat is built from the store, which trails the game. A
   snack finished in that gap was eaten and then had never happened (hunger
   53 went back to 39). The new Router alone did **not** cure this; the game
   now writes the store as it stops (`game/localGame.ts`, `stop`).

An earlier message said the copy restarted "from the previous save" (2 s).
That was wrong: it is the store's last write, 125 ms. Items used from a bag
were never at risk: those write the store at once.

**What relied on the old behaviour** (being unmounted at once), and now listens
for leaving through `ui/leaving.ts`:

| Where                                                                                                        | What would have carried on for up to half a second |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| `ui/usePresence.ts`                                                                                          | an open sheet, over the arriving screen            |
| `ui/useDismissable.ts`                                                                                       | Escape going to the sheet of the screen being left |
| `hud/chat/useLiveVoice.ts`                                                                                   | the microphone and calls                           |
| `welcome/FrontDoor.tsx`                                                                                      | the door's pressed state and its timer             |
| `map/ui/CityMap.tsx`                                                                                         | the map's own keys                                 |
| `copilot/Nosy.tsx`                                                                                           | its keyboard shortcut                              |
| `story/missions/StoryStage.tsx`, `screens/lifekit/AboveSheet.tsx`, `screens/confrontation/Confrontation.tsx` | things drawn on the body, over everything          |
| `hud/Curtain.tsx`                                                                                            | the curtain over the arriving screen               |

**Runs.**

| Check                                                              | Old code         | New code                                                                                                                 |
| ------------------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------ |
| a screen keeps its state as it leaves                              | fails            | passes                                                                                                                   |
| leaving play never saves an older day                              | fails            | passes                                                                                                                   |
| a snack finished as he leaves is kept (`game/leavingFlat.test.ts`) | fails            | passes                                                                                                                   |
| create to play, play to home: canvases                             | not run          | 1 before, at most 1                                                                                                      |
| there and back; less motion has no crossing                        | not run          | passes                                                                                                                   |
| escape-back, phone upright                                         | not run          | 5 of 5                                                                                                                   |
| first-journey                                                      | not run          | **not proven**: skipped upright (it is written for landscape), and killed at the 175 s limit sideways before it finished |
| live voice, microphone, a call                                     | **never tested** | **never tested**                                                                                                         |

There is no way to test voice here: the microphone line is by reading only.
The browser runs used a build from before the store write in `stop`; that half
is proven by its unit test only.

## Creation: what is left

Changed in the last commit and **not filmed**. Each needs a look before it is
believed:

1. **The new raccoon off the right edge, 270 to 450 ms.** The second film still
   showed it. He now comes from the foot of the stairs, on the right, so he
   only ever moves into the picture (`stage.ts`, `run.from` and `run.inBy`). A
   test holds him inside an upright phone's edge, by arithmetic, not by eye.
   Check that nobody can be seen waiting at `run.from` on a wide screen.
2. **The flash of step one as he leaves.** Cured by the Router fix; the two
   frames caught (0 and 90 ms) are clean, the rest of the crossing not filmed.
3. **The sock in Messy**: 1.6 times larger, striped, with a hole
   (`scene/SockShape.tsx`). The flat and its films use the same sock, so look
   at the one on the floor too.
4. **Fill on him as he comes in**: a narrow light into the doorway
   (`stage.ts`, `arriving`; `HallLight.tsx`). It reaches raccoons only.
5. **Long names.** 14 wide letters fitted but could not be read, and
   "Bartholomewski" was small. Narrow letters now, then two lines
   (`signLines.ts`). It never reached the shuffle key.
6. **The other vibes.** Chill reads. Hustler, Night owl and In charge did not:
   they now point and wink, play the broom as a guitar, and fold their arms
   (`stageArrival.ts`, `STAGE_VIBES`). Look for a broom that pops into his paws.

Not started:

7. **Sideways, tablet, desktop**: only the dark box behind the words was
   removed sideways. No pictures of the present flow at those sizes.
8. **Cost a frame**: 58 draw calls and 31,736 triangles, measured before the
   walking entrance and before the new light. Measure again. No frame rate
   without a device.
9. **Foot slide in the run**: `STAGE_HOME.runCycle` is copied from lane
   `d22-walk`; use its `STRIDES` once that is on the base, then measure.
10. `create-shots.spec` has not been run on the present code (it passed at
    390x844, 844x390 and 780x360 before the entrance; never on tablet or
    desktop). Box lines not checked at 360x740 with him in front. The Degen's
    empty box never filmed. Whites were measured at most 1.8 % blown before
    `lightFor` was trimmed, not after.
11. The white oval on the Freeloader's brow belongs to the bodies lane. Do not
    change face files.

**The box lines, approved as written** (`STAGE_ARRIVALS`): Boss YOU CARRY IT;
Bill payer RECEIPTS A TO M; Freeloader PROPERTY OF FLAT 4B; Crypto degen
PROFITS (empty box); Night owl DO NOT WAKE; Gym bro LEG DAY (UNOPENED); Rider
SOMEBODY'S DINNER; Shopkeeper NO RETURNS; Cook SOUP. KEEP LEVEL; Server NOT MY
TABLE; Caretaker PARTS LEFT OVER; Meter reader WHAT I HEARD; Nurse SLEEP (SOME
DAY); Student ESSAYS (BLANK); Influencer MY GOOD SIDE; Musician DRUMS. SORRY.;
Tech bro THE CLOUD; Banker NOT FOR LENDING.

### The files

- Screen: `apps/client/src/screens/CreateCharacterScreen.tsx` and `.module.css`.
- Stage: `apps/client/src/scene/studio/`: `RaccoonStage.tsx`; who and where,
  `hallCast.ts`, `hallCues.ts`, `hallPart.ts`, `hallWalk.ts`; light,
  `HallLight.tsx`; the set, `MoveIn*.tsx`, `moveInMaterial.ts`, `setWords.ts`,
  `signLines.ts`; `StudioGround.tsx`, `stageLook.ts`, `calm.ts`.
- Numbers and words: `packages/content/src/stage.ts` (`STAGE_HOME`),
  `packages/content/src/stageArrival.ts`.
- Kit used: `kit/RaccoonStage`, `Button` and `IconButton` (`glass`), `Choice`,
  `Tabs`, `Coin`. Leave `kit/useGround.ts` alone: the frame lane owns it.
- Pictures: `docs/screens/t22-design/create/`.

### How to film it

1. In `apps/client`: `vite build --outDir <scratch>`, then `vite preview` of
   that folder on your port. Film a build, not the dev server, so edits do not
   reload it.
2. Copy `docs/team/handoff/film-creation.ts.txt` to `tools/design/film.ts`,
   change its port (5303), then
   `ONLY=open,swap,name,leave render pnpm exec tsx tools/design/film.ts <folder>`
   and `ONLY=vibe ...` as a second job. All in one passes 175 s and is killed.
3. It stops the page's clock and steps it, so a frame's name is its true time
   in ms after the tap. A running clock gives false timings here.
4. Read the frames at 390x844 before believing anything.

## After creation

Agreed rulings: a full screen is daylight; a screen that lies over a live 3D
stage is ink. Everything on the kit and the `--rm-*` tokens. Score each view on
the eight lines of `docs/design/THE-LEVEL.md`; the lowest line is the score.

- **Loading, title, sign-in: not started.** One look with creation, built on
  the new 3B door screen (`d47c95533`), which is kept: "creation's hall and
  that door feel like one house."
- **Work and the Den: not started.** Still dark navy with the crowned coin, off
  the kit. Both are full screens, so daylight. Today's pictures are in
  `docs/screens/t22-backend/` on `t22-backend` (`left-*`, `slip-*`,
  `start-again-*`). The games lane draws shifts and their start cards: ask the
  lead who does which before beginning.
- **`coin.svg` still shown** in Inventory, Events, Stats, DayRecap, and WeekRecap
  if commerce's change to `parts/Coins.tsx` has not cured it. Do not edit
  `public/brand/coin.svg` or the wordmark.
- `create-shots.spec` needs the `phone-upright-small` and `tablet-upright`
  projects from `df740bce`. The merge-request page was never written.

## The base

Merged up to `7b9921903`. **The walk (`ff6dd6d0f`) is not merged**: the lead was
to send a hash that merges clean. After `7b45b2f0a`, run `pnpm perf:shaders`
when a material is added (the sock's hole is one; `installFur` takes no key).

## Checks on the last commit

Whole-repo typecheck: 0 errors. ESLint on every file changed since `537110e7e`: 0. Tests: 210 passed (`tools/guards`, `scene/studio`, `ui`, the flat's leaving
test, the arrivals). **Not run** on the last commit: the full test suite, a
build, and any picture of creation. The Router fix has been run on this branch,
not on `ff6dd6d0f` itself, where it is only known to apply cleanly.

## Next step

Build, film the six points above, look, fix. Then sideways.
