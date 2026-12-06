# ROOMATE — Needs, emotions and simulation intelligence

Agent A8, 2026-12-05. Gates and provenance tags per `CORE_GAMEPLAY.md`.

This document covers the founder's "biggest missing piece": the layer that
makes the flat feel inhabited rather than decorated.

---

## 1. The five needs

**Built**, `Gate 1`. `packages/content/src/needs.ts` and
`packages/sim/src/needs/needs.ts`.

| Need    | Starts | Decay per sim hour            | Empties in                              |
| ------- | ------ | ----------------------------- | --------------------------------------- |
| Hunger  | 82     | 5.5                           | ~15 h                                   |
| Energy  | 76     | 4.0                           | ~19 h                                   |
| Hygiene | 70     | 3.2                           | ~22 h                                   |
| Social  | 58     | 2.6                           | ~22 h                                   |
| Sanity  | 80     | 1.8, plus 3 per critical need | ~44 h alone, much faster under pressure |

All five run 0-100 and **higher is always better**, which is a good decision
already made: one direction keeps every bar, threshold and complaint line
honest. Below 25 the raccoon complains; below 10 it costs you, and sanity
takes 3 points an hour per critical need.

Five needs drive the simulation; the HUD folds them into the founder's three
bars (Health, Hunger, Sanity) via `hudMeters`.

### Why this is a good loop already

Sanity is the clever part. It is the only need that other needs attack, so a
bad day compounds: hungry and filthy is not twice as bad as hungry, it is
three times. That is what makes a ROOMATE day have a shape instead of being a
flat chore list.

### What is missing — **Proposal**, `Gate 1`, cost S

1. **A visible compounding warning.** When two needs go critical at once, the
   sanity bar should pulse coral and the raccoon should say the compounding
   line, not another single-need line. Players currently cannot see the rule
   that is punishing them.
2. **Need satisfaction should decay in value, not be capped.** Eating twice in
   an hour should restore less the second time, so the fridge is not an
   infinite hunger button. A simple per-need `recentUse` multiplier in
   `stepNeeds`, content-tuned, deterministic.
3. **One need that only another player can fill.** Social should be impossible
   to top up alone past about 60. Talking to an AI roommate caps at 60; a real
   player's conversation goes to 100. That single rule is the strongest reason
   in the game to want other people in the flat. Cost XS, value high.

---

## 2. Moods

`Gate 1`. **Decided**, fully specified in `BUILD_SPEC.md` "Emotion system": ten
moods on a priority ladder, recomputed each second, rendered through posture,
eyes, a looping mark, walk speed and voice pitch, with no new clips needed.

Nothing in this document changes that spec. Two notes:

- **Build order.** `BUILD_SPEC` puts reactions in M4 and the mood layer in M10.
  For the Clean Demo, **reactions are the part that matters** — a raccoon that
  startles and gets angry when its food goes reads as alive. The ten-mood
  ladder can slip to Gate 2 without the demo looking dead. Proposal.
- Mood is **public**. Everyone in the flat sees everyone's mood. That is the
  substrate the social systems read from: you can tell who is about to kick off
  before they do.

---

## 3. Memory

`Gate 2`. **Proposal.** The founder's brief names it: "remember meaningful
player interactions".

### What the player experiences

You eat the Freeloader's food on Monday. On Tuesday they bring it up. On
Thursday, when you ask them to cover your share of rent, they say no, and the
refusal names Monday.

That is the whole feature, and it is worth more than any other item in the
founder's intelligence table, because it is the one that makes other players
feel observed.

### Design

A memory is a small, bounded record. The hard constraint is that memory must
not grow without limit on the server or it will not survive a hundred players.

```
Memory {
  subject: playerId        // who it is about
  kind: MemoryKind         // 'ate-my-food' | 'did-my-chore' | 'paid-my-share'
                           // | 'woke-me' | 'pranked-me' | 'cleaned-up'
                           // | 'left-mess' | 'helped-in-event' | 'ignored-me'
  weight: -3..3            // negative is a grudge, positive is credit
  onDay: number            // sim day
}
```

Rules:

