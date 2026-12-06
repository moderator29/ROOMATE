# MULTIPLAYER

Colyseus 0.18 on Node, `@colyseus/sdk` in the browser (`CLAUDE.md` §7).
This document describes the real `HouseRoom` first, then what Gate 1 still
owes, then how the shape survives a hundred destinations.

---

## 1. The server as built

`apps/server/src/index.ts`

| Route              | Behaviour                                                                                                                                                                                                                                                                                     |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /health`      | `{ ok, rooms, players, maxPlayersPerRoom, uptimeSeconds, at }`. Railway's probe and the client's reachability check.                                                                                                                                                                          |
| `POST /rooms`      | Mints a room code with `crypto.randomInt` (never `Math.random` — a guessable code is a way into someone's flat), retries up to 8 times on collision, creates the room, returns `{ code, roomId }`. Rate limited to 20 per IP per minute, with a sweep so the budget map cannot grow for ever. |
| `GET /rooms/:code` | Lets the client tell "no such house" from "house is full".                                                                                                                                                                                                                                    |

CORS is allow-listed from `ALLOWED_ORIGINS`, plus localhost and
`*.vercel.app` previews. The websocket itself is not subject to CORS, which is
noted in `SECURITY.md` §3 as a thing to fix with an origin check at join.

One room type: `gameServer.define('house', HouseRoom).filterBy(['code'])`.

### `HouseRoom`

| Constant       | Value                                                         | Source                                                                         |
| -------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Tick           | 100 ms (`NET.tickHz = 10`)                                    | `packages/shared/src/protocol.ts`                                              |
| Patch rate     | 100 ms, deliberately equal to the tick                        | a patch between ticks carries nothing new                                      |
| Max clients    | 4 (`NET.maxPlayers`)                                          | the demo cast                                                                  |
| Message budget | 40 messages per client per second                             | `RATE_LIMIT`                                                                   |
| Flood strikes  | 5 over-budget windows, then `client.leave(4290)`              | a client hammering past its allowance is a rewritten client, not a bad network |
| Cooldowns      | emote 700 ms, interact 400 ms                                 | broadcast actions cost everyone                                                |
| Room ceiling   | 250 concurrent houses per process                             | `MAX_ROOMS`, checked via `matchMaker.query`                                    |
| Fridge         | opens for 4000 ms then shuts itself                           | `FRIDGE_OPEN_MS`                                                               |
| Reconnection   | 60 seconds, unless the client left with `CloseCode.CONSENTED` | `allowReconnection(client, 60)`                                                |

State (`apps/server/src/rooms/schema.ts`):

```
HouseState { code, players: MapSchema<PlayerState>, fridge: FridgeState }
PlayerState { sessionId, name, characterId, x, z, facing, speed,
              lastSeq, level, xp, isHost, connected }
FridgeState { open, openedBy, closesAt }
```

`connected` exists so a dropped player's row stays in the Roommates panel with
a dimmed dot instead of vanishing. `isHost` is the crown, and `#passTheCrown`
hands it to the longest-standing player when the host leaves.

### The protocol

`packages/shared/src/protocol.ts` is the only place either side learns the
wire format, so they cannot drift.

| Direction | Name        | Payload                                           | Validation                                                                                            |
| --------- | ----------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| C→S       | `move`      | `{ seq, x: -1..1, z: -1..1, run }`                | `moveIntentSchema`, then `seq <= lastSeq` is dropped so a reordered packet cannot rewind a raccoon    |
| C→S       | `interact`  | `{ objectId (<=48 chars), verb: open/close/use }` | `interactIntentSchema` + cooldown + a 1.2 m range check against the object's `interactAt`             |
| C→S       | `emote`     | `{ mark: alert/question/heart/zzz }`              | `emoteIntentSchema` + cooldown                                                                        |
| C→S       | `ping`      | `{ t }`                                           | echoed verbatim in `pong`, so the two clocks never have to agree                                      |
| S→C       | `simEvents` | `SimEvent[]`                                      | a discriminated union on `kind`: `fridgeOpen`, `fridgeClose`, `emote`, `need`, `clock`, `interaction` |
| S→C       | `toast`     | `{ text (<=120), tone }`                          |                                                                                                       |
| S→C       | `pong`      | `{ t }`                                           |                                                                                                       |

