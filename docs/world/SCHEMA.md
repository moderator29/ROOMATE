# The world: addressing, districts and the kit

Lane D. Written before the code, 2026-12-06.

The founder's directive: _"this is not a room/flat it's a worldwide and entire
world scope."_ Walk out of the front door, see the street, go to the market,
buy something, carry it home, use it; take a cab when walking is too slow.
Apartments in buildings, in blocks, in districts, in cities, in countries.

This document is the skeleton that hangs on. It is deliberately boring in the
places where boring is the point: one address format, one generator, one kit.

---

## 0. What the art has to match

Two lines, as CLAUDE.md section 5 asks.

- **Apartment references 03–06, 04 the target.** Flat colour, no gloss, no
  metal, matte Lambert surfaces, soft even daylight, chunky low-poly masses
  with visible slab thickness. The street outside has to be made of the same
  material language as the flat, or walking out of the door looks like
  walking into another game. Every district surface uses the same palette
  file (`packages/content/src/palette.ts`) and the same Lambert-only rule.
- **Global reference 07 (toy city street) for density only.** What it teaches
  is that richness comes from _variety of colour and silhouette along a
  street_, not from unique models: a run of simple blocks, each a different
  height, width, roof, awning and sign, reads as a city. It also contains
  real landmarks; none of them, nor any real place, brand or flag, goes
  anywhere near `packages/world`.

---

## 1. The central constraint, restated as numbers

First load under 8 MB. 30 fps floor on a mid-range Android. A district can
therefore never be hand-placed art. It is:

> **data** (a few kB of description) → **seeded generation** (the same every
> time, on every device) → **a small kit of parts** → **instanced meshes**
> (one draw call per part type, not per building) → **LOD and streaming**
> (only what is near is detailed).

Concretely, the budget a district is designed against:

| Budget                            | Target    | Why                                     |
| --------------------------------- | --------- | --------------------------------------- |
| District description, on the wire | < 4 kB    | It is JSON, not meshes                  |
| Draw calls, whole street in view  | ≤ 40      | `01-ARCHITECTURE.md` §4.12              |
| Triangles on screen               | ≤ 150 000 | same                                    |
| Unique geometries                 | ≤ 20      | one per kit part, shared by every build |
| Materials                         | ≤ 8       | per-instance colour, not per-material   |
| New mesh bytes downloaded         | 0         | the kit is generated geometry, not glTF |

The kit is **procedural geometry built at runtime from boxes**, exactly as the
flat's props already are (`apps/client/src/scene/props/shapes.tsx`). That is
why a district costs no download at all: it ships as code and data.

---

## 2. The address: one hierarchy, one string

Nine levels, every one optional below the level you are naming.

```
world → country → city → district → block → building → floor → unit → room
```

A place id is the path, lowercase, slash-separated, no leading slash:

```
mainland                                   a country
mainland/riverside                         a city
mainland/riverside/market-row              a district
mainland/riverside/market-row/block-a      a block
.../block-a/number-14                      a building
.../number-14/f3                           a floor
.../f3/flat-3b                             a unit        ← Flat 3B lives here
.../flat-3b/kitchen                        a room
```

Rules that make it usable as a spine:

1. **Depth decides kind.** Segment 0 is a country, segment 1 a city, and so
   on. `kindOfDepth(n)` is total; there is no ambiguity and no parsing of
   names.
2. **Every id is its own parent's id plus one segment.** `parentOf(id)` is a
   string operation. No lookup table, no graph walk, no I/O.
3. **A place id is the key for everything else**: the Colyseus room filter,
   the save file, the analytics dimension, the map pin, the spawn point, the
   travel endpoint. One key, so these can never disagree.
4. **Ids are country-neutral tokens.** `packages/world` contains no real
   country, city, currency, flag, landmark or brand. Country packs
   (`docs/global/02-COUNTRY-PACK-SCHEMA.md`) arrive later as data and supply
   their own ids; the engine never knows which one it is holding.
