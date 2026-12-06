# 17 — Addendum: the third founder brief

**Design only. Gate 1 completes and is approved first.**

`docs/global/01-MISSING-SYSTEMS-BRIEF.md` (the founder's third brief) was
added to this folder on 2026-12-05 while files `01` to `16` were being
written. This addendum reconciles the two. Nothing in `01`–`16` is withdrawn;
three things are added.

**First, the good news.** The architecture the founder draws in that brief's
section 4 —

```
ROOMATE CORE ENGINE → GLOBAL WORLD SYSTEM → COUNTRY PACKS → GLOBAL ADMIN PANEL
```

— is the architecture in `01-ARCHITECTURE.md`, arrived at independently from
the repository audit. The founder's "one ROOMATE engine with a hundred
configurable country worlds" is `01 §2`'s invariant: no file under
`packages/sim`, `apps/server` or `apps/client` may contain a country's name.
Their "a new country arrives through data, environments, localised content and
configured systems, without rewriting the core game" is the Country Pack in
`02`. Their biggest idea — home in Lagos, study in London, work in Tokyo,
visit Dubai, home for a festival — is `09 §6` and `10 §2` end to end. The two
documents agree, which is worth saying plainly before listing the gaps.

---

## 1. The fifteen gameplay areas, mapped

| Area (third brief §1)                    | Covered? | Where                                                                            |
| ---------------------------------------- | -------- | -------------------------------------------------------------------------------- |
| Pets and animal companions               | **No**   | New, below                                                                       |
| Vehicles and personal transport          | Partly   | `12 §12`, `14` rank 18 — public transport is designed, personal vehicles are not |
| Weather, seasons and environment         | Yes      | `14` rank 5; `02` `cities.climate`                                               |
| Family and life relationships            | **No**   | New, below                                                                       |
| Construction and property development    | Partly   | `10 §2` property tier 3; development is not designed                             |
| Creativity and hobbies                   | Partly   | `14` ranks 9, 12, 15                                                             |
| Sports and competition                   | Yes      | `12 §19`, `10 §4` board 9                                                        |
| Media and content creation               | Partly   | `14` rank 9 (photo mode)                                                         |
| Emergency and public services            | Partly   | `12 §15` clinic; wider services not designed                                     |
| Community and neighbourhood governance   | Yes      | `12 §20`, `14` ranks 7, 13                                                       |
| Moving and storage                       | Partly   | `09 §6` relocation; storage is not designed                                      |
| Household management                     | Yes      | Exists already in `packages/sim/src/economy`                                     |
| Entertainment and leisure                | Yes      | `12 §17`, `§18`, `§19`                                                           |
| Knowledge and discovery                  | Yes      | `12 §11`, `14` ranks 6, 8, 21                                                    |
| Personal businesses and entrepreneurship | Yes      | `14` rank 17                                                                     |

**Four genuinely new, with the eight-question treatment.**

### Pets and animal companions

- **Why it belongs.** A pet is a persistent, visible, emotional possession
  that creates routine (feeding, walking) and ties a player to a place. It is
  also a sharp, researched country difference — which animals are common
  companions, whether they live indoors, whether they are allowed in a rented
  flat — and the third brief's own test of "still discovers new things at a
  hundred hours" is well served by a companion that grows.
- **Interaction.** Acquire, name, feed, play, walk, train one trick at a time.
  A neglected pet is unhappy, never harmed — the game does not do animal
  suffering.
- **Multiplayer.** Visible to everyone in the flat and on the street; another
  player can look after yours while you travel, which is a strong trust
  interaction; pets recognise familiar players.
- **Connects to.** Needs (mood), home, neighbours (noise), travel (**a pet is
  a reason to come home, and arranging care is a real pre-travel step**),
  housing (some landlords refuse pets — a researched housing field).
- **Admin.** Species catalogue per pack; care thresholds; a hard cap on
  distress states.
- **Country data.** Common companion animals; whether they live indoors;
  whether rentals allow them. One new `housing.petsAllowed` field and a
  pack list.
- **Assets.** 2–3 species on one small rig, idle/walk/eat/play/sleep, a bowl,
  a bed, a lead.
- **Build.** Medium. **Four weeks**, and it is a strong candidate for Gate 7.

### Family and life relationships _(kept appropriate to the rating)_

- **Why.** The brief's own framing is right: appropriate to the audience. The
  version that fits ROOMATE is **chosen family and relationships of
  obligation**, not romance or children: a sibling who visits, a parent who
  phones at a bad time, a cousin who needs a bed for a week, a friend you
  have known since the first flat.
- **Interaction.** NPC relatives with their own schedules who call, write
  (`14` rank 1) and visit unannounced. Obligations the player can meet or
  duck, with consequences in mood and standing.
- **Multiplayer.** A player can be designated someone's long-term flatmate or
  "known since", which unlocks shared history and shared quests.
- **Connects to.** Letters, hosting, the phone, reputation, events, travel
  (a relative abroad is an invitation).
- **Admin.** Relative archetypes per pack; visit frequency; obligation
  weights.
- **Country data.** Household composition norms and who visits whom — a real
  and strong difference across the three worked packs, and one that needs the
  country reviewer more than most.
- **Assets.** Reuse the cast with clothing variation; a doorstep animation.
- **Build.** Medium. **Five weeks.** Gate 7 or later.

### Storage and moving

- **Why.** With multiple homes (`09 §6`) and a travel inventory (`07 §5`), a
  player will accumulate more than they can carry. Storage is the pressure
  valve, and moving is a set-piece the game currently has no answer to.
- **Interaction.** A storage unit or a loft with slots; boxes you pack;
  a moving day with a van, a time limit and roommates helping.
- **Multiplayer.** Friends help you move and are owed a favour. That is one
  of the oldest social contracts there is and it is free content.
- **Connects to.** Inventory, property, relocation, the landlord, reputation.
- **Admin.** Slot counts; rental cost; caps.
- **Country data.** Whether storage units exist; what a move looks like.
- **Assets.** Boxes, a van, a carry animation (`carry` is already on the
  Stage 2 clip list in `BUILD_SPEC`).
- **Build.** Small-to-medium. **Three weeks.**

### Emergency and public services, beyond the clinic

- **Why.** The founder's own random-event list (power cuts, water problems,
  broken appliances) implies services that respond to them.
