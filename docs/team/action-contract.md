# One action system: the contract

Ledger A-030 and A-036. Two halves on one page. The body side is the motion lane's and is written; the server side is the backend lane's and follows it below. First customers: sleep and sitting (motion), then hand-held actions (lane `d22-everyday`).

## Body side (motion lane, 22 December 2026)

Copied word for word from `f3c761875` on `t22-motion`, so the page is whole. Motion owns this half; a change to it is made there.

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

**Worked example: sit (not built yet; this is the plan).** Approach to in front of the seat; align with his back to it; enter is the sit-down for that seat's measures (hips to the backrest by `seatBody(who).back`, knees over the lip); hold is the seated loop with idle shifts, and takes a prop action on top (eat, phone); leave is the stand-up. `cancelFrom` 0.6.

**Asked of `d22-everyday`:** each hand-held action is a `prop` plus an `enter` and `hold` clip; it needs no phases of its own.

## Server side (backend lane, 22 December 2026)

Status: **agreed shape, not built**, except where it says "today". Today means built and tested on `t22-backend` (`docs/team/backend-contract.md` section 1, `apps/client/src/net/holds.ts`). Everything new sits behind one switch, `ROOM_SERVER_ACTIONS`, off by default; off, the game is as it is now.

### Who decides

The body decides how an action looks. The server decides whether it may start, whose the thing is, when the hold phase began and ended, and what it was worth. A client never says an action is finished, what it gave, or where anybody stands.

| Question                                  | Decided by                                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| May he start this, on that thing          | Server: the thing is in this place's own data, offers the verb, has a free seat, and he is near enough |
| Which seat or side                        | Server (today: `claimResult.seat`)                                                                     |
| That he has arrived                       | He says so; the server checks the distance against the pose it already holds (today)                   |
| How align, enter and leave look           | Body                                                                                                   |
| When hold began, and when it is completed | Server's clock, from the lengths in content                                                            |
| Needs, Coin, what the thing becomes       | Server, once, at the end of hold                                                                       |

### The hold across the five phases

One hold, from the pick to the end of leave. The room's `state.holds[slot]` carries it; `phase` there gains three values and one clock.

| Body phase  | `phase` in room state        | Begins when                                                                      | The server's timeout                                                                                                                                                 |
| ----------- | ---------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Approach | `approach` (today)           | `claim` is granted from further off                                              | `HOLDS.approachSeconds` (10 s), then `holdEnded: never-arrived` (today)                                                                                              |
| 2. Align    | `settled` (today)            | `claim` again within `HOLDS.arriveMetres` of the stand point                     | `ACTIONS.alignSeconds`, a few seconds: no `phase: enter` by then and the hold is let go                                                                              |
| 3. Enter    | `enter`                      | he sends `phase: enter`                                                          | The clip's length in content plus `ACTIONS.slackSeconds`. No `phase: hold` by then: the server moves it to `hold` itself if he is still connected, lets go if not    |
| 4. Hold     | `hold`, with `since`         | he sends `phase: hold`, not sooner than the enter clip's length after `enter`    | Renewed every `HOLDS.renewSeconds` as now; 45 s without one and it is let go (today). An action with a length ends itself: the server sends `actDone` at that length |
| 5. Leave    | `leave`, with `enteredShare` | he sends `phase: leave` (or `release`, which is the same with no leave to watch) | The leave clip's length plus slack, then the server removes the hold whether or not `release` came                                                                   |

- So a client that dies in enter frees the thing in at most the enter clip plus the slack plus the drop grace (`HOLDS.dropGraceSeconds`, 15 s, during which he may come back to the same hold). A client that dies anywhere else is covered by the row's own timeout. No hold can outlive its client by more than the longest of these.
- The leash (`HOLDS.leashMetres`) holds in every phase: he cannot be in `hold` on a sofa from across the room.
- The thing is his until the end of leave. Nobody else is given the seat while he is standing up out of it.

### What is sent

Intents in, phases out. No position, no time, no amount.

```ts
// in (today)
claim   { requestId, objectId, verb, seat? }        // pick; again on arrival; again every 15 s
release { objectId? }                               // end of leave, or giving up before align
// in (new)
phase   { objectId, to: 'enter' | 'hold' | 'leave' }

// out, to the asker (today)
claimResult { ok: true, requestId, objectId, seat, phase } | { ok: false, requestId, objectId, code, by? }
holdEnded   { objectId, seat, why }                 // gains 'thing-gone' and 'too-slow'
// out, to the asker (new)
phaseRefused { objectId, to, code: 'no-hold' | 'out-of-order' | 'too-soon' }
actDone      { objectId, verb }                     // a timed action reached its length: go to leave
actSettled   { objectId, verb, needs, coin?, purseVersion? }   // what the server settled

// out, to everybody, in room state
holds[slot] { objectId, seat, by, verb, phase, since /* room tick the phase began */, enteredShare }
things[objectId] { changes }                        // what stays after him: a slept-in bed, a dented cushion
```

