# ROOMATE — Social and multiplayer

Agent A8, 2026-12-05. Gates and provenance tags per `CORE_GAMEPLAY.md`.

---

## 1. What exists today

**Built**, `Gate 1`. Colyseus 0.18, one room type (`house`), position
replication with client prediction and reconciliation, nameplates, a roommates
panel, a live player count, emotes, speech bubbles and room codes
(`packages/shared/src/roomCode.ts`).

**The gap:** no identity that survives a disconnect, no friends list behind
the friends screen, no relationship state. All of that is `Gate 2` and all of
it is blocked on `CHARACTER_SYSTEM.md` section 2.

---

## 2. The session model

`Gate 1` as built; the extension is `Gate 2`.

One flat is one Colyseus room, capacity four, joined by a room code. Empty
beds are filled by AI roommates (`BUILD_SPEC.md` "Computer roommates").

### Why four

Four is the number of beds, and more importantly it is the number at which
contention over one cooker and one shower is funny rather than a queue. Do not
raise it. If more players want to be together, the answer is **visiting**
(section 6), not a bigger flat.

### **Proposal**, `Gate 2`: the flat persists, the session does not

A household is a persistent object with a member list. Players come and go;
the flat, the jar, the cleanliness and the memories stay. When nobody is
online the flat is simulated at a reduced rate (section 9).

This is the structural difference between a lobby game and a life sim, and it
is the reason Gate 2 is a prerequisite gate rather than a feature gate.

```
Household { id, code, venueId, members: playerId[],
            jarMinor, cleanliness, day, lastSimulatedAtDay }
```

---

## 3. Presence: making four raccoons feel like people

`Gate 1`. Partly built.

The things that do this, in order of effect per unit of work:

| Thing                                                                             | Status       | Cost | Gate   |
| --------------------------------------------------------------------------------- | ------------ | ---- | ------ |
| Smooth interpolation of other players                                             | Built        | —    | Gate 1 |
| Nameplates with level and status                                                  | Built        | —    | Gate 1 |
| Speech bubbles                                                                    | Built        | —    | Gate 1 |
| Emotes                                                                            | Built        | —    | Gate 1 |
| Mood visible above the head                                                       | In spec      | —    | Gate 1 |
| Seeing what someone is **doing** (an action tag over them, not just over objects) | **Proposal** | XS   | Gate 1 |
| Footstep audio positioned in 3D                                                   | **Proposal** | XS   | Gate 1 |
| A raccoon turning to look at you when you walk past                               | **Proposal** | S    | Gate 1 |

The last three are a day's work between them and they do more for the feeling
of company than any system in this folder. The look-at especially: a character
that acknowledges you is the cheapest possible humanity.

---

## 4. Friendship

`Gate 2`. The model is in `NEEDS_AND_EMOTIONS.md` section 4 — a derived score
from memories, in five bands, where each band unlocks a **capability** rather
than showing a meter.

What belongs here is the multiplayer surface:

- **The friends list** persists across households. You met in Flat 3B; you can
  invite them to yours later. This is what makes the game social rather than
  per-session.
- **Adding a friend is mutual and in-world.** You do it by standing next to
  them and both confirming, not by typing a handle. In-world beats a text
  field for a game, and it also prevents mass-adding.
- **No chat with strangers** until there is moderation. Speech is a pool of
  authored lines plus emotes. A free-text chat in a global game with unknown
  ages needs moderation staff, filtering and reporting, which is not a feature
  sprint. **Proposal, and a firm one.** A curated phrase wheel is better for
  this game anyway: it is faster on a phone, it is funnier because the lines
  are written, and it is safe.

Cost: friends list and persistence S, on top of identity.

---

## 5. Pranks, moves and traces

`Gate 1`. **Decided**, fully specified in `BUILD_SPEC.md` "Roommate moves,
pranks and away mode": a move is a verb with a deed, a noise level, a gain, a
harm, a cash value and at least one trace; traces are discoverable, have a
strength and may reveal the actor.

This is the best-designed system in the existing spec and nothing here
changes it. Three notes:

1. **Traces are the whole game.** A prank with no trace is griefing; a prank
   with a trace is a story. Hold the "every move leaves at least one trace"
   rule absolutely.
