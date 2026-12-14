# Rail: build brief

**Lane 33, Cloud D, 14 December 2026. For Lane 14.** The search found no free metro train, ticket machine or station bench that downloads without an account, and no tree at game weight. Platform paving is covered: four CC0 surfaces are in batch 10. The main coordinator ruled on 14 December that these are built in-house; sourcing for them has stopped. This is a brief, not a design: the owning lane decides the look.

Dimensions are real-world metres. The raccoon is about 1.1 m tall; a townsfolk human is adult height. Where the two disagree the brief says so. Shared rules: `docs/design/briefs/README.md`.

## 1. Metro train set

An original design: no real operator's livery, shape or front end.

|              |                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Car body     | 18 m long, 2.8 m wide, 3.6 m from rail to roof; floor 1.1 m above the rail, level with the platform                                                                                                          |
| Train        | Three or four cars; the end cars carry a cab 2.2 m long with a raked, rounded nose. Build one middle car and one end car and mirror the end                                                                  |
| Doors        | Three pairs a side, each opening 1.4 m wide and 2.0 m tall, sliding outside the body. Door centres 5.4 m apart so they line up with platform marks                                                           |
| Windows      | A continuous band 0.9 m tall, sill at 0.85 m above the floor: low enough that a raccoon standing on a seat is seen from the platform                                                                         |
| Bogies       | Two a car, centres 12.6 m apart. Each: a frame 2.6 m long, two axles 2.1 m apart, wheels 0.8 m in diameter, simple side frames and dampers. The bogie is a separate object so it can turn on curves          |
| Between cars | A 0.6 m gangway bellows; walk-through inside                                                                                                                                                                 |
| Inside       | Longitudinal bench seats at 0.42 m with a lower row at 0.28 m, grab poles at 0.9 m and 1.8 m, a route strip above each door drawn by the game, a floor that takes `acg-terrazzo013` or a rubber stud texture |
| Lights       | Two white light bars on the nose, red at the tail, a destination panel above the windscreen drawn by the game, a warm interior strip that shows through the windows at night                                 |
| Budget       | Middle car 6,000 triangles, end car 7,500, bogie 1,200, interior 3,000 a car; low LOD is a 300-triangle shell                                                                                                |
| Slots        | `body` (base colour), `band` (line colour, set per route), `front`, `glass`, `door`, `roof`, `underframe`, `seat`, `pole`, `floor`, `display` (emissive)                                                     |
| Motion       | Doors slide in 1.2 s with a chime owned by Lane 29; the body leans 1 to 2 degrees on curves; bogies follow the track                                                                                         |
| Notes        | The best free metro models seen sit behind logins and copy real stock. Avoid a recognisable nose: design it as ROOMATE's own, with the line colour as a single bold band and the identity purple on the cab  |

## 2. Ticket machine

|             |                                                                                                                                                                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Size        | 0.8 m wide, 0.45 m deep, 1.8 m tall, on a 0.1 m plinth                                                                                                                                                                                      |
| Face        | A screen 0.45 m by 0.3 m tilted 15 degrees with its centre at 1.25 m, and a second, lower screen or a step at 0.3 m so a raccoon can reach; a card pad, a coin tray and a ticket slot below; a lit header 0.8 m by 0.2 m with a ticket icon |
| Budget      | 500 triangles                                                                                                                                                                                                                               |
| Slots       | `body`, `face`, `screen` and `header` (emissive, drawn by the game), `metal`                                                                                                                                                                |
| Interaction | Opens the fare screen. The fare leaves the wallet only after the real transaction succeeds                                                                                                                                                  |

## 3. Metal station bench

|             |                                                                                                                                                       |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Size        | Three seats, 1.8 m long, 0.55 m deep, seat at 0.45 m, back top at 0.8 m; a low version with the seat at 0.3 m                                         |
| Build       | Perforated steel shell seats on a single beam with two legs bolted to the floor; arm rests between seats; or a wire-mesh bench with a continuous back |
| Budget      | 400 triangles; the perforation is an alpha or normal texture, never geometry                                                                          |
| Slots       | `seat`, `beam`, `foot`                                                                                                                                |
| Alternative | `ph-modular-street-seating` (CC0, conditionally approved) for a timber-slat bench on platforms that want warmth                                       |

## 4. Platform edge and paving

- Surfaces, CC0, in batch 10: `ph-mat-concrete-tiles-02` (platform), `ph-mat-terrazzo-tiles` and `acg-terrazzo013` (concourse), `acg-terrazzo018` (a feature floor).
- Platform edge: a coping 0.6 m wide, then a tactile strip 0.4 m wide in a contrasting pale colour with a raised stud pattern (a normal map, 16 studs across), then a painted line. Door positions marked every 5.4 m with an arrow drawn by the game.

## 5. Deciduous trees at game weight

No free tree was usable: Poly Haven's run from 300,000 to 17 million triangles, the
CC0Tree repository's are 272 and 374 triangles and untextured, and the stylised
Quaternius nature packs could not be downloaded from this machine (a person can, with
no account). So:

- Build with EZ-Tree (R-29, ruled): a trunk and three or four branch levels, then leaf cards.
- Budget 1,500 to 2,500 triangles for a street tree 6 to 8 m tall, with a 300-triangle LOD and a crossed-quad impostor.
- Leaf cards: 30 to 60 quads from one 1,024 px atlas. The decimation trial showed that small-leaved plants break below about 20 triangles a leaf cluster, so author clusters as cards from the start; do not decimate a dense tree.
- Planting detail around the trunk can use the approved Poly Haven sets (`ph-fern-02`, `ph-calathea-orbifolia-01`, `ph-pachira-aquatica-01`).