- Phases only go forward, and `leave` may follow any of align, enter or hold. Anything else is `out-of-order` and changes nothing.
- A hand-held action is the same messages with the prop's own id as `objectId`; if he is seated, it rides on the seat's hold and has its own small clock. `d22-everyday` needs no message of its own.
- Unknown fields make a message invalid, as for every message through the gate.

### What a second player sees, and when

Only room state. On `approach` he sees a walk (the pose, as now) and may not take the seat. On `settled` he sees the align begin at the stand point from content. On `enter`, `hold` and `leave` his client starts the same clip, and because `since` is a room tick he starts it at the right point, also if he joined late or his patch came late. `enteredShare` on `leave` tells him which way out to draw (below). He never needs the actor's clip time, and gets no position the pose did not already give. He sees the change within one patch, 100 ms at the room's 10 a second, plus his own interpolation.

### Cancel, and what `cancelFrom` means on the server

The body may always stop: a `phase: leave` or a `release` is never refused. `cancelFrom` is the body's rule and the server does not enforce it. It means two things here:

1. When a `leave` arrives during enter, the server works out how much of the enter clip had run by its own clock and writes it as `enteredShare` (0 to 1). Every viewer compares that one number with the thing's `cancelFrom` from content and draws the same way out: reversed at once below it, the way in finished first above it. Nobody guesses from their own clip time.
2. The leave timeout is longer above it: the rest of enter, then leave, then the slack.

A cancel in approach, align or enter settles nothing. A cancel in hold settles nothing either, unless content marks the action as counting by the part done (half a plate eaten), and then the server works the part out from `since`.

### Disconnect, and the thing taken or moved

| What happens                                  | The server does                                                                                                                                                               | Settled                                                                         |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| His connection drops                          | Keeps the hold and its clock for `HOLDS.dropGraceSeconds`. Back in time: he reads his own phase from state and carries on. Not back: hold removed, viewers see him go (today) | A timed hold that reached its length while he was away is settled; else nothing |
| He walks past the leash                       | `holdEnded: walked-away` (today)                                                                                                                                              | As a cancel                                                                     |
| The thing is sold, removed or picked up       | Every hold on it ends with `holdEnded: thing-gone`; state shows `leave` with nothing to leave from, and the body plays its stand-up where he is                               | Nothing; whatever starting cost is given back                                   |
| The thing is moved (placed furniture)         | Refused while anybody holds it. The mover is told who                                                                                                                         | Nothing changes                                                                 |
| The room is closing (a drain before a deploy) | Holds that have reached their length are settled first; the rest end as a drop                                                                                                | As above                                                                        |

### Needs and rewards

- Settled only by the server, only at the end of hold, from the action's entry in content. Never in enter, never on a client's word, never twice.
- Needs settled by the server means the room keeps each player's needs, which it does not today (each client keeps its own). That is the real new state in this contract.
- Coin goes through the purse with the key `act:<purse sim day>:<verb>:<objectId>:<nth today>`, the pattern chore pay uses today, so a repeated message or a reconnect cannot pay twice. The chores the room already watches (`PURSE_SERVER_CHORES`) become the first actions, paying what they pay now.
- A cost (the can from the fridge) is taken at the start of enter and given back on `thing-gone` or a cancel below `cancelFrom`.

### What the server reads, and from where

Per thing and verb, from `packages/content` through the same one function the body uses: `standAt` and `facing` (for the arrival check), the lengths of `enter` and `leave` in seconds, the length of `hold` when it has one, `cancelFrom`, what it gives and costs, and `changes`. The lengths must be the numbers the clips are cut to; a guard test should fail when they differ. The server reads the place's own list of things, never one named flat.

### Devices as the first server customer

Setting a fan (`docs/team/devices-contract.md`, built behind `ROOM_SERVER_DEVICES`) is an action with no enter and no length: approach to the switch, align, one `deviceSet`, leave. It keeps its own message. What it takes from this contract is the stand point: "from the device's own room" becomes "from the switch's `standAt`" the day content gives a switch one.

### Tests it will carry

Two real clients on a real server. One acts and the other reads each phase with the same `since`; a late joiner starts part-way; phases out of order are refused; a client that goes silent in align, in enter and in leave frees the seat inside the stated time; a cancel either side of `cancelFrom` gives every viewer the same `enteredShare`; a finished hold pays once, also after a dropped socket and a repeated message; a thing removed mid-hold ends it for both; furniture held cannot be moved; with the switch off nothing new is sent or settled.

### Size and order

M. Order: the `phase` message and the three new phases with their timeouts (S, needs only the clip lengths in content); `things` changes; needs kept by the room; rewards. Sleep and sit can use the first step alone.
