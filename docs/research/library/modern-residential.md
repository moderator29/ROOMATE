# Modern residential: the duplex street and the gated villa estate

**Where it applies:**

- every home street (Larkhill first, then Hillcrest);
- the new gated villa estate (BUILD-FLOW, new districts);
- homes by character, including the Boss's large duplex.

**The ruling:** BUILD-FLOW ruling 1 makes image 2 the ROOMATE architecture.
`docs/research/residential.md` already covers the duplex street in depth. This file
adds the estate, and the variety the second directive's §3 asks for.

## 1. What to match

**Our images**

- `docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`: the
  two-storey cantilevered duplex, timber-look over charcoal stone, hedges, a curved
  road.
- `docs/refs/benchmark/2026-12-14-next-gen/ref-gated-villa-estate-aerial.jpg`. Read
  from the frame:
  - **Three-storey villas of about 10 m frontage.** Each is a set of white rendered
    boxes stepping back as they rise, plus one bronze or timber-look box or a
    vertical-fin screen, and a glazed stair tower.
  - **Roof terraces on every house**, with artificial-lawn pads, pergolas, loungers
    and shade sails.
  - **Rear gardens with small pools** (about 3 x 6 m) and palms.
  - **Boundary walls about 2 m high:** a rendered base about 0.6 m high, then green
    hedge-wall panels between white piers every 3 to 4 m.
  - **Internal roads of interlocking pavers**, laid in a darker border pattern, with a
    loop and a central planted island. A gatehouse with a canopy sits at the entrance.
  - **Outside the wall:** a boulevard with a tree-lined median, white lamp posts and
    a bus.
  - Mature forest surrounds the estate, so it never meets a void.

**Pages found today**

- The Nicholson / DesignInc (ArchDaily), which the founder named: medium-density
  social housing that steps down into retail and the street.
  <https://www.archdaily.com/395196/the-nicholson-designinc>
- Madri House / Magaldi Studio (ArchDaily): a concrete-and-wood villa inside a gated
  community, where the gatehouse replaces the front door.
  <https://www.archdaily.com/945900/madri-house-magaldi-studio>
- Quinta da Baroneza I House / Deborah Roig (ArchDaily), in a gated community:
  <https://www.archdaily.com/1162872/quinta-da-baroneza-i-house-deborah-roig>
- Indexes:
  - <https://www.archdaily.com/category/houses>
  - <https://www.archdaily.com/category/housing>
  - <https://www.archdaily.com/tag/villa>
  - <https://www.archdaily.com/tag/duplex>
  - <https://www.e-architect.com/contemporary-houses>
  - <https://www.e-architect.com/house-designs>
- Searches to open:
  - designboom: `https://www.designboom.com/?s=villa`
  - CGarchitect: `https://www.cgarchitect.com/search?q=residential`
  - ArtStation: `https://www.artstation.com/search?query=modern%20residential%20environment`

## 2. Construction principles

1. **Families, not one house.** The directive's §3 lists bungalows, starter homes,
   semi-detached houses, duplexes, large duplexes, family homes, townhouses and
   villas. Lane 10 builds **four families** first, each a grammar of the same kit
   pieces:
   - the **image-2 duplex**: two storeys with a cantilever;
   - the **villa**: three storeys, stepped, with a roof terrace and a stair tower;
   - the **townhouse**: a party-wall terrace, 5 to 6 m frontage, three storeys;
   - the **bungalow**: one storey with a deep overhang.
2. **The massing sells it.** Stack two or three boxes, offset by 1 to 1.5 m, with one
   material per box. A single box with painted windows is the toy-town cue.
3. **The roof is a floor.** Every flat roof carries something:
   - a terrace with a parapet or glass balustrade;
   - a pergola (slats at 0.15 m spacing);
   - a water tank, AC units or solar panels.

   Seen from above (the estate image, our map stops, the opening fly-over), the roofs
   are what you see.

4. **The plot is part of the house.** A typical plot:
   - a front set-back of 5 to 7 m;
   - a driveway 3 m wide;
   - a garage door 2.4 x 2.1 m (single) or 4.8 x 2.1 m (double);
   - a rear garden with a pool;
   - a boundary wall or hedge;
   - a mailbox and a house number at the gate.
