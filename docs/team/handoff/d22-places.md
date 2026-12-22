# Handoff: the places lane (`d22-places`), 22 December, 16:10 UTC

The lane stops here because the founder asked for fewer agents. Nothing is thrown away: every
commit is on `origin/d22-places`. **No floor of the mall is at 8, so the mall stays closed.**
The tip is WIP: see "What ran on what".

## Done

| Commit                    | What                                                                                                | Where                  |
| ------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------- |
| `474183d96`, `a43295e1b`  | No far figure beside the lens; the door waits for a place's code                                    | base                   |
| `2f69e97b0`               | The traffic's fleet survives React's dev replay                                                     | base                   |
| `2305dfca6`               | `mustBeFresh(page)`: no picture of old code                                                         | sent for the base      |
| `d73c12751`               | Snow lies on roofs, not on people (far crowd, drivers, passengers)                                  | sent for the base      |
| `af777da0b`               | Far figures: shared light directions, black texture gaps filled. **Take this hash, not the merge.** | to send: all green     |
| `7c0c04e85`               | Full models go to people on the player's own floor first                                            | branch only, see below |
| `b06a41f7f`               | The mall's shadow discs 1.2 cm up. A stopgap: drop it when the walk lane's discs follow the ground  | branch only            |
| `0a7594a27`, `13ee011b3`  | Level 1's queue reaches him, Level 2 turned so the sign reads, ground floor beside the Original Bin | branch only, unseen    |
| `72866f854`               | The mall's shoppers step round each other (`mall/people/sidestep.ts`)                               | branch only, unseen    |
| `e8330aca3` and before it | Each floor held to its own cost (`mallCost.test.ts`)                                                | branch only            |

## The floors today

Measured on fresh code, today's camera, 390x844, mid tier, 0 page errors, **before** the new
arrivals, the new light and the fur change. Pictures: `docs/screens/d22-places/mall/*-hold1-*`.
Limits: 150 calls, 300,000 triangles for the whole measured view.

| Floor   | Calls | Triangles | Score | Lowest line                                                                          |
| ------- | ----- | --------- | ----- | ------------------------------------------------------------------------------------ |
| Ground  | 123   | 287,218   | 5     | First glance, density, identity: nose in a planter, bare lower half, the joke unseen |
| Level 1 | 90    | 248,792   | 5     | Density: bare lower half, the queue small and far                                    |
| Level 2 | 130   | 265,700   | 6     | Material: chalky fur; he hid part of the "Gone too soon" sign                        |

Line 5 (motion) has never been scored: there is no run of frames yet.

## Not done, and the exact next step

1. **Three arrivals.** Wait for the new base (new light, bodies' fur, load's doors, `d73c12751`,
   `2305dfca6`), merge it, restart the server, then shoot each floor with `floor.mts.txt`: a
   picture, calls, triangles and eight frames of walking off. Score all eight lines. Do it again
   with the new camera (`origin/t22-controls`, `e064a000c`, not proven indoors), labelled as such.
   If an arrival faces the wrong way there, do not move it: send the picture. Look for:
   the last raccoon in Level 1's queue facing the player (not confirmed in any picture), no two
   shoppers in one spot, the crack lines on far figures at the nearest one drawn.
2. **Fur table.** Bodies is making one reflection value per kind of place. When it is on the base,
   set the mall and Riverside Central in it, not in `FlatGame.tsx`. Under the OLD light 0.45 was
   right in the atrium: back of his head 95,73,47, against 59,37,19 at 0.15 and 146,121,93 at 1.15;
   his fur colour is 107,67,48 (`fur-reflection-015-045-115.jpg`). Measure again under the new
   light with `hold.mts.txt --order galleria-1 --pale yes`. The flat was never measured.
3. **Step aside.** Agreed: one file survives, in `world/life`, owned by districts (`roundLens.ts`,
   `8c7660107`) or bodies (`givenRoom.ts`, `pavement.ts` on `origin/d21-bodies`). When it is on the
   base, port `MallPeople.tsx` to it, move the tests over, delete `mall/people/sidestep.ts`.
   Our `life/arrivalRoom.ts` is districts' older copy: take theirs, its `step` has changed.
   The lens fade (gone under 1.5 m, back past 2 m) goes to that file too.
4. **Goods windows.** Not `61c24cc13`: wait for goods' next hash with varied plinths. The ground
   floor had 12,782 triangles to spare. Raise that floor's share in `mallCost.test.ts` on purpose,
   in the commit that installs them, with the measured view still under both limits. The bays wait
   for load's fix on the base.
5. **Floors to 8.** After item 1. If the ground floor needs triangles back, the biggest part is
   the goods on the stalls and in the windows, about 35,000 in view from the old arrival.
6. **`7c0c04e85`** (own floor first): eslint clean, `nearTier`, `farCopy` and `crowdWeld` tests green
   on the tip; typecheck, lint and the rest NOT RUN on it alone. Cherry-pick on the base, run typecheck, lint and `world/life`,
   and send. A place without `floorY` on its viewer, so every street, is unchanged.
