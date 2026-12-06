# AI SIMULATION

The founder calls the simulation layer one of the biggest missing pieces:
"the game needs a proper simulation layer, not just characters standing in
attractive environments"
(`docs/refs/global/42-simulation-intelligence.png`,
`docs/global/01-MISSING-SYSTEMS-BRIEF.md` §2).

This document designs it. It is the longest document here because it is the
least built.

---

## 1. Where we are: zero

There is no AI in the repository. Not a stub, not a placeholder.

- `packages/sim` has twelve modules; none of them decides anything on behalf
  of a character. The event director rolls _incidents_, not _intentions_.
- `apps/client/src/game/localGame.ts` fabricates the other three roommates
  from `DEMO_CHARACTERS` as static rows — a name, a level, an online dot.
  They do not exist in the 3D scene as agents.
- There is no pathfinding. `packages/sim/src/world/collision.ts` does
  axis-separated slide collision against a box list; it answers "can I stand
  here", not "how do I get there".
- `PERSONALITIES` exists (`chill`, `messy`, `hustler`, `nightowl`) with a
  per-hour `drift` on four needs, and **nothing reads it**. It is the hook the
  whole design hangs on, and it is currently decorative.
- Relationships, memory, emotions and schedules do not exist in any form.

Everything below is therefore new code. It goes in `packages/sim/src/ai/`,
under the same purity rules as the rest of the package.

---

## 2. The non-negotiables

1. **Deterministic.** Seeded RNG threaded as a value (`RngState`), no
   `Math.random`, no `Date.now`, no `performance.now`, no timers. Same seed
   plus same inputs equals same week, on every machine.
2. **Server-authoritative.** The server decides what a character does. The
   client is told, and animates. A client never originates an AI decision.
3. **Inside budget.** 30 fps on a 2021 mid-range Android (Galaxy A52 class,
   per `DECISIONS.md`) with four characters in the flat. The AI's server
   budget is 4 ms per 100 ms tick for the whole house; its client budget is
   **zero logic** beyond playing what it is told.
4. **Coherent, not random.** The founder's words: "Characters have coherent
   routines, not random behaviour." A roommate who washes up at 09:00 on
   Monday should be the sort of raccoon who washes up.
5. **Legible.** A player must be able to tell _why_ something happened within
   a few seconds: a speech bubble, a mark above the head, a visible walk to
   the sink.

---

## 3. Utility AI, not behaviour trees

**Decision: utility (score-and-pick), with a small hierarchical layer on top.**

Why, concretely:

|                                     | Behaviour tree                                                 | Utility                                                                             |
| ----------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Adding a tenth need or a new object | a new branch in every tree, hand-ordered                       | a new scorer; everything re-ranks itself                                            |
| Personality                         | a different tree per personality, or a thicket of conditions   | a weight vector per personality — exactly the `drift` shape that already exists     |
| Determinism                         | easy either way                                                | easy either way                                                                     |
| Explaining a choice to the player   | "it reached this node"                                         | "hunger scored 0.81, and that is the line it says" — the score _is_ the explanation |
| Country packs varying behaviour     | new trees shipped as data = code in a pack, which is forbidden | new weights and new action definitions, which are just numbers                      |

Utility also matches the content model already in the repository:
`INTERACTIONS` is a list of actions with `needDeltas`, `durationMinutes`,
`moneyDelta`, `cleanlinessDelta` and `requires` gates. A utility scorer is
roughly "how much do these deltas help me right now" — the data is already
there.

The hierarchy on top is three levels, and it exists to stop a character
dithering:

```
GOAL      (minutes to hours)   sleep · eat · get clean · socialise · earn · tidy · have fun
  PLAN    (seconds to minutes) a short ordered list of steps
    STEP  (one tick)           walk-to · use-object · speak · wait · emote
```

A goal is re-scored only at a **decision point** (§7). A plan runs to
completion or is interrupted by a hard event. This is what produces routine
rather than twitch.

