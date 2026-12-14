# THE ROADMAP

> `docs/DIRECTIVE.md` §20. Every major system, its status, its owner, what
> blocks it, and the next action. **A feature is not complete because its
> screen exists. It must work and pass the relevant check in §15.**

Statuses: `Not started` · `In progress` · `Blocked` · `Implemented` ·
`Tested` · `Needs improvement`

Lanes: **W** = World, Gameplay and Simulation · **F** = Frontend, UX and
Experience · **S** = Suggestions, which now builds what it proposes ·
**C** = coordinator (me: verification, commits, pushes, deploys)

Last revised 2026-12-08, against the directive.

---

## Priority 1 — Landscape presentation, camera, character creation, navigation

| Feature                                                | Status      | Lane | Next action                                                       |
| ------------------------------------------------------ | ----------- | ---- | ----------------------------------------------------------------- |
| Landscape as the shipping orientation                  | Implemented | F    | —                                                                 |
| Rotate card when held upright                          | Implemented | F    | Frame it at 390x844 and look at it                                |
| Orientation setting, portrait opt-in                   | Implemented | F    | —                                                                 |
| HUD as one bar, controls on the edges                  | Tested      | F    | —                                                                 |
| Every HUD control inside the safe area                 | Tested      | C    | Rule lives in `hud-layout.spec.ts`                                |
| Quest as a pill, not an announcement                   | Tested      | F    | Framed at five sizes; the bar and the lost animation fixed        |
| Camera settings that reflect in the game               | Implemented | F    | —                                                                 |
| **Cinematic introduction to a place**                  | Not started | F    | Directive §18. Nothing like it exists                             |
| **Zoom-out transition between home, street, city**     | Not started | F    | Directive §18                                                     |
| Character creation: build sliders, cast of six         | Implemented | F    | Needs the §15 frontend check                                      |
| **Character creation: clothing, glasses, accessories** | Not started | F    | Directive §10. Needs art before code                              |
| World navigation: map with pins                        | Implemented | F    | —                                                                 |
| **Breadcrumb of real place names**                     | Not started | F    | Four abstract nouns today                                         |
| Right edge: where you are, where you can go            | Implemented | F    | One panel, 8 Dec. Founder's note (b)                              |
| Interface audit and navigation map                     | Implemented | F    | `docs/UI-AUDIT.md`, 8 Dec                                         |
| **A notification layer**                               | Not started | F    | Nothing can arrive while you play                                 |
| **Shared contextual interaction panel**                | **Blocked** | F+W  | Contract proposed in `docs/INTERACTION-CONTRACT.md`; needs lane W |
| One feature, one name across four nav systems          | Tested      | F    | `navigationNames.test.ts` guards it                               |

## Priority 2 — A connected residential district

| Feature                                                   | Status      | Lane | Next action                                                                 |
| --------------------------------------------------------- | ----------- | ---- | --------------------------------------------------------------------------- |
| District generator, 9 streets, 119 buildings              | Tested      | W    | 21 draw calls, measured                                                     |
| Roads with lanes, junctions, right of way                 | Tested      | W    | —                                                                           |
| Traffic that brakes, queues, stops for a raccoon          | Tested      | W    | —                                                                           |
| Vehicle silhouettes (bonnet, cabin, glass, wheels, lamps) | Implemented | W    | —                                                                           |
| Vehicle count: 40, one every 85 m                         | Implemented | C    | Was 16 on a cost that did not exist                                         |
| Vehicle bodies: raked hull, cylinder wheels               | Tested      | W    | 5 instanced meshes, no new draw call                                        |
| Roofs with a pitch, not a lid                             | Tested      | W    | One hipped shape, one draw call for 118 roofs                               |
| Chamfered shapes for 13 kit parts                         | Tested      | W    | One batch, one draw call; road and paint stay flat                          |
| Camera: out of a wall, into the open quarter              | Tested      | W    | `packages/world/src/district/camera.ts`                                     |
| **Materials: glass, metal, tarmac, wood apart**           | Not started | W    | GRAPHICS §5. Audited, not built: see the report                             |
| Parked cars: 228, one every 15 m                          | Implemented | C    | Written once, not per frame                                                 |
| Street furniture past the near tier                       | Tested      | W    | Bench, bin, planter at mid: +320 matrices, no draw call                     |
| **Every object on a street is a verb**                    | Not started | W    | A bench you sit on, a bin, a crossing button                                |
| Night light: lit windows, signs, streetlights             | Tested      | W    | Per-pane hours and warmth; 100% lit at 21:00, 5% at 04:00                   |
| Street ambience that follows the hour                     | Implemented | S    | Out of doors had no sound at all. Gain from the crowd curve and the weather |
| **Buildings you enter floor by floor**                    | Not started | W    | One building has an inside today                                            |
| **Clutter at three heights indoors**                      | Not started | W    | 6 of 111 objects above 1.6 m                                                |
| **Vertical interior space**                               | Not started | W    | Never drawn one                                                             |

