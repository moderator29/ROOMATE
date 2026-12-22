# Flatmates the room runs: the contract (22 December 2026)

For the lanes that will draw this (bodies first, then scene and HUD), and for the coordinator to read before any room code is written. **The server half is built** (22 December) behind a switch, `ROOM_SERVER_FLATMATES`, that is off by default; off, a flat is exactly as it is today. The client half is not built and is the bodies lane's.

## The gap

In a shared flat each device simulates its own flatmates. Two friends in one flat see different raccoons on different sofas. The server's holds and elbow room know nothing of them, so a player can sit where the other player's screen shows a flatmate. Only the scripted comedy bits are shared, because the room already runs the comedy desk.

## The rule

**The server owns each flatmate's decisions.** `packages/sim`'s agents (`createAgents`, `stepAgents`) run once, in the flat's room, with the room's seeded generator and the room's sim clock. No device decides anything for a flatmate in a shared flat. The device still does what a device is for: it walks the body along the way it was given, blends the clips and sits it on the seat.

Alone, or offline, there is no room and nothing changes: the local sim runs as it does now.

## One interface for the client: `flatmatesSource`

The client change is a swap of source behind one interface, so nothing above it knows which is in use:

```ts
interface FlatmateView {
  id: CharacterId; // who
  activity: 'idle' | 'walking' | 'using'; // the sim's own three
  at: { x: number; z: number }; // where they were when this leg began
  to: { x: number; z: number } | null; // where this leg ends; null when not walking
  objectId: string | null; // the thing in use, or being walked to
  verb: InteractVerb | null;
  seat: number; // which seat of it
  since: number; // the room's sim minute the leg or the use began
}
interface FlatmatesSource {
  flatmates(): readonly FlatmateView[]; // a stable value between changes
  subscribe(listener: () => void): () => void; // fits useSyncExternalStore
}
```

- **`local`**: built from the device's own `AgentsState`, as now. Used with no room.
- **`room`**: built from `state.flatmates` in the room's state. Used in a flat's room when `state.flatmatesLive` is true.

`apps/client/src/net/flatmates.ts` is the `room` source, built and tested, in `net` only: it imports nothing from `scene/` and nothing in `scene/` imports it. `HouseConnection` binds it on join and unbinds it on leave.

**The exact call the bodies lane makes**, once, where it builds the flat's cast today:

```ts
import { flatmatesSource } from '../net/flatmates.ts';

const source = flatmatesSource(localFlatmates); // localFlatmates: the device's own sim, as a FlatmatesSource
const flatmates = useSyncExternalStore(source.subscribe, source.flatmates);
```

- `localFlatmates` is the one thing bodies writes: the device's `AgentsState` behind the same two functions (`flatmates()` and `subscribe()`), each agent as a `FlatmateView`.
- `source.flatmates()` answers the room's flatmates in a flat whose room runs them (`state.flatmatesLive`), and the device's everywhere else: solo, offline, a shared place, a server with the switch off. It changes over by itself on join and leave and tells its subscribers.
- In a room that runs them, **stop stepping the local agents**: `roomFlatmates.live` (same file) says so. Nothing else needs to know.
- A view with `staged: true` is in a comedy bit: play the stage's directions for that raccoon and ignore the view until it is false.
- A view that has not changed is the same object as last time, so a component per flatmate draws again only for its own.

## What the room publishes

In the room's state, `state.flatmates`: a map by character id of the eight fields above. Plus `state.flatmatesLive`: whether the room runs them (the switch).

**Targets and rest states, not per-frame positions.** A flatmate's entry changes only when:

- a walk **leg** begins: `at` is where they are, `to` is the next waypoint, `since` is now. The client walks its body from `at` to `to` at the walking pace, which is the pace the server steps it at, so the two arrive together;
- they **arrive and begin to use** a thing: `activity: 'using'`, `objectId`, `verb`, `seat`. The client seats the body with `restFrameFor(object, anim, seat)`, the same call it makes for a player's hold;
- they **stop**: `activity: 'idle'`, `to: null`.

A client that has drifted corrects at the next leg, because every leg starts from the server's `at`. A drift past a metre is snapped rather than walked.