---

## 4. The data model

All of it immutable, all of it part of the save.

```ts
// packages/sim/src/ai/types.ts  (proposed)

export interface Agent {
  readonly id: string;
  readonly personality: PersonalityId; // reuses packages/content
  readonly needs: Needs; // reuses packages/sim/src/needs
  readonly mood: Mood;
  readonly goal: ActiveGoal | undefined;
  readonly plan: readonly Step[];
  readonly memory: readonly MemoryItem[]; // bounded, see §5
  readonly schedule: ScheduleId;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** Sim minute this agent may next re-decide. Spreads CPU and stops dithering. */
  readonly nextDecisionMinute: number;
}

export interface Mood {
  /** -100 (miserable) .. +100 (delighted). Drifts back to the personality's baseline. */
  readonly valence: number;
  /** 0 (flat) .. 100 (wound up). Decides whether a complaint becomes an argument. */
  readonly arousal: number;
}

export interface MemoryItem {
  readonly aboutId: string; // a player or another agent
  readonly kind: MemoryKind; // 'left-dishes' | 'did-my-chore' | 'ate-my-food' | 'cheered-me-up' | ...
  readonly weight: number; // 1..10, how much it mattered
  readonly day: number; // sim day it happened
  readonly decaysAtDay: number;
}

export interface Relationship {
  readonly withId: string;
  readonly trust: number; // -100..100, slow
  readonly warmth: number; // -100..100, fast
  readonly lastInteractionDay: number;
}
```

Memory is **bounded by construction**: at most 24 items per agent, at most 8
about any one person. Adding the 25th prunes the lowest `weight * recency`.
That is what keeps the save small and the scoring loop O(small).

---

## 5. The twelve systems, mapped to real work

| Founder's system        | How it is built                                                                                                                                                                                                                                                                                                                                                                             | Gate                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| **Character AI**        | Utility scoring over goals, §6.                                                                                                                                                                                                                                                                                                                                                             | 2                        |
| **Daily schedules**     | A `ScheduleDef` in `packages/content`: ordered `(fromMinute, toMinute, goalBias)` bands per personality. A night owl's "sleep" bias peaks at 04:00, a hustler's at 23:00. The schedule biases the score; it never forces a goal, so a starving night owl still eats at noon.                                                                                                                | 2                        |
| **Memory**              | §4. Written by the interaction resolver and the event director, read by the social and relationship scorers. Decays on a day boundary.                                                                                                                                                                                                                                                      | 2                        |
| **Emotions**            | `Mood` in §4. Needs crossing a band, an event outcome and a social exchange move it; it drifts to baseline at a rate the personality sets. Mood multiplies goal scores (a low-valence raccoon weights `fun` up and `tidy` down) and gates speech tone.                                                                                                                                      | 2                        |
| **Navigation**          | §9. A navigation grid baked from `ApartmentDef`, A* on it, then the existing `moveWithCollision` for the final metre and for avoiding other agents.                                                                                                                                                                                                                                         | 2                        |
| **Object intelligence** | Already half-built and better than most: `INTERACTIONS` is keyed by `ObjectKind`, each object carries `interactAt`, `verbs` and a tag anchor, and `interactionsForKind` indexes them. The AI asks the _same catalogue_ the player's radial menu asks. Add per-object runtime state (occupied-by, dirty, broken) to the room state, and a reservation so two raccoons do not claim one sink. | 2                        |
| **Social AI**           | A `converse` goal whose score rises with the `social` need, proximity and relationship warmth. Produces a short exchange of lines drawn from `SPEECH` via the seeded `pickLine`, with turn-taking on a fixed cadence.                                                                                                                                                                       | 2                        |
| **Relationship AI**     | §4 `Relationship`. Trust moves slowly and only on consequential acts (a chore done for you, rent covered, food stolen); warmth moves fast and decays. Both are inputs to the social scorer and to whether a complaint becomes an argument.                                                                                                                                                  | 2                        |
| **Event engine**        | Exists: `packages/sim/src/events/director.ts`, seeded, at most 2 per day, per-event cooldowns, weighted pick, every event ends in a choice with a consequence. Extend it to take agent state as context so it can fire "the flat argues about the washing up" only when there is something to argue about.                                                                                  | 1 (exists) → 2 (context) |
| **World simulation**    | Partly exists: the sim clock drives phases and the light (`timeOfDay.ts`), household cleanliness decays per occupant-hour. Add per-object decay (dishes pile, bins fill, laundry accumulates) so the flat changes shape through the day rather than only changing colour.                                                                                                                   | 2                        |
| **Autonomy**            | The plan-runner: an agent with no new decision due keeps executing its plan, including across a player leaving. Agents continue while no player is watching, simulated at a reduced rate (§8, coarse ticking).                                                                                                                                                                              | 2                        |
| **Context awareness**   | The scorers read room (`roomAt`), phase (`clockPhase`), who else is present, and object state. "Context" is not a system; it is the argument list every scorer already takes.                                                                                                                                                                                                               | 2                        |