5. **The existing flat slots in unchanged.** `FLAT_3B` keeps its id; the world
   graph mounts it as the `unit` at
   `mainland/riverside/market-row/block-a/number-14/f3/flat-3b`, and its rooms
   become that unit's children. Nothing in `packages/content/src/apartment`
   changes.

This supersedes nothing: `01-ARCHITECTURE.md` §4.2 proposes a four-field
`PlaceKey` (country/city/neighbourhood/venue). That shape is this shape with
five of the nine levels omitted, which the format allows. When packs land, a
pack's `neighbourhood` is this document's `district` and its `venue` is a
`building` or a `unit`.

### The node

```ts
interface PlaceNode {
  id: PlaceId; // the full path
  kind: PlaceKind; // implied by depth, stored for cheap reads
  name: string; // player-facing, short
  line: string; // one line, twelve words or fewer, never "coming soon"
  parent: PlaceId | null;
  children: readonly PlaceId[];
  /** Where it sits inside its parent, in metres. Y is up. */
  position: Vec3;
  /** Footprint in metres, for the map and for streaming. */
  size: { width: number; depth: number };
  /**
   * Where someone appears when they enter, in this place's own local metres,
   * `facing` in radians about Y so it drops straight into MoverState.
   * Required on an `open` place, meaningless on a `listed` one. This is the
   * seam with Lane C: walking out of the front door reads this field rather
   * than a coordinate typed into a component.
   */
  arrival: { x: number; z: number; facing: number };
  /** Enterable now, visible but shut, or only a pin on the map. */
  status: 'open' | 'closed' | 'listed';
  /** The district description, on district nodes only. */
  district?: DistrictDef;
  /** The venue loop this place offers, if any. */
  venue?: VenueRef;
}
```

`status` is how a hundred cities exist on the map with ten built, without a
single "coming soon" string: `listed` places are drawn as pins with an honest
line, `closed` ones have a shut door with a reason, `open` ones you walk into.

---

## 3. A district is a description, not a model

```ts
interface DistrictDef {
  id: PlaceId;
  kind:
    | 'residential'
    | 'commercial'
    | 'market'
    | 'entertainment'
    | 'business'
    | 'transport'
    | 'recreation';
  /** The whole district regenerates identically from this. */
  seed: string;
  grid: {
    blocksX: number;
    blocksZ: number; // how many blocks
    blockWidth: number;
    blockDepth: number; // metres
    streetWidth: number; // metres, carriageway + pavements
    pavement: number; // metres each side
  };
  lots: { minWidth: number; maxWidth: number; depth: number };
  /** Weighted archetypes. Weights need not sum to anything. */
  mix: readonly { archetype: BuildingArchetype; weight: number }[];
  palette: {
    ground: string;
    road: string;
    facades: readonly string[];
    roofs: readonly string[];
    trim: string;
    awnings: readonly string[];
  };
  /** Fixed things that must exist, placed before the generator fills in. */
  landmarks: readonly LandmarkDef[];
  /** Street dressing densities, per 100 m of pavement. */
  dressing: { trees: number; benches: number; lamps: number; cars: number; bins: number };
  crowd: { pedestrians: number };
}
```

`BuildingArchetype` is the silhouette family, not a model:

| Archetype   | Floors | Reads as                               |
| ----------- | ------ | -------------------------------------- |
| `shophouse` | 2–4    | shop below, flats above, awning, sign  |
| `tenement`  | 3–6    | residential, balconies, no shopfront   |
| `tower`     | 6–12   | flat slab, banded windows              |
| `kiosk`     | 1      | single-storey stall or corner shop     |
| `hall`      | 1–2    | wide, low, big roof: market, community |
| `yard`      | 0      | an open lot: parking, planting, stalls |

### Generation, in order, all of it deterministic

