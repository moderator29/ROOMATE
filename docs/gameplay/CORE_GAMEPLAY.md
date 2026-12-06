# ROOMATE — Core gameplay

Written 2026-12-05 by Agent A8 (Gameplay Design Documentation) for EBEN STUDIO.
Commissioned by `docs/global/01-MISSING-SYSTEMS-BRIEF.md`.

---

## Nothing in this folder is built until the founder approves the Clean Demo

Gate 1, the Clean Demo — one flat, four raccoons, needs, a clock, an economy,
events, quests and multiplayer — is being built in the source tree right now.
**It is finished and the founder approves it before a single line of anything
marked Gate 2 or later in this folder is written.** That is the founder's own
rule, repeated in `docs/VISION.md` and `docs/global/INDEX.md`, and these
documents do not loosen it.

Everything here carries a gate:

| Tag      | Meaning                                                                                                                                      |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `Gate 1` | In the Clean Demo. Either already in `packages/sim` and `packages/content`, or a small addition to it that the demo needs to read as a game. |
| `Gate 2` | The first expansion gate: persistence, identity, pack loading, the neighbourhood. Designed now so it is additive, never a rewrite.           |
| `later`  | Gate 3 and beyond. Shaped now so the data models do not have to move.                                                                        |

And a provenance tag:

| Tag          | Meaning                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **Decided**  | Already settled in code, `docs/DECISIONS.md`, `docs/BUILD_SPEC.md` or `docs/VISION.md`. Repeated here, not re-decided. |
| **Built**    | Exists in the repository today. Named with its file.                                                                   |
| **Proposal** | Invented by this document set. Not approved. Marked every time.                                                        |

---

## 1. What ROOMATE is, in one paragraph

Four raccoons share one flat. Rent falls due on a timer that does not care how
your day went. Needs drain, the flat gets filthy, the fridge empties, and the
other raccoons are real people who want the same sofa, the same shower and the
same last slice. The game is the friction: you cannot do everything, so you
choose, and the flat remembers what you chose. Nobody wins. You survive the
week, and the week is funny.

The tagline the founder set — **SURVIVE. DECIDE. REPEAT.** — is the loop.

---

## 2. The three loops

ROOMATE runs three nested loops. Every system in this folder has to attach to
one of them or it is a backdrop.

### The moment loop — seconds

**Built, Gate 1.**

Walk → see an action tag over an object → tap → the raccoon crosses the room,
plays a clip, a need bar moves, a sound plays, a mark pops above the head.

This is the loop the player actually touches, and it is the only one that has
to be perfect. It lives in `packages/sim/src/interact/interact.ts` and
`packages/content/src/interactions.ts`. Its reward is immediate and physical:
the bar fills, the raccoon says something, the flat reacts.

The quality bar: **under 150 ms from tap to visible response**, every time,
with the walk happening after the feedback rather than before it.

### The day loop — about 36 real minutes

**Built, Gate 1.** `CLOCK.secondsPerSimHour = 90`, so one sim day is 36 real
minutes.

Wake → needs are low → service them → the flat gets dirtier while you do →
a house event fires and makes you choose → the clock tints to evening → sleep,
or stay up and pay for it tomorrow.

Its reward is a scoreboard you did not have to read: the needs panel at dusk
tells you what kind of day you had. Its tension is that servicing a need costs
time and time is the only currency that does not refill.

### The week loop — about four hours of play

**Built, Gate 1.** `ECONOMY.rentEveryDays = 7`, `rentAmount = 1200` Coins
against a `startBalance` of 1600.

Rent day is announced → you and the flat earn, spend, argue and fail → rent is
charged on the day whether or not the jar has it → a late fee if it does not →
the week resets with the consequences carried forward.

Its reward is a story: "we made rent because the Freeloader finally did the
bins". Its tension is that the household balance is **shared**, so another
player's spending is your problem.

---

## 3. What the player does in the first ten minutes

**Gate 1.** This is the sequence the founder's own test demands: open the game,
immediately understand what to do, and start enjoying yourself without feeling
lost.

| Minute | What happens                                                                          | What it teaches                            |
| ------ | ------------------------------------------------------------------------------------- | ------------------------------------------ |
| 0:00   | Boot, wordmark, Title. One gold button: Play.                                         | The game has a face.                       |
| 0:20   | Create your raccoon: three on pedestals, a name, a personality.                       | You are somebody specific.                 |
| 1:00   | The flat loads. The camera settles on your raccoon. One action tag glows: the fridge. | Objects are the verbs.                     |
| 1:30   | You eat. Hunger jumps, a mark pops, a coin leaves the jar.                            | Actions cost and pay.                      |
| 2:30   | The quest card appears bottom left: Pay the Rent, 2,000 Coins by Day 7.               | There is a clock on this.                  |
| 4:00   | A roommate walks in and says something about the washing up.                          | The flat is populated and it has opinions. |
| 6:00   | A house event fires with two choices.                                                 | Events are decisions, not toasts.          |
| 9:00   | The clock tints to evening. Energy is low. The bed has a tag.                         | The day is a shape.                        |

Nothing in that ten minutes is a tutorial overlay. The teaching is in the order
things appear. **Proposal:** a single first-session director in
`packages/sim` that gates the first fridge tag, the first roommate line and the
first event to those beats, seeded so it is identical for every new player.
Cost: S. Gate 1.

