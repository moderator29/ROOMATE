# Pedestrian retail street and plaza

**Where it applies:**

- the new pedestrian retail street (Lane 11, BUILD-FLOW new districts);
- Market Row's shopping lanes;
- the plaza above the mall podium.

**Related study:** `docs/research/commercial-district.md` (plaza paving, wayfinding,
shared surface).

## 1. What to match

**Our image:** `docs/refs/benchmark/2026-12-14-next-gen/ref-pedestrian-retail-street-dusk.jpg`.
Read from the frame:

- **The street is about 18 to 22 m between facades.** It is lined both sides by three-
  to four-storey stone frontages: a classical rhythm of pilasters, cornices and
  brackets, with shop bays about 6 m wide.
- **Down the centre** runs a long planted island. Its stone kerb is about 0.5 m high,
  wrapped by a dark band in the paving, with **flush uplights** set in the paving
  around it.
- **Paving:** grey setts with darker stripes laid across the street, one stripe per
  bay, which sets the rhythm.
- **Lightbox totems**, about 3 m tall and square in section, at each bay line. Tall
  slim lightboxes hang on the facades. Twin-lantern posts. Bare trees wrapped in
  string lights.
- **Terraces in front of each shop:** parasols about 3 m across, long tables, timber
  planters with flowers, a fruit stall.
- **The crowd:** dozens of people, walking both ways, sitting and browsing, all at
  different speeds.
- **The end of the street** is closed by a glass building, with towers behind. The
  view is terminated, not open to a void.
- **The fashion-house name on one facade is a real brand and is never reproduced.**

**Pages found today**

- Indexes:
  - <https://www.archdaily.com/tag/pedestrian>
  - <https://www.archdaily.com/tag/streetscape>
  - <https://www.archdaily.com/tag/plaza>
  - <https://www.archdaily.com/category/plaza>
  - <https://www.archdaily.com/category/square>
  - <https://www.archdaily.com/category/public-space>
  - <https://www.archdaily.com/category/landscape-architecture>
  - <https://www.e-architect.com/retail-buildings>
- Street dimensions: the Global Street Design Guide (Global Designing Cities
  Initiative and NACTO), free to read online (the authors ask that people share the
  link rather than the file):
  <https://globaldesigningcities.org/publication/global-street-design-guide/>
- Searches to open:
  - designboom: `https://www.designboom.com/?s=pedestrian%20street`
  - ArtStation: `https://www.artstation.com/search?query=shopping%20street%20environment`

## 2. Construction principles

1. **The bay is the unit.** One shop is one bay, 6 to 8 m wide. Each bay has:
   - a ground floor 4.5 to 5.5 m high;
   - a fascia sign band;
   - a display window and a recessed door;
   - an awning or parasol zone 3 to 4 m deep in front;
   - upper floors with offices or flats behind lit windows.

   Lane 11 fills bays from the brand bible through the shopfront slot (R-31).

2. **Three zones across the street.**
   - **Frontage zone:** about 3 m, for terraces and displays.
   - **Walking zone:** 4 to 6 m, kept clear for crowds.
   - **Central furniture zone:** planters, totems, trees, benches and kiosks.

   The zones are what make the crowd flow believable. Lane 17's walkers use the
   walking zones, and sitters use the terraces.

3. **Paving tells you where you are.** A field material, a darker banding every bay,
   flush uplights and tactile strips at crossings. Lane 2 lays it in world space with
   per-slab hash variation.
4. **Close the vista.** A long straight street ends on a landmark (a glass hall, a
   clock tower, the mall entrance), never on open space.
5. **Light layers at dusk.**
   - Warm shop glow.
   - Cool sky.
   - Lightbox totems (emissive).
   - String-lit trees: instanced emissive points, one draw call.
   - Uplights: emissive discs plus small light-pool decals.

   This one frame needs no real lights at all on low and mid.

6. **Kiosks and stalls**, 2 x 2 m, with staff (R-14), placed in the central zone, not
   in the walking zone.

**Costs**

- The street furniture is instanced per kind.
- The crowd is the main cost: near skinned characters, then VAT, then impostors
  (R-37).
- Parasols are about 200 triangles each, instanced.

## 3. CC0 assets

| What                 | Source and ID                                                                                                                                             | Licence | Notes                                         |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | --------------------------------------------- |
| Setts and paving     | Poly Haven `cobblestone_square`, `square_cobblestone`, `patterned_paving`, `_02`, `rectangular_paving`, `stone_pavers`; ambientCG `PavingStones128`–`153` | CC0     | Dark banding as a second tinted material      |
| Stone frontages      | Poly Haven `large_sandstone_blocks`, `white_sandstone_bricks`, `stone_block_wall`; ambientCG `Travertine009`                                              | CC0     | For the older-style street, at full fidelity  |
| Planters, benches    | Poly Haven `planter_box_01`–`03`, `modular_street_seating` (25,156), `painted_wooden_bench` (630)                                                         | CC0     | Decimate the heavy ones                       |
| Terrace furniture    | Poly Haven `outdoor_table_chair_set_01`, `bar_chair_round_01`; Kenney Furniture Kit                                                                       | CC0     |                                               |
| Stalls, market goods | Kenney Mini Shop (30), Food Kit (200); Poly Haven `wooden_crate_01`, `_02`, `plastic_crate_02`                                                            | CC0     |                                               |
| Bins                 | Poly Haven `metal_trash_can` (13,960)                                                                                                                     | CC0     | Decimate                                      |
| Flowers in planters  | Poly Haven `periwinkle_plant`, `flower_gazania`, `shrub_sorrel_01`                                                                                        | CC0     | Bake into cards                               |
| Lighting             | Poly Haven `palermo_square`, `modern_evening_street`; night `vignaioli_night`, `courtyard_night`                                                          | CC0     | As lighting only, never as a visible backdrop |

## 4. Who uses it

- **Lane 11:** bays, brands, kiosks and the terraces' service.
- **Lane 2:** paving, furniture, trees, totems and lights.
- **Lane 10:** the frontages above the ground floor, and the closing landmark.
- **Lane 17:** shoppers, couples, families, street performers and delivery riders
  before opening time.
- **Lane 16:** the crowd murmur, music from shop doors.
- **Lane 15:** each shop is a destination on the map.

## 5. Never do

- A street of signs on blank boxes. Every bay has a window, a door and something
  behind them.
- Crowds walking through the terrace tables, or walking in a single file.
- A street that ends in a void or a flat backdrop.
- One shopfront repeated with a new name.
- Real fashion or food brands, even on a distant sign.
