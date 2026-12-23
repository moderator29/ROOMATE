# One action system: the contract

Ledger A-030 and A-036. Two halves on one page. The body side is the motion lane's and is written; the server side is the backend lane's and follows it below. First customers: sleep and sitting (motion), then hand-held actions (lane `d22-everyday`).

## Body side (motion lane, 22 December 2026)

An action is a raccoon doing one thing to one thing. Every action runs the same five phases, in this order, and the rig is in exactly one of them.

| Phase       | What the body does                                                                                           | Ends when                              |
| ----------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| 1. Approach | Walks to the thing's stand point. The mover does this; the rig only walks.                                   | He is within reach of the stand point. |
| 2. Align    | Turns and steps onto the exact spot and facing, feet planted (`footPlant.ts`). No sliding.                   | Spot and facing are met.               |
| 3. Enter    | The way in: sit down, get into bed, pick the prop up. One clip, scrubbed by the rig, not timed by the mixer. | The clip is at its end.                |
| 4. Hold     | The action itself, a loop with small life in it (breath, a shift, a sip).                                    | Released, finished or cancelled.       |
| 5. Leave    | The way in, backwards, to the stand point. Then he is free.                                                  | He stands on the stand point.          |

**What every thing must say** (data in `packages/content`, read through one function, never constants in a rig):

- `standAt`: where he stands to begin, and `facing` there. One per seat or side.
- `anchor`: where the body ends up (a seat, a pillow, a counter edge), and its measures in metres: seat height and depth, backrest and armrest, mattress height, pillow place. Today: `restFrameFor` (bodies' contract) with `front`, `across`, `pillowM`, `covered`.
- `enter` and `hold`: the clip names. `leave` is `enter` reversed unless it names its own.
- `cancelFrom`: the share of `enter` after which a cancel must finish the way in first. Before it, cancel reverses at once. In `hold` a cancel always goes straight to `leave`.
- `prop`, where one is held: which paw, the `grip` (bodies' `gripPaws`, media's `FOOD_PROPS`), where it comes from and where it is put back. The prop appears in phase 3 and is gone by the end of phase 5.
- `covered`, `changes`: what of the thing changes with him (a duvet turned back, a cushion dented, a door open) and whether it stays when he leaves (a slept-in bed does).

**Rules the body keeps**

- The server picks the seat and holds it. The body starts phase 2 only with a hold, and lets go only at the end of phase 5. Client side: `holds.claim`, `holds.release` (`net/holds.ts`); the rig never calls them, the action runner does.
- Phases 2 to 5 are measured from the TRUE position; another body's step aside is only drawing.
- An action that cannot be reached is refused in phase 1, with a reason the HUD can show. Nothing starts and stops half way.
- A second action asked for during one cancels it by the rule above, then starts. Never a cut.
- Everything a phase moves is on refs in the frame callback. No React state changes per tick.

**Worked example: sleep** (`scene/bedStage.ts`, `clips/bed.ts`). Approach to the bedside; align in three planted steps, duvet turned back; enter is `bed-in` (sit on the edge, yawn, feet in, elbow, down, cover up); hold is `bed-sleep`; leave is `bed-in` reversed, and the bed stays slept-in (`covered`, `changes`). Built and shot on the stage. Not built: `cancelFrom` (today a cancel reverses from wherever he is; the rule would be 0.5, once his feet are off the floor), and the hold calls, which nothing sends yet.

**Worked example: sit** (`scene/seatStage.ts`, `scene/seatedSpine.ts`, `clips/sit.ts`). Approach to the floor in front of the seat; align in four planted steps, looking over his shoulder; enter is `seat-in` (reach back, bend, drop, the cushion gives, lean back a touch too far, settle); hold is `seated`; leave is `seat-in` reversed, twice as fast if he has already been sent somewhere. His hip bone is pinned to the seat's own point every frame and his lean is found from his own back (`SEAT_SPINE`) against that seat's backrest (`reclineFor`). Lengths, for sleep too: `ACTION_SECONDS` (`packages/content/src/clips/actionLengths.ts`), `enter`, `leave`, `leaveHurried`. Not built: `cancelFrom` (today a cancel reverses from wherever he is), and the hold calls.

**Asked of `d22-everyday`:** each hand-held action is a `prop` plus an `enter` and `hold` clip; it needs no phases of its own.

## Server side (backend lane)

To be written by backend: who decides, what a hold is, what is sent and when.
