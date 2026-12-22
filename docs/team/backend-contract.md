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
- **A driven car is a hold on its driver's seat**, with no message of its own: `claim { objectId: <the car's id>, verb: 'drive', seat: 0 }` at the door, again on arrival, again every 15 s at the wheel, `release` on getting out. A `drive` hold has no leash, since the car goes where the driver goes; everything else about it is an ordinary hold. Passengers claim `sit` with their own seat, and today their leash is measured from where they got in: a passenger riding along needs the car to say who is driving it (not built).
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

### Elbow room (built, 22 December)

Where the room holds the interior's data, the hold rule asks the two functions of the bodies contract and copies neither:

- **At the claim,** `hasElbowRoom`: a free thing is refused with `taken` (no `by`) when using it would put the asker inside somebody who holds a different thing.
- **On arriving,** `placeIsFree`: a hold does not become `settled` while somebody else is in the place this body would take: on the thing they have settled on, or standing where the server last saw them. It stays `approach` on its deadline; the adapter's own asking settles it the moment the place clears, and if it never does the hold ends `never-arrived` like any other.

### The client adapter (built): `apps/client/src/net/holds.ts`

The one place in the client that speaks this contract. `HouseConnection` binds it to the room on join and unbinds it on leave; nobody else needs the room. In five lines:

```ts
import { holds } from '../net/holds.ts';
const answer = await holds.claim('sofa', 'sit'); // null: no room to ask, carry on as today
if (answer && !answer.ok) return refuse(answer.code, answer.by); // do not start the action
const stop = holds.onHoldEnded(({ objectId, why }) => standUp(objectId, why)); // the server let go
// ...the action plays; the adapter re-claims by itself...  then: holds.release('sofa'); stop();
```

- `claim(objectId, verb, seat?)` resolves with the server's `claimResult`, or `null` when there is no room at all (solo play, a build with no server), or `{ ok: false, objectId, code: 'no-answer' }` when there is a room and it did not answer within five seconds, or went away. **Only `null` means carry on without a hold; `no-answer` is a no.** After `no-answer` the adapter has already told the server to let go, and hands back a yes that arrives late. A press that lands inside the server's 250 ms cooldown is asked again inside the adapter, so `too-soon` is only ever seen after three tries.
- After a yes the adapter keeps the hold alive alone: it asks again once a second while the phase is `approach`, which is how the server sees the arrival, and every `HOLDS.renewSeconds` (15) once `settled`. It stops on `release`, on a refusal, on `holdEnded` and when the room goes away. Nothing else has to be called on arrival.
- `release(objectId?)`: one thing, or with no name everything this player holds.
- `onHoldEnded(listener)` and `onChoreDone(listener)` return a function that stops listening.
- `holds.holds` is `state.holds` as a plain frozen record by slot, the same value until something changes; `holds.subscribe(listener)` fits `useSyncExternalStore(holds.subscribe, () => holds.holds)`. `holdersOf(objectId)` lists who is on a thing seat by seat and `myHold(objectId)` is this player's own, with its `phase`: seat the raccoon when it reads `settled`.
- Tested against a fake room (`holds.test.ts`, 22 cases) and with two adapters on two SDK clients in one real flat (`tools/net/holdsClient.test.ts`).

### Not yet

- The action system does not call the adapter yet (below). `motion` owns that call.
- A shared place on the enforced list (section 4) checks distance and seat count like a flat. Every other shared place checks one holder per named seat only, because the server does not hold a street's furniture.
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
- `paid: false`: watched, not paid. Either this server leaves chore pay to the device (below), or the player was already paid for that chore this sim day of their purse.

**Once per chore per sim day of the purse's own life** (`purseSimDay`: one more for every 36 real minutes since the purse was opened), the same clock the day bonus is paid on. It is not the room's day, so the same chore done in a second flat in the same sim day is watched and not paid again. Doing the dishes twice in a day is watched twice and paid once. The hourly ceiling (`PURSE_SERVER.earnPerHourMinor`) is the limit on abuse.

**Who pays: one switch, never both.** `PURSE_SERVER_CHORES` on the server.

| Switch      | A chore the room watches              | The device's own ask (`purseIntent` earn, type `chore`) |
| ----------- | ------------------------------------- | ------------------------------------------------------- |
| off (today) | noted, `choreDone` with `paid: false` | pays, as it does now                                    |
| on          | pays                                  | refused with `unknown`                                  |

There is no setting in which both pay; `choreRoom.test.ts` holds that. The switch goes on when the action system sends holds for chores, and the client then stops sending the earn intent for chores and shows the wage from `choreDone`.

**The stated target.** The server pays for the hold today. When `motion`'s action system reports the action itself, payment requires the action, not just the hold: the hold stays the proof of who has the thing, and the action report becomes the proof that the chore was done.

**Not covered, and said plainly:** the household jar's reward (`CHORES[].reward`), cleanliness and needs are still worked out on the device. A player who holds the sink for 20 sim minutes without drawing the animation is paid: the server watches the hold, not the washing. Chores outside the rota (`sweep-floor`, `fridge-purge`) are watched by nobody.

## 3b. The household the room keeps (built on the server; nothing draws it yet)

A flat's room keeps one household: the rent jar, the rent day, the dirt and the rota's count. The rules are `packages/sim`'s own (`stepHousehold`, `applyInteractionToHousehold`), the same functions each device runs for itself today, called once for the flat in `apps/server/src/rooms/household.ts`.

**Where to read it.** `state.household`, the same for everybody in the flat:

| Field                                              | Meaning                                                                                                                                                    |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `live`                                             | Whose numbers count. `false`: each device still works its own out and these are the room's notes. `true`: these are the flat's, and the device draws them. |
| `saved`                                            | `true`: the household is kept between rooms (3c) and Coin may be paid into its jar. `false`: it goes when this room does.                                  |
| `jarMinor`                                         | The rent jar.                                                                                                                                              |
| `cleanliness`                                      | 0 to 100, whole points.                                                                                                                                    |
| `rentMinor`, `rentPaidThroughDay`, `lateFeesMinor` | The rent, the last rent day settled, and fees standing on the notice.                                                                                      |
| `choresDone`                                       | Chores the room has watched through since the flat opened.                                                                                                 |

**What moves it.** The room's clock: the flat gets dirtier by the hour for every player in it, and rent comes out of the jar on rent day. A chore the room watches through (section 3): its `CHORES[].reward` goes into the jar and its `cleanlinessDelta` onto the flat. Nothing a client sends moves it.

**A day ending.** When the room's sim day ends, each player in the flat is sent `dayDone { day, clean, paid, amountMinor }` (`packages/shared/src/household.ts`). `clean` is the room's verdict: the flat was not grimy at midnight, the test the day's recap makes on the device. With the switch on, a clean day's bonus (`PURSE.dayBonus`) goes into the purse of each player who was in the flat for at least `PURSE_SERVER.dayBonusPresentMinutes` (240) sim minutes of that day. The `purse` message follows with a ledger line of type `day-bonus`.

**Once per sim day of the purse's own life** (`purseSimDay`: one more for every 36 real minutes since the purse was opened, in a room or out of one). A player in two flats, or hopping between flats as their days end, is paid for the sim days that really pass and no more.

**Who pays: one switch, never both.** `PURSE_SERVER_HOUSEHOLD` on the server, off today.

| Switch      | A day the room saw end                                                | The device's own ask (`purseIntent` earn, type `day-bonus`) |
| ----------- | --------------------------------------------------------------------- | ----------------------------------------------------------- |
| off (today) | told, `dayDone` with `paid: false`; `state.household.live` is `false` | pays, as it does now                                        |
| on          | pays when clean and present; `live` is `true`                         | refused with `unknown`                                      |

`householdRoom.test.ts` holds both rows. The device's own day watch (`apps/client/src/state/dayRecap.ts`) follows the same rule by reading the room through `net/household.ts`: with `live` true, or a bonus already paid that day by a room, it adds nothing to the device's purse (`tools/net/oneDayBonus.test.ts`). The switch goes on when the client draws `state.household` and shows the bonus from `dayDone`, and stops stepping its own household in a shared flat.

**Not covered, and said plainly:**

- **A flat that nobody with a lasting purse owns** (the first one through the door is a visitor) has no saved home: its jar goes with the room, `saved` is `false`, and no Coin is taken into it. See 3c.
- **Occupants are players.** The device counts the three flatmates as well; the room does not simulate them (recommendation 14), so its flat gets dirty more slowly than a device's.
- **Needs** are still each device's own. Rent events (`rent-paid`, `rent-missed`) change the numbers in the state and are not yet sent as messages.

## 3c. A household that outlives its room, Coin into the jar, and rent day (built on the server; nothing draws it yet)

All of this is behind the same switch as 3b, `PURSE_SERVER_HOUSEHOLD`, off today. Off, none of it happens: the room keeps its notes, takes rent from its own note jar, and no purse is touched.

**Whose home.** The first player through a flat's door is whose flat it is. If their purse lasts (an account or a guest, not a visit's pocket money), the room takes their saved home, `h_` and their purse id, and carries on from it: the jar, the dirt, the rent day and the flat's own clock, which stood still while nobody was home. A new room with a new code finds the same household. Stored beside the purses: a file per home under `PURSE_DIR/homes`, or the `homes` table in Postgres (`supabase/migrations/20261222140000_roomate_homes.sql`, row level security on, no policies, read and written only through `home_read` and `home_write` as the purse's own role).

**One room at a time.** A room holds a lease on its home, renewed with every save (at least every 20 seconds, and at every chore, payment, day's end and rent day) and given back when the room closes. A second room for the same home while the first is open (the owner in two tabs, or two server processes) is told it is taken: its household is its own notes, `saved` is `false`. Two rooms never merge two jars. A room whose process died stops renewing and the home is free 60 seconds later.

**Paying into the jar.** `jarPay { intentId, amountMinor }` from any flatmate with a lasting purse. The answer, to the asker alone, is `jarPaid`:

- `{ ok: true, intentId, replayed, amountMinor, jarMinor, balanceMinor }`. Everybody reads the new jar from `state.household`; the asker's `purse` message follows with a ledger line of type `jar` whose `id` is the home.
- `{ ok: false, intentId, code, balanceMinor }` with the purse's own codes: `short`, `invalid` (under 1 Coin or over 5,000 in one payment), `mismatch` (that intent id was used for something else), `not-open` (the jar is not saved, so the Coin would be lost: the switch is off, the flat has no saved home, or the asker is a visitor).

One press pays once: make `intentId` once per press and reuse it on a retry. The purse's ledger line is the proof the Coin left and the home's own list is the proof it arrived; if the room dies between the two, the Coin is counted into the jar when that player next walks into the flat (within the hour).

**Who lives there.** A home has members, kept with it, the owner first and always. A member owes a share of the rent; somebody who is only round owes nothing. `state.household.members` is the list everybody reads: `{ key, name, isOwner, sessionId }`, where `sessionId` is theirs while they are in the room and empty while they are out, and `key` is what the owner names them by (never a purse id). Three intents, each answered to the asker with `homeAnswer`:

| Intent                  | Who                                                               | Refused with                                                                                              |
| ----------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `homeJoin {}`           | anybody in the flat with a lasting purse, while the owner is home | `not-saved`, `visitor`, `already`, `full` (8 members), `owner-out`                                        |
| `homeLeave {}`          | a member who is not the owner                                     | `not-saved`, `not-member`, `owner-stays`, `rent-owing` (nobody moves out from under a rent that is owing) |
| `homeRemove { member }` | the owner, naming a `key` from the list                           | `not-saved`, `not-owner`, `not-member`, `owner-stays`                                                     |

`homeAnswer` is `{ ok: true, what: 'joined' | 'left' | 'removed', members }` or `{ ok: false, code }`. A raccoon may live in more than one home and owes a share in each.

**Rent day.** When a rent day comes (`ECONOMY.rentEveryDays`), in this order:

1. That day's bonus, if the day before ended clean (3b).
2. The jar pays what it can.
3. What it cannot cover is split between the home's **members** (below), from their own purses, whether or not they are in the room: even shares, and a member who cannot cover an even share pays all they have while the others split what is left (`splitRent` in `packages/sim/src/purse/rent.ts`). Each share is a ledger line of type `rent`, labelled "Rent, your share", or "Rent, your share and a bit of somebody else's" for whoever covered. A member who is out finds the line when they are next in.
4. If the jar and every member's purse together cannot cover it, nobody is charged. The rent is missed, a late fee goes on the notice (`lateFeesMinor`), and it is asked for again once each sim day, with another fee each day it is missed, until it is paid.
5. **Late fees** are collected with the rent when there is enough for both, split the same way, and by themselves once the rent is up to date: asked once a sim day, all of them or none, and a fee that cannot be paid does not grow. They go out of the jar.

Each player in the room is then sent `rentDone { day, paid, rentMinor, fromJarMinor, shareMinor, fairMinor, feesPaidMinor, lateFeesMinor, jarMinor }`. `shareMinor` is what that player paid and `fairMinor` what an even split asked of each: a share above the fair one means they covered for somebody. A fees-only day is a `rentDone` with `rentMinor: 0`. With the switch off `rentDone` is still sent, with `shareMinor: 0`, for the room's own note jar.

Coin is never in neither place: shares go into the jar first, and the jar then pays the rent whole or not at all. A share taken for a rent that still could not be paid stays in the jar towards the next try.

**Not covered, and said plainly:**

- **A member who never comes back** stays a share on the list until the owner moves them out. Nothing reminds the owner.
- **The floor's own dirt** (`floorDirt`) is not saved; the flat's cleanliness is.
- Tested with two stores over one directory, in CI against Postgres as the least-privilege role, and with two real server processes (`twoProcesses.test.ts`: one home, two rooms, one keeps it; given back when its process is told to stop). A holder that dies without a word is proved with the clock passed in, not by waiting out a real 60 seconds.

## 3d. Comedy and the player who has just walked in (built on the server; the sheet message is the HUD lane's to send)

Alone, the game starts no scene on somebody who is still arriving: not in their first 20 seconds, and not until they have walked a metre (`COMEDY_TUNING.arrival`). A flat's room now keeps the same gate, with the same numbers, **for each player from the moment they join** (`apps/server/src/rooms/arrivals.ts`):

- **A household waits for its newest member.** While anybody in the room is inside their own gate, the director neither looks nor rolls, and its dice are untouched (`arriving` on the scene, the sim's own switch).
- **For 90 seconds at most** (`COMEDY_ROOM.householdWaitSeconds`). After that one idle joiner no longer holds everybody up.
- **A player inside their gate is never cast,** waited for or not. They are simply not in the scene the director sees.
- A dropped player is not waited for.
- **Each room's show is its own.** The seed is the flat's code and the room's id together, through the seeded generator: two sessions of one code no longer open on the same scene, and one room still replays its own dice.

The coach's first two steps are the device's and are not known to the server; the room's gate is the 20 seconds and the metre.

**Reading time.** A bit that waits on a player's answer times out on the flat's clock (`choiceTimeoutMinutes`, 8 sim minutes, 12 real seconds), and then the game answers for them. So that it does not answer for somebody who is still reading, the client tells the room when the sheet is up:

```
comedySheet { runId, open }      // client to server, when the sheet opens and when it closes
```

While the sheet of **the player the running bit is waiting on** is up, for **that run**, the room puts the bit's clock back by the time it has been up, for `COMEDY_TUNING.choiceReadSeconds` (20) at most. One run is held once: closing and opening the sheet again does not buy the time again. A sheet for another run, or from anybody but the chooser, changes nothing. It goes through the same gate as every message (zod, and the sender's allowance). Nothing is sent back: the answer, or the game's own, arrives as the `comedyStage` outcome as it does now. Until the client sends it, the room answers on the desk's wait alone, as before.

## 4. Walls and furniture in shared places (interiors built per place; streets wait)

**Built, 22 December.** Session A answered and the lead ruled: interiors may be enforced now, per place, behind a checked list. `apps/server/src/rooms/enforcedInteriors.ts` is that list. A place on it gets the flat's wall check and the flat's hold rule from `interiorAt(place)` and `buildObstacles`, the same data the client draws. On it today, ten places: the grocer, the social venue, the market hall, the club in the old baths, the hospital, hotel room 904, the lettings office, the landlord's house, the food court and the duplex's upper floor. Each passes two checks in `enforcedInteriors.test.ts`: every spot a body stands at is clear of the walls and reachable from every other, and a bot walks that tour through a real room, a body's width from the walls, there and back, without once being pulled back.

- A body that is held (a settled hold) or riding is never wall-tested.
- An open doorway leaf is never solid.
- An unknown place id is refused by the server (`isPublicPlace`, the rule the client picks a room by; `placeRoom.test.ts`); the client's fallback to the flat is the client's alone.
- Not on the list: any place with a lift in it (Number 14's landings, the hotel's lobby, ninth floor and roof, Tern House, the plaza), until rides are data (section 5); the airport, whose security line is a solid the scene adds and `packages` does not have; and the two showrooms, which have nothing to stand at yet.
- Streets wait for `obstaclesAt(placeId)` in `packages/world`. Nobody has started it; outdoors stays speed and outer bounds only.

The proposal as it was sent, kept for the reasoning:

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

## 5. Proposal: riding, as the server would know it (not built; rides are session A's)

**The gap.** The ruling for walls is "never wall-test a body that is held or riding". Held is server state (a settled hold). Riding is not: a player in a lift, a car or a bus is moving through things only their device knows are moving, so today the server can exempt nobody for riding, and no place with a ride in it can go on the enforced list.

**What the server needs, and nothing more.** Not the ride: who is on one, since when, and where it may let them off.

1. A ride is declared in `packages` by whoever owns it, as data: `{ id, placeId, boardAt: Spot[], alightAt: Spot[], maxSeconds }`. A lift names its landings; a bus its stops. The server reads it the way it reads an interior.
2. Two intents, validated like every other: `board { rideId }` and `alight { rideId, at }`. The server accepts `board` when the player's server position is within reach of one of `boardAt`, and `alight` when `at` is within reach of one of `alightAt`. Between the two the player is `riding`: `state.players[id].riding` carries the ride id so every client draws them in the car and not on the pavement.
3. While `riding`, the body is not wall-tested and not speed-tested, and it holds nothing (boarding releases a hold). A ride that runs past `maxSeconds` puts the player back at the spot they boarded from.
4. A pose from a riding player is taken only as far as the ride allows: inside the bounds the ride declares, so `riding` cannot be used to cross the map.

**What it deliberately leaves out.** The vehicle's own position stays on each device, as it is today. Two players in one car agree because both are `riding` the same id, not because the server drives. A server-driven vehicle is the larger job in recommendation 14's family and is not proposed here.

**Asked of session A:** whether rides can be declared as data in `packages` in that shape (the lift machine already has floors; `useLiftRide.begin(portal)` is the boarding moment on the client), and who owns the list.

### World's answer, and where the proposal now stands (22 December)

World answered in `docs/team/rides-answer.md` (on `t22-world`). It agrees with the shape, owns the list, and changes three things. All three are taken:

1. **A ride crosses places,** so a spot carries its place: `boardAt` and `alightAt` are `{ place, x, z }[]`, and the ride has no single `placeId`.
2. **The owned vehicle is left out of the first cut.** It has no fixed spots to board or alight at. Lift, train and cabin only.
3. **No pose at all while riding.** The server ignores poses from a riding player and holds the last one it accepted, instead of accepting poses inside a box. This replaces point 4 above.

The shape as agreed:

```
{ id, kind: 'lift' | 'train' | 'cabin', boardAt: { place, x, z }[], alightAt: { place, x, z }[], maxSeconds }
```

`board { rideId }` and `alight { rideId, at }`; while riding, no wall test, no speed test, no hold, poses ignored; past `maxSeconds` the player is back where they boarded. The list lives in `packages/content` beside the portals, declared by world from the lift stops, rail stations and airport gates, about a day's work, not started.

**What remains open, all on the server's side:**

- **A ride ends in another room.** Every place is its own room, and a flat is another. `alight` in a different place is a leave and a join, so `riding` cannot live in one room's state: it has to be carried between rooms. The likely carrier is a short-lived ride pass the first room writes and the second room reads on join (kept where the purses are, or in the shared presence with two processes), naming the ride and when it was boarded. Not designed further than that.
- **What the arriving room checks.** A player who joins a place saying they are getting off a ride must hold a pass for a ride with an `alightAt` in that place; without one they are an ordinary joiner at an ordinary pose. That is also what stops `board` then `alight` being a free teleport: only declared spots, only after boarding in reach of one.
- **Past `maxSeconds` when the boarding room has closed.** "Back where they boarded" needs that place to be joinable; for a flat the code may be gone. To decide: the pass simply lapses and the player joins wherever their device takes them, as an ordinary joiner.
- **A train or a flight costs a fare.** The ticket is a purse matter; whether `board` checks a ticket on the server, or the fare stays where it is paid today, is not decided.
- **Who else is in the car.** Two players on one train are in no room together while it moves. Seeing each other in the carriage is a room for the ride itself, which is the larger job and is not proposed.

Nothing is built for rides. It waits for the lead's word and for world's list.
