# Flatmates the room runs: the contract (22 December 2026)

For the lanes that will draw this (bodies first, then scene and HUD), and for the coordinator to read before any room code is written. **Nothing here is built.** It is behind a new switch, `ROOM_SERVER_FLATMATES`, that will default off; off, a flat is exactly as it is today.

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

`apps/client/src/net/flatmates.ts` (mine, in `net` only, like `net/holds.ts`) will be the `room` source. Choosing between the two and drawing from them is the bodies lane's.

## What the room publishes

In the room's state, `state.flatmates`: a map by character id of the eight fields above. Plus `state.flatmatesLive`: whether the room runs them (the switch).

**Targets and rest states, not per-frame positions.** A flatmate's entry changes only when:

- a walk **leg** begins: `at` is where they are, `to` is the next waypoint, `since` is now. The client walks its body from `at` to `to` at the walking pace, which is the pace the server steps it at, so the two arrive together;
- they **arrive and begin to use** a thing: `activity: 'using'`, `objectId`, `verb`, `seat`. The client seats the body with `restFrameFor(object, anim, seat)`, the same call it makes for a player's hold;
- they **stop**: `activity: 'idle'`, `to: null`.

A client that has drifted corrects at the next leg, because every leg starts from the server's `at`. A drift past a metre is snapped rather than walked.

**What is not published:** needs, mood, grievances, the path beyond the current leg, and anything said. A line a flatmate says is sent once as a message, `flatmateSaid { id, text }`, to everybody in the flat, and is a bubble, never a voice.

## Tick rate and size

|                                              | Value                                                                                      | Standing                                                                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| The room's tick                              | 20 times a second (`NET.tickHz`)                                                           | as today                                                                                                                                     |
| Flatmates stepped                            | 5 times a second (every fourth tick, a 0.2 second step)                                    | proposed; decisions are by the sim minute and do not need more                                                                               |
| One step of a full flat's cast (four agents) | 0.041 ms mean, at 20 steps a second for one sim day                                        | **measured** on this machine, 22 December, in a loop with no room around it                                                                  |
| The worst single step in that run            | 45.9 ms                                                                                    | **measured**; one, and likely the first path search. It must be looked at before the switch is recommended: it is longer than a tick         |
| State changes for the whole cast             | 0.42 a real second (913 over one sim day: 341 changes of activity or target, 572 new legs) | **measured** in the same run                                                                                                                 |
| Bytes down per player for the flatmates      | about 10 to 20 a second                                                                    | **estimated**: 0.42 changes of roughly 25 to 45 bytes each. For scale, a player is sent 941 bytes a second today (`SCALE-PLAN.md` section 3) |

**Cost at the scale in `SCALE-PLAN.md`** (240 flats, 960 players, one process, 0.51 of a core measured): four agents at five steps a second is 240 x 5 x 0.041 ms, about 50 ms of each second, **about 0.05 of a core, a tenth more** (estimated from the measured step; at the full 20 steps a second it would be 0.2 of a core, which is why five). This is to be measured with the load tool, switch on, before anybody relies on it.

## Who is in the cast

The sim's own rule, `flatCast(sleeps, seed, playerCharacter)`: the flat sleeps four; a player who is one of the flatmates takes that flatmate's place; when the flat is full one flatmate makes way, drawn from the seed. With several players the same rule is applied for all of them: the cast is the flatmates whose character no present player is playing, fewer by one for every player beyond the beds left.

- A player **joins** as a character the room is running: that flatmate walks to the door and is gone from `state.flatmates`. No two of one raccoon.
- A player **leaves**: their flatmate is back at the next sim hour, at a spawn point.

## Holds and elbow room

One list of who has what. The room merges the two it has:

- A flatmate using or walking to a thing holds it in the agents' own reservations. `claimHold` counts those as taken: a player's claim on a seat a flatmate has is refused `taken`, with `by` the flatmate's character id.
- A player's hold is put into the reservations the agents are stepped with, so a flatmate never chooses a seat a player has.
- Elbow room is the same two functions: `hasElbowRoom` over the merged reservations, and `placeIsFree` with every other body, flatmates through `bodyOfAgent`.
- Who wins a tie: the player. A claim that lands in the same tick a flatmate chose the seat is granted, and the flatmate re-decides.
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

## What the sim cannot do yet

- **`stepAgents` sees one player** (`player: { id, x, z } | null`). The room will pass the player nearest each decision's subject, which for the whole step means one: the longest-present player. A flatmate reacting to the second player's mess needs the sim to take a list. That is a change in `packages/sim/src/ai`, bodies' and motion's ground, and is asked for here, not made.
- **The agents' household.** `stepAgents` takes and returns a `HouseholdState`. With `PURSE_SERVER_HOUSEHOLD` on it is the room's own book, so a flatmate's tidying cleans the one flat everybody reads. With it off, the agents get a household of their own that nothing else reads.

## The switch

`ROOM_SERVER_FLATMATES=1`, off by default, shown in `/health` under `switches` and held off by `defaults.test.ts`. Off: no agents are created, `state.flatmates` is empty, `state.flatmatesLive` is false, holds and elbow room are players only. It does not depend on the purse switches.

## Proof, before it is called built

1. Two bot clients in one room read the same flatmate on the same seat of the same sofa at the same tick.
2. A player cannot hold a seat a flatmate has, and a flatmate never takes a seat a player holds.
3. A late joiner reads the same flatmates as somebody there from the start.
4. Switch off: the room's state and every existing test are as they are today.
5. The step's cost and the bytes sent, measured with the load tool at 240 flats, in `SCALE-PLAN.md`.

## Open, for the coordinator

- The 45.9 ms worst step: is a path search that long acceptable once, or must searches be spread over ticks? I will find which call it is first.
- Whether flatmates should be saved with the home in this cut, so a flat's grudges outlive its room. I have left it out to keep the first cut small.
- `stepAgents` taking several players: who makes that change, and when.
