# ROOMATE — Events, quests, weather and seasons

Agent A8, 2026-12-05. Gates and provenance tags per `CORE_GAMEPLAY.md`.

---

## 1. What exists today

**Built**, `Gate 1`.

| Thing                                                                                 | Where                                 |
| ------------------------------------------------------------------------------------- | ------------------------------------- |
| Event definitions with weighted choices, phases, cooldowns, odds and failure branches | `packages/content/src/events.ts`      |
| A director that rolls the seeded RNG and resolves choices                             | `packages/sim/src/events/director.ts` |
| Quests with a condition kind, a target, a due day and a reward                        | `packages/content/src/quests.ts`      |
| Quest scoring                                                                         | `packages/sim/src/quests/quests.ts`   |

**Decided**, and it is the founder's own rule, enforced by the type: an event
is never only a toast. `HouseEventDef.choices` is typed as **at least two**
choices, each with its own outcome and effects, and one of them is always a
way out that costs something. That typing is a good piece of work — the rule
cannot be forgotten because the compiler holds it.

---

## 2. The event director

`Gate 1`. Built, with three cheap improvements worth making before the demo
ships.

### **Proposal** 1: events should know who is in the room — cost XS

The director currently rolls on phase and cooldown. It should also weight on
**context**: how many players are present, which room they are in, the
cleanliness, the jar balance, and whether a pair has a live grudge
(`NEEDS_AND_EMOTIONS.md` section 3). A landlord knocking while the flat is
spotless is a non-event; the same knock at cleanliness 18 is a disaster. Same
content, ten times the drama, one scoring function.

### **Proposal** 2: an event should address someone — cost XS

Events today happen to the household. The best ones happen to a **person**:
"The Freeloader's package arrived. It is addressed to you." Add an optional
`subjectPlayerId` chosen by the director, and let outcomes differ for the
subject and the others. This is what turns an event into a story about people.

### **Proposal** 3: consequences that outlive the card — cost S

Most of the existing events resolve to a one-off need or Coin delta. The ones
that are remembered are the ones that leave something behind: a broken object,
a memory, a house rule proposal, a quest. Every event should be allowed to
emit one of those four, and at least a third of them should.

```
EventEffects += {
  breaksObjectKind?: ObjectKind
  writesMemory?: { kind: MemoryKind; weight: number }
  opensQuestId?: string
  proposesRuleId?: string
}
```

Four optional fields. It is the highest-value change in this document.

---

## 3. Event families

`Gate 1` for the flat families; `Gate 2` onwards as the world grows. Each
family is content against the existing schema, so each costs days not weeks.

| Family       | Examples                                                              | Gate                 |
| ------------ | --------------------------------------------------------------------- | -------------------- |
| The flat     | Landlord knocks, power cut, water off, broken appliance, missing food | Gate 1, partly built |
| Roommates    | Argument, accusation, a favour asked, a confession                    | Gate 1               |
| Money        | Unexpected bill, a windfall, a scam call on the phone, rent rise      | Gate 2               |
| The building | Noisy neighbour, a parcel for 4A, a leak from upstairs, a fire alarm  | Gate 2               |
| Street       | Encounters while travelling, found Coins, a chancer                   | Gate 2               |
| Pets         | Escaped, sick, brought something in, chewed the sofa                  | Gate 2               |
| Weather      | Heatwave, cold snap, storm, the washing was out                       | later                |
| Calendar     | Birthdays, festivals, a visit announced                               | later                |
| Job          | Shift cancelled, a promotion offered, a difficult customer            | Gate 2               |

Nine families and the engine is unchanged for all of them. That is the payoff
of the existing data design.

---

## 4. Quests

`Gate 1`. Built, with five condition kinds: balance, cleanliness, chores done,
days fed, roommates met.

### What is right about it

The quests are week-shaped, they have deadlines, and the deadline drives the
HUD's alert card. "Collect 2,000 Coins by Day 7" is a good quest because it is
the game's actual problem, stated.

### What is missing — **Proposal**, `Gate 1`, cost S

**Quests should be able to belong to a person, not just the house.** Right now
every quest is a household quest, so four players see four copies of the same
goal and only one of them needs to act. Add `scope: 'house' | 'player'`:

| Scope  | Example                                 | Reward goes to       |
| ------ | --------------------------------------- | -------------------- |
| House  | Pay the rent by Day 7                   | The jar              |
| Player | Do three chores before anyone else does | That player's wallet |

A personal quest is the only thing in the game that makes a player act
**against** the other three, and the game needs some of that or co-operation
is free. Mix them roughly two house to one personal.

### Quest kinds worth adding later

| Kind                     | Gate   | Notes                   |
| ------------------------ | ------ | ----------------------- |
| `relationship-at-least`  | Gate 2 | Needs relationships     |
| `skill-level-at-least`   | Gate 2 | Needs skills            |
| `shifts-worked`          | Gate 2 | Needs jobs              |
| `item-owned`             | Gate 2 | Needs inventory         |
| `venue-visited`          | Gate 2 | Needs the neighbourhood |
| `pet-affection-at-least` | Gate 2 | Needs pets              |

