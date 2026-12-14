# Roads and junctions

**Where it applies:** every street (Lane 2), and traffic on them (Lane 12). The
first directive's §4 lists the full set: asphalt variation, road edges, lane markings,
centre lines, turning lanes, junctions, crosswalks, arrows, kerbs, drainage channels,
manholes, storm drains, sidewalk slabs and joints, tactile paving, bus stops,
barriers, streetlights, traffic lights, signs, crossings, roadside parking,
driveways, loading zones, roundabouts, intersections, bridges and elevated roads.

**Related study:** `docs/research/street-level.md` (wetness, decals, kerbs, worn
paint).

## 1. What to match

**Our images**

- `docs/refs/benchmark/2026-12-14-next-gen/ref-rainy-downtown-taxi-sportscar.jpg`:
  - wet asphalt with long reflections;
  - **yellow box-junction hatching**;
  - a red signal head with a back plate;
  - lane lines that catch the light;
  - overhead wires;
  - planting at the kerb behind a low stone edge.
- `docs/refs/benchmark/2026-12-14-next-gen/ref-gated-villa-estate-aerial.jpg`, seen
  from above:
  - a **boulevard** with a planted median and white lamp posts;
  - **zebra crossings** at the corner;
  - generous corner radii on the boulevard and tight ones inside the estate;
  - a bus lane.
- `docs/refs/benchmark/2026-12-14-quality-bar/ref-downtown-crossing.jpg`.

**Pages found today**

- **Global Street Design Guide** (Global Designing Cities Initiative and NACTO), free
  online. It is the best single source for street dimensions that are **not tied to
  one country**:
  <https://globaldesigningcities.org/publication/global-street-design-guide/>
  - Intersection dimension assumptions:
    <https://globaldesigningcities.org/publication/global-street-design-guide/resources/appendix/assumptions-intersection-dimensions/>
  - Motorist toolbox:
    <https://globaldesigningcities.org/publication/global-street-design-guide/designing-streets-people/designing-for-motorists/motorist-toolbox/>
- ArchDaily, checked today: <https://www.archdaily.com/tag/streetscape>
- Searches to open:
  - ArtStation: `https://www.artstation.com/search?query=modular%20city%20street`
    and `https://www.artstation.com/search?query=road%20kit%20game%20environment`

## 2. Construction principles

1. **Streets by class, from data.**

   | Class        | Lanes and widths                                                                      | Verges and pavements              |
   | ------------ | ------------------------------------------------------------------------------------- | --------------------------------- |
   | Local street | 2 lanes of 3.0 m; parking 2.0 to 2.5 m                                                | Pavements 2 to 3 m                |
   | Collector    | 2 to 4 lanes of 3.0 to 3.25 m, plus turning lanes at junctions                        | Pavements 3 to 4 m with tree pits |
   | Boulevard    | 2 x 2 or 2 x 3 lanes of 3.25 to 3.5 m, a planted median of 3 to 6 m, often a bus lane | Pavements 4 to 6 m                |

   The Global Street Design Guide argues for 3.0 m urban lanes and **small corner
   radii** (as small as 0.6 m in urban areas, per its appendix). That keeps junctions
   compact and crossings short, which reads as a designed city rather than a highway
   interchange.

   Lane 2's street generator takes the class and produces the cross-section.

2. **A junction is a designed object.** The generator builds:
   - the kerb returns at the corner radius;
   - stop lines 1 to 2 m before the crossing;
   - zebra or signalised crossings 3 to 5 m wide, with tactile paving and dropped
     kerbs at both ends;
   - turn arrows in the approach lanes;
   - box hatching where queues must not block;
   - signal heads on poles and mast arms, wired to Lane 12's signal state, so the
     lights mean something (R-05).
3. **The kerb has thickness.**
   - A 0.12 to 0.15 m upstand in granite or concrete, with a bevel.
   - A gutter channel.
   - Drain gratings every 20 to 30 m on the low side.
   - Manholes in the carriageway.
   - Pavement slabs with joints, cut round tree pits.
