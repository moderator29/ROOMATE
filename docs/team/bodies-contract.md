# Seats, beds and doors: what `motion` builds on

From lane `bodies` (branch `d21-bodies`), 22 December 2026. `bodies` says where a seat, a bed or a door is and what blocks. `motion` says how a raccoon gets there and what they do. Metres and radians, 0 faces +Z, unless it says degrees.

## A seat

```ts
import { freeSeat, restFrameFor, seatsTaken, type RestFrame } from '@roomate/sim';
const seat = freeSeat(object, 'sit', seatsTaken(reservations, object.id, me));
const frame = seat === undefined ? undefined : restFrameFor(object, 'sit', seat);
```

- **In a flat the server picks the seat.** It keeps the reservations (one player to a seat, bed or appliance) and returns the seat in `claimResult`. That answer is the seat: pass it to `restFrameFor`, and if it differs from the one predicted, move to the server's. If the claim is refused, nobody sits.
- `freeSeat` above is only for choosing which seat to ask for and for predicting while the answer is on its way. Never seat a body on its result alone where there is a server.
- `frame.head` (x, z): the seat's own point on the cushion. `frame.facing`: out of the furniture.
- Cushion height: `frame.origin.y + REST.sitSink`. Data: `RestAnchor.surfaceY` in content; it matches the drawn cushion within 5.5 cm for every seat, held by `scene/clips/seatSweep.test.ts`.
- `frame.front`: metres from that point to the front edge, or `'along'` for a seat the legs lie out on. The knees must pass it.
- `frame.back`: metres from that point back to what his back rests on; absent with nothing there. `seatOrigin` puts his back on it, and moves him forward only as far as his knees need.
- `frame.hipOver`: how high his hip bone rides over a soft cushion (0.09, dented). Absent on a hard seat, which is `REST.sitHipOverSeatM`.
- `seatMeasure(object, seat)`: a seat's cushion height, back and lip in one call. The sizes to build to are `REST.seat.cut` and `REST.cutFor`.
- `frame.exact`: a car or cabin seat. The clip carries the hips; do not refit.
- Never place a sitter from a clip's own root. `seatOrigin(frame, hip)` in `scene/restFit.ts` gives the origin that puts these hips on this cushion, for any body and any clip.
- After the mixer, in this order: `bendLegs` (`scene/seatedLegs.ts`), then `restPaws` (`scene/pawGrip.ts`) when the paws are empty. `CharacterRig` does this already. A new sitting clip needs `seat: true` and gets both.
- Tail: `roomateFurTuck` stands it up beside his left hip, clear of the backrest; it follows the sit weight. Do not weight a tail to a thigh.

### What the seated pose still needs (motion)

The founder's bar is a body that has sat down, not a doll put on a seat. Placement, knees, feet, paws and tail are done after the clip; the clip owns everything above the hips:

- **Lean back.** Thighs are short (0.17 to 0.22 m) and must reach the front edge, so the hips cannot go further back: on the flat's sofa the loose cushions leave a seat 0.30 m deep and his back already meets them low down. The gap is at the shoulders. Tip the spine back about 10 to 15 degrees over its lower joints and bring the head forward again by most of it, so he looks ahead.
- **Slump.** A little forward curve in the upper spine, shoulders down. Weight on one hip, changing now and then.
- **Seats with no back** (stool, step, bench end): no lean; elbows towards the knees.
- Turn the spine only. Leave hips, thighs, shins and feet to `bendLegs`: it bends the knee at the front edge, hangs the shin and lets the toes drop when they cannot reach the floor. A leg swing belongs in `bendLegs` as an input; ask and I will add it.
- `back` in `SEAT_BODY` is each body's depth behind the hip; `clips/seatFit.test.ts` fails if a lean goes through a cabin backrest.

To approach: walk to `interactSpot(object)`, turn until the back is to the seat, then blend `rest`. `REST.settleSeconds` and `REST.riseSeconds` are yours to change.

## A bed

`restFrameFor(object, 'lie', 0)`, the same for a bed and a sofa, whichever way it is turned:

- `head`: the pillow's point. `facing`: from head to feet. The surface top is `origin.y - REST.lieLift`.
- `front`: metres from the pillow to the foot of the mattress (on a sofa, to its far end).
- `across`: the width under him, square to `facing`, twice the way to the nearer side. On a sofa that is its depth, never its length. `across / 2` out from his line is the edge he sits on to get in.
- `pillowM`: how high the drawn pillow or cushion stands over that surface, before a head squashes it. Data: `RestAnchor.pillowM`.
- `scene/clips/bedSweep.test.ts` holds all of these to the drawn furniture, in every interior.

One sleeper to a bed (`restCapacity`). On a sofa the back stands on one side of him, so he gets in from the front only.

How they get in, sleep, turn over and get up is yours: `lieStage` in `scene/restFit.ts`, `scene/duvet.ts`, `scene/bedClip.ts` and the `lie*`, `breath*` and `cover` numbers in `REST`. I am not editing any of those. Keep the body inside `across`, the head on `head`, and the feet inside the mattress.

## A door

- The sim decides. A door that may not be entered is a solid box in the room's obstacles. A doorway anyone may use has no box; its leaf is tied to where bodies are.
- Closed blocks; it opens before a body can touch it (`openAtLeast`); it never swings through or shuts on a body (`clearAngle`); one that is locked stays shut (`opensOnApproach`). Tests: `scene/doorSweep.test.ts`.
- Every body must mount `CharacterRig`, which reports it in `scene/bodiesHere.ts`. A body drawn another way must call `bodyHere` itself, or doors will not see it.
- Turn a leaf only through `clearAngle(objectLeaf(door, hinge), inwardSide(door), angle, bodies)`.
- To knock: stand at `knockSpot(door, characterId)`, face its `facing`, play `door-knock`. Raps are `DOOR_KNOCK_RAPS`; the sound file already holds all four, so play it once. The player's own version is `game/playerKnock.ts`. The door waits while the clip plays.
- If you add an open-the-door reach, start it no later than `AUTO_DOOR.reach` (1.7 m; inward doors a little sooner, `inwardReach`).

## Two bodies, one place

`packages/sim/src/ai/elbowRoom.ts`: nobody starts using a thing from where another body is (`AI.elbowRoomM`). Any new action must pass `hasElbowRoom` when chosen and `placeIsFree` on arrival. Vehicles stop for anyone reported by `reportCharacters` (`world/presence/characterSpots.ts`) and are solid through `withVehicles`.

## Files in `scene/` I am changing

Mine; please ask first: `restFit.ts` (only `seatOrigin` and `fitRestFrame`), `seatedLegs.ts`, `pawGrip.ts`, `tailWeights.ts`, `furLife.ts`, `leafClear.ts`, `bodiesHere.ts`, `autoDoors.ts`, `AutoDoors.tsx`, `camera/indoorArm.ts`, and the seat, door and arm sweep tests.

Shared: `CharacterRig.tsx`. My part is the block after the mixer that bends the legs, lays the paws and sets the tail, plus `spot` for the doors. Clip choice, blending, gait, gestures and the lie stages are yours. My edits there are finished except for fixes to that block. `LocalPlayer.tsx`: my part is `stepKnock` and `withVehicles`. The walk up to a knock is `knockWalk`, offered to `resolveDrive` (`input/drive.ts`) as an approach; it never moves him by itself.

Yours: `clips/acting.ts` and every other clip, `scene/gait.ts`, `motionLife.ts`, `clipPose.ts`, the duvet and the bed. In `clips/travel.ts` and `clips/knock.ts` please keep the timings the doors and cabin read.