All are one line in a union type and one case in the scorer. The pattern
scales; do not invent a quest scripting language.

### Chains

**Proposal**, `Gate 2`, cost S. A quest may name a `nextQuestId`, so finishing
one opens the next. Three or four chains of five quests each is the whole of a
"story mode" at almost no cost, and it is how a new player is taught the
systems in order without a tutorial.

---

## 5. Weather, seasons and environment

The founder's missing-system #3. `later`, except for one `Gate 2` slice.

### The honest assessment

Weather is a **visual** feature that is often sold as a gameplay feature. In a
game played almost entirely indoors, rain on the window is beautiful and
changes nothing. So the question is not "can we do weather" — it is "what does
weather make the player do differently?"

Three answers that are real:

1. **The washing.** Laundry hung on the balcony dries fast in sun, not at all
   in rain, and is ruined in a storm. The drying rack and balcony both already
   exist as object kinds. The chore becomes a forecast-reading decision.
2. **The bills.** A cold snap raises heating; a heatwave raises the fan and
   fridge load. Bills (`JOBS_AND_ECONOMY.md` section 5) are driven by
   behaviour, and weather drives behaviour.
3. **Going out.** Travel on foot in rain costs more energy and more sanity;
   the bicycle is miserable; the paid ride suddenly looks reasonable. Weather
   prices the transport table.

With those three, weather is a system. Without them it is wallpaper, and the
document should say so plainly.

### Design — `Gate 2` slice, cost S

A single world state: `weather: 'clear' | 'rain' | 'storm' | 'cold' | 'hot'`,
advanced by the director on the sim clock with a content-defined transition
table, visible as a chip in the HUD with a two-day forecast on the phone.
Deterministic from the seed, so every player in the flat sees the same sky.

Visual cost: a window overlay shader, a light tint, a particle layer outside
the window only, and a sound bed. On a phone, particles must be **outside the
glass and capped at a few hundred**, never a full-screen system.

### Seasons — `later`, cost M

Four seasons on a long sim calendar, each changing the ambient palette, the
weather transition table, the clothing available, the festivals and the bills.
Seasons are the right container for the calendar events in section 3 and for
the live-ops cadence a running game needs. They are worth building **when
there is a live game to run events for**, and not before.

### What to avoid

Snow accumulation, puddles, wet-surface shaders, dynamic weather inside the
flat, seasonal re-texturing of the whole world. Each is a frame-budget
problem and an art bill for something seen through one window.

---

## 6. Festivals and live events

`later`. **Proposal**, cost M, and it is the one that keeps a released game
alive.

A festival is a dated, named, content-only package: a decoration set for the
flat, a limited furniture and cosmetic run, a special quest chain, a boosted
event family and a leaderboard. It must be **invented, not national** — the
global rule forbids a real country's holiday, and an invented festival is
better anyway because it belongs to ROOMATE.

The engine requirement is small and should be designed now: **content must be
loadable by date without a client release.** That is the same pack-loading
mechanism `docs/global/01-ARCHITECTURE.md` already specifies for country
packs. Build it once, use it for both.

---

## 7. The difficulty question

`Gate 1`. Worth settling before the demo.

ROOMATE is currently tuned tight: rent is barely affordable, needs decay fast,
and the flat is grim in two days. That is correct for a demo, which is seen
for ten minutes by someone who should feel the pressure.

It is wrong for a released game that someone plays for a hundred hours. The
answer is **not** a difficulty slider — it is that pressure should scale with
the household's standing. **Proposal**, `Gate 2`, cost S: rent, decay rates
and event severity are read from a `TuningProfile` selected by the
household's tier and weeks survived. `TuningProfile` already exists exactly
for this (`packages/content/src/tuning.ts`), which is good foresight; it just
needs a second profile and a selector.

---

## 8. Summary table

| Item                                    | Gate   | Cost    | Status           |
| --------------------------------------- | ------ | ------- | ---------------- |
| Event schema with compulsory choices    | Gate 1 | done    | Built            |
| Director with phase, weight, cooldown   | Gate 1 | done    | Built            |
| Context weighting (room, mess, grudges) | Gate 1 | XS      | Proposal         |
| Events addressed to a person            | Gate 1 | XS      | Proposal         |
| Consequences that outlive the card      | Gate 1 | S       | Proposal         |
| Quests with five condition kinds        | Gate 1 | done    | Built            |
| Personal-scope quests                   | Gate 1 | S       | Proposal         |
| Six more quest condition kinds          | Gate 2 | S       | Proposal         |
| Quest chains                            | Gate 2 | S       | Proposal         |
| Six more event families                 | Gate 2 | content | Proposal         |
| Weather with three real consequences    | Gate 2 | S       | Proposal         |
| Difficulty by tuning profile            | Gate 2 | S       | Proposal         |
| Seasons                                 | later  | M       | Proposal         |
| Invented festivals and live events      | later  | M       | Proposal         |
| Snow, puddles, wet shaders              | never  | —       | Proposed against |