- **Interaction.** Report a fault; a repair is scheduled; it arrives late;
  you wait in for it. That last beat — waiting in for a repair — is a
  genuinely funny, universally recognised, almost free piece of gameplay.
- **Multiplayer.** A building-wide fault affects every flat in it at once,
  which is the best shared-adversity mechanic available.
- **Connects to.** Events, household, neighbours, economy (call-out fees).
- **Admin.** Fault tables; response times per pack.
- **Country data.** Reliability of utilities (**already a required field** —
  `04` found Nigerian mains electricity unreliable and `06` found Japanese
  supply steady), and who you call.
- **Assets.** A repair raccoon, a toolbox, a van, a fault effect per utility.
- **Build.** Small. **Two weeks**, on top of the existing event director.

---

## 2. The living-world layer — the brief's "biggest missing piece"

The third brief's section 2 asks for twelve behaviours: independent decisions,
daily schedules, memory, emotions, navigation, object intelligence, social AI,
relationship AI, an event engine, world simulation, autonomy and context
awareness. The worked example is the dishes: a roommate notices, and
_depending on personality and relationship_ washes them, ignores them, or
starts an argument.

**This is correctly identified as the biggest gap, and it is not a global
system — it is a core-engine system.** It belongs to the ROOMATE CORE ENGINE
box in the founder's own diagram, above the global layer. It should be
designed and built for **one flat**, at Gate 1 or immediately after, and the
global layer should then inherit it for free. Building it after a hundred
countries exist would be the expensive way round.

What the global layer must do about it, concretely — three things:

**1. Keep it in `packages/sim`, pure and deterministic.** The existing
discipline (seeded RNG, no wall clock, state in, state out) is exactly what an
agent system needs to be testable and to run identically on client and server.
A behaviour tree or a utility-scored action selector fits that model
perfectly; a system with internal timers and `Math.random` would not.

```ts
// packages/sim/src/agents/  (proposal, core engine, not global)
export interface AgentState {
  readonly personality: PersonalityId; // exists: packages/content/src/personalities.ts
  readonly needs: Needs; // exists
  readonly mood: Mood;
  readonly memory: readonly MemoryEntry[]; // bounded, decaying
  readonly relationships: Readonly<Record<string, Relationship>>;
  readonly schedule: DailySchedule; // from the pack's rhythm section
  readonly current: ActionId | null;
}
export function chooseAction(
  agent: AgentState,
  world: WorldView,
  ruleset: Ruleset,
  rng: RngState,
): { action: ActionId; state: AgentState; rng: RngState };
```