4. **Markings are one decal atlas.** Lane lines, arrows, words, hatching, bay lines,
   bus-lane colour and crossing stripes. They get worn-paint variation and wet sheen.
   They are atlas-packed so a district's markings are one or two draw calls.
5. **Roundabouts and flyovers come from the same tools.** A roundabout is a junction
   type with a central island, splitter islands and yield markings. A flyover uses
   the viaduct generator (R-43, shared with Lane 14).
6. **Street furniture is placed by rule, not by hand.**
   - Lamps every 25 to 35 m, alternating sides on wide roads.
   - Bins at crossings.
   - Bus stops with shelters at their stop markings.
   - Utility cabinets at corners.
   - Bollards at the pavement edge where cars could mount it.
   - Signs at decision points.

   The directive: "Every detail must support the environment and be placed
   deliberately."

7. **Wheels touch the road.** Cars sit on the surface (Lane 12). The road mesh is the
   collision surface. Kerbs block cars except at dropped crossings and driveways.

**Costs**

- The road surface is merged per block.
- Markings are 1 or 2 calls per district.
- Furniture is instanced per kind.
- Signal heads are instanced, with their lamp state as a per-instance attribute (one
  draw call for every signal in view).

## 3. CC0 assets

| What                 | Source and ID                                                                                                                                                              | Licence | Notes                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------ |
| Asphalt              | Poly Haven `clean_asphalt`, `asphalt_01`–`07`, `worn_asphalt`, `road_damaged_clean`; ambientCG `Asphalt033`, `Road007`, `Road008A`, `Road012A`–`C`, `Road013A`, `Road014A` | CC0     | Macro variation and patches (street-level study)       |
| Crossings and setts  | Poly Haven `brick_crosswalk`, `cobblestone_embedded_asphalt`                                                                                                               | CC0     |                                                        |
| Pavement             | Poly Haven `concrete_pavement`, `_02`, `_03`, `square_concrete_pavers`, `concrete_pavers_02`, `precast_stone_paving`; ambientCG `PavingStones1xx`                          | CC0     |                                                        |
| Kerb stone           | Poly Haven `granite_tile`, `granite_wall`; ambientCG `Granite001A`–`007B`                                                                                                  | CC0     |                                                        |
| Drains, manholes     | ambientCG `Grate001`, `Grate002`; Poly Haven `metal_grate_rusty`                                                                                                           | CC0     | As decals with a normal map                            |
| Road kit pieces      | Kenney City Kit Roads (90), Road Block Kit (310)                                                                                                                           | CC0     | Blockout, barriers, cones; restyle                     |
| Barriers, cones      | Poly Haven `concrete_road_barrier` (80,776), `_02` (42,578)                                                                                                                | CC0     | Decimate to under 1,000                                |
| Lamps, hydrant, bins | Poly Haven `street_lamp_01` (30,610), `street_lamp_02` (20,338), `fire_hydrant` (86,316), `metal_trash_can` (13,960)                                                       | CC0     | Decimate; see the warning in `docs/research/README.md` |
| Signals, signs       | **Ours.** Simple modelled heads and poles; sign faces from our own icon set, generic and not any one country's                                                             | Ours    | No country's sign system copied                        |
| Lighting HDRIs       | Poly Haven `urban_street_01`–`04`, `wide_street_01`, `_02`, `highway_bridge_sunset`; night `street_lamp`, `night_bridge`                                                   | CC0     | Lighting only                                          |

## 4. Who uses it

- **Lane 2:** the generator, surfaces, kerbs, markings and furniture.
- **Lane 12:** traffic, signals, parking and the lane graph.
- **Lane 14:** bus stops and the viaduct generator.
- **Lane 17:** pedestrians at crossings.
- **Lane 15:** the street network as the routing graph. **The map and the world read
  the same streets.**

## 5. Never do

- A road as a flat grey plane with a white line.
- A kerb drawn as a line with no height.
- A crossing with no dropped kerb.
- Signals that are props, with lights that change but cars that ignore them.
- One country's road signs, plate formats or marking colours as the only system. Our
  set is our own and neutral.
- Furniture scattered for density with no reason to be there.
- Cars floating, clipping kerbs, or parked across crossings.
