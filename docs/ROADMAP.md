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
