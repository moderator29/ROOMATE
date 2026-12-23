# Handoff: film-check (character flow, for the films and the game)

23 December 2026. Everything here is pushed. Nothing of mine is running.

## In the shared branch already

- Corners: he slides round what sticks out instead of stopping dead (`packages/sim/src/world/collision.ts`).
- Late arrivals: a body whose model comes late is drawn like any other (`scene/clipActions.ts`).
- The walk: every stride puts its foot down (`scene/walk/walkRig.ts`).
- Heads: who speaks and who listens look at each other, a look is let go of softly, nobody lays his head on his shoulder (`scene/motionLife.ts`, `scene/acting/castActing.ts`).
- The sleeper's arm and breath, the snow on parked cars, the map card and list, the 15 seconds on "Still looking", the road to the Old Lanes.

## The candidate: branch `t23-films-shadow`, on `d700994ef`

What it does:

- One soft shade under everybody's feet, standing, walking or seated, carried by the rig itself (`shadeStood` and `shadeFeet` in `CharacterRig.tsx`). The homes' own patch (`BodyShades`) lay where he had been a frame ago and is gone; a home still says how dark it is (`feetShade.ts`).
- On the lowest graphics setting the street's larger patch is laid after he is drawn, and 17 cm beside him instead of 48.
- Listening on a seat, his paws rest on his thigh and the seat (`REST.seat.paws.clips`).

Seen: `docs/screens/d23-film-check/shade-at-the-feet.jpg`. Above: flat standing, flat walking, street standing, street walking. Below, first two: the same street moments without it.

Not seen in a picture: the lowest graphics setting, a friend's home, the loft, the shade under a chair, the resting paws in the game.

Not done: **the whole suite has not passed on it.** The first run stopped at two type errors; they are cured in the last code commit. Run types, lint and tests on it before it is joined. It costs one draw call for each raccoon near the camera where the homes had one for all.

## Open

1. Things lying on a table that fades out before the camera stay in the air. The homes lane has it.
2. Feet go a little through a car's carpet.
3. A road sign close to the camera is not cleared from in front of the player on Market Row (seen at x -20, z 17.6, looking east).
4. A head starts to turn at full speed: a frame or two of start would be softer (`LOOK_AT.rate`).
5. At a run at 20 frames a second a few of the cast can miss one landing and catch the next.
6. The notebook shrinks away between open paws when it is put away.
7. `docs/team/t23/patches/what-stands-at-a-wall-goes-with-it.patch` (the washbasin) waits for the homes lane.

## How to look

- `scene/wholeRig.testkit.ts` plays the whole rig in node, at any frame rate (`step`). Most of the faults above were found there.
- For a picture, stand him where `isWalkable` says he can stand. Put inside a table, the game fades the table and he looks broken.
- The player's camera looks down steeply: a face turned away from it seems to look at the ceiling. Look from his eye height before believing it.

Branches that can be forgotten: `t23-films-next` and `t23-films-sleeper` (local only, both contained in the above).
