# Controls report: the raccoon or the camera moving by itself

Lane `controls`, branch `t22-controls`, 22 December 2026. The founder: "the character or camera moves by itself". This is every way that could happen, what was found for each, and the test that holds it.

How each was checked: the code path was read end to end; the real causes were first reproduced in the running game at 390x844 with the unchanged code (`tests/e2e/controls-rest.spec.ts`, numbers under "before"), then fixed, then the same spec run again. The pure logic has unit tests with made-up pointer, key and pad sequences. No phone or gamepad is attached to this machine, so device-only behaviour is marked as such.

## What was wrong, in one paragraph

There was no single owner of "the controls are at rest". Each control cleared itself on its own lift and nothing else, so any ending that was not a lift left the last push in place. Eight separate real causes came out of that, plus one in the camera's pinch. One more I suspected (R9) did not reproduce and is marked so. They are fixed at the root: every control is a small state machine (`input/stick.ts`, `keys.ts`, `gamepad.ts`), one file puts all of them to rest (`input/lifecycle.ts`), and one function says who is driving each frame (`input/drive.ts`).

## Real causes found and fixed

| #   | Cause                                                                                                                                                                                                                                                            | Proof before                                                                                              | Fix                                                                                                                                       | Held by                                                             |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| R1  | **A resting thumb crept him along.** No dead zone: 3 px of thumb tremble was a walk.                                                                                                                                                                             | 0.30 m in 10 frames                                                                                       | Round dead zone of 16% of travel, rescaled, with a response curve (`STICK` in `packages/content/src/controls.ts`)                         | `stick.test.ts`; spec step "a thumb resting"                        |
| R2  | **Landing near the zone's edge was a full push.** The stick's centre was the pad's drawn centre, clamped inside the zone, not where the thumb landed. On an upright phone the zone (97 px) is narrower than the pad (122 px), so every touch started off centre. | First run: failed the edge step                                                                           | Centre is the thumb's landing point; only the drawing is clamped                                                                          | `stick.test.ts` ("wherever in the zone it lands"), spec step "edge" |
| R3  | **Stick held while the page was hidden or the window lost focus kept walking.** Only the keys were cleared.                                                                                                                                                      | 0.65 m after hide; 0.035 m after blur in the first run                                                    | `lifecycle.ts` rests every control on blur, hide, page hide                                                                               | `lifecycle.test.ts`; spec steps 9                                   |
| R4  | **A sheet opening under a held stick or key: he kept walking under it.**                                                                                                                                                                                         | 1.66 m under the open phone                                                                               | Sheets and modals already announce themselves (`ui/dismissStack.ts`); that now rests the controls and suspends steering while one is open | `lifecycle.test.ts`; spec step 7                                    |
| R5  | **A key whose release the system swallowed walked for ever.** With the command key held, the release of any other key is never delivered. Nothing but pressing that key again stopped him.                                                                       | 1.30 m after one chord                                                                                    | Chords with command, control or alt never put a key down and clear the set; a repeat of a held key never re-presses it                    | `keys.test.ts`; spec step "command-key chord"                       |
| R6  | **Turning the phone with the stick held.** The centre was kept in old screen coordinates.                                                                                                                                                                        | 0.96 m after a turn                                                                                       | A real turn (not a browser bar sliding) rests the controls                                                                                | `lifecycle.test.ts`; spec step "turn"                               |
| R7  | **The stick taken off screen while held left its push behind.** A scene starting (the night scene, boarding a flight) unmounts the stick; the last value stayed in the input for the whole scene and walked him when it ended.                                   | Stored push after the stick left the screen: 1.0 (full)                                                   | The stick lets go on unmount; a hold that lost its end is taken over by the next first thumb instead of refusing it                       | `controls-handover.spec.ts` (stored push 0); `stick.test.ts`        |
| R8  | **The camera zoomed while walking and looking round.** The pinch counted every finger on the glass, so a thumb on the stick plus one finger turning the camera was read as a pinch.                                                                              | Camera distance changed 11.9%                                                                             | The pinch counts only fingers that landed on the canvas                                                                                   | `zoomGesture.test.ts`; spec test "not a pinch"                      |
| R9  | **Not a real cause.** A walk to something in the flat, kept after leaving the flat and resuming on coming home. Suspected from reading.                                                                                                                          | Not reproduced: the browser test passes with the guard removed; the walk has ended by the time he is home | Leaving the flat now cancels the walk outright, as a guard                                                                                | `controls-handover.spec.ts`                                         |
| R10 | **Moving while turning the camera walked the wrong way.** A held direction kept the camera bearing from when it was first held, so after a drag "up" was no longer up the screen.                                                                                | By reading: `HeldBasis`                                                                                   | The held bearing follows the player's own drag degree for degree, and nothing the camera does alone                                       | `useInput.test.ts`                                                  |