---

## 6. How a decision is actually made

One function, pure, in `packages/sim/src/ai/decide.ts`:

```ts
export function decide(
  rules: Ruleset,
  agent: Agent,
  world: AiWorld, // clock, apartment, objects, other agents, players, household
  rng: RngState,
): { readonly goal: ActiveGoal; readonly rng: RngState };
```

For each candidate goal:

```
score = needPressure(goal, agent.needs)        // 0..1, convex: urgency rises sharply below the complain band
      * scheduleBias(goal, agent.schedule, clock)   // 0.5 .. 1.5
      * personalityWeight(goal, agent.personality)  // 0.5 .. 1.5
      * moodMultiplier(goal, agent.mood)            // 0.7 .. 1.3
      * feasibility(goal, world)                    // 0 if no object free / out of money / gated
      - switchingCost(goal, agent.goal)             // a small penalty for abandoning what you are doing
```

`needPressure` uses the thresholds that already exist in `NEEDS`
(`complainBelow: 25`, `criticalBelow: 10`) so AI urgency and the player's HUD
colours agree.

Then **pick among the top candidates with the seeded RNG**, weighted by score,
rather than always taking the maximum. Pure argmax produces four raccoons
doing the same thing at the same time; weighted choice produces a household.
`pickWeighted` already exists in `packages/sim/src/core/rng.ts`.

### The worked example the founder asked for

A player leaves dirty dishes. What happens, step by step:

1. **The world changes.** The interaction that made the mess applies
   `cleanlinessDelta` to the household and sets `sink.dirty = true` with the
   actor recorded. (Today the interaction catalogue already carries
   `cleanlinessDelta`; the per-object dirty flag is new.)
2. **A memory is written** for every agent in the room with line of sight:
   `{ aboutId: player, kind: 'left-dishes', weight: 4, day }`. Weight rises to
   6 if there is already an undecayed `left-dishes` memory about the same
   person — the second time is worse than the first.
3. **At the agent's next decision point**, three goals compete:

   | Goal       | Score drivers                                                                                                                                                                                                      |
   | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
   | `tidy`     | cleanliness below `messyBelow` (50) raises need pressure; `messy` personality weight 0.6, `chill` 0.9, `hustler` 1.2; mood valence below zero multiplies it down — a miserable raccoon does not do your washing up |
   | `complain` | the `left-dishes` memory, weighted by relationship warmth: high warmth produces a line and nothing more; low warmth plus high arousal escalates                                                                    |
   | `ignore`   | i.e. any other goal scoring higher — fun, food, sleep. This is not a special case; it is what losing looks like                                                                                                    |