5. **The estate has an edge and an entrance.**
   - A continuous boundary wall.
   - One gatehouse with a barrier arm and a guard (Lane 17's security staff).
   - Inside, paver roads 6 to 7 m wide with no centre line, a loop with a central
     island, and speed tables.
   - Outside, the public boulevard with traffic (Lane 12).
6. **Variety by recipe.** No two neighbours share a recipe. Vary:
   - which side the cantilever is on;
   - the garage (none, single or double);
   - the roof use;
   - the cladding colour within the family palette;
   - the planting.

   Lane 10's grammar (R-36) owns this.

7. **What the windows show.** Blinds, curtains or a lit interior (interior mapping on
   the high tier, a lit card behind the glass on mid). Never a flat dark rectangle.

**Costs**

- A villa at LOD0 is about 4,000 to 7,000 triangles, batched by material.
- Roof props are instanced across the estate: one draw call per prop kind.
- Pools are one shared water material (see `waterfront-beach.md`) with a tiled-floor
  texture under it.

## 3. CC0 assets

| What                        | Source and ID                                                                                                                       | Licence | Notes                                                    |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------- |
| White render                | Poly Haven `white_plaster_rough_01`, `white_plaster_02`, `white_rough_plaster`; ambientCG `Plaster001`–`007`                        | CC0     | Tint per house                                           |
| Timber-look cladding, fins  | ambientCG `WoodSiding005`, `WoodSiding008`, `WoodSiding009`; Poly Haven `exterior_wall_cladding`, `_02`, `_03`                      | CC0     |                                                          |
| Stone base                  | Poly Haven `stone_tile_wall`, `granite_wall`, `rectangular_facade_tiles`, `_02`                                                     | CC0     |                                                          |
| Estate road pavers          | Poly Haven `interlocking_concrete_pavers`, `patterned_concrete_pavers`, `_02`, `_03`, `herringbone_concrete_tile`                   | CC0     | Darker border band as a second material on the same mesh |
| Driveways                   | Poly Haven `grooved_concrete_driveway`, `concrete_pavers_02`                                                                        | CC0     |                                                          |
| Pool tiles, terrace decking | Poly Haven `blue_floor_tiles_01`, `wood_floor_deck`; ambientCG `Tiles107`                                                           | CC0     |                                                          |
| Lawns, artificial lawn      | ambientCG `Grass004`, `Grass005`; Poly Haven `leafy_grass`                                                                          | CC0     |                                                          |
| Hedges                      | ambientCG `LeafSet024`–`030` on leaf cards                                                                                          | CC0     | See R-29                                                 |
| Garden furniture            | Poly Haven `outdoor_table_chair_set_01` (9,828), `wooden_picnic_table` (10,210); Kenney Furniture Kit (140)                         | CC0     | Decimate the Poly Haven ones                             |
| Planters                    | Poly Haven `planter_box_01`–`03` (8,094–13,112), `planter_pot_clay` (3,080)                                                         | CC0     | Decimate                                                 |
| Gate                        | Poly Haven `large_iron_gate` (38,140), `gate_latch_01`                                                                              | CC0     | Use as a reference to rebuild; too heavy as downloaded   |
| Palms and young trees       | EZ-Tree (MIT) for broadleaf trees. **No CC0 palm of game weight was found.** Lane 2 makes palms from a trunk spline and frond cards | MIT     | Credit EZ-Tree in `CREDITS.md`                           |
| Blockout only               | Kenney City Kit Suburban (40)                                                                                                       | CC0     | Pitched toy roofs: blockout, never final                 |
| Lighting                    | Poly Haven `pool`, `suburban_garden`, `kloofendal_overcast`; sky from `kloofendal_overcast_puresky`                                 | CC0     |                                                          |

## 4. Who uses it

- **Lane 10:** the four families, the estate wall and the gatehouse.
- **Lane 2:** the estate layout, roads, planting, pools and the boulevard.
- **Lane 7:** what the windows show, and the homes' interiors by price band.
- **Lane 12:** cars on drives, the barrier arm.
- **Lane 17:** residents, the guard, the gardener, the pool cleaner.
- **Lane 18:** pool use.
- **Lane 16:** the quiet estate ambience against the boulevard's traffic.

## 5. Never do

- One house repeated down the street, or variety from paint alone.
- Pitched toy roofs on a modern family, or roofs with nothing on them.
- An estate without its wall, its gate and a guard. It is the gate that makes it
  gated.
- Pools as flat blue planes with no edge, no coping and no tiled floor.
- Houses that stop at the plot line with void behind. Every edge meets forest,
  boundary or a road.
- Doll's-house cutaways from the street. Solid walls outside; cutaways only for the
  indoor camera.