Also closed, without a reproduction here: lost pointer capture now ends a hold; a mouse button released outside the window ends it on the next move; the last finger leaving the glass ends any touch hold even if the element was never told; the browser's own menu rests the controls; a crossing between places holds him (the code's comment promised it, the code did not do it).

## Gamepad and keyboard (desktop is first class)

A gamepad was not read at all before. It is now a third device in the same machine, with the three causes of self-movement closed before they could exist: a worn stick inside the 20% dead zone is rest; only the browser's standard layout is read (others rest their triggers at minus one on the stick axes); a pad that connects, or returns from a sheet or another window, with a stick already over does not drive until it has been seen at rest; a pad that disconnects is rest on the next frame. One device drives at a time (thumb, then pad, then keys), never a sum. `gamepad.test.ts`, `useInput.test.ts`. The right stick and triggers are read (`look`, `zoom`) but not yet wired to the camera: milestone 2. Not tested on a real pad.

## The founder's 16 points

| #      | His test                               | Result                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------ | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1, 2   | Start and leave the stick alone        | Still, before and after. No idle wander, autopilot or copilot moves the player: checked in `localGame.ts`, `copilot/`, `story/`. Spec step 1 also reads the driver: `nobody`.                                                                                                                                                                                                                                                                  |
| 3, 4   | Move slightly or continuously, release | Stops after the designed glide of about 0.1 m. Spec step 3-4. R1 and R2 were the faults here.                                                                                                                                                                                                                                                                                                                                                  |
| 5      | Turn while stationary                  | No camera turn moves him: orbit and movement share no state. The indoor camera does not follow his facing.                                                                                                                                                                                                                                                                                                                                     |
| 6      | Move while rotating the camera         | R10 fixed. R8 was the visible fault: the zoom jumped.                                                                                                                                                                                                                                                                                                                                                                                          |
| 7      | Open and close a menu                  | R4 fixed.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 8      | Pause and resume                       | Pause is a sheet: same path as R4. The frame step is capped, so a long pause is not one long step.                                                                                                                                                                                                                                                                                                                                             |
| 9      | Switch away and back                   | R3 and R5 fixed.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 10     | Interrupted touches                    | Cancel was handled; lost capture, a missed lift and fingers-up were not. Fixed, unit tested. Real interruptions (a call, the system's swipe bars) need a phone.                                                                                                                                                                                                                                                                                |
| 11     | Stick and camera touches together      | R8 fixed.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 12     | Enter and leave a building             | No fault reproduced (R9); a crossing now holds him, and leaving the flat cancels a walk-to. He is placed standing still on arrival (was already so).                                                                                                                                                                                                                                                                                           |
| 13, 14 | Furniture; sit, stand, sleep, wake     | The walk to a thing is `approach`, named as such, dropped by a real push or the Stop key. The settle onto a seat is the action's. Root motion: the body's place is written from the mover every frame, clips cannot carry it off; any drift inside a pose is lane `motion`'s to judge. Not re-tested here beyond reading.                                                                                                                      |
| 15     | Reconnect to multiplayer               | In the game players reach, the player's own body is not corrected by the server at all (`PlayPresence` only sends). The reconciling path (`net/NetworkedPlayer.tsx`) is the harness at `net.html`: there a correction eases at most the gap to the server and ignores under 2 cm, and facing and speed are never taken from the server. Ruled out as today's cause; lane `backend` should hold it when server authority reaches the main game. |
| 16     | Real phones                            | Not done: none attached. Every claim above is from a software-rendered browser with emulated touch.                                                                                                                                                                                                                                                                                                                                            |

## Camera movements that are by design, and one that should go

The rig moves the camera without a gesture in these cases. Each is deliberate; the last is the one I would remove.

- Follows him, with a soft dead zone. Outdoors it swings behind him and eases the player's own turn back after 1.6 s of walking.
- Outdoors it takes another quarter bearing when a building is in the way (a 90 degree swing). Rare, but it is the camera turning by itself; to be judged with pictures in milestone 2.
- Pushes in a hand's breadth during a chore; comes in to fit a small room; pulls in before a wall.
- **After a pinch or wheel it waits 220 ms and then eases to the nearest named stop.** The player chose a zoom and the camera then changes it. This is "the camera zooms by itself". Not changed in this milestone because `d21-upright` has edited the same ladder; proposed for milestone 2: keep what the player chose anywhere in the play range.

## Cards that cover the game

Sheets and modals rest the controls through the dismiss stack. The day recap, the week recap and the lights-out card are not sheets, so they now hold the controls themselves (`input/useInputHold.ts`). The confrontation and the story choice suspend movement too (the coordinator's ruling, 22 December); the HUD lane has made that panel a sheet and registers it itself.

## States now told apart

`resolveDrive` names who moved him each frame: `nobody`, `player`, `approach`, `story`, `held`. `?debug=1` shows it (`__roomatePerf.driver`, `.inputDevice`). Not yet named: a knock at a door (`d21-bodies`, `playerKnock.ts`) and sitting in a vehicle; both should report through the same function after the merge.

## Not done

- No real phone, tablet or gamepad run.
- No character height numbers yet. They will be taken after merging `origin/d21-bodies` (its fix for a far-seen raccoon drawn about 25% small), and the report will say so.
- Final run, fixed code: `controls-rest.spec.ts` 2 passed at 390x844; `approach.spec.ts` 4 passed (844x390 and 390x844). That run held the render lock for 13.8 minutes, over the 3 minute rule; later runs are split.
- The camera work (framing per device, zoom limits, the settle, wall and roof fading checks, gamepad camera) is milestone 2. One note from the first look: at 390x844 the resting frame can leave the raccoon small or out of the middle; pictures and pixel heights come with that milestone.

## Camera: the upright flat (milestone 2, first part)

**The question:** does the camera start too close because of a collision pull-in against a wall, or because of the ladder's default? **The pull-in.** The ladder's resting stop asks for a 4.2 m arm everywhere. The house bearing puts the lens south-east of him, and the indoor arm was held inside the flat's outer walls, so in every room on the south or east edge it was cut to its 1.34 m minimum.

Measured with `tools/dev/shoot-camera.ts` at 390x844, the raccoon stood at eight fixed places (lane `world`'s seven and the bedside). Height is his box on screen, through the real camera.

| Place     | Before: arm, height, share     | After: arm, height, share |
| --------- | ------------------------------ | ------------------------- |
| Hall      | 3.90 m, 233 px, 27.6%          | 3.95 m, 229 px, 27.1%     |
| Living A  | 3.90 m, 241 px, 28.6%          | 3.95 m, 239 px, 28.3%     |
| Living B  | 3.90 m, 244 px, 28.9%          | 3.95 m, 241 px, 28.6%     |
| Kitchen   | 3.90 m, 244 px, 28.9%          | 3.95 m, 239 px, 28.3%     |
| Bathroom  | 1.34 m, 771 px, 91.4%, cropped | 3.95 m, 249 px, 29.5%     |
| Bedroom A | 1.34 m, 584 px, 69.2%, cropped | 3.95 m, 230 px, 27.3%     |
| Bedside   | 2.19 m, 388 px, 46.0%          | 3.95 m, 225 px, 26.7%     |
| Bedroom C | 1.34 m, 774 px, 91.7%, cropped | 3.95 m, 249 px, 29.5%     |

Sheets: `docs/screens/t22-controls/before-sheet-390x844.jpg`, `after-sheet-390x844.jpg`; numbers in the `.json` beside them. Both were taken before `origin/d21-bodies` drew everyone at one size; the true numbers after that merge replace these when the re-shoot is in.

What changed, and where:

- **The arm is held under the ceiling and by nothing else** (`scene/camera/indoorArm.ts`). The outer-wall rule is gone, with lane `bodies`' agreement: one rule, not two.
- **A wall between him and the lens is gone entirely**, from 0.1 m in front of him over a 0.35 m dithered edge (`CAMERA_INDOOR.fade*`). It was 82% gone over 1.4 m, which left a haze of dots over the room once the lens stood outside it, and the dotted patch the HUD lane's still showed.
- **What hangs on a wall goes with it.** Wall-mounted kinds, and anything fixed 1.2 m or more up a wall, are merged into the wall meshes (same material, no draw call of their own). Models on a wall are hidden by the same test.
- **Furniture drawn from a model** (`scene/camera/foregroundFade.ts`): cleared when it stands within 2.4 m of the lens and in view; drawn at 14% when it stands between the lens and him and covers him above the waist; left alone in front of his legs. The piece he is using is never taken away: if it is in the way it is drawn at 42% so he shows through it. One pass a frame from the rig, material references only, no React state. Measured on this machine: 0.016 ms a frame for 150 pieces.
- **The zoom rests where the player left it** up to the room stop (`restAt`); above it the stops are different cameras and it still comes to a whole one. His zoom is kept between rooms and sessions (`scene/camera/zoomMemory.ts`).
- **Upright he stands 0.3 m toward the stick's side**, so the action keys' column is clear of him (`CAMERA_INDOOR.upright.sideShift`); it follows the left-handed setting.
- **A gamepad's right stick turns the camera and the triggers zoom**, at the limits a finger has (`input/padCamera.ts`). Not tried on a real pad.

### Found on the way: the lens did not follow him onto a seat

Unwind at the sofa ("Sprawl the sofa") and the raccoon was not in the picture. I first put it down to my ghosted sofa writing depth; a re-shoot proved that wrong. The read-out said why: the mover stayed at 4.20, 3.10, where he stood, while his body was drawn at 4.48, 0.57, 3.84, on the cushion. The rig watched the mover, so it framed the floor he had left, and his body lay low, behind the sofa's back and off the aim. (The 0.30 on `nearFadeMin` in that read-out was a roommate near the lens: the player's own raccoon is never near-faded.)

Fixed in the camera only: the rig watches where his body is drawn (`playerBody` in `scene/cameraView.ts`, written by `LocalPlayer`), eased like any other move of the aim; and the piece he is on is drawn at 42% whenever any of it is on the lens's side of him. Stills and read-outs for the sofa, bed A and the balcony stool are in this folder as `rest-<name>-390x844.jpg` once their lock turns have run. `bodyPose` read "idle" during the sprawl; that has gone to lane `motion`.

### What my pixel heights measured, and what they measure now

Until 22 December the "box" was a box of the height a raccoon is meant to be, put through the real camera. It could not notice a body drawn at another size. `window.__roomateDrawnBox()` now takes the posed bounds of the skinned meshes standing where his body is; the shooter reports that and says which it used. World's play-camera frames, which read as 40% by eye, were reproduced on 14abc0b4a and on my tip with world's own entry: the same camera on both (3.95 m, 20 degrees, 70 degree lens), about 28% by the box, and about 28% measured in world's own frame. Seen from behind he reads bigger than he measures.

Known and not fixed:

- **Seated on the sofa he is seen from behind, through it.** The right fix is an action framing that turns the lens to the front of the piece, which needs the indoor turn to go further than 70 degrees each way. Now that walls fade from any side that may be possible; not tried.
- Furniture built from code parts and merged cannot be cleared one piece at a time. A tall one in the way is cut by the tube as before.
- `tests/e2e/camera.spec.ts` has not been run against the new rest rule.

## His size on screen is one number (22 December, latest ruling)

The founder still read him as big. The rest framing is now a share of the screen's height, and the arm is worked out from it (`armForShare` in `scene/cameraFraming.ts`), so nothing about a room's size is in the rig.

- `CAMERA_SUBJECT` in `packages/content/src/camera.ts`: `presets { roomInView: 0.2, closer: 0.25 }`, `rest: 'roomInView'`, pinch from 0.16 to 0.30, kept between sessions. Changing the default is that one word.
- Upright, 18 degrees down, 70 degree lens: 20 percent is a 4.72 m arm, 25 percent is 3.78 m. The only clamp is the room's own ceiling.

The pair, at 390x844: `docs/screens/t22-controls/pair-20-vs-25-390x844.jpg`. At each spot the moment is held (`?debug=1`, `__roomateHold`: the flat's sim and every animation stand still, the camera goes on) and both framings are taken of the same instant, so hour, pose and flatmates are the same and only the framing differs. Between spots the clock runs, 14:12 to 14:17. Stills are what the browser drew, then scaled into the sheet. Height is his posed outline: every third vertex of the skinned meshes, posed, through the real camera (`__roomateDrawnBox`). "Hidden" is a line from the lens to his feet, chest and head. Full rows in `measured/pair-20-390x844.json` and `pair-25-390x844.json`.

| Place     | 20 percent       | 25 percent       | Hidden       |
| --------- | ---------------- | ---------------- | ------------ |
| Hall      | 20% (169 px)     | 25.1% (212.1 px) | 0 and 0 of 3 |
| Living A  | 20.7% (174.4 px) | 26% (219.8 px)   | 0 and 0 of 3 |
| Living B  | 20.2% (170.5 px) | 25.5% (214.9 px) | 0 and 0 of 3 |
| Kitchen   | 20.2% (170.9 px) | 25.5% (215.3 px) | 0 and 0 of 3 |
| Bathroom  | 20.4% (172.1 px) | 25.6% (216.4 px) | 0 and 0 of 3 |
| Bedroom A | 20.3% (171.2 px) | 25.5% (214.9 px) | 0 and 0 of 3 |
| Bedside   | 20.4% (171.8 px) | 25.6% (215.9 px) | 0 and 0 of 3 |
| Bedroom C | 20.6% (174.2 px) | 26% (219.6 px)   | 0 and 0 of 3 |

He is whole in all sixteen. What is left over 20 and 25 is the breath he is on and the reach of his muzzle toward the lens.

**A correction.** This page said he read up to 3 points over because the room frame slid him nearer the lens. That was wrong: the room frame is off at the play zoom. It was the follow's slack. The aim may trail him by 0.34 m in any direction, and along the line to the lens that is his size. The slack in depth is now 0.05 m (`CAMERA_FEEL.deadzoneDepth`); across the screen it is unchanged. `cameraFollow.test.ts`.

### Furniture in the way, second pass

What the sheet of 22 December's morning showed and why:

- **The kitchen counter was shredded and the bathroom fittings cut open.** Furniture built from code parts is merged into one mesh a surface, so it could not be hidden by the piece and a tube was cut through it. Each piece now has a slot in one small texture (`camera/pieceTable.ts`), written into its vertices by the merge, and is cleared whole. No draw call and no material added; four bytes a vertex on merged furniture. The tube cuts nothing under the low camera.
- **The picture behind the hall's lens and the kettle never cleared.** The piece's own materials were swapped in twice by React's development build and the fade held the set that was not on the mesh. Swapped once a copy now. Development build only; `ownMaterials.test.ts`.
- **A kettle hung in the air where its counter had been.** What stands on a piece goes with it (`camera/standing.ts`), and so does its contact shadow.
- **Ghosts at rest.** A piece is here or gone, over 200 ms; it comes back 12 cm later than it went, so it does not flicker. Only the piece he is using may be see-through.
- **What counts as in the way** is his outline: eighteen lines from the lens to him, against the piece's own box, turned as it is turned. It was a circle round the piece, which reached him from the side of a long counter.
- **The dotted strip where a wall ends** is a line: the fade band is 3 cm, not 35.

For lane `world`, not fixed here because the flat is being replaced: from the bathroom and the bedrooms the lens stands outside and the lower left of the picture is the facade below the floor; the light strips under the kitchen cupboards and over bedroom C's desk read as loose bars; the hall's slat wall ends in a broken line. For `bodies`: a flatmate close to the lens is a see-through ghost over the lower half (living B).

### The first look on arrival

On arriving, the lens stands a quarter to his front, holds two seconds and eases round behind him; walking ends it at once (`scene/camera/arrival.ts`, `CAMERA_ARRIVAL`). World's first-frame shots showed the two seconds were spent before anyone could see him. Two causes, both mine: the clock ran from the first frame his body was live, and the frames just after a room appears are long ones. The clock now counts only while the loading card and the curtain are off and he is drawn, and a frame counts for at most 100 ms. `arrival.test.ts` holds both.

## Out of doors (22 December)

The default view on the street looked at his back against a wall. The pitch was not why: at 11 degrees the horizon was already 36 percent down, behind a building. The rig took a bearing once, from the house's fixed angle, and kept it for as long as nothing stood behind the lens; it never asked what it was looking at.

- **The picture is the data** (`CAMERA_STREET.frame`): where the horizon and his feet fall, how tall he is and how far off the middle, as shares of the screen, for a street and for a square. A room keeps `CAMERA_SUBJECT`. `lensFor` works out the lens; nothing is searched for. `outdoorFraming.test.ts` puts it through a real camera at the six playing sizes, and refuses the old numbers.
- **The view runs along the street he is on**, toward the end he is going to (`scene/camera/streetHeading.ts`); in open ground it looks the way he goes, or the nearest way that is not a wall within 16 m. It is counted in metres he has really covered, averaged over 1.2 m, never in how he is turned or how fast he moves: standing turns nothing, and turning back brings the view round once, about 3 m later, with today's mover and with one that brakes and plants.
- **Put down somewhere, the view starts behind him** (`arriveBehind.ts`, its own commit) and eases along the street in 520 ms, starting when the loading card is off.
- **His drag wins.** While a finger is on the picture and for 1.2 s after, nothing turns it back; his drag is no longer smoothed.
- **Nobody stands across the picture.** A person less than half way from the lens to him, and on the line, is not drawn. Out of doors nobody had ever faded: the fade did not know where he was.

Measured at 390x844, midday, same light, districts' tip aca71b176 merged with this branch in a throwaway worktree (removed, never pushed): horizon / his height / feet, percent of the screen from the top; his middle, percent from the left; the way the view looks, degrees. Height and feet are his posed outline; the horizon comes from the pitch and lens the rig drew with. `tools/dev/shoot-outdoors.ts`, frames in `docs/screens/t22-controls/outdoors/`.

| Place                       | Before                          | After                         |
| --------------------------- | ------------------------------- | ----------------------------- |
| Market Row, the corner shop | 36.1 / 31.9 / 75.2 / 47 / 325   | 37 / 20.3 / 66.8 / 45.5 / 90  |
| Market Row, Number 14       | 36.1 / 122.8 / 169.4 / 13 / 325 | 37 / 19.2 / 65.8 / 46.4 / 270 |
| Fairlight Square            | 36.1 / 22 / 67.3 / 48.4 / 125   | 36 / 19.5 / 64.8 / 44.9 / 0   |

At Number 14 the old view was pulled in against his back by the wall behind it.

Known: in the square one seated regular still fills the lower left corner; she is not drawn by the crowd or the flatmates' rig. Trees, poles and awnings close to the lens are not cleared.

For `d22-drive`: the bearing is decided in one place in `CameraRig.tsx` (`way.heading`), on foot and at the wheel; `followRide` gives it the car's nose. `openCameraYaw` is gone, so the wrap round it becomes that call.

## Camera, first look (before any camera change)

Stills of the flat as it stands, one per playing size, in `docs/screens/t22-controls/before-flat-<size>.jpg`. Taken with a choice card up, without `origin/d21-bodies`, and not measured: they are the starting point for milestone 2, not proof of anything fixed.

- 390x844: the raccoon stands left of centre and half under the card; a pouffe and a dark shape fill the lower right; the room does not read.
- 1440x900: he is about a third of the screen's height, which is the "dominates the screen" the founder describes; a black object crosses the lower right corner of the lens.
- Every size shares one framing rule today; none is composed for its hold.
