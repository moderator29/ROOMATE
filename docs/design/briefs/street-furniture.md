# Street furniture: build brief

**Lane 33, Cloud D, 14 December 2026. For Lanes 21 and 28.** The free sources that download without an account have a Victorian gas lamp, a toy lamp of 176 triangles and rusted dustbins; none is the modern street in the references. The main coordinator ruled on 14 December that these are built in-house; sourcing for them has stopped. This is a brief, not a design: the owning lane decides the look.

Dimensions are real-world metres. The raccoon is about 1.1 m tall; a townsfolk human is adult height. Where the two disagree the brief says so. Shared rules: `docs/design/briefs/README.md`.

The free sources that download without an account have a Victorian gas lamp
(Poly Haven), a toy lamp of 176 triangles (KayKit) and rusted dustbins. None is the
modern street in `docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`.

## 1. Modern street lamp

|         |                                                                                                                                                                  |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Size    | Residential: 6 m column, 1.2 m arm. Main road: 9 m column, 2 m arm. Pedestrian: 4 m post-top                                                                     |
| Column  | Tapered, 0.16 m at the base to 0.08 m at the top, with a 0.3 m tall access door and a 0.25 m base flange                                                         |
| Head    | A flat LED head 0.6 m by 0.25 m by 0.06 m, tilted 5 degrees, with an emissive underside                                                                          |
| Light   | One spot light per lamp only on high tiers; on low tiers an emissive head and a baked pool on the road. Warm white on residential streets, neutral on main roads |
| Spacing | About 25 to 30 m on one side of a residential street; both sides, staggered, on a main road                                                                      |
| Budget  | 300 triangles, low LOD 40                                                                                                                                        |

## 2. Litter and recycling bins

|               |                                                                                                                                   |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Litter bin    | 0.45 m diameter or square, 0.95 m tall, with a hooded top and a 0.2 m opening, on a short plinth                                  |
| Recycling set | Three joined bodies, 1.35 m wide in all, 0.45 m deep, 1.0 m tall. Told apart by an icon and a colour band on each, never by words |
| Materials     | Dark powder-coated steel with a timber-slat or perforated wrap to match the bench                                                 |
| Budget        | 200 triangles a body                                                                                                              |
| Life          | A bin is a place rubbish goes: give it an interaction point so NPCs and players can use it                                        |

## 3. Bollards

|         |                                                                                              |
| ------- | -------------------------------------------------------------------------------------------- |
| Fixed   | 0.14 m diameter, 0.9 m tall, flat cap with a 0.02 m reflective band 0.1 m from the top       |
| Lit     | 0.16 m diameter, 1.0 m tall, with a 0.12 m emissive ring under the cap, for paths and plazas |
| Spacing | 1.5 m centre to centre where they stop cars; a raccoon must pass between                     |
| Budget  | 48 triangles. Instanced                                                                      |

## 4. Bus shelter

|        |                                                                                                                                                                                                   |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Size   | 4.0 m long, 1.5 m deep, 2.5 m to the roof underside                                                                                                                                               |
| Build  | Four slim posts, a flat cantilevered roof 0.1 m thick with a 0.3 m front overhang, glass back and one glass end panel with a dot frit at 1.0 m and 1.5 m, and a second frit at 0.5 m for raccoons |
| Inside | A perch bench 2.0 m long at 0.45 m, and a second at 0.3 m; a route panel 0.6 m by 0.9 m drawn by the game; a lit advert panel 1.2 m by 1.8 m at the closed end, fed by Lane 11's brand pipeline   |
| Flag   | A stop pole 2.8 m tall with a round sign 0.45 m across showing the bus icon                                                                                                                       |
| Budget | 600 triangles                                                                                                                                                                                     |
| Life   | People wait here: it is a people-in-a-place spot and the surface for the bus timetable                                                                                                            |

## 5. Bench with a back

`ph-modular-street-seating` (CC0, shortlisted) is the base: modern timber slats on
steel. It has arm rests and no back. Either add a slatted back 0.4 m tall, raked 10
degrees, to that kit at intake, or build the bench to match: seat 1.8 m long, 0.45 m
deep, 0.45 m high; back top at 0.85 m. Budget 300 triangles.

---

## Material slots

| Item        | Slots                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| Street lamp | `column` (dark grey or black powder coat), `head`, `lens` (emissive)                                          |
| Bins        | `body`, `wrap` (timber slats or perforated steel), `band` (one colour per stream), `icon` (drawn by the game) |
| Bollards    | `body`, `band` (reflective), `ring` (emissive, lit type only)                                                 |
| Bus shelter | `frame`, `roof`, `glass`, `frit`, `bench`, `route` and `advert` (emissive, drawn by the game)                 |
| Bench       | `slats` (timber: `ph-mat-synthetic-wood` or `acg-planks040`), `frame`                                         |

## What was approved instead of a build

The main coordinator approved Poly Haven's two Victorian lamps for Lane 21, decimated. The trial cut `ph-street-lamp-01` from 30,610 to 2,543 triangles and `ph-street-lamp-02` from 20,338 to 2,533 and both keep their silhouette (`assets/gallery/candidates/ph-street-lamp-0N/lod-trial/preview/`). They are heritage lamps: use them in an old quarter, and build the modern lamp above for the modern streets.
