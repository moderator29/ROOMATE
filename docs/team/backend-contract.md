# Backend contract: holds

From lane `backend` (branch `t22-backend`), 22 December 2026. For `motion` and anyone who draws another player. The schema is the truth: `packages/shared/src/holds.ts`. The purse has its own page, `docs/team/purse-contract.md`. This page is the readable version. Ask the lead before changing either file.

Status words used below. **Built**: in the branch with tests. **Shape fixed**: the wire shape will not change, the server side is being built now. **Next**: agreed, not started.

---

## 1. Holding a shared thing (built)

A seat, a bed, a cooker or a till is held by one player at a time. The client asks; the server decides; everybody reads the answer from the room state.

### What the client sends

| Message   | Payload                                | When                                                                                  |
| --------- | -------------------------------------- | ------------------------------------------------------------------------------------- |
| `claim`   | `{ requestId, objectId, verb, seat? }` | The player picks the action. Again on arrival. Again every 15 s while still using it. |
| `release` | `{ objectId? }`                        | The action ends or is interrupted. With no `objectId`, everything this player holds.  |

- `verb` is any interaction verb (`sit`, `nap`, `sleep`, `cook`, `use` and the rest of `INTERACT_VERBS`).
- **The server picks the seat and returns it in `claimResult`. The client takes the seat from the answer.** `freeSeat` on the client is only for predicting and for choosing what to ask for; never seat a raccoon from it.
- `seat` in the request is a wish, read only in a shared place (street, shop) where the server does not hold the furniture's data. Even there the seat to use is the one in the answer.
- Never send `by`, a position or a capacity. Unknown fields make the whole message invalid.

### What comes back

To the asker only, `claimResult`:

```ts
{ ok: true,  requestId, objectId, seat, phase: 'approach' | 'settled' }
{ ok: false, requestId, objectId, code: 'unknown' | 'not-that' | 'taken' | 'too-far' | 'too-soon', by? }
```

To everybody, in room state, `state.holds` (a map keyed by slot: `chair-1`, or `sofa#0` and `sofa#1` for a shared thing):

```ts
{
  (objectId, seat, by /* session id */, verb, phase);
}
```

To the holder only, when the server lets go for them, `holdEnded`: `{ objectId, seat, why: 'walked-away' | 'not-renewed' | 'never-arrived' | 'dropped' }`.

### The life of a hold

1. **Pick.** Send `claim`. Standing at the thing: `settled` at once. Further off (up to 14 m): `approach`, and the thing is yours for 10 s while you walk. Asking again does not extend those 10 s.
2. **Arrive.** Send `claim` again for the same object. Within 1.9 m of its standing point or its centre it becomes `settled`.
3. **Keep.** Send `claim` again every 15 s (`HOLDS.renewSeconds`). A settled hold lasts 45 s without one. This is how a client that crashed out of its action lets go.
4. **Leave.** Send `release`.

The server also lets go when the holder leaves the room, when they walk more than 3.2 m from the thing, and 15 s after their connection drops. A player who reconnects inside those 15 s still has the seat. All numbers are `HOLDS` in `packages/content/src/net/multiplayer.ts`.

### Rules the action system can rely on

