# 09 — Social and multiplayer across borders

**Design only. Gate 1 completes and is approved first.**

---

## 1. The guarantee, stated first

> **Travelling never erases home-country progression.**

The brief states it. This document makes it structural rather than a promise,
because "we will be careful" is not a guarantee and the bug that breaks it
will be found by a player who lost three weeks of play.

### How it is structural

**1. Home state is a separate, authoritative record.** A player's home — the
flat, its furniture, its cleanliness, the household balance, the rent clock,
relationships with roommates, their job, their possessions — lives in one
persisted document keyed by `playerId` and `homePlaceKey`. It is **never
mutated by a travel session**. A journey writes to `TravelState` and to the
destination session; it has no write path to home state at all. That is
enforceable in code review and testable: a test harness that runs a complete
journey and asserts the home record is byte-identical except for the fields a
journey is allowed to touch.

**2. Home keeps running, gently.** While a player is abroad their flat does
not freeze and does not decay into disaster. Needs are suspended. Rent is
still due and is **paid automatically from the household balance if there is
enough**; if there is not, it accrues as arrears with a letter waiting on the
mat, which is a story, not a loss. Cleanliness drifts toward a floor and
stops. Nothing is destroyed and no possession is removed.

**3. Roommates are told.** A player who leaves generates an in-fiction note
on the flat's board: "Gone to Tokyo. Back Thursday." Their room is theirs.
Their things are theirs. Another player cannot take their bed.

**4. Coming back is a scene, not a load.** Returning home replays what
happened while you were away as a short sequence: the post, the state of the
kitchen, one roommate's complaint, one nice thing. This is the moment that
proves the guarantee to the player emotionally, which matters more than
proving it in a design document.

**5. The hard ceiling.** If a travel session fails, disconnects, times out,
or the destination's pack fails to load, the player is returned home with
everything intact. There is no state in which travel can lose anything.

---

## 2. Invitations

An invitation is a persisted row (`01 §4.10`), not a message, so both players
can be offline.

### Sending

- From a friend's profile, from a venue ("invite someone here"), or from an
  event.
- Six kinds: `visit` (a day), `party` (an event at a time), `stay` (sleep at
  their place for N days), `group-trip` (several people, one destination),
  `work`, `study`.
- **Rate limited**: a sender may have a small number of invitations
  outstanding and a daily cap. Enforced server-side.
- **Blocked players cannot be invited**, checked before the row is created.
- Invitations expire. An expiry is shown from the moment it is sent.

### Receiving

An invitation arrives as a letter in the flat, in the in-game phone, and as a
push if the player allows it. Accepting it sets `TravelState.stage` to
`invited` and unlocks the documents step, where the letter is one of the items
that goes in the folder (`08 §3`). **That is the connective tissue the founder
asked for**: a social act in one country becomes an object in another
country's system.

### Hosting

The host's side is designed, not implied.

- The host sees who is coming and when.
- They can prepare: clean the flat, cook, buy something, set up a bed.
  Preparation is visible to the guest on arrival and is scored as a small,
  shared reward — not a rating of the host by the guest, which would be a
  moderation problem.
- A guest in someone's flat has **guest permissions**: they can sit, eat
  offered food, use the shared rooms and bring a gift. They cannot take
  things, enter private bedrooms, or change furniture. Permissions are
  server-enforced on the interaction, not hidden in the UI.
- The host can end a visit at any time, and the guest is returned to their
  own place, not stranded.

---

## 3. Visiting another player's home in another country

This is the emotional centre of the whole expansion and it deserves to be
built well.

- Another player's flat is a `home` room with the host's venue data, loaded
  from the host's pack. A Nigerian player walking into a British flat sees a
  different kitchen, different food in the fridge, different weather through
  the window, a heating bill on the table.
- **The visitor brings their own raccoon, their own clothes and their own
  inventory.** They look like themselves. That is the point.
- The host's household economy is unaffected by the visitor except where the
  host chooses to spend on them.
- A `stay` invitation lets a visitor sleep there, which restores needs and
  means they can stay for several sim days.

---

## 4. Group travel

Up to six players book the same flight and arrive together.

- One player proposes a trip; the others accept. The group gets a shared
  checklist: documents, bookings, packing.
- **Nobody is blocked by a straggler.** If one player's document is not ready
  at departure, the group flies and the straggler can follow on the next
  flight and rejoin. A system where one person can strand five is a system
  people stop using.
- The group is seated together in the cabin (`07 §7`) and spawns together on
  arrival.
- A group has a shared budget pot that any member can pay into and that the
  proposer spends. Server-authoritative, with a log, because shared money
  between strangers is a trust and abuse surface.

---

## 5. Parties, competitions and festivals

| Kind                 | Where            | Scale           | Scheduling                                                                    |
| -------------------- | ---------------- | --------------- | ----------------------------------------------------------------------------- |
| House party          | a player's flat  | 4–12            | Player-scheduled; invitations                                                 |
| Street event         | a neighbourhood  | 20–40 per shard | Admin-scheduled or calendar-driven                                            |
| Festival             | a city           | many shards     | From the pack's `calendar.festivals`, so each country's festivals are its own |
| Seasonal competition | global           | everyone        | Admin-scheduled seasons (`10 §5`)                                             |
| Embassy evening      | an embassy venue | 10–25           | Admin-scheduled, "country of the month"                                       |

