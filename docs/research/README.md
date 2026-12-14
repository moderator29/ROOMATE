# Reference studies, one per category of the founder's board

Lane 9, 14 December 2026, night. The board is
`docs/refs/benchmark/2026-12-14-high-gen/ref-six-category-board.jpg`; the founder
called it "a very good starting point". The architecture reference is
`docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`: "that's how
the roomate architecture should look". The plan these studies serve is
`docs/BUILD-FLOW.md`.

| Category                             | Study                                                | Main lanes |
| ------------------------------------ | ---------------------------------------------------- | ---------- |
| City scale                           | [city-scale.md](city-scale.md)                       | 2, 10, 5   |
| Street-level realism                 | [street-level.md](street-level.md)                   | 2, 3, 12   |
| Commercial district and public space | [commercial-district.md](commercial-district.md)     | 11, 10, 2  |
| Everyday neighbourhood streets       | [neighbourhood-streets.md](neighbourhood-streets.md) | 2, 10, 11  |
| Nightlife and restaurants            | [nightlife.md](nightlife.md)                         | 11, 2, 7   |
| Residential architecture             | [residential.md](residential.md)                     | 10, 2, 7   |

**Added 14 December, late night:**

- [founder-links.md](founder-links.md): the founder's eight links, each answered
  against the seven questions of his §13, with what we can and cannot use.
- [library/](library/README.md): the reference library, one file per district type
  (twelve types, from modern residential to car parks).

**Added later the same night, after the vehicle and world-expansion directives:**

- [QUALITY-BOARD.md](QUALITY-BOARD.md): the visual quality board. Seven categories
  (residential, interiors, city, roads, vehicles, landscape, interface), each listing
  the characteristics we want and the frames that show them. The video is the primary
  benchmark.
- [2026-12-14-critique-lane36-lane25.md](2026-12-14-critique-lane36-lane25.md): send-backs
  per screen for the Lane 36 life screens and the Lane 25 identity family.
- [2026-12-14-critique-rail-roads-street.md](2026-12-14-critique-rail-roads-street.md):
  send-backs per shot for rail, roads and street.
- [2026-12-14-critique-mall-nightlife-people-vehicles.md](2026-12-14-critique-mall-nightlife-people-vehicles.md):
  send-backs per shot for the mall, nightlife, people and vehicles.
- [2026-12-14-neat-streets.md](2026-12-14-neat-streets.md): the neat-streets board, with
  crowd caps per street section.
- [2026-12-14-shop-inventory-ui.md](2026-12-14-shop-inventory-ui.md): mobile shop and
  inventory patterns, techniques only.
- [2026-12-14-weekly-gaps-memo.md](2026-12-14-weekly-gaps-memo.md): the week's movement on
  the five gaps, and the new ones.
- [2026-12-14-quality-gaps.md](2026-12-14-quality-gaps.md): the five biggest gaps
  between the game today and the references, each with its owner, task, dependencies
  and evidence.
- [2026-12-14-galleries.md](2026-12-14-galleries.md): the architecture galleries and
  the sixteen architecture and interiors images, with takeaways for each lane.

Every study has the same five parts: **what makes the reference read as high end and
not as a life-sim**, **the techniques that get there in three.js on a phone, by
tier**, **CC0 sources with their licences**, **which lane uses it**, and **a "never do"
list** of the cues that give a life-sim away.

## Shared ground rules for all six

**Reference games are described by kind, never named** (`tools/guards/naming.test.ts`).
The board's own captions name two products; here they are "the life-sim city
reference" (city scale) and "the engine city demo" (street-level realism).

**Device tiers** (from `docs/RESEARCH.md` §G, approved in `DECISIONS.md`, 14 December
19:40):

| Tier | Who                         | Gets                                                                                                                                                 |
| ---- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Low  | Older and budget phones     | Lambert or unlit-plus-baked light, gradient environment, one fitted shadow plus blob shadows, fog, no post-processing, pixel ratio 1.25, 1K textures |
| Mid  | Most recent phones, tablets | PBR, HDRI lighting, 2 shadow cascades, SMAA, subtle bloom, KTX2 1K, decals, wetness                                                                  |
| High | Recent flagships, desktop   | Mid plus N8AO at half resolution, 3 to 4 cascades, 2K hero textures, interior mapping, planar reflection on one hero street                          |

**No frame rates are claimed.** This machine has no GPU. Costs are stated in draw
calls, passes, triangles, texture memory and download size; the cost harness (R-01)
measures them, and a device run confirms them.

**Licences** were read on each source's own pages on 14 December 2026: Poly Haven
(CC0), ambientCG (CC0), Kenney (CC0), Quaternius (CC0 on pack pages; use only packs
whose page says CC0, per `DECISIONS.md`), EZ-Tree (MIT). Re-check on the exact
download page, and log every file in `ASSETS.csv`.

**A measured warning about Poly Haven models.** Their models are photogrammetry
heroes, not game assets. Polycounts from Poly Haven's own API: `street_lamp_01`
30,610; `planter_box_01` 8,094; `modular_street_seating` 25,156;
`concrete_road_barrier` 80,776; `fire_hydrant` 86,316; `potted_plant_01` 96,030;
`shrub_01` 282,224; `jacaranda_tree` 312,356; `island_tree_01` 3.7 million;
`tree_small_02` 4.6 million. **Never ship one as downloaded.** They are sources to
decimate (props to under 2,000 triangles) or to bake into impostors (trees). Their
**textures** and **HDRIs** are ready to use.

**Our camera today is the strongest life-sim cue in the game.** `CAMERA` in
`packages/content/src/palette.ts`: a 35-degree vertical field of view, pitched 27
degrees down, from a 45-degree compass bearing. A narrow lens looking down at a
diagonal is the diorama view of a life-sim. Every reference on the board is shot
from human eye height with a wider lens looking along the street. Each study says
what its category needs from the camera; `IDEAS.md` R-26 collects it for Lane 3.