**What is not published:** needs, mood, grievances, the path beyond the current leg, and anything said. A line a flatmate says is sent once as a message, `flatmateSaid { id, text }`, to everybody in the flat, and is a bubble, never a voice.

## Tick rate and size

|                                              | Value                                                             | Standing                                                                             |
| -------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| The room's tick                              | 10 times a second (`NET.tickHz`)                                  | as today                                                                             |
| Flatmates stepped                            | 5 times a second (every second tick, a 0.2 second step)           | built                                                                                |
| One step of a full flat's cast (four agents) | 0.04 ms mean (0.026 to 0.047 across five runs of a simulated day) | **measured** on this machine, in a loop with no room around it                       |
| The worst single step, engine cold           | 31 to 46 ms                                                       | **measured**, twice                                                                  |
| The worst single step, engine warm           | 3 to 10 ms                                                        | **measured**, five runs                                                              |
| State changes for the whole cast             | 0.42 a real second (913 over one sim day)                         | **measured**                                                                         |
| Bytes down per player for the flatmates      | 13 a second with three flatmates, 5 with two                      | **measured** with the load tool at 240 flats (below); the estimate had been 10 to 20 |

**The slow step, found.** It is the cast's very first step, and it is two things at once. All four flatmates make their first decision on it, each with a path search (`decide` and `navigate`, in `stepAgents`); and it is the first time the engine runs that code, so it runs it uncompiled. Warm, the same step costs 3 to 10 ms; cold it cost 31 ms in one run and 46 in another. Neither is longer than the room's tick, which is 100 ms (I wrote that it was in the first draft of this page, from a wrong tick rate), but a third of a tick is too much to take from a room that has only just opened. So the server runs a throwaway cast for 400 steps when it starts with the switch on (`warmFlatmates`), before any room exists. `flatmates.test.ts` holds the bound: over a simulated day, after warming, no step takes more than a third of a tick of processor time, and the mean stays under a millisecond.