## Priority 3 — Interaction engine, NPC routines, social behaviour

| Feature                                    | Status            | Lane | Next action                                                                                                 |
| ------------------------------------------ | ----------------- | ---- | ----------------------------------------------------------------------------------------------------------- |
| Needs, decay, critical thresholds          | Tested            | W    | —                                                                                                           |
| NPC goals, mood valence, grievances        | Tested            | W    | —                                                                                                           |
| Townsfolk: same rig, different heads       | Implemented       | S    | 4 kinds in `CROWD_KINDS`; raccoon is 30 of 106 weight                                                       |
| Crowd body: a figure, not a capsule        | Implemented       | S    | `world/life/body.ts`. Same one draw call; 27 by day, 29 at night                                            |
| Crowd faces, necks and tails (GRAPHICS §2) | Implemented       | S    | Seven named faults fixed; a person is 396 triangles and no extra draw call                                  |
| A crowd close-up that holds at eight times | Implemented       | S    | Brow, catch-light and nose, merged into the heads that exist. No new draw call; 32 by day, 33 at night      |
| Opening hours reaching the crowd           | Implemented       | S    | `CrowdStation` carries the venue's hours; `stationNear` skips a shut one. 0 queuing at 03:00, 8 at 10:00    |
| Regulars: a named citizen at a fixed post  | Implemented       | S    | Six keepers behind their own counters while open. Their lines are said in `CounterPanel`, not on the street |
| Human residents, not only raccoons         | Implemented       | S    | Directive §1.1. `human` head shape and a skin palette; no approved human exists in `docs/refs` — flagged    |
| Legs and arms that swing with the walk     | Implemented       | S    | Limbs turned about their own joints by the stride phase. Four more draw calls, no extra triangles           |
| Rain you can hear                          | Implemented       | S    | `rainGain` off the day's weather; silent when dry, and the loop is not held open on a bright day            |
| Dogs in the crowd                          | Implemented       | S    | Upright, not four-legged: `places.json` makes them bartenders and trainers. 27 draw calls to 28             |
| Crowd with a 24-hour density curve         | Implemented       | W    | Two night roles added: somebody is out at every hour                                                        |
| Queue stations where people wait           | Implemented       | S    | Counters to queue at: 4 to 9, measured, and the queue now stands clear of the counter rather than inside it |
| **The action queue**                       | Not started       | W    | Directive §2A. Most transferable idea in the brief                                                          |
| Prank, Chat and Invite are animations      | Implemented       | F    | Off the wheel 8 Dec; Rest, Freshen up and Unwind do real work                                               |
| **A character physically does the thing**  | Needs improvement | W    | Directive §13. Walk to the sink, wash the plate                                                             |
| **Evidence, not props**                    | Not started       | W    | Washing up in the sink, a bag by the door                                                                   |
| Mood changes what an action means          | Not started       | W    | Decided and dated, not built                                                                                |

## Priority 4 — Phone, profiles, messaging, wallet

| Feature                                         | Status            | Lane | Next action                                                   |
| ----------------------------------------------- | ----------------- | ---- | ------------------------------------------------------------- |
| Wallet, Coin in minor units, server-side prices | Tested            | W    | —                                                             |
| Transfer with review                            | Tested            | W    | `economy/wallet.ts:226`, `safety.ts:147`                      |
| **The phone itself**                            | Implemented       | F    | Shell, 8 real apps, key with unread mark, 8 Dec               |
| **Threads and messages that arrive mid-action** | Implemented       | F    | The flat's thread, derived from the sim; 9 unit tests         |
| **Buying a vehicle: the screen**                | **Blocked**       | F    | Contract proposed in `docs/VEHICLE-CONTRACT.md`; needs lane W |
| **Threads and messages that arrive mid-action** | Not started       | F    | —                                                             |
| **Send money by username**                      | Not started       | F+W  | Server decides; nothing on a client message                   |
| **A ledger you can scroll**                     | Not started       | F    | —                                                             |
| **Transaction id, type, timestamp, status**     | Needs improvement | W    | Directive §16. Audit what exists against those six fields     |
| Profiles                                        | Implemented       | F    | —                                                             |

## Priority 5 — Shops, jobs, delivery, ownership

| Feature                                             | Status      | Lane | Next action                                                  |
| --------------------------------------------------- | ----------- | ---- | ------------------------------------------------------------ |
| Shop, catalogue, buying                             | Implemented | W    | —                                                            |
| **The nine-step television**                        | Not started | W+F  | Directive §4. _The test of whether the architecture is real_ |
| **Furniture arriving: notice, van, unload, placed** | Not started | W    | —                                                            |
| **The world reflects what you bought**              | Not started | W    | —                                                            |
| Jobs and shifts                                     | Implemented | W    | —                                                            |
| **Apply, interview, work, get paid**                | Not started | W    | —                                                            |
| Property ownership                                  | Not started | W    | —                                                            |