4. **The outcome falls out of the numbers.**
   - _The Hustler, warm relationship, morning:_ `tidy` wins. Walks to the
     sink, plays `scrub`, says a line from `SPEECH`, `choresDone` increments,
     a memory `{ aboutId: self, kind: 'did-your-chore' }` is written against
     the player. The player's trust with that agent rises by a little.
   - _The Messy one, late evening, low energy:_ `sleep` outscores everything.
     The dishes stay. A low-weight grumble bubble may fire on the way past.
   - _Low warmth, high arousal, second offence:_ `complain` wins and escalates
     to an **argument**, which is not a bespoke system — it is the event
     director being offered a context-gated event (`flat-argument`) whose
     eligibility requires an undecayed grievance memory. It then does what
     every ROOMATE event does: presents a choice, a consequence and a possible
     reward. Warmth drops on both sides; trust drops only if the player picks
     the dismissive option.

That chain uses four things that already exist (interactions, speech, the
director, personalities) and three that do not (per-object state, memory,
scoring). That ratio is why this is affordable.

---

## 7. Decision points, not every tick

An agent re-decides only when one of these is true:

- its plan finished or was invalidated (object taken, out of reach)
- a need crossed a band (`needCrossings` already reports this)
- a schedule band boundary passed
- an event fired in the room
- a player spoke to it or interacted with the object it is using
- `nextDecisionMinute` arrived — a floor of one decision every 20 sim minutes
  per agent, staggered by agent index so the four never re-decide on the same
  tick

In practice that is **well under one decision per agent per second of real
time** at the demo's clock rate (90 real seconds per sim hour), while plans
and movement run every tick.

---

## 8. The budget, and how it is held

Reference device: Galaxy A52 class, 30 fps floor; recent iPhone, 60 fps.
Four characters in Flat 3B.

| Where                                    | Budget                     | What runs                                                                                                                               |
| ---------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Server, per 100 ms tick, whole house** | **4 ms**                   | movement for all actors, plan steps, path following, object state, and at most one `decide()` call                                      |
| `decide()`                               | ≤ 0.5 ms                   | ~12 goals × ~6 multiplications, plus a bounded memory scan (≤ 24 items)                                                                 |
| A* on the nav grid                       | ≤ 1 ms, amortised          | ~40×30 cells; paths cached per (from-cell, to-cell) and invalidated only when the obstacle set changes, which in a flat is almost never |
| Memory maintenance                       | ≤ 0.1 ms, once per sim day | prune and decay                                                                                                                         |
| **Client, per frame**                    | **0 ms of AI logic**       | the client receives positions and a `state` enum per agent and blends animation; it never scores anything                               |

Why the client budget is zero: the phone's frame time is spent on draw calls
and skinning. Four skinned raccoons at 12,000 triangles each is already the
largest line in `PERFORMANCE.md`. Giving the client AI work would spend the
same milliseconds twice and break determinism.

Enforcement:

1. A vitest benchmark: 10,000 ticks of a four-agent house must complete under
   a wall-clock ceiling on CI hardware. It fails the build if it regresses.
2. A determinism test: the same seed and the same scripted player inputs
   produce a byte-identical state hash after 10,000 ticks. This is the test
   that catches an accidental `Date.now()` better than any lint rule.
3. `/health` exposes a rolling p95 tick duration in production.

**Coarse ticking** is how this survives more agents later: a house with no
player present steps its agents once per sim minute instead of every tick,
integrating needs analytically rather than stepwise. Needs decay is already
linear in `dtHours`, so the coarse and fine paths agree exactly — which is
testable, and should be a test.

---

## 9. Navigation

Three layers, cheapest first:

1. **Nav grid**, baked once per venue from `ApartmentDef` at room creation:
   a 0.25 m grid, each cell walkable or not, using the existing `isWalkable`
   with `MOVEMENT.radius`. Flat 3B at 0.25 m is roughly 40×30 = 1,200 cells —
   a single `Uint8Array`.
2. **A\*** over that grid with a Manhattan-plus-diagonal heuristic, then
   string-pulling to drop redundant waypoints, so a raccoon walks a diagonal
   across the living room rather than a staircase.