**2. Feed its schedules from the pack, not from code.** `02`'s `rhythm`
section is twenty-four hours of "what people are doing and how busy the street
is", already a required pack section. That is precisely the input a daily
schedule needs. An agent in Lagos wakes, commutes and eats at Lagos's hours;
the same agent code in Tokyo follows Tokyo's, including the last-train
pressure in `06 §14`. **No country-specific AI code, ever** — the same
invariant as everything else here.

**3. Feed its reactions from the pack's social section.** `02`'s
`social.frictions` is literally a list of "action → reaction": things a player
can do that would be rude _here_. That is the lookup table for context-aware
reactions, and it means shoes-on-indoors reads differently in Tokyo than in
London from one data field rather than a branch in the code.

Memory and emotion need one global caution: an agent that remembers and
resents is excellent in a flat with four raccoons and dangerous at the scale
of a street with forty players. Memory should be **bounded and decaying**, and
**reputational memory should be local** (`14` rank 13), or the game acquires a
grudge-holding world that no player can recover from.

**Recommended placement in the gate plan:** the living-world layer is a
core-engine gate between Gate 1 and Gate 2, or an extension of Gate 1 itself.
Estimate **8–10 weeks**. `15-GATE-PLAN.md` should be read with that inserted,
and every later gate's dates moved accordingly. It is the right thing to build
next and it is the thing most likely to make the demo feel alive.

---

## 3. The first-time player experience

The third brief's section 3 journey — Welcome → account (guest where
supported) → character (name, appearance, outfit, personality) → starting
world → controls → first goals — is almost exactly the Gate 1 flow already
built: `BootScreen` → `TitleScreen` → `CreateCharacterScreen` → Flat 3B, with
needs, a clock and a quest card.

Two additions the global layer requires, and both are cheap if done now:

1. **"Choose your starting world" must exist in the flow from Gate 2, even
   with one option.** A create screen with a single world and no chooser will
   need redesigning the day there are two. Put the step in now, showing one
   card, and the hundred-country version is a list instead of a card.
2. **`homeCountry` is set at creation and is a first-class part of identity**
   (`01 §4.4`). It decides the player's prices, calendar, language flavour,
   starting job market and first festival. Choosing where you are from should
   feel like the most consequential choice on that screen, because it is.

And one caution from `01 §6` item 5, restated because it bites hardest here:
every string on the welcome journey should already be a key in
`packages/content/src/copy.ts`. Onboarding is the most-translated and
most-rewritten text in any game, and it is the worst place to have inline
strings.

---

## 4. The documentation tree

The third brief's section 5 specifies a `docs/` tree (`gameplay/`, `world/`,
`player-guide/`, `ui-ux/`, `admin/`, `technical/`, `production/`, plus
top-level files). Another agent is building that out.

How this set maps into it, when someone comes to file it:

| This set                                                          | Destination        |
| ----------------------------------------------------------------- | ------------------ |
| `01-ARCHITECTURE.md`                                              | `docs/technical/`  |
| `02-COUNTRY-PACK-SCHEMA.md`, `03-RESEARCH-PROTOCOL.md`, `04`–`06` | `docs/world/`      |
| `07`, `08`, `09`, `10`, `12`, `14`                                | `docs/gameplay/`   |
| `11-ADMIN-PANEL.md`                                               | `docs/admin/`      |
| `13-VISUAL-PROGRAMME.md`                                          | `docs/ui-ux/`      |
| `15-GATE-PLAN.md`, `16-RISKS.md`                                  | `docs/production/` |

I have left them in `docs/global/` because that is where the commission put
them and because moving files while four agents are working in the same tree
is how cross-references break. Whoever builds the tree should move them as a
single deliberate change, and update `INDEX.md` with it.

---

## 5. One thing the third brief changes about the risk picture

`16 §7` warns that the expansion can quietly become the plan while the demo
loses attention. The third brief enlarges the design surface again — fifteen
more gameplay areas, a full agent simulation, a documentation tree — and it
does so before Gate 1 has been approved.

The brief's own test is the right one and it is worth holding the whole
programme to it:

> someone downloads ROOMATE, opens it, immediately understands what to do …
> and someone who has played a hundred hours still discovers new things.

Nothing in `01`–`17` serves the first half of that sentence. Gate 1 does.
The living-world layer in §2 above is the cheapest, highest-value thing that
serves _both_ halves, and I would build it before anything else in this
folder.