- **At most 12 memories per holder per subject.** New ones push the oldest out.
- **Memories fade.** Weight decays by content-tuned steps per sim day, and a
  memory at weight 0 is dropped. A grudge that never fades makes a flat
  unplayable for latecomers.
- **Memories are events, not state.** They are written by the same `SimEvent`
  records the reaction system already consumes, so the write path is free.
- Memory is **deterministic**: write on event, decay on clock step. No RNG.

### Where it is read

| Reader         | Effect                                                                  |
| -------------- | ----------------------------------------------------------------------- |
| Speech         | Picks a line that names the memory                                      |
| Relationship   | Sum of weights is the relationship score                                |
| AI decision    | A roommate with a grudge is likelier to pick the confrontational branch |
| Events         | The director prefers events that involve a pair with a live grudge      |
| Household vote | A grudge-holder votes against                                           |

### Cost

M, about two weeks, most of it in the speech content needed to make memories
audible. The system itself is a capped ring buffer and a decay step.

---

## 4. Relationships

`Gate 2`. **Proposal**, shaped by the founder's explicit constraint.

### The constraint, stated plainly

Relationships in ROOMATE are **friendship, flatmates, visits, birthdays and
celebrations**. There are no romance mechanics, no attraction, nothing
sexual, and nothing about bodies. This is the founder's instruction and it is
also simply the better game: the comedy of ROOMATE is domestic friction, not
courtship. Every proposal in this folder is written to that line, including
`SOCIAL_AND_MULTIPLAYER.md` and the "family and life relationships" item in
`MISSING_SYSTEMS.md`.

### The model

One number per ordered pair, derived, never stored as a free value:

```
relationship(a, b) = clamp(-100, 100,
    sum(weights of a's memories about b)
  + sharedActivityCredit(a, b)
  - unresolvedArgumentPenalty(a, b))
```

Deriving it rather than storing it means it can never drift out of step with
the memories that justify it, and the inspect card can always answer "why?"
with the three heaviest memories. That answerability is the feature.

Bands, and what each unlocks:

| Score     | Band        | What changes                                                                                  |
| --------- | ----------- | --------------------------------------------------------------------------------------------- |
| -100..-40 | Feuding     | They refuse favours, vote against you, take your chores off the board out of spite            |
| -39..-10  | Cold        | Short speech lines, no shared activities offered                                              |
| -9..+9    | Flatmates   | The default. Civil.                                                                           |
| +10..+39  | Friends     | Will cover a chore, will lend from personal wallet, shared activities offered                 |
| +40..+100 | Ride or die | Will cover your rent share, defends you in a house meeting, unlocks the two-player activities |

### The loop

Do a thing for someone → they remember → the band moves → a concrete
capability opens or closes. The reward is **capability, not a heart icon**.
That is the difference between a relationship system and a relationship meter.

### Multiplayer

Relationship is a server-held, shared fact between two players. Both see the
same band. It survives a session (needs identity, Gate 2). Between a player
and an AI roommate it works identically.

### Cost

S on top of memory. The expense is content: each band needs its own speech,
or the bands are invisible.

---

## 5. Family, birthdays and celebrations

`later`. **Proposal.** This is the founder's "family and life relationships",
kept to the agreed line.

### What it is

Not a family tree. A **guest list**. Characters in ROOMATE have people who
visit: an old flatmate, a sibling, a friend from the last building. They
arrive, they are in the flat for a sim day, they have needs and opinions, and
they leave. Birthdays and celebrations are the scheduled version of the same
thing.

### The loop

A visit is announced a day ahead → you prepare (clean the flat, cook, buy a
thing) → they arrive and react to the state of the flat → the visit scores →
the score is Coins, a relationship shift and a keepsake item.

Why it rewards: it is the only system that makes **the state of the flat**
matter to someone other than the people who live in it. Cleanliness currently
only costs sanity; a visit gives it an audience.

### Birthdays

Each character has a birth day on the sim calendar, set at creation. On that
day, other players in the flat get a quest to throw a party. The party is the
existing party activity with a named reason. Cheap, warm, and it gives the
calendar a reason to exist.