`simEventSchema` is batched as an array so one tick can carry several events,
and an unknown `kind` is dropped by an older client rather than breaking it.
That is the extension point every new system should use.

### The tick

```
for each player:
  input = pending.get(sessionId) ?? { x:0, z:0, run:false, seq:lastSeq }
  next  = stepMovement(current, input, dt, obstacles)   // the same function the client predicted with
  if isWalkable(next, MOVEMENT.radius, obstacles): commit position
  commit facing, speed, lastSeq
  pending.delete(sessionId)        // exactly one input consumed per tick
close the fridge if its timer expired
```

One input per tick is the anti-cheat: a client that sends at 100 Hz gains no
ground. `stepMovement` clamps stick length to 1, so a hand-written client
cannot ask for more than full tilt. The `isWalkable` re-check after the step is
belt and braces — the step already refuses illegal moves.

---

## 2. The client side as built

- `apps/client/src/net/connection.ts` — join, reconnect, error surfacing.
- `apps/client/src/net/reconcile.ts` — `pruneAcknowledged`, `replay`,
  `correct`. Under 0.02 m: leave it alone. Between that and
  `NET.reconcileSnapMetres` (1.5 m): ease at 8 units per second, frame-rate
  independent. Over it: snap, because at that distance the player is already
  somewhere they cannot be. Facing and speed are never taken from the server
  for the local player — the server's copy lags by a round trip and taking it
  would fight the stick.
- `apps/client/src/net/snapshots.ts` — a 16-entry ring per remote raccoon,
  sampled at `now - NET.interpolationDelayMs` (150 ms), angles interpolated
  the short way round. Nobody teleports.
- Both are pure and both have tests (`reconcile.test.ts`, `snapshots.test.ts`).

This is a correct, conventional client-prediction stack. It is the strongest
networking code in the repository.

---

## 3. The honest gap: the server does not simulate the game

The server owns position and a fridge boolean. **Everything else a player sees
— the clock, the five needs, the household balance, cleanliness, rent, quests,
the event director, speech — runs in `apps/client/src/game/localGame.ts`, in
the player's own tab.**

Consequences:

1. Four players in one room see four different clocks, four different need
   values and four different quest states. Nothing reconciles them.
2. A player can edit their own needs and money by editing memory. There is
   nothing to detect it because there is no server copy.
3. `PlayerState.level` and `PlayerState.xp` exist on the wire and are never
   written by anything.
4. The `need`, `clock` and `interaction` members of `simEventSchema` are
   declared and never emitted.

`localGame.ts`'s own header calls itself "the seam" and says swapping it for a
server-backed `GameApi` is the whole job. It is right, and that job belongs to
**Gate 1**, not Gate 2: a demo where two phones disagree about the time is a
demo that fails in front of the founder.

### The fix, concretely

Move the loop into `HouseRoom`:

```ts
// HouseRoom, per tick (100 ms)
this.#sim = stepHouse(this.#rules, this.#sim, TICK_MS / 1000);
// stepHouse is pure, lives in packages/sim, and composes the existing
// tickClock / stepNeeds / stepHousehold / stepQuests / rollEvent calls
```

Add to `HouseState`: `day`, `minuteOfDay`, `phase`, `balanceMinor`,
`cleanliness`, and per-player `hunger`, `energy`, `hygiene`, `social`,
`sanity` as `uint8` (0–100). That is 5 bytes per player of patch, nothing.
Emit the already-declared `need`, `clock` and `interaction` events. Keep
`localGame.ts` as the **offline** adapter, calling the same `stepHouse`, so
there is one implementation and one set of tests.

---

## 4. Room codes

`packages/shared/src/roomCode.ts`: four letters from a 19-consonant alphabet
(no vowels, so a code cannot spell a word in any language that needs them; no
I, O, Q, Y), 130,321 combinations, with a deny list of consonant skeletons
that still read badly. Minted server-side from `crypto.randomInt`, validated
by `roomCodeSchema` on both `onCreate` and the HTTP routes, and checked
against `isUsableRoomCode` so a client cannot create a room under a code the
server would never issue.

At 250 rooms per process the collision rate is negligible and the 8-attempt
retry loop is ample. **Codes are capability tokens**: anyone with the four
letters is in the flat. For a private flat later, add an optional
host-approved join (`SECURITY.md` §5).

---

## 5. Reconnection

Current behaviour is good and should be kept:

| Case                                     | Behaviour                                                                                                                                                            |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Deliberate leave (`CloseCode.CONSENTED`) | Removed immediately, crown passes.                                                                                                                                   |
| Dropped connection                       | `connected = false`, pending input cleared so the raccoon stops rather than walking into a wall, 60 s window via `allowReconnection`. On return, same `PlayerState`. |
| Window expires                           | Removed, crown passes, fridge released if they left it open.                                                                                                         |

Missing, `Gate 1`: the client does not yet distinguish "reconnecting" from
"disconnected" in a way the player can read in every case, and there is no
countdown. `ConnectionOverlay.tsx` exists; it needs the 60-second budget shown
and a retry button (`CLAUDE.md` §6: every failure has a friendly message and a
retry).

Missing, `Gate 2`: reconnection is tied to a Colyseus `sessionId`, which does
not survive a page reload. A stable `playerId` (Supabase anonymous auth) with
a short-lived reconnection token lets a player reload and keep their raccoon.

---

## 6. Rate limiting, summarised

| Layer               | Limit                                              | Where                      |
| ------------------- | -------------------------------------------------- | -------------------------- |
| HTTP room creation  | 20 per IP per minute                               | `index.ts`, in-process map |
| Per-client messages | 40 per second, 5 strikes then kick                 | `HouseRoom.#allow`         |
| Emote               | 1 per 700 ms                                       | `HouseRoom.#offCooldown`   |
| Interact            | 1 per 400 ms                                       | same                       |
| Movement            | 1 input applied per 100 ms tick, surplus discarded | `#tick`                    |
| Rooms per process   | 250                                                | `MAX_ROOMS`                |

Known weaknesses, all in `SECURITY.md`: the budgets are per process so they
reset on deploy and do not compose across instances; the IP map is keyed on
`req.ip`, which behind Railway's proxy needs `app.set('trust proxy', 1)` to be
the real client address — **this is not set today, so every request may share
one bucket**. Fix in Gate 1.

---

## 7. Tick budget on the server

At 10 Hz with 4 players the current tick is trivial (four `stepMovement`
calls). The AI layer is what spends it. The allocation in `AI_SIMULATION.md`
§8 is: **4 ms of CPU per 100 ms tick for the whole house**, which leaves the
process able to hold 250 rooms on one core-equivalent with room to spare.
Measure with `process.hrtime.bigint()` around the tick and expose a rolling
p95 on `/health` (`Gate 2`).

---

## 8. Scaling to many destinations

The shape already anticipates it: the room carries
`setMetadata({ code, locationId })`, with `locationId` fixed to `'flat-3b'`
today and a comment saying a later gate can filter by it.

| Step                      | Gate  | Change                                                                                                                                                                                                                                           |
| ------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Room types beyond `house` | 2     | `define('venue', VenueRoom).filterBy(['placeKey'])`. A venue is an `ApartmentDef`-shaped interior or an exterior block; `HouseRoom` becomes one configuration of it.                                                                             |
| Shared room registry      | 2     | Redis presence and driver, so `matchMaker.query` and the 250-room ceiling are cluster-wide rather than per process. Today two instances cannot see each other's rooms.                                                                           |
| Place addressing          | 2     | `placeKey = 'ng/lagos/yaba/flat-3b'` as the filter key and the analytics key.                                                                                                                                                                    |
| Travel between rooms      | later | A hand-off: the origin room writes the player's state, issues a short-lived signed token naming the destination `placeKey`, and the client joins the destination with it. The travel state machine itself is pure and lives in `packages/world`. |
| Presence across places    | later | A lightweight presence room per player, so a friend list can show "in Lagos" without joining their venue.                                                                                                                                        |
| Region pinning            | later | Players travelling together must land on the same region; route by the destination's home region, not the player's.                                                                                                                              |

The constraint that keeps this cheap: a venue room never loads a country pack
as code. It receives a validated pack fragment (ruleset + venue definition) at
`onCreate` and is otherwise the same room.

---

## 9. What Gate 1 still owes

1. Move the simulation into the room (§3). Largest item.
2. `app.set('trust proxy', 1)` so per-IP limits mean something on Railway.
3. Validate the websocket join's `Origin` header against the same allow-list
   as CORS.
4. Reconnection UI with the 60-second budget and a retry.
5. A two-browser Playwright test that asserts both tabs agree on the clock,
   the balance and the fridge within one tick — the regression test for §3.