## Priority 6 — Travel

| Feature                               | Status      | Lane | Next action                                                                                    |
| ------------------------------------- | ----------- | ---- | ---------------------------------------------------------------------------------------------- |
| Fares, journeys, arrival              | Implemented | W    | —                                                                                              |
| A ride and a journey you can watch    | Implemented | S    | Both were playing at their floor: 1.4 s and 1.2 s. Now 5.5 s and 4.5 s                         |
| Journey card naming both ends         | Implemented | F    | —                                                                                              |
| **Travel as a place you stand in**    | Not started | W+F  | A card today, not a scene                                                                      |
| **A terminal with a queue in it**     | Not started | W    | Directive §3C                                                                                  |
| **Ticket, board, transition, arrive** | Not started | W+F  | —                                                                                              |
| **The list of places**                | **Blocked** | —    | **Needs the founder.** Nothing in `places.ts` is a clinic, club, hall, watch house or terminal |

## Priority 7 — Multiplayer, companions, events

| Feature                                  | Status      | Lane | Next action                            |
| ---------------------------------------- | ----------- | ---- | -------------------------------------- |
| Colyseus room, presence, interpolation   | Implemented | W    | —                                      |
| **Regulars the game remembers**          | Not started | W    | Decided and dated                      |
| **Companions you befriend**              | Not started | W    | —                                      |
| **Ranking, level by level, competitive** | Not started | F+W  | Directive §6. **Needs a design first** |

---

## Deliberately not doing

- **Three districts at `status: 'listed'`.** Lampside, The Green and
  Saltmere. Directive §17: deeper before wider. Finish Market Row.
- **New dependencies off the tools list** without a dated decision.
- **Any claim of a frame rate from this container.** There is no GPU here.

## Blocked on the founder

1. The list of places (blocks travel, regulars, half of priority 6).
2. A Railway token, or another way to deploy the server.
3. Meshy batch B: 11 characters, 561 credits.

---

# The three directives, integrated

Added 9 December, after the founder sent three large directives in one day:
the complete backend, the history and world-memory extension, and the fun and
personality expansion. His instruction was explicit: **integrate them into one
roadmap rather than build competing systems.** This is that integration.

It is appended here rather than written as
`ROOMATE_FUN_AND_EXPERIENCE_ROADMAP.md` because this file is already the
canonical roadmap with the status vocabulary the directive asks for, and three
roadmaps already exist in the repo. A fourth would be the exact duplication the
directives forbid.

## ACKNOWLEDGED

ACKNOWLEDGED — I UNDERSTAND THAT ROOMATE REQUIRES A COMPLETE, SECURE,
PERSISTENT AND CONNECTED BACKEND FOUNDATION. PLAYER ACCOUNTS, PROFILES,
CHARACTERS, WALLETS, TRANSACTIONS, PURCHASES, INVENTORY, PROPERTY, WORLD
SAVES, SOCIAL FEATURES, INVITATIONS, MULTIPLAYER AND GAME PROGRESSION MUST
WORK AS CONNECTED SYSTEMS. I WILL INSPECT THE EXISTING PROJECT, FOLLOW THE
AGREED ARCHITECTURE, PRESERVE WORKING SYSTEMS, IMPLEMENT MY ASSIGNED
RESPONSIBILITIES, COORDINATE THROUGH SHARED CONTRACTS, TEST REAL END-TO-END
PLAYER JOURNEYS AND UPDATE THE ROADMAP WITH EVIDENCE.

---

## The finding that shapes everything below

**Most of what the fun directive asks for already has a home. The real risk is
building a second one beside it.** What was found by reading the code, not by
assuming:

| The directive asks for                             | What already exists                                                                                                                                                                                                                                                                                                            | Status                                                                                   |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| "NPCs must have lives outside player interactions" | `packages/sim/src/ai/crowd/routine.ts` — every citizen's day is a ring of spans, walk to a stop, stay, walk on, bounded by the sim clock. Position is a pure function of citizen and hour, so a person 100 m away costs nothing until asked about                                                                              | **Implemented.** Extend it; do not replace it                                            |
| "A real character personality system"              | `packages/content/src/interactions.ts` `GESTURES.byPersonality` — four personalities already bend behaviour: chill shifts and yawns, messy scratches and flicks its tail, hustler is restless and never yawns, nightowl looks about and yawns most. Consumed by `packages/sim/src/interact/gesture.ts` `personalityMultiplier` | **Implemented, thin.** Four traits, one behaviour each. Widen the traits, keep the spine |
| "A ROOMATE MOMENTS system"                         | `memories` table: kinds photo, milestone, party, friendship, achievement, with `is_private` and an optional `event_id`                                                                                                                                                                                                         | **Implemented (schema).** The record exists; nothing writes to it yet                    |
| "Funny notifications with personality"             | `notifications` table: 21 kinds and a `weight` of milestone, important, ordinary or system — which is exactly the "moments have different scales" the directive asks for                                                                                                                                                       | **Implemented (schema).** Only `welcome` is written so far                               |
| "Parties, invitations, shared activities"          | `events` (party, dinner, visit, competition, performance, market), `invites` with pending/accepted/declined/withdrawn, `households` with a six-character join code                                                                                                                                                             | **Implemented (schema).** No interface, no world connection                              |
| "Humour must never obscure prices or payment"      | Proven: `buy_item`, `sell_item`, `send_coin`, all atomic, all server-priced, every wallet reconciling with its ledger                                                                                                                                                                                                          | **Tested**                                                                               |

So the fun work is mostly **wiring and widening**, not new architecture. That
is good news and it changes the order of work.

## What genuinely does not exist

| Gap                                                | Evidence                                                                                                                                                               | Consequence                                                                 |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| No account screens at all                          | nothing matching auth, login, account or sign in under `apps/client/src`                                                                                               | **Nobody can reach any of the above.** This is the blocker under everything |
| Wallet, shop and profile screens are frontend-only | `hud/phone/Wallet.tsx`, `screens/ShopScreen.tsx`, `screens/ProfileScreen.tsx`, `state/profile.ts`, `CoinPill`, `CoinChip`, `Coins` exist and none reads a real balance | The economy works and no player can see it                                  |
| Production ships no multiplayer                    | `vite.config.ts` builds `net.html` only when `ROOMATE_HARNESS` is not `off`; `build:web` sets it `off`; `NetGame` is imported nowhere outside `src/net/`               | Multiplayer is a harness, not a game                                        |
| Nothing writes a notification or a memory          | only `open_wallet_for_profile` inserts one                                                                                                                             | The moment system has a mouth and no voice                                  |
| No NPC memory of a player                          | `routine.ts` is stateless by design, which is why it is cheap                                                                                                          | "The neighbour remembered yesterday" needs a store that is not the routine  |

## The spine

One rule decides where everything goes, and it resolves the directives'
overlaps:

> **Current state** is a row you overwrite. **History** is a row you append
> and never edit. **A notification** is how a player hears about it. **An
> audit record** is how we answer for it. They connect; they are never the
> same table.

The wallet is current state. The ledger is history. Both already obey this,
and the ledger reconciles. Everything else follows that pattern:
`save_states` is current, `memories` append, `notifications` tell, and an
audit table is still to be built.

## Order of work

Built on dependency, not on enthusiasm. Each phase unblocks the next.

**P0 — the blocker.** Account screens: sign up, sign in, session restore,
forgotten password. Until these exist nothing else is reachable by a player.
Then wire the three existing economy screens to the proven functions, so the
first thing a real account sees is a real balance of 500 Coin and the welcome
notification that already fires. _Owner: Agent 2 (frontend). Depends on:
nothing. This is the first vertical slice that proves the whole stack._

**P1 — the moment channel.** Make something other than signup write a
notification and a memory: money received, a purchase, an invite. The schema
and its weights exist; this is wiring. Done once, every later system gets its
voice free. _Owner: coordinator plus Agent 2._

**P2 — widen personality.** Add traits to `GESTURES.byPersonality` and give
`routine.ts` citizens a visible errand, so two NPCs can have a situation
between them with no player involved. The directive is right that contrast is
what is funny: a serious shopkeeper and a dramatic customer beats two jokers.
_Owner: Agent 1 (world). Depends on: nothing. Can start now._

**P3 — multiplayer for real.** Mount `NetGame` in the production build, put
identity behind it, and build the one flow the references say matters most:
going to visit someone is a place in the world you walk to, not a menu
(`docs/refs/multiplayer/`, reference 02). Then named access levels on your
flat (reference 05) and empty seats as invite buttons (reference 08).
_Owner: Agent 1 and Agent 2 together. Depends on: P0._

**P4 — NPC memory.** A small table of meaningful encounters only, never
movement. This is what makes "the neighbour remembered" possible, and it must
stay small or it will cost more than it is worth.

**P5 — history surfaces.** The player timeline, per-object history, and the
separate audit trail.

## What this roadmap refuses

- A second personality system beside `GESTURES.byPersonality`.
- A second NPC behaviour system beside `routine.ts`.
- A separate "moments" table when `memories` and `notifications` exist.
- A fourth roadmap document.
- Recording every frame of movement as history.
- Humour anywhere near a price, a payment confirmation, a refund or a
  security message. Those stay exact.
