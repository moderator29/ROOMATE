# The homes from outside, at the founder's level (HOMES, 15 December 2026)

Owner: HOMES, the sixth build agent. Branch `homes`. Brief: `docs/refs/chat-prompts/2026-12-15-homes-outside-and-airport.md`, ruled in `docs/DECISIONS.md` (15 December, 02:00). Binding on top: `docs/HIGH-GEN-UPGRADE.md` and `docs/design/VISUAL-REBOOT.md`.

## 1. The references, two lines each

**`ref-modern-duplex-row.jpg`, the architecture.**
Cream horizontal timber boxes sit on dark split-face stone ground floors. They have deep black-framed windows, thin dark parapets on flat roofs, glass balconies and a house number on the door pier.
The street is a soft-edged grey lane with granite kerbs and grass verges. Waist-high clipped hedges front every lot, there are people on the pavement, and a soft overcast-blue sky sits over it all.

**`ref-leafy-suburb-street.jpg`, the street.**
Mature broadleaf trees arch over a gently curving asphalt lane. It has tyre polish and patches, stone kerbs that drop at every drive, and grass verges with a pavement beyond.
Timber poles carry sagging wires and there is a green street-name sign. Hedges and lawns, letterboxes at the gates, a car in a driveway and dappled shade under a clear blue sky.

**Times Square-level 06 (the duplex row again), 08 (a gated villa compound from above) and 14 (a clubhouse and pool).**
06 confirms the Leafy Modern material split. 08 and 14 set the "top areas" standard: from a drone, roofs, pools, lawns and tree canopies must read as designed, not as boxes on a green plain.

**City-life districts 11, 04, 09 and 05.**

- 11: a sculpted villa street at dusk.
- 04: a tropical courtyard estate.
- 09: a longhouse villa with a glass ground floor and timber fins.
- 05: a lagoon clubhouse.

All four are queued after Leafy Modern (§5).

## 2. Before

Shots are in `docs/screens/homes/before/`:

- `kit-street-phone.jpg`
- `recs-larkhill-phone.jpg`
- `landscape-kit-phone.jpg`
- `kit-boss-phone.jpg`

What was wrong:

- A flat blue sky.
- Toy lollipop trees in the kit harness.
- No cars and no people.
- A wide straight road with no verge or kerb drop.
- Flat-colour ground.
- Every multi-floor house had no stair in its data.
- The live game draws no residential street at all. Homes exist only in harnesses.

## 3. Options, ranked

| Rank | Option                                                                                                                                                                                                                                       | Verdict                                                                  |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 1    | **A lane generator in `packages/world/src/homes`** that places kit homes along a bending carriageway, with a client view that any district or harness mounts. It is pure and seeded, so it is testable and every device draws the same lane. | **Chosen**                                                               |
| 2    | Hand-place homes in a one-off scene                                                                                                                                                                                                          | Fast, but nothing reusable for Fern Close, Larkhill or the villa streets |
| 3    | Extend CITY's district generator with a residential mode                                                                                                                                                                                     | CITY owns it and is mid-flight; too much shared churn                    |
| 4    | Meshy whole houses                                                                                                                                                                                                                           | Out of budget (120 credits), not editable, no interiors or stairs        |
| 5    | Kit homes as they are, only a better sky                                                                                                                                                                                                     | Fails the squint test: the ground and trees are the problem              |

## 4. The plan, and what is built

- [x] **The way up (d).**
  - `StairDef.through` lets one stair start at the street door and run up a stack.
  - Stairs were added to all three duplexes, the Boss's duplex (which also gets the only house lift), the villas, block-six, the nightlife blocks and the apartment tower.
  - The guard `packages/content/src/homes/wayUp.test.ts` fails if a multi-storey home has no way up, or if a block over three storeys has no lift.
- [x] **Leafy Modern designs** (`packages/content/src/building/designs/leafy.ts`):
  - `leafy-gable`, with a gable to the street.
  - `leafy-eaves`, with eaves to the street.
  - `leafy-block`, six storeys, with a lift bank and stair.
  - The kit gained **gable roofs** (a prism and two pitched slopes) and **accent door leaves**.
- [x] **The lane generator** `leafyLane` (Linden Rise):
  - Lots on both sides and drives read from the kit.
  - Verge trees slid clear of drives.
  - Lamps, timber poles and wires, the name sign and letterboxes.
  - Cars on drives and at the kerb, walkers (some of them young) and neighbours at their doors.
- [x] **`lanePlanting`**: front and side hedges, garden trees, and a three-row belt of mature trees behind the gardens, so no bare field reaches the horizon.
- [x] **The ground** (`laneGeometry.ts`), with every surface in CC0 PBR:
  - The road is Poly Haven asphalt with a painted wear layer (wheel polish, patches and a sealed crack).
  - Kerbs drop to a 25 mm lip at every crossing.
  - Verges are ambientCG Grass004, broken at each drive.
  - Pavements and crossings are Poly Haven concrete paving.
- [x] **Light**: the game's own pipeline.
  - The sun with fitted shadows; tree crowns now cast alpha-tested shadows through an opt-in on `Planting`.
  - The Poly Haven day sky as the backdrop and its HDR as the image light.
  - The post stack and AgX.
  - Lamp pools after dark.
- [x] **The harness** `/homes.html`:
  - Views: eye level `street`; `chase` and `shoulder` (the VISUAL-REBOOT chase camera); `home`; `block`; `drone` and `above` (the top areas); `lane-end`.
  - Parameters: `hour`, `tier`, `life=off`, `post=off`, `at`, `look`.
- [x] **(c) The roommates' homes** (`designs/roommates.ts`):
  - Number 4 and Glasshouse, shown in Fern Close (`?lane=fern-close`).
  - A Leafy Modern Number 14 for CITY to adopt.
  - Tern House keeps its own Tower Quay tower.
- [ ] **(e) The apartment-block street** at dusk and at night.
- [ ] Adopt the lane into the game (Fern Close and Larkhill) once the chase camera lands.

## 5. After Leafy Modern

These are in the coordinator's order:

1. The sculpted villa street at dusk (11).
2. The tropical courtyard estate (04).
3. The longhouse villa (09).
4. The clubhouse with a lagoon pool, playground and roundabout (05 and 14).
5. The gated compound from above (08).

Each one reuses the lane generator, with a new section and new designs.