### Data

```
VisitorDef { id, name, relationToId, arrivesOnDay, staysDays,
             cares: ('clean'|'food'|'quiet'|'company')[],
             rewardOnGood, rewardOnBad }
```

All content. The visitor uses an existing raccoon model and the AI roommate
behaviour; nothing new is rendered.

### Cost

M, about two weeks, once the AI layer exists. It is a scheduled AI roommate
with a scoring pass. `later`, because it needs the AI layer and the calendar.

### Explicitly out of scope

Marriage, dating, pregnancy, children, ageing, death, inheritance. Not the
founder's instruction stretched — the founder's instruction as written.

---

## 6. The simulation intelligence layer

`Gate 2`, except where marked. **This is the founder's biggest missing piece**
and it is twelve systems in the brief's table. Here is each one, honestly
costed, with what the Clean Demo already has.

| #   | Founder's system                      | Status now                         | Gate   | Cost               |
| --- | ------------------------------------- | ---------------------------------- | ------ | ------------------ |
| 1   | Character AI: independent decisions   | None                               | Gate 2 | L                  |
| 2   | Daily schedules                       | None                               | Gate 2 | S                  |
| 3   | Memory                                | None                               | Gate 2 | M                  |
| 4   | Emotions                              | Specified, partly built            | Gate 1 | —                  |
| 5   | Navigation: walk around objects       | Collision built, pathfinding not   | Gate 1 | M                  |
| 6   | Object intelligence                   | **Built** (`interactablesInRange`) | Gate 1 | —                  |
| 7   | Social AI: initiate and respond       | Speech built, initiation not       | Gate 2 | M                  |
| 8   | Relationship AI                       | None                               | Gate 2 | S                  |
| 9   | Event engine                          | **Built** (`events/director.ts`)   | Gate 1 | —                  |
| 10  | World simulation: environments change | Clock built, world response not    | Gate 1 | S                  |
| 11  | Autonomy: continue without commands   | None                               | Gate 2 | — (falls out of 1) |
| 12  | Context awareness                     | Partly (`roomAt`, phases)          | Gate 2 | S                  |

Four of the twelve are already built or specified. That is worth saying to the
founder: the gap is real but it is not twelve systems, it is about five.

### 6.1 The decision loop — the core of it

**Proposal.** A utility-based picker, not a behaviour tree and not a planner.

Every two sim minutes, for each AI raccoon, the sim scores every available
action and takes the best:

```
score(action) = needUrgency(action)
              * personalityBias(action)
              * scheduleFit(action, phase)
              * socialPull(action, relationships)
              / cost(action)
```

- `needUrgency` rises steeply below 25 and sharply below 10, so a starving
  raccoon stops tidying.
- `personalityBias` is the same `PersonalityDef` the player picked from.
- `scheduleFit` is the daily schedule (6.2).
- `socialPull` pushes a raccoon towards a room a liked player is in and away
  from a feuded one.
- `cost` is the interaction's own duration and Coin cost.

Why utility and not a tree: it is **deterministic, cheap, data-driven and
debuggable**. Scores can be dumped. A behaviour tree for twelve systems becomes
unmaintainable, and a planner will not hold 30 fps on a 2021 Android with
seven characters.

**Budget: at most 7 AI raccoons, scored every two sim minutes (three real
seconds), at most 40 candidate actions each.** That is about 280 scores every
three seconds. Trivial. It runs on the server, not the client.

Cost: L, about four weeks including the tuning pass, which is most of it. A
badly tuned utility AI looks worse than no AI.

### 6.2 Daily schedules

**Proposal**, `Gate 2`, cost S.

Each personality has a day shape: a weight per phase per action category.

| Personality | Morning     | Afternoon   | Evening | Night       |
| ----------- | ----------- | ----------- | ------- | ----------- |
| Chill       | sleep, slow | sofa, TV    | social  | sleep       |
| Messy       | eat         | mess-making | social  | mess-making |
| Hustler     | work        | work        | chores  | sleep       |
| Night Owl   | sleep       | sleep       | social  | everything  |