`generateDistrict(def)` takes the def and nothing else, and uses the seeded
mulberry32 RNG already in `packages/sim/src/core/rng.ts` (`seedFromString`).
No `Math.random`, no `Date.now`. Same seed, same district, on every device —
which is what makes it safe to send a player a street and have everyone else
see the same one without sending any geometry.

1. **Streets.** The grid produces road segments and junctions; pavements are
   inset from them. This is arithmetic, not RNG.
2. **Blocks.** The rectangles between the roads.
3. **Lots.** Each block's street-facing edges are divided into lots of random
   width inside `lots.minWidth..maxWidth`; the remainder goes to the last lot.
   Interior space becomes a courtyard.
4. **Buildings.** Each lot rolls an archetype from the weighted mix, then a
   floor count, a facade colour, a roof colour, a trim colour, an awning (or
   not), a sign (or not), balconies (or not), and a window grid.
5. **Landmarks override.** A landmark claims the nearest free lot and
   replaces whatever was rolled there, so the market hall and the player's own
   building are always where the data says.
6. **Dressing.** Trees, lamps, benches, bins, parked cars along the pavements
   at the declared density, jittered by the same RNG.
7. **Collision and navigation.** Buildings become rectangular obstacles in the
   same form `packages/sim/src/world/obstacles.ts` already consumes; the road
   and pavement centre-lines become the pedestrian and vehicle paths.

The output is a `DistrictLayout`: plain data, no three.js, no React. It is
testable, it is the same on the server, and the renderer is a pure function of
it.

---

## 4. The kit: ten parts, one street

Every building in the game is assembled from these, and nothing else:

| Part        | Geometry      | Varies by                        |
| ----------- | ------------- | -------------------------------- |
| `base`      | box           | footprint, floors, facade colour |
| `band`      | thin box      | floor divisions, trim colour     |
| `window`    | box           | grid position, glass colour      |
| `door`      | box           | entrance position                |
| `shopfront` | box + glass   | ground floor of `shophouse`      |
| `awning`    | slanted box   | colour, width                    |
| `sign`      | thin box      | colour, height                   |
| `balcony`   | box + rail    | floor, side                      |
| `roof`      | box or prism  | pitch, roof colour               |
| `stair`     | stepped boxes | entrances above pavement         |

Street furniture reuses the same instancing path: `tree`, `lamp`, `bench`,
`bin`, `car`, `stall`, `crate`, `planter`.

**One `InstancedMesh` per part type**, with a per-instance colour
(`instanceColor`), one shared Lambert material per material class. A district
of 120 buildings is therefore about **18 draw calls**, not 120, and adding
buildings costs matrix entries, not draw calls.

---

## 5. LOD and streaming

Three tiers, chosen per building by distance from the camera:

| Tier   | Distance | What is drawn                                      |
| ------ | -------- | -------------------------------------------------- |
| `near` | < 45 m   | every part: windows, doors, awnings, signs, rails  |
| `mid`  | 45–110 m | base, bands, roof, sign; windows as one banded box |
| `far`  | > 110 m  | one coloured box with its roof colour on top       |

Streaming works on the block grid, not on buildings: the district is divided
into cells, and a cell's tier is the tier of its nearest corner. Instance
buffers are rebuilt **only when a cell changes tier**, never per frame, so the
cost is a few rebuilds while walking and nothing while standing still.

Rendering pauses when the tab is hidden (CLAUDE.md §3). Pixel ratio stays
capped at 2.

A district the player is leaving is dropped a ring later than it is loaded, so
walking back and forth across a boundary does not thrash.

---

## 6. A place with no loop is a backdrop

`docs/global/12-WORLD-AREAS.md` is the law here. Every place shipped needs
four things, and the generator cannot supply them — a human has to:

1. a loop: enter → do → get → leave changed
2. a connection to at least two systems
3. a reason to return
4. a multiplayer reason to be there

So the district carries `VenueRef`s on specific buildings, and the first one
is the **market**:

|                 |                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Loop**        | Walk in → browse stalls at real prices → pay coins → carry the item home → use it                                   |
| **Connects to** | The household purse (`packages/sim/src/economy/household.ts`) and needs/items (`packages/sim/src/items/useItem.ts`) |
| **Return**      | It is the cheapest food in the game: stall prices sit under the corner shop's                                       |
| **Multiplayer** | A `street`-class room: the stalls are where players are, and they see each other buying                             |

The market creates **no second wallet**. `packages/world/src/market.ts` is a
pure function: given a stall, a quantity and a balance, it returns the coin
delta and the items, and whoever owns the balance applies it. The economy that
exists is the economy.

Lane B owns the SHOP screen; the market is the _place_, their panel is the
_interface_. The boundary: the world supplies `MarketStall` and
`priceAt(stall, itemId)`, and the screen renders them.

---

## 7. Getting around

Walking is the default and costs nothing but time. Paid travel is data:

```ts
interface TravelMode {
  id: string; // 'walk' | 'cab' | ...
  label: string;
  kind: 'walk' | 'cab' | 'bus' | 'train' | 'car';
  fareBase: number; // coins, minor units
  farePerKm: number;
  speedKph: number;
  waitMinutes: number; // sim minutes before it turns up
  available: 'always' | 'district' | 'hub';
}
```

`travelOptions(from, to, modes)` returns each mode with its real cost in
coins and its real cost in sim minutes, computed from the straight-line
distance between the two places' positions. The cab takes money **and**
minutes off the clock; it is faster than walking and it is never free. Fares
live in `packages/content`, never in the engine.

A car the player owns comes later, and only once walking and the cab are
solid. Inter-city travel is the airport, designed in
`docs/global/07-TRAVEL-SYSTEM.md`; this lane does not invent a parallel one.

---

## 8. What this lane does not own

- The landing beyond the flat's front door, and the act of walking through it
  (Lane C).
- The flat's own scene, materials and camera (Lane A).
- The screens and the shop panel (Lane B).
- Rent, needs, items and the purse (they exist; the world reads them).

---

## 9. What the world directive adds, and where it lands

`docs/world/WORLD-DIRECTIVE.md` extends this lane without redirecting it.
Where each addition lands in the schema above:

| Directive                         | Where it goes                                                                                                                                                                                                                        | When                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| Five districts in the first city  | `DistrictDef.kind` already covers all five. A district is a new data file, not new code                                                                                                                                              | After the market loop closes. One at a time |
| Multi-storey, enterable buildings | The `floor` and `unit` levels of §2, which already exist and already hold Flat 3B. What is missing is a floor's interior and the vertical portal                                                                                     | Next, after the market                      |
| A lift or a stair                 | A portal in Lane C's sense: an object in `from`, a destination place, and the destination's own `arrival`. Nothing new is needed from this schema                                                                                    | With the floors                             |
| Tiered NPC simulation             | The far tier is `apps/client/src/world/Pedestrians.tsx`: ambient walkers, one draw call, no needs and no network. The near tier stays `packages/sim/src/ai`                                                                          | Far tier shipped; routines by hour next     |
| Day and night                     | The hour already drives `OutdoorLight`; what the crowd does with the hour is this lane's and is not built                                                                                                                            | With the routines                           |
| Traffic that moves                | Parked cars are dressing today. Moving traffic is the same instanced path with a spline per street and a vehicle that stops at a kerb                                                                                                | After the districts                         |
| Airport and hotel                 | Addressed today without a line of new schema: an airport is a `building` with a `venue`, its concourses are `floor`s, a hotel room is a `unit`. The fifteen stages are `docs/global/07-TRAVEL-SYSTEM.md` and are not reinvented here | Their own wave                              |

The one rule that governs all of it: **nothing moves to the next step while
the previous one is an empty shell.** The market loop closes first.