7. **Seats at 0.30**: in content (`MALL_CUT`, `seats.test.ts`), never seen. One picture of
   somebody sitting in Level 2's food hall.
8. **Skydive to its end**: never run. `skydive.mts.txt`, with the server up. It should reach the
   certificate, close, and show the airport drawing again.
9. **Does the old fleet fail for players?** Never answered. The production build with the old
   `VehicleFleet.tsx` is made by `buildfleet.sh.txt` from `2a251fca1` plus
   `places-view-stand-spot.patch.txt`; serve the folder on 5379 and run `fleetprod.mts.txt`. The fix
   is on the base either way, so this only says how bad it was.
10. **`pnpm perf:shaders`**: not run since `LightShafts` and the far crowd's shader changed.
11. **Tilt Hall (`l1-n4`)**: not started. A sign with no game behind it. Until a game opens, give the
    front an honest, funny reason to be shut, not the shutter joke again. Then the room: one named
    cabinet with a standing spot that carries the prompt, its screen a mesh of its own, cabinets
    along the side, the back clear for a 9 m bowling lane. The unit is 15 m wide and 10 m deep:
    confirm the clear depth and say if 9 m does not fit. Nothing may promise a game yet.
12. **Station with people and a train**: not started in the game. Riverside Central is a place
    (`d6b56b68`) with no picture. Ask what districts have finished there first. Then the cinema,
    Gull Point as a winter beach day, the airport, the Mend, Glasswharf's fronts.

## What ran on what

- **`af777da0b`** (far figures): typecheck 0, lint 0; life, winter, transit, roster and guards 273
  of 273; **full suite 7,835 passed, 0 failed, 4 skipped, 752 files.** Not seen in the game's own light:
  `crowd-near-far-before-far-after-same-light.png` was drawn outside it.
- **`2305dfca6`**: typecheck 0, lint 0, its own test green. Full suite NOT RUN.
- **`d73c12751`**: typecheck 0, lint 0, life + winter + transit + vehicle + guards 503 of 503.
  Full suite NOT RUN by this lane. The street picture is not a proof (nobody far in view).
- **`2f69e97b0`**: typecheck 0, lint 0, vehicle, vehicles, transit, airport 344 of 344.
- **`97ef71534`** (branch): typecheck 0. Lint found only three untracked tool files.
- **The tip**: whole-repo typecheck, lint and full suite **NOT RUN**. Run on parts of it: eslint on
  every touched folder, `content/mall` 28, `mall/people` 12, `mallCost` 10, all green.
- `50eff0b46`, the switch for the far-copy rule: never needed. 104 of 105, `zebraRoutes` timed out;
  typecheck and lint NOT RUN. Its patch is beside the tools.

## Commands

Tools are in `docs/team/handoff/d22-places-tools/`, saved as `.txt` so lint leaves them alone. Copy
one to `tools/world/.<name>.mts` (`view`, `flat`, `lit`, `worst` go in `apps/client/`) and fix the
paths inside: they write to this session's scratch folder. Do not commit the copies: lint fails on them.

    # the server, from apps/client; restart it after every merge and every change in packages/
    ./node_modules/.bin/vite --port 5378 --strictPort --host 127.0.0.1

    # one floor, picture and cost; it refuses if the server serves old code
    flock -w 5400 /tmp/roomate-render.lock timeout -k 5 174 pnpm exec tsx tools/world/shoot-places.ts \
      --base-url http://127.0.0.1:5378 --out <folder> --near-only --patience 80 --at galleria-1
    # vantages: galleria, galleria-1, galleria-2, airport-skydive, corner-shop

    # one floor with eight frames of walking; one floor a hold, it takes about 90 s
    ... tsx tools/world/.floor.mts --order galleria-1

    # far figures' textures again, from the full models; the same files every time
    pnpm exec tsx tools/roster/make-crowd-lod.ts --textures

    # what a floor's fabric costs at its worst spot, no renderer
    pnpm exec tsx --tsconfig tsview.json .worst.mts

## Traps

- **A dev server that lived through a merge** served an old `city/crowd.ts` beside new code. Every
  walker's head was turned by a missing number and vanished. All pictures and numbers from port 5378
  between 12:50 and 14:15 on 22 December are void.
- **StrictMode replays effects** of what mounts after the canvas: anything made in a memo and
  destroyed in a cleanup comes back dead, in development only. Use `useReleased`. But leave
  `InteriorFloors.tsx` alone: its reflection is shared by everybody.
- **An edit reloads the page under a running shoot.** Do not touch `apps/` or `packages/` while one runs.
- **Three floors do not fit one 175 s hold.** Two at most.
- **The player can be missing** in a picture: he is hidden until his own shaders are built.
  `hold.mts` and `floor.mts` wait until he is shown.
- **Today's outdoor camera does not look down Market Row**, so a crowd picture there needs the new one.
- `crowdFar` and `raccoonsArriving` say nothing about the player.
- The Boss has no rings on the back of his tail: it is his texture (`boss-texture-front-and-back.png`).