**Festivals come from the packs, which is the best argument in this document
for the pack system.** A festival is not content the studio writes a hundred
times; it is an entry in a country's calendar section, bound to a reusable
event template (a market, a parade route, a shared cooking challenge, a
dance), dressed in that country's palette and props. One template, a hundred
festivals, every one of them researched.

Competitions reuse the activity loops already planned in
`docs/VISION.md §8`: cooking, cleaning, dancing, shopping. Making them
international is a matter of scoring across countries rather than new
mechanics.

---

## 6. Study abroad, work abroad, relocation, multiple homes

| Stage           | What it is                                                                                             | Requires                                                |
| --------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| Visit           | Days. Keep your home.                                                                                  | A visitor document                                      |
| Extended stay   | Weeks. Rent a short-let in the destination. Home still runs.                                           | An extension                                            |
| Study abroad    | A school place in the destination; a term; a skill gained; new friends                                 | A study document, a place, fees                         |
| Work abroad     | A job in the destination; wages in coins at the local index                                            | A work document, a job offer                            |
| **Second home** | Rent or buy a dwelling in the destination. **Both homes persist.**                                     | Money, and a stay long enough to be allowed to hold one |
| Relocation      | Change which home is "home": the default spawn, where your rent clock runs, where your household lives | A deliberate, confirmed, reversible action              |

**Multiple homes is the hard one.** The design: a player has N homes, each
with its own rent clock, bills and furniture, and exactly one is `primary`.
Non-primary homes bill on their own schedule and the player must fund them.
That is a real strategic cost and a genuine late-game ambition: keeping a flat
in Lagos and a room in Tokyo is expensive and impressive, which is exactly
what a status symbol should be.

Relocation moves `primary`. It does **not** delete the old home — the player
chooses whether to keep paying for it or give it up, and giving it up is a
confirmed, warned, reversible-for-a-period action because it is the one place
where a player can genuinely lose something they built.

---

## 7. Sessions, sharding and presence

### Rooms

From `01 §4.9`: `home`, `venue`, `street`, `transit`, plus a presence-only
`lobby`. Each is a Colyseus room filtered by `placeKey`.

### Sharding

A `street` room has a soft cap (24) and a hard cap (40). Over the soft cap,
`street#2` spawns. Seat assignment prefers the shard containing the most of
the joining player's friends, which is a presence query, not a new system.
Players can request a specific shard from the people-here list.

### Presence across countries

```ts
export interface Presence {
  readonly playerId: string;
  readonly status: 'offline' | 'at-home' | 'out' | 'travelling' | 'abroad';
  readonly place: PlaceKey | null; // visible to friends only
  readonly localTime: string; // the player's in-game local time
  readonly canBeInvited: boolean;
}
```

Two features follow from presence that would not exist in a single-country
game, and both are good:

- **The friends list shows local time.** "Asleep, 03:40 in Tokyo" is a small
  piece of information that makes a global game feel global, and it teaches
  players something true about the world.
- **"Who is near me"** across countries: friends in the same city, friends
  travelling, friends asleep.

Presence is Redis-backed (`RedisPresence`, per the Colyseus scaling guidance
in `01 §4.9`), fans out to friends only, and is rate-limited.

### Server topology and cost

Players cluster by region. The topology: process groups per geographic region
(at minimum Europe and one other to begin with), with a player's rooms
preferring their home region and a travel session preferring the
_destination's_ region so that the people in a Tokyo street are near the Tokyo
server. Cross-region friend presence goes through the shared Redis, which is
one cheap global component rather than a mesh.

This is a real cost increase over one server and it is in `16-RISKS.md`.

---

## 8. Safety, which a cross-border social game cannot leave until later

| Surface                     | Design                                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Friend requests             | Opt-in; a cap; blockable; no requests from brand-new accounts to many players                                                                     |
| Chat                        | Server-side filter; per-pack allowances for the filter so a harmless word in one language is not blocked; rate limits; no links, ever             |
| Phrase wheel                | The default way to talk: curated per pack, translated, impossible to abuse. A genuinely better experience than free text for most interactions    |
| Voice                       | **Not built.** `01 §7`                                                                                                                            |
| Reporting                   | One button, everywhere, with a context snapshot attached automatically                                                                            |
| Blocking                    | Total and symmetric: no presence, no invitations, no shard-sharing, no leaderboard adjacency                                                      |
| Minors                      | Treat every player as possibly a minor. No free-text profile fields, no external links, no real-world meeting mechanics, no gifting of real value |
| Moderation across languages | This is the hard one. A hundred countries means many languages and the studio cannot moderate all of them. See `16`                               |

The phrase wheel deserves emphasis: a curated, per-pack, translated set of
things a raccoon can say is cheaper to moderate, more expressive across a
language barrier, funnier, and better for the game's tone than free text. It
should be the default, with text chat a friends-only opt-in.

---

## 9. What this costs

| Piece                                             | Engineering   |
| ------------------------------------------------- | ------------- |
| Persistence of identity, home state, inventory    | 3 weeks       |
| Invitations, hosting, guest permissions           | 3 weeks       |
| Visiting another player's home across packs       | 2 weeks       |
| Group travel                                      | 2 weeks       |
| Presence, friends, local time, sharding           | 3 weeks       |
| Festivals and event templates                     | 3 weeks       |
| Safety: filter, reporting, blocking, phrase wheel | 4 weeks       |
| Redis, multi-process, regional topology           | 2 weeks       |
| **Total**                                         | **≈22 weeks** |

Safety is four of those weeks and it is not reducible. A cross-border social
game that ships without reporting and blocking is a liability from the first
day it has players.