**Cost at 240 flats, measured with the load tool** (22 December, 07:17 UTC, `tools/load/run.sh 2610 12 "240:0"` with `LOAD_PER` and `ROOM_SERVER_FLATMATES` set, one 12 second window each, one process, inside the render lock so no page was drawing; another lane's typecheck was running beside it at the end, machine load 1.9 to 2.9):

| 240 flats, each with | Flatmates the room runs in each | Switch | Cores used | Mean tick | Worst tick | Bytes down per player a second |
| -------------------- | ------------------------------- | ------ | ---------- | --------- | ---------- | ------------------------------ |
| 1 player             | 3                               | on     | 0.459      | 0.069 ms  | 2.92 ms    | 247                            |
| 1 player             | none                            | off    | 0.329      | 0.037 ms  | 2.16 ms    | 234                            |
| 2 players            | 2                               | on     | 0.427      | 0.060 ms  | 4.25 ms    | 458                            |
| 2 players            | none                            | off    | 0.387      | 0.041 ms  | 2.20 ms    | 453                            |

What it says, against what was estimated:

- **Processor: 0.13 of a core more for 720 flatmates (one player a flat), 0.04 more for 480 (two players).** I estimated 0.05 for the first case from the bare loop; **the measurement is two and a half times that.** The loop timed the step alone. A room also writes the changes into its state and encodes them for each client, and these twelve seconds are a flat's first, when every flatmate sets off at once. Use the measured figures: 0.18 ms of processor a second for each flatmate in the first case (0.13 of a core over 720), 0.08 in the second (0.04 over 480).
- **Bytes: 13 more a second per player with three flatmates, 5 more with two.** The estimate was 10 to 20. Against 234 to 453 a second already sent, it is a few per cent.
- **The tick:** the mean rose by 0.02 to 0.03 ms and the worst stayed under 5 ms, with the server warmed at start. No tick came near the 100 ms it has.
- **A full flat costs nothing:** four players leave no bed for a flatmate, so the room runs none. The cost is highest for a player alone waiting for a friend.
- One window each, on a shared machine. It is a first reading: enough to correct the estimate, not enough to plan a fleet on.

## Who is in the cast

The sim's own rule, `flatCast(sleeps, seed, playerCharacter)`: the flat sleeps four; a player who is one of the flatmates takes that flatmate's place; when the flat is full one flatmate makes way, drawn from the seed. With several players the same rule is applied for all of them: the cast is the flatmates whose character no present player is playing, fewer by one for every player beyond the beds left.

- A player **joins** as a character the room is running: that flatmate walks to the door and is gone from `state.flatmates`. No two of one raccoon.
- A player **leaves**: their flatmate is back at once, at a spawn point, with fresh needs.

## Holds and elbow room

One list of who has what. The room merges the two it has:

- A flatmate using or walking to a thing holds it in the agents' own reservations. `claimHold` counts those as taken: a player's claim on a seat a flatmate has is refused `taken`, with `by` the flatmate's character id.
- A player's hold is put into the reservations the agents are stepped with, so a flatmate never chooses a seat a player has.
- Elbow room is the same two functions: `hasElbowRoom` over the merged reservations, and `placeIsFree` with every other body, flatmates through `bodyOfAgent`.
- There are no ties: the room decides one thing at a time, so whoever asked first has it.
- `state.holds` stays players only. A flatmate's seat is read from `state.flatmates`.

## A late joiner

Receives the whole of `state.flatmates` with the first state, like every other part of the room: where each flatmate was when their leg began, where it ends, and since when. A walking flatmate is placed along the leg by `since`; a seated one is seated.

## Comedy's casting

One desk, in the room, as today. What changes is that the bodies it casts are the room's:

- A stage names flatmates by character id and players by session id. Both mean the same body on every screen, because the room runs both.
- While a bit runs, the flatmates in its cast are **staged**: the room stops stepping them and publishes nothing new for them; every client plays the stage's directions, as it does now. When the outcome has played they are released where the bit left them, and that position is the next `at`.
- The desk casts only flatmates who are in the room's cast and at home, so a bit cannot star a raccoon a player is playing or one who made way.
- The comedy's own held flat (`FlatHold`) keeps the needs the bits read. It is a second, coarser copy of the flatmates' needs beside the agents', and has been since before this; making it one is not in this cut.

## Alone, and empty

- **One player in a flat's room** (hosting, waiting for a friend): the room runs the flatmates all the same. A room is shared the moment it exists.
- **No room** (solo play, offline): the local sim, unchanged. `flatmatesSource` is `local`.
- **The room empties**: stepping stops. Nothing is simulated for nobody. When somebody comes back within the room's five minutes, the flatmates carry on from where they stood, with the clock as it now reads.
- **The room closes**: the flatmates are not saved with the home in this cut. The next room starts them at the spawn points with fresh needs. Their grudges and fondness, which the local game does keep, are the first thing to add after.

## The known limit of this cut: the flatmates see one player

`stepAgents` takes one player (`player: { id, x, z } | null`), and `packages/sim/src/ai` is not this lane's to change. The room passes **the player who has been in the flat longest**. Exactly what every other player loses, from reading the two places the sim uses that player:

1. **On arriving at a thing with no seat of its own** (a run of counter, a mirror, the bins), a flatmate takes a last look at who is standing in the place (`placeIsFree`). It sees the other flatmates and the one player. A second player standing there is not seen: the flatmate may stop and work on top of them.
2. **In choosing what to do** (`decide`), a flatmate knows who else is in the flat and where: the others and the one player. A second player is not company to seek out and not a crowd to avoid; nothing a flatmate chooses is because of them.

What a second player does **not** lose: their seats. Every player's hold is in the list the flatmates choose from, so no flatmate takes a seat any player has, and no player is given a seat a flatmate has. And nothing breaks: a day with a second player in the flat leaves every flatmate's needs as real as the same day without (`flatmates.test.ts`).

### The smallest sim change that lifts it (proposed; not made, and not this lane's to make)

All of it is in `packages/sim/src/ai/agents.ts`. Nothing else in the sim needs to change, because the two functions the player is handed to already take lists.

**1. The input gains a list, and keeps the one.**

```ts
export interface AgentsStepInput {
  // ...as today...
  /** Where the player is. Kept: the local game passes this and nothing else changes for it. */
  readonly player: { readonly id: string; readonly x: number; readonly z: number } | null;
  /**
   * Every player in the flat, for a caller that has more than one. Given,
   * it is used instead of `player`.
   */
  readonly players?: readonly { readonly id: string; readonly x: number; readonly z: number }[];
}
```

**2. One helper, read in the two places `input.player` is read today.**

```ts
/** Everybody with a body who is not a flatmate. */
function playersIn(
  input: AgentsStepInput,
): readonly { readonly id: string; readonly x: number; readonly z: number }[] {
  return input.players ?? (input.player === null ? [] : [input.player]);
}
```

- In the arrival check (about line 393), `...(input.player ? [input.player] : [])` becomes `...playersIn(input)`: the list goes to `placeIsFree(who, object, anim, bodies)`, whose `bodies` is already `readonly Body[]`. Signature unchanged.
- In the decision (about line 651), the same replacement inside `occupants`, which goes to `decide(def, agent, world, reservations, rng)` through `AiWorld.occupants`, already a list. Signature unchanged.

**3. Tests to add beside it** (`agents.test.ts`): with two players passed, a flatmate does not settle at a thing with no seat while the second is standing in the place; `players` of one behaves exactly as `player`; `players` left out behaves exactly as today, step for step (the local game's guarantee).

**What it does not change:** `stepAgents`' signature, `createAgents`, `flatCast`, the local game's call, any saved state. The room would then pass `players` (everybody present) and stop choosing one. Three lines of sim and the tests; an hour, for whoever owns `packages/sim/src/ai`.

## The agents' household

`stepAgents` takes and returns a `HouseholdState`. With `PURSE_SERVER_HOUSEHOLD` on it is the room's own book, so a flatmate's tidying cleans the one flat everybody reads. With it off, the agents get a household of their own that nothing else reads.

## The switch

`ROOM_SERVER_FLATMATES=1`, off by default, shown in `/health` under `switches` and held off by `defaults.test.ts`. Off: no agents are created, `state.flatmates` is empty, `state.flatmatesLive` is false, holds and elbow room are players only. It does not depend on the purse switches.

## Proof, before it is called built

1. Two bot clients in one room read the same flatmate on the same seat of the same sofa at the same tick.
2. A player cannot hold a seat a flatmate has, and a flatmate never takes a seat a player holds.
3. A late joiner reads the same flatmates as somebody there from the start.
4. Switch off: the room's state and every existing test are as they are today.
5. The step's cost and the bytes sent, measured with the load tool at 240 flats: done, in the table above.

## What would be saved with the home (pending; nothing in `supabase/` yet)

Flatmates are not saved in this cut: the next room starts them at the spawn points with fresh needs and no history. When they are, it is one more field in the home's record (`apps/server/src/home/record.ts`), which is already one `jsonb` body in the `homes` table, so **no new table and no new column**: the migration note is "the body gains a key". The shape:

```ts
flatmates?: {
  [characterId: string]: {
    needs: Needs;                 // the sim's own, as it stands
    mood: Mood;
    grievances: Grievance[];      // `packages/sim/src/ai/types.ts`: aboutId, kind, objectId, day
    fondness: Fondness[];
    relationships: Relationship[];
  };
}
```

- Kept: what makes a flatmate the same raccoon next time. Where one of those names a player (a grievance's `aboutId`), it is saved as their **purse id**, never session ids, which do not outlive a room; the room maps a purse to its session on the way in and back on the way out.
- Not kept: where they stood, what they were walking to, their path and their seat. A room that reopens starts everybody at a spawn point deciding afresh, with the needs they had.
- Bounded: the sim already caps and decays grievances and fondness; the record keeps what the sim keeps and no more.
- Read with `.default({})`, so a home saved before this reads as a flat with fresh flatmates.

## Open, for the coordinator

- `stepAgents` taking several players: who makes that change, and when. The limit above is what it costs until then.
- Settled: the shared protocol's character list has no `bosslady` because she is not playable yet (`playable: false` in content, with the landlord). The room names a flatmate as content does, so she is carried all the same. `apps/server/src/roster.test.ts` holds the two lists together: every playable character is in the protocol, and the two left out are named.