That table is the whole system: a multiplier table in `packages/content`. It
is what turns "random behaviour" into "coherent routine", which is the
founder's exact phrasing, and it costs almost nothing.

### 6.3 Navigation

`Gate 1`, cost M. **Partly built**: circle-vs-grid collision with sliding
exists. What is missing is A\* on the room grid so a raccoon walks _around_
the sofa rather than into it. `BUILD_SPEC.md` already names A\* for floor taps.

The budget: a 0.25 m grid over a flat of about 12 x 9 m is 48 x 36 = 1,728
cells. A\* over that is sub-millisecond. Paths are recomputed only when the
destination changes, not per frame. Seven characters is not a problem.

This is `Gate 1` because a raccoon walking through the sofa is the single most
"unfinished" thing a founder can see in thirty seconds.

### 6.4 Social initiation

**Proposal**, `Gate 2`, cost M. An AI raccoon whose social need is low and who
is within three metres of another character starts a conversation: walks over,
turns, plays `talk`, emits a speech bubble from the memory-aware pool, and
raises both parties' social need. The other party answers or walks off
depending on relationship band.

This is the single behaviour that makes the flat feel like it has people in it
rather than agents servicing their own meters. It should be the **first** AI
behaviour built after the decision loop.

### 6.5 World simulation: environments change

`Gate 1`, cost S. **Partly built:** the clock tints the light. What should be
added for the demo, all cheap:

- Lamps come on by themselves in the evening and off in the morning.
- The TV is on if anyone watched it in the last sim hour, and the screen glows.
- Used mugs accumulate on surfaces as cleanliness falls, and disappear when it
  rises. The clutter object kinds already exist (`mug`, `bowl`, `bottle`).
- The washing-up pile at the sink is a visible mesh count driven by the dishes
  chore state.

Four small things, and together they are the difference between a room with a
clock in it and a room that is being lived in. Cost: two to three days.

### 6.6 Context awareness

`Gate 2`, cost S. Partly built: `roomAt` tells the sim which room an actor is
in, and the clock gives the phase. What is missing is that nothing **reads**
it. Three readers, cheap:

- Speech picks from a room-and-phase pool. A line in the bathroom at 3 a.m. is
  not the line in the kitchen at noon.
- The event director weights events by the room the most players are in.
- Interactions are refused with a contextual line at the wrong time: the
  cooker at 4 a.m. gets "Not at this hour. Even for me."

---

## 7. What this layer must never do

- **No LLM at runtime.** Speech is pooled content, picked deterministically.
  An LLM breaks determinism, costs money per player per minute, cannot be
  tested, and cannot be made safe for a global audience of unknown age. If
  generated dialogue is ever wanted, generate it offline into the content pool
  and review it. **Proposal, and a firm one.**
- **No per-frame AI.** Decisions on a sim tick, never in the render loop.
- **No AI on the client.** The server decides; the client renders. Anything
  else is cheatable and desyncs.

---

## 8. Summary table

| Item                                                 | Gate   | Cost    | Status            |
| ---------------------------------------------------- | ------ | ------- | ----------------- |
| Five needs, decay, thresholds, complaints            | Gate 1 | done    | Built             |
| Compounding warning, diminishing returns, social cap | Gate 1 | S       | Proposal          |
| Reactions                                            | Gate 1 | in spec | Decided           |
| Ten-mood ladder                                      | Gate 2 | in spec | Decided, may slip |
| A\* navigation                                       | Gate 1 | M       | Partly built      |
| World responds to the clock                          | Gate 1 | S       | Proposal          |
| Utility decision loop                                | Gate 2 | L, 4 wk | Proposal          |
| Daily schedules                                      | Gate 2 | S       | Proposal          |
| Memory                                               | Gate 2 | M       | Proposal          |
| Relationships                                        | Gate 2 | S       | Proposal          |
| Social initiation                                    | Gate 2 | M       | Proposal          |
| Context awareness readers                            | Gate 2 | S       | Proposal          |
| Visits, birthdays, celebrations                      | later  | M       | Proposal          |
| Runtime LLM dialogue                                 | never  | —       | Proposed against  |