3. **Local avoidance** for the last metre and for other agents: steer around
   the nearest agent inside 0.6 m by a fixed sidestep, then fall back to the
   existing `moveWithCollision` slide. No RVO, no steering library, no physics
   engine (`CLAUDE.md` §7 forbids one and this does not need one).

Agents move with the **same `stepMovement`** the players use, with a synthetic
input vector towards the next waypoint. That is what keeps their motion
feeling like the player's and keeps one movement implementation.

Determinism note: A* must break ties deterministically (by cell index, never
by insertion order into a `Map` whose iteration depends on hashing). Write the
tie-break explicitly and test it.

---

## 10. Server versus client, drawn precisely

| Thing                                     | Server                                            | Client                                                          |
| ----------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------- |
| Goal selection, planning                  | yes                                               | never                                                           |
| Pathfinding                               | yes                                               | never                                                           |
| Agent position each tick                  | authoritative                                     | interpolated at 150 ms delay, via the existing `SnapshotBuffer` |
| Which line a raccoon says                 | chosen by seeded RNG on the server, sent as an id | renders the text from `packages/content` by id                  |
| Animation state (idle/walk/run/scrub/sit) | sends an enum                                     | blends clips, chooses timing and foot placement                 |
| Mood as a face or a mark                  | sends a mood bucket (5 values)                    | draws it                                                        |
| Memory, relationships                     | yes                                               | shows a relationship summary only                               |

Agents join `HouseState.players` as entries with `isAgent: true` so the
existing nameplate, interpolation and Roommates-panel code works unchanged.
That is a one-field addition to the schema and it saves a parallel code path
on the client.

---

## 11. What I would cut if the budget were half

In order, cut from the bottom:

1. **Cut A\* and the nav grid.** Ship waypoint navigation: author 10–15
   named anchors in `ApartmentDef` (already has `interactAt` points and tag
   anchors) and a small hand-authored adjacency graph between them. Agents
   walk anchor-to-anchor with the existing slide collision. In a flat this is
   visually indistinguishable and costs a tenth of the work. **This is the
   first cut and it is barely a loss.**
2. **Cut emotions as a system.** Keep a single `mood` scalar derived from
   needs and the last event outcome, with no arousal and no drift. Lose the
   argument-escalation nuance; keep the complaint.
3. **Cut relationship `trust`.** Keep `warmth` only. Trust is the slow
   variable and it pays off over hours of play the demo does not have.
4. **Cut social conversation between agents.** Keep agent-to-player speech and
   reaction bubbles. Two raccoons chatting is lovely and it is the least
   legible thing on a 390 px screen.
5. **Cut memory to a counter.** One integer per (agent, person) pair:
   grievances outstanding. It reproduces the dishes example almost exactly.

What I would **not** cut at any budget, because without them there is no
simulation layer at all: goal scoring with personality weights, daily
schedules, autonomy between player commands, and object reservation. Those
four are what make the flat look lived in; everything else is depth on top.

---

## 12. Build order

| Stage | Content                                                                                                             | Gate  |
| ----- | ------------------------------------------------------------------------------------------------------------------- | ----- |
| A0    | `Ruleset` threading (`ARCHITECTURE.md` §4) — prerequisite                                                           | 2     |
| A1    | Agent state in `HouseState`, agents walking author-placed waypoints, idle/walk animation, nameplates                | 2     |
| A2    | Goal scoring with needs + personality weights; agents use objects through the existing resolver; object reservation | 2     |
| A3    | Daily schedules per personality                                                                                     | 2     |
| A4    | Speech, reaction bubbles, mood bucket                                                                               | 2     |
| A5    | Memory and relationships; the dishes chain end to end                                                               | 2     |
| A6    | Nav grid and A\*; local avoidance                                                                                   | 2     |
| A7    | Context-gated events (arguments), object decay, coarse ticking when empty                                           | later |

Every stage ships with a determinism test and a tick-budget benchmark, or it
does not ship.