---

## 4. The rules every system in this folder obeys

1. **A system with no loop is a backdrop.** If a feature cannot be written as
   "the player does X, gets Y, which makes X worth doing again", it is cut or
   it is given a loop. Where this folder keeps a backdrop system, it says so.
2. **Everything is server-authoritative.** The client sends intents. The server
   validates with zod and decides. The only client-side prediction is the local
   player's own movement. This is in `CLAUDE.md` section 8 and is not
   negotiable for any system here.
3. **Rules are deterministic and pure.** Every rule lives in `packages/sim`,
   takes the sim clock and the seeded RNG, and never touches `Math.random`,
   `Date.now` or a timer. Any design that needs real wall-clock time states how
   it maps onto the sim clock.
4. **Tuning is data.** Every number a designer would want to change lives in
   `packages/content`, under a `TuningProfile`. Code never holds a number.
5. **Mobile first, 30 fps on a 2021 mid-range Android.** Any system that adds
   per-frame work states its frame cost and its cap.
6. **Global audience.** No country, currency, flag, slang or landmark. The
   currency is the Coin (`docs/DECISIONS.md`, 2026-12-05).
7. **Appropriate to the audience and rating.** Relationships in ROOMATE are
   friendship, flatmates, visits, birthdays and celebrations. There are no
   romance mechanics, nothing sexual and nothing about bodies. The founder said
   so explicitly and `FAMILY` content in `NEEDS_AND_EMOTIONS.md` and
   `SOCIAL_AND_MULTIPLAYER.md` is written to that line.

---

## 5. The system map

What exists, what attaches to it, and when.

```
                     SIM CLOCK  (built)
                          |
        +-----------------+------------------+
        |                 |                  |
     NEEDS (built)   HOUSEHOLD (built)   EVENT DIRECTOR (built)
        |                 |                  |
   interactions      cleanliness          choices
   (built)           rent, chores         consequences
        |                 |                  |
        +--------+--------+---------+--------+
                 |                  |
            QUESTS (built)    SPEECH (built)
                 |
   ----------------------------------------- Gate 1 line
                 |
          IDENTITY + SAVE  (Gate 2)
                 |
   +-------------+--------------+-------------+
   |             |              |             |
 JOBS       NEIGHBOURHOOD   HOUSING      SIM INTELLIGENCE
 (Gate 2)   (Gate 2)        (Gate 2)     (Gate 2)
   |             |              |             |
   +------+------+-------+------+-------------+
          |              |
     PETS, VEHICLES,  BUSINESSES, GOVERNANCE,
     WEATHER, SPORT,  MEDIA, EMERGENCY, KNOWLEDGE
     HOBBIES          (later)
     (later)
```

The single most important structural fact: **everything below the Gate 1 line
needs identity and persistence first.** A pet, a job, a car and a second home
are all worthless if the player loses them on refresh. `Gate 2` is therefore
not a feature gate, it is a prerequisite gate, and `JOBS_AND_ECONOMY.md`
section 2 explains why nothing economic is worth building before it.

---

## 6. The documents

| File                        | What it covers                                                                   |
| --------------------------- | -------------------------------------------------------------------------------- |
| `CORE_GAMEPLAY.md`          | This file. Loops, rules, gates, the system map.                                  |
| `CHARACTER_SYSTEM.md`       | Identity, personality, skills, progression, appearance.                          |
| `NEEDS_AND_EMOTIONS.md`     | The five needs, moods, memory, relationships, the simulation intelligence layer. |
| `DAILY_LIFE.md`             | The clock, routines, rooms, chores, household management, moving and storage.    |
| `JOBS_AND_ECONOMY.md`       | Work, money, rent, bills, shops, personal businesses.                            |
| `SOCIAL_AND_MULTIPLAYER.md` | Sessions, presence, friendship, pranks, arguments, parties, governance.          |
| `HOUSING_AND_PROPERTY.md`   | Flats, furnishing, upgrades, construction and property development.              |
| `PETS_AND_VEHICLES.md`      | Animal companions and personal transport.                                        |
| `EVENTS_AND_QUESTS.md`      | The event director, quest kinds, seasons, weather, festivals.                    |
| `MISSING_SYSTEMS.md`        | All fifteen areas from the founder's brief, each with a loop, a cost and a gate. |

---

## 7. Honest totals

Summed from the per-system costs in the other nine documents, at one
experienced full-time developer, with art excluded.

| Block                                                 | Cost           | Gate   |
| ----------------------------------------------------- | -------------- | ------ |
| Finishing the Clean Demo as specified                 | — (in flight)  | Gate 1 |
| Gate 1 additions proposed here                        | about 3 weeks  | Gate 1 |
| Identity, save and the simulation intelligence layer  | about 10 weeks | Gate 2 |
| Neighbourhood, jobs, housing, pets, vehicles, weather | about 26 weeks | Gate 2 |
| The ten `later` systems in `MISSING_SYSTEMS.md`       | about 60 weeks | later  |

That last line is the honest one. The fifteen missing systems in the founder's
brief are **more than a year of full-time engineering on top of the global
expansion**, and the global expansion is itself two to three years
(`docs/global/16-RISKS.md`). `MISSING_SYSTEMS.md` section 18 names the three
that should not be built at all and why.
