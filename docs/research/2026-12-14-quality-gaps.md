# Quality-gap review: the game today against the references

**Lane 9, 14 December 2026, late night.** This answers the founder's directive §12
("compare the current implementation against the video and reference material;
identify the largest quality gaps") and uses the roadmap fields of §13:

- current;
- desired;
- the gap;
- the owner;
- the task;
- the dependencies;
- the evidence;
- status.

The categories and frames come from `docs/research/QUALITY-BOARD.md`. **The video is the
primary benchmark.**

## How this was done

**Game state.** I reviewed the merged game at `claude/audit-2026-12-09` (2f30871).

**The newest shots of the world in the repository:**

- The street and the Mend: `docs/screens/street/`, 14 December, 16:38.
- The district views: `docs/screens/audit/district-after/`, 10 December. No world
  rendering code has changed since, apart from the Mend and the interior surround
  (git log of `apps/client/src/world`, `scene/lighting` and `content/building`).
- Flat 3B: `docs/screens/audit/flat-solo-844x390.jpg`.

**Code read:**

- `apps/client/src/scene/lighting/`: a gradient environment and a sun rig.
- `packages/content/src/building/`: block, number-14, surround, lift.
- The cost files in `docs/screens/street/cost-*.json`.

**Code searched for and not found:**

- a device tier;
- KTX2;
- post-processing;
- a building kit;
- an asset intake script;
- EZ-Tree output.

**Not done.** No frame rate is claimed; this machine has no GPU. I did not take new
shots. These five gaps should be re-checked against fresh shots once Lanes 2, 10 and
19 merge.

**Ranking.** The five gaps are ranked by how much of every frame they decide. Gap 1
touches every pixel. Gap 5 touches every minute spent at home.

---

## Gap 1. Light and materials: every surface is one flat colour

- **Current.**
  - Every surface is one flat colour: asphalt, pavement, walls, roofs, cars.
  - Lighting is a gradient environment and one sun. There is no image-based light, no
    ambient occlusion, no bloom and no tone-mapping grade.
  - Night has warm pools under the lamps and lit windows, but nothing reflects: the
    road is matte black.
  - In `docs/screens/street/day-corner-shop-844x390.jpg` the road fills two thirds of
    the frame as an even grey with white dashes.
- **Desired.**
  - Paving with joints and colour variation, asphalt with patches and a wet sheen,
    worn markings, drain covers (`video/f5bed3e1-02`, `video/f5bed3e1-06`).
  - A low sun with soft shadows, cool shade and warm light, haze in depth.
  - At night, signs and lamps reflected in a wet road (`video/1ce1749c-13`,
    `bar/ref-night-corner-cafe`).
- **The gap.**
  - **Materials:** none have texture, roughness or normal detail.
  - **Lighting:** no image-based lighting, ambient occlusion or bloom.
  - **Reflections:** none.

  The render foundation (R-01) was approved at 19:40 on 14 December. Nothing of it is
  in the code yet.

- **Owner.** Lane 2 (render pipeline), with Lane 21 for road surfaces and Lane 23 for
  budgets.
- **Task.**
  1. Device tiers: low, mid and high.
  2. PBR materials on mid and high, with CC0 asphalt, paving, render, timber and
     metal from ambientCG and Poly Haven, compressed to KTX2.
  3. A CC0 HDRI per time of day.
  4. AO, bloom and SMAA on mid and high.
  5. A wet-road response.
  6. Decals for markings and wear.

  The ground is first, as ruled ("the ground is a hero asset").

- **Dependencies.**
  - **Lane 23:** the intake script (R-28) and the first-load test (R-27).
  - **Cost:** the street already draws about 430,000 triangles in 32 calls at
    844x390 (`docs/screens/street/cost-844x390.json`). Lane 23 should find where those
    triangles go before PBR adds texture memory.
  - No founder money needed.
- **Evidence of done.**
  - The corner-shop street, shot by day and by night at 844x390, side by side with
    `video/f5bed3e1-06` and `bar/ref-night-corner-cafe`.
  - The cost JSON for each tier.
- **Status.** Approved, not started in code.

## Gap 2. Architecture: toy blocks with hipped roofs, against a modern standard

- **Current.**
  - Buildings are boxes with a band of identical windows and a brown or green hipped
    roof (`docs/screens/audit/district-after/block-day-844x390.jpg`).
  - Heights run from 3 to 8 storeys. A few tall slabs stand alone.
  - There are no:
    - podiums or shop bases;
    - soffits or recessed glazing;
    - balconies with rails;
    - villas, duplexes or estates;
    - towers in parts.
  - The Mend's front is flat teal boxes with a sign panel
    (`docs/screens/street/the-mend-front-844x390.jpg`).
  - The building content is `block.ts`, `number-14.ts` and `surround.ts`. Kit version 1
    (`content/building/kit.ts`) is not in the code.
- **Desired.**
  - The family ruled on 14 December, his image 2: flat roofs with parapets, cream or
    timber over a dark base, black-framed glazing, glass rails
    (`high/ref-modern-duplex-street`, `bar/ref-residential-street`).
  - The slab-and-screen villas and three-part towers on the board
    (`arch/ref-modern-villa-evening`, `arch/ref-tower-podium-skybridge`).
  - One strong move per hero lot. No two neighbours alike.
- **The gap.**
  - **Style:** the architecture is the wrong style, pitched-roof toy blocks.
  - **Variety:** it has no variety of home type.
  - **Detail:** it has no depth in the facade (no recess, no soffit, no screen), and no
    ground floor that serves the street.
- **Owner.** Lane 10, with Lane 26 for the homes inside, Lane 28 for planter slots and
  Lane 11 for the shopfront slot (R-31).
- **Task.**
  1. Kit version 1, as in `docs/LANES.md` Lane 10 §1.
  2. The residential showcase first (bungalows, duplex estate, luxury compound,
     high-rise, penthouse), with the slab-and-screen family and the three-part tower
     (`docs/research/2026-12-14-galleries.md` §4).
  3. Replace every hipped-roof block district by district.
- **Dependencies.**
  - Gap 1, since the facades need PBR to read.
  - Lane 7's interior kit, so doors lead somewhere.
  - Lane 23's LODs.
  - Lane 2 places the lots.
- **Evidence of done.** For each showcase home:
  - an aerial and a street shot at 844x390 by day and at dusk, beside its reference;
  - a check that names the lot's one move.
- **Status.** Owned, not started in code.

## Gap 3. The frame: a high camera, no horizon, and a city that ends in a void

- **Current.**
  - At street level the camera looks down at the raccoon. The road fills the frame
    and no building top or sky is visible (`day-corner-shop-844x390`).
  - From above, the whole district sits on an empty beige plane that runs to the
    horizon (`district-after/district-day-844x390.png`), with no skyline band.
- **Desired.**
  - **The camera:** low and behind, the figure at about a fifth of the screen height,
    and the street, buildings and sky filling the frame (`video/f5bed3e1-06`,
    `video/1ce1749c-08`).
  - **The edges:** every view ends in architecture, trees or haze.
  - **The skyline:** visible from every street, with stand-ins from 260 m to about
    1,500 m (R-30).
- **The gap.**
  - **The camera:** it frames the floor, not the street.
  - **The world edge:** it is a void. "No void, ever" is the fourth rule of
    `docs/QUALITY-BAR.md`.
- **Owner.**
  - Lane 3: the camera spec per mode (R-26, the 28% floor retired).
  - Lane 2: the skyline band and the world edge.
  - Lane 10: the tower stand-ins.
- **Task.**
  1. The follow camera's resting pitch and height, set to the ruled framing.
  2. A test that fails if more than a set share of a resting street frame is road.
  3. The fourth skyline band, with haze.
  4. Terrain, trees or water at every map edge.
  5. A test that fails if the clear colour is visible.
- **Dependencies.**
  - The scale table (`content/world/scale.ts`, ruled).
  - Lane 10's stand-ins.
  - Gap 1's fog and haze.
- **Evidence of done.**
  - The corner-shop shot at 844x390 and 780x360 with the horizon in frame.
  - The district overview with no beige plane.
  - The clear-colour test green.
- **Status.** Ruled (R-26, R-30), not in code.

## Gap 4. Vehicles: boxes with a cabin

- **Current.**
  - The car beside the player is a brown box with a darker box for a cabin, square
    wheel arches, flat cream rectangles for lamps, and no glass, mirrors or interior
    (`day-corner-shop-844x390`).
  - From above, every car is the same shape in a different colour
    (`district-after/block-day-844x390`).
- **Desired.**
  - Each model has its own silhouette and proportions.
  - Clear-coat paint with reflections.
  - Real wheels and brakes, light bars, glass you can see into.
  - Two-wheelers with real structure.

  References: `video/5c27d63f-03` (a sports car at street scale),
  `veh/ref-cruiser-bike-grand-tourer`, `veh/ref-concept-hatch-ebike`.

- **The gap.**
  - **Modelling:** no vehicle is modelled as a vehicle.
  - **Variety:** there is one body shape.
  - **Light and reflection:** no lights that light, and no reflective paint (which also
    waits on Gap 1).
- **Owner.**
  - Lane 19: the collection, makers and pipeline.
  - Lane 12: gameplay and traffic.
  - Lane 25 with Lane 5: the showroom.
  - Lane 23: budgets.
  - Lane 3: the raccoon on board.
- **Task.** The founder's first milestone: one car, one superbike and one scooter
  working in the game, from purchase to driving or riding to parking. Expansion comes
  after.
- **Dependencies.**
  - **The founder's word:** Lane 19's sourced shortlist (licence, format, triangles,
    price) goes to him. Any paid model needs his money and his account. That is a
    founder decision.
  - CC0 bases come first (Kenney Car Kit, Quaternius Cars) and need no founder action.
  - Lane 23's intake script.
  - Gap 1's environment reflections.
- **Evidence of done.**
  - The three vehicles in the showroom and on the street at 844x390, beside
    `video/5c27d63f-03`.
  - A recording of buy, drive and park.
- **Status.** Programme set (14 December, late night). Not started in code.

## Gap 5. Homes: one cosy flat, against high-end interiors

- **Current.**
  - Flat 3B is the only home a player sees.
  - It is warm and readable: green panelling, a red sofa, a wood TV unit, a floor
    lamp, plants (`docs/screens/audit/flat-solo-844x390.jpg`).
  - It reads as a toy room, with:
    - one material per object;
    - no ceiling light design;
    - no window wall with a view;
    - nothing on most surfaces;
    - no threshold to a balcony or garden.
  - `docs/design/HOMES.md` plans studios to penthouses. None is built yet.
- **Desired.**
  - A material pair per room, a downlight grid and a feature pendant.
  - A window wall that shows the real outside.
  - Set dressing at three heights.
  - A balcony or terrace used as a room.
  - A clear difference between tiers.

  References: `arch/ref-interior-living-garden-windows`,
  `arch/ref-interior-kitchen-dining-oak`, `arch/ref-interior-studio-balcony`,
  `arch/ref-penthouse-cutaway-pool`.

- **The gap.**
  - **Home types:** one home type exists, and the six tiers do not.
  - **Light:** no light design.
  - **Outside:** no indoor–outdoor threshold.
  - **Set dressing:** sparse.

  The furniture colliders and the "no void round any interior" surround are in
  (42f84b2), so the base is sound.

- **Owner.**
  - Lane 26: every home but 3B.
  - Lane 7: the kit and Flat 3B's upgrade.
  - Lane 3: the poses the homes need (sit on a stool, lie on a lounger, lean on a
    rail).
- **Task.**
  1. The tier recipes in `docs/research/2026-12-14-galleries.md` §4, Lane 26.
  2. A sliding glass wall module and a light layout in Lane 7's kit.
  3. Flat 3B upgraded with the same kit, keeping its character.
- **Dependencies.**
  - Gap 1 for materials and light.
  - Gap 2 for the building around each home and the view.
  - Lane 3's clips: the character set has about ten clips, and swimming and lying
    clips are not in it (see W-08 in `docs/IDEAS.md`).
- **Evidence of done.**
  - Each tier at 844x390 beside its reference.
  - A night street shot of the same home with lit windows.
  - A walk from sofa to balcony through the glass.
- **Status.** Designed (`HOMES.md`), owned, not built.

---

## Also large, ranked just below the five

- **Trees are single balls on a stick** (`district-after/block-day`). Lane 28 owns
  this, through R-29 (EZ-Tree), which was ruled.
- **Shopfronts are coloured panels** with nothing behind the glass
  (`day-corner-shop`). Lane 11 owns this, with the shopfront slot (R-31).
- **People are spread but small and sparse at street level.** Lane 17 and Lane 1's
  people-in-a-place system own this.

## When this is re-run

After each merge round that touches the world, Lane 9:

1. takes the same five frames again;
2. updates each gap's "current" and "status";
3. drops any gap that is closed;
4. promotes the next one from the list above.