2. **Harm must be recoverable.** No move may put another player into an
   unrecoverable state — no permanent loss of a cosmetic, no zeroing a wallet.
   Cap total harm per victim per sim day in content. **Proposal**, cost XS,
   and it is the difference between a game people play with strangers and one
   they do not.
3. **The victim always gets a verb.** Discovering a trace must open a choice:
   confront, clean it up, let it go, or retaliate. An event without a choice
   is a toast, which is the founder's own rule.

---

## 6. Visiting and invitations

`Gate 2`. **Proposal**, cost M.

**What the player does:** opens the phone, sees a friend is online in their
flat, taps Visit, and arrives at their front door as a guest.

**Guest rules**, which are the design:

|                    | Resident | Guest                                     |
| ------------------ | -------- | ----------------------------------------- |
| Use shared objects | yes      | yes                                       |
| Open the fridge    | yes      | **only with permission**                  |
| Enter a bedroom    | own only | no                                        |
| Do chores          | yes      | yes, and it earns big relationship credit |
| Take anything      | own only | no                                        |
| Leave a trace      | yes      | yes                                       |

A guest who is given fridge permission and abuses it is the most natural
relationship test the game can offer, and it needs no new mechanic.

**Why it rewards:** seeing someone else's flat is the best possible
advertisement for furnishing your own. It is the engine that makes
`HOUSING_AND_PROPERTY.md` worth playing.

**Cost:** M. The hard part is not the join, it is permissions on every
interaction, which means the interaction resolver takes a residency argument.
Design it into `resolveInteraction` **now**, at Gate 1, as an always-resident
parameter, and the Gate 2 work becomes trivial. That is a free decision today
and an expensive refactor later.

---

## 7. Parties and shared activities

`Gate 2`. **Proposal**, cost M.

A party is a scheduled, announced gathering with a goal and a score.

**The loop:** declare a party for an evening → invite → prepare (clean, food,
music) → guests arrive and have needs → keep everyone's social and sanity up
for the evening → score → Coins, relationship credit for everyone present, and
a keepsake for the flat.

**Why it rewards:** it is the only activity in the game that makes four
players co-operate under a timer. Everything else is friction. A game that is
only friction is exhausting, so the party is the release valve, and it should
be the most-used reason to schedule a session with friends.

**Shared activities**, smaller, `Gate 2`, cost S each once the pattern exists:

| Activity          | Players | Shape                                                     |
| ----------------- | ------- | --------------------------------------------------------- |
| Shared meal       | 2-4     | Everyone who sits within a sim hour gets the cook's bonus |
| Couch co-op game  | 2       | A shared score on the TV, pure social and sanity          |
| Household meeting | 3-4     | See section 8                                             |
| Big clean         | 2-4     | Cleanliness restored faster per extra participant         |
| Film night        | 2-4     | Long, cheap, high sanity, blocks the living room          |

The pattern is the same each time: a shared object, a participant list, a
duration, and a reward that is **better per person the more people join**.
Build the pattern once.

---

## 8. Arguments, resolution and house meetings