- One hold per player. A granted claim for a second thing releases the first; a refused one keeps it.
- Which seat is free is `reservations.ts` in `packages/sim`, the same rule the flatmates use. A sofa takes two sitters or one sleeper. Nobody sits on a sleeper and nobody naps on a sitter. The sitter may lie down on their own sofa.
- Draw another player's sit or lie from `state.holds`: `by` is the session, `objectId` and `seat` go into `restFrameFor(object, verb's anim, seat)` from `bodies`. `approach` means they are walking to it: do not seat them yet.
- A refused claim must not start the action. `taken` carries `by` so the prompt can say who.
- A hold does not cost the purse and does not prove the action happened. It only says who has the thing.

### Not yet

- The client side: nothing in `apps/client` sends `claim` yet. `motion` owns that call; say if the shape is wrong for the action system before building on it.
- Shared places check one holder per named seat but cannot check distance or seat count, because the server does not hold a place's furniture. Needs a per-place object list from `world`.
- Doors are not held. `bodies` ties a leaf to where bodies are, and positions are already shared, so two clients agree without a message.

---

## 2. The purse

Moved to `docs/team/purse-contract.md`, the one page for money, owned things and clothes.

## 3. Chores the room watches (built on the server; `motion` sends the holds)

A chore's wage is paid for a chore the server saw done. It sees one thing: a hold.

**The rule.** A player holds a chore's thing, with the chore's verb, `settled`, without a break, for the chore's own duration on the room's clock. At that moment the chore is done. Nothing else counts and nothing else is needed: no "I finished" message exists.

| Chore (`CHORES`) | Thing (kind)                                             | Verb   | Sim minutes          |
| ---------------- | -------------------------------------------------------- | ------ | -------------------- |
| `dishes`         | sink                                                     | `wash` | 20                   |
| `bins`           | bin-bag                                                  | `tidy` | 15                   |
| `surfaces`       | coffee-table, counter, sideboard, cupboard               | `tidy` | 25                   |
| `laundry`        | washer `wash` 60, drying-rack `dry` 50, basket `fold` 20 |        | any one of the three |

The table is read from content, not typed into the server: an interaction marked `chore: true` whose id is in a `CHORES` entry's `interactionIds`, for `durationMinutes`.

**What the action system does:** exactly the hold contract in section 1. `claim` the thing with the chore's verb when the player picks it, `claim` again on arrival, again every 15 seconds while the animation plays, `release` when it ends or is interrupted. Keep the hold for at least the interaction's `durationMinutes` of sim time. If the hold breaks (released, walked away, lapsed, dropped past its grace) the watch starts again from nothing on the next settled hold.

**What comes back,** to the holder alone, the moment the duration is reached, without releasing: `choreDone { objectId, choreId, paid, amountMinor }`.

- `paid: true`: the server put the chore wage (`PURSE.choreWage`) in the purse. The `purse` message follows with the new balance and a ledger line of type `chore` whose label names the chore and the thing it was done at.
- `paid: false`: watched, not paid. Either this server leaves chore pay to the device (below), or that chore was already paid in this flat this sim day.

**Once per chore per sim day,** per flat, per player. Doing the dishes twice in a day is watched twice and paid once.

**Who pays: one switch, never both.** `PURSE_SERVER_CHORES` on the server.

| Switch      | A chore the room watches              | The device's own ask (`purseIntent` earn, type `chore`) |
| ----------- | ------------------------------------- | ------------------------------------------------------- |
| off (today) | noted, `choreDone` with `paid: false` | pays, as it does now                                    |
| on          | pays                                  | refused with `unknown`                                  |

There is no setting in which both pay; `choreRoom.test.ts` holds that. The switch goes on when the action system sends holds for chores, and the client then stops sending the earn intent for chores and shows the wage from `choreDone`.

**Not covered, and said plainly:** the household jar's reward (`CHORES[].reward`), cleanliness and needs are still worked out on the device. A player who holds the sink for 20 sim minutes without drawing the animation is paid: the server watches the hold, not the washing. Chores outside the rota (`sweep-floor`, `fridge-purge`) are watched by nobody.

## 4. Proposal: walls and furniture in shared places (not built; needs session A's yes)

**The gap.** In a flat the server holds the flat's walls and furniture, so a pose cannot pass through a wall and a claim is checked for distance and seat count. In a shared place it holds neither: a rewritten client can walk through buildings, and a hold is one holder to a named seat with no check that the seat exists or that the player is near it.

**The rule this must keep.** `bodies` owns where a seat or door is and what blocks. The server must read that, never copy it.

**What already exists, and is enough for indoors.** A place that is an interior already has its data where the flat's is: `interiorAt(placeId)` in `packages/content/src/building/index.ts` returns the same `InteriorDef` the client draws and collides with, and `buildObstacles(interior)` in `packages/sim` turns it into the boxes the client walks against. The flat room calls exactly these two for Flat 3B today.

**Proposed, indoors (small, all in `apps/server`):**

1. `PlaceRoom` asks `interiorAt(area)` when it opens. If there is one, it builds walls with `buildObstacles({ ...interior, objects: [] })` and keeps `interior.objects`, the same two lines `HouseRoom` has.
2. `poseBlocked` and `holdable` stop being overridden for that place: it gets the flat's wall check and the flat's hold rule (seat count from `restCapacity`, distance from `interactSpot`), from the same functions.
3. `HouseRoom` takes the home's id the same way instead of assuming Flat 3B, which also fixes "every flat is Flat 3B to the server".
4. Nothing in `packages/content` or `packages/sim` changes. If `bodies` moves a wall or a seat, the server moves with it on the next build, because it is the same data.

**Proposed, outdoors (needs a function from `bodies` or `world`):** a street has no `InteriorDef`. The client collides with building footprints, kerbs and vehicles from `packages/world` and the scene. The server needs one pure function, owned by whoever owns that collision, of the shape `obstaclesAt(placeId): Obstacles | null`, built from the same footprints the client uses. The server would call it and nothing else. Until it exists, outdoors stays as it is: speed and outer bounds only, and that is said in the audit. Moving vehicles are not proposed: they are simulated on each device today.

**What session A is asked:** (a) is `interiorAt` plus `buildObstacles` the collision the client really uses for interior places, or does the scene add solids of its own (door leaves, cabins) that the server would then disagree with; (b) who would own `obstaclesAt` for streets; (c) the bodies contract's elbow-room rule (`hasElbowRoom`, `placeIsFree`) is on `d21-bodies`: once merged, the hold rule should call it so a player cannot claim a thing from where another body stands.

**Risk if built carelessly:** a wall the server has and the client does not freezes a raccoon on other players' screens for three seconds (the resync time). So it ships per place, behind a list of places checked by walking a bot through every doorway, not for all places at once.