`Gate 1` for arguments (specified in `BUILD_SPEC.md` "Arguments and the house
meeting"); `Gate 2` for the governance extension.

Arguments already have a design: a confrontation, a resolution, a settlement.
Nothing here changes it.

### Community and neighbourhood governance

The founder's missing-system #10: "neighbourhood associations, community
projects, local voting, building rules, shared facilities and community
reputation."

**Honest assessment:** at neighbourhood scale this is `later` and probably
never — a neighbourhood association for a player base that does not yet exist
is governance without the governed. But **at flat scale it is excellent and it
is nearly free**, because the house meeting already exists.

### The house rules — **Proposal**, `Gate 2`, cost S

A flat can vote rules into existence. Each rule is a content-defined flag with
a mechanical effect.

| Rule                  | Effect if passed                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------- |
| Quiet hours           | Noise above level 1 between 23:00 and 07:00 writes a `woke-me` memory for everyone asleep |
| Fridge is shared      | Taking anyone's food stops writing an `ate-my-food` memory                                |
| Rota enforced         | Skipping your assigned chore costs you 50 Coins into the jar                              |
| No guests after 22:00 | Guests arriving late get no welcome and cost sanity                                       |
| Equal shares          | Rent is split evenly and auto-debited from personal wallets                               |

**The loop:** a conflict happens → someone calls a meeting → the flat votes →
the rule changes the simulation → a week later the rule is a problem for
somebody and there is another meeting.

**Why it rewards:** it is the only system where players change the rules of
the game they are in. That is a strong, cheap, memorable feature, and it is
the honest, small version of the founder's governance ask.

**Multiplayer:** a vote is a server-side object with a deadline (one sim day),
a quorum, and a visible tally. AI roommates vote by relationship and
personality. Majority passes; a tie fails.

**Data:** `HouseRule { id, enabled, passedOnDay, votes }`. Rules are content;
the voting machinery is about 200 lines of sim.

### Shared facilities and community reputation — `later`

A building has a laundry room, a roof terrace, a bin store. These are shared
venues with occupancy, booking and a cleanliness state of their own, and a
building reputation that gates access. Good, but it needs a building with
several households in it, which is Gate 2's neighbourhood at the earliest and
realistically later. Cost L.

---

## 9. Offline and away

`Gate 2`. **Proposal**, cost M, and it is an under-rated one.

The flat must continue when you log off, or the world is a lobby. But it must
not punish you for sleeping, or the game is a job.

The rule: **while a player is offline, their raccoon stays in the flat under
AI control, its needs decay at 25% rate, it does not spend from the jar, and
it cannot be the victim of a move that causes a permanent loss.** It can still
be pranked in recoverable ways, and it can still be blamed for a chore it did
not do, because that is funny and reversible.

Away mode is already named in `BUILD_SPEC.md`. This is the tuning of it.

Household-level simulation while **everyone** is offline: cleanliness and the
clock advance, rent is charged, events do not fire. Catch-up on the next join
is computed in one step from `lastSimulatedAtDay`, deterministically, with a
cap of 7 sim days so a returning player is not met with seven weeks of rent
arrears.

---

## 10. Moderation and safety

`Gate 2` minimum, before any public launch.

| Risk            | Mitigation                                                                                                                   | Gate           |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Free-text abuse | No free text. Authored phrase pool and emotes only                                                                           | Gate 1         |
| Names           | Server-side screen on `displayName`, length limit, rename cooldown                                                           | Gate 2         |
| Griefing        | Harm caps per victim per day; every move leaves a trace; kick by household vote                                              | Gate 2         |
| Stalking        | Visiting requires an accepted friendship; presence is friends-only                                                           | Gate 2         |
| Scams           | No player-to-player transfers (`JOBS_AND_ECONOMY.md` section 8)                                                              | Gate 2         |
| Reporting       | A report button on the inspect card that files a server-side record with the last 60 seconds of that player's public actions | Gate 2, cost S |

The report button is cheap and it should exist before the first public build.
A global game without one is not shippable.

---

## 11. Summary table

| Item                                                 | Gate                              | Cost    | Status              |
| ---------------------------------------------------- | --------------------------------- | ------- | ------------------- |
| Colyseus room, prediction, nameplates, emotes        | Gate 1                            | done    | Built               |
| Action tag over other players, 3D footsteps, look-at | Gate 1                            | S       | Proposal            |
| Harm caps and a verb for the victim                  | Gate 1                            | XS      | Proposal            |
| Residency argument in the interaction resolver       | Gate 1                            | XS      | Proposal, do it now |
| Moves, pranks, traces                                | Gate 1                            | in spec | Decided             |
| Persistent household                                 | Gate 2                            | M       | Proposal            |
| Friends list, in-world adding                        | Gate 2                            | S       | Proposal            |
| Visiting with guest permissions                      | Gate 2                            | M       | Proposal            |
| Parties and the shared-activity pattern              | Gate 2                            | M       | Proposal            |
| House rules and voting                               | Gate 2                            | S       | Proposal            |
| Offline simulation and away mode                     | Gate 2                            | M       | Proposal            |
| Reporting and moderation basics                      | Gate 2                            | S       | Proposal            |
| Building-level shared facilities                     | later                             | L       | Proposal            |
| Neighbourhood associations                           | later                             | L       | Proposed against    |
| Free-text chat                                       | never, without staffed moderation | —       | Proposed against    |
