# Commercial district and public space

**Board frame:** middle-left ("urban plaza": glass towers behind a planted plaza, a
crowd crossing a road that passes through the plaza, a bus, ornamental grasses in
raised beds, a deep canopy overhead on the left). Our full-size frames for the same
category: `docs/refs/benchmark/2026-12-14-quality-bar/ref-plaza-car.jpg`,
`ref-plaza-signage.jpg`, `ref-plaza-bollards.jpg`, and the plaza video frames.
**Where it applies:** Tower Quay, the plaza complex (mall podium, food court, cinema,
car park below, plaza above: Lane 11), Fairlight Square, the mall.

## 1. What makes it read as high end, not as a life-sim

**Proportions.**

- A **podium-and-tower** section: 2 to 4 storeys of shops and lobbies with 4.5 to 6 m
  ground floors meet the plaza; towers set back above them. The human-scale edge and
  the skyline are both in one frame.
- Plazas are **large**: 40 to 80 m across, with room for crowds, and divided by planters
  and level changes into smaller rooms. They are not one empty square.
- Deep canopies and overhangs (4 to 8 m) make a covered edge where people stand.

**Materials.**

- **Large-format stone paving** (600 x 1200 mm or bigger) in pale grey with **dark
  joints**, inset linear drains, and occasional darker bands that lead the eye to
  entrances.
- Glass shopfronts with thin dark mullions, glass you can see through into lit
  interiors, and polished stone or metal cladding on columns.
- Stainless and powder-coated dark metal for bollards, railings and benches; timber
  tops on benches.

**Light.** Bright, slightly hazy daylight; shade under the canopies is cool and deep;
shop interiors are lit warm even by day, so the glass glows.

**Density.**

- Many people in every state: walking, waiting, sitting on planter edges, queuing at
  a kiosk, crossing.
- **Roads and people share the space**: a road runs through the plaza at the same
  level, edged by bollards, not by a high kerb (a "shared surface"). Cars move slowly.
- Furniture in **families**: one design of bench, bollard, bin and planter repeated
  with rhythm.

**Signage.**

- Brand signs at shopfront level, sized to the fascia.
- **Wayfinding pillars** (lit totems) with pictograms, at decision points.
- A few big lit screens high on podium walls. Our plaza frames use them generously;
  we use them sparingly and with original brands.

**Landscaping.** Raised planters with ornamental grasses, shrubs and multi-stem
trees; lawns as islands; water features (a fountain or a rill). Planting softens
every hard edge.

**Camera.** Eye height on the plaza, or an elevated view from a footbridge or podium
terrace looking down into the crowd.

## 2. Techniques in three.js WebGL2, by tier

| Need                       | Low                                                             | Mid                                                                                                                                                                   | High                                    | Cost notes                                                                                                                                          |
| -------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Plaza paving**           | 1K paving texture, joints in the texture                        | PBR slab texture with a **world-space UV** (so slabs line up across meshes), macro tone variation per slab from a hash of its cell, decals for drains, stains and gum | 2K on the main plaza                    | World-space UVs mean one material for every plaza piece. Per-slab variation is a hash in the shader: free.                                          |
| **Shopfront glass**        | Glass as a dark tinted plane with a lit-interior texture behind | **Interior mapping** shader (a cube-map room behind each pane, chosen per instance) for podium shops; real interiors only for enterable venues                        | Plus HDRI reflection blended by Fresnel | Interior mapping is a per-pixel cost only on glass, with no extra geometry. It is how a whole podium looks inhabited for the price of one material. |
| **Canopies and overhangs** | Box geometry, baked shadow under                                | Real geometry with the CSM shadow                                                                                                                                     | Plus AO under the canopy                | The cool shade under canopies is what sells depth; keep it even on low via a baked dark decal.                                                      |
| **Planters and planting**  | Planter box with a flat green top                               | Planter mesh, **grass cards** (alpha-tested quads, instanced) for ornamental grasses, EZ-Tree multi-stem trees                                                        | Plus wind sway in the vertex shader     | Grass cards: one instanced call per planter type. Alpha-test, not alpha-blend, to avoid sorting cost.                                               |
| **Water**                  | An animated scrolling normal on a flat plane                    | Same with HDRI reflection and a foam edge decal                                                                                                                       | Plus a cheap refraction offset          | One draw call.                                                                                                                                      |
| **Wayfinding and screens** | Emissive panels                                                 | Emissive panels with bloom; screens cycling a sprite atlas of our own brand adverts                                                                                   | Same                                    | Bloom threshold set so only emissives bloom.                                                                                                        |
| **Shared-surface road**    | Road and plaza same height, bollard rows                        | Same, with a change of paving pattern and tactile strips to mark the carriageway                                                                                      | Same                                    | Lane 12's traffic slows to walking speed on shared surfaces.                                                                                        |
| **Crowd at plaza density** | 20 far baked walkers                                            | People-in-a-place system (R-22) with sitters on planter edges and benches, queues at kiosks; skinned near, baked far                                                  | Higher caps                             | The cap is the budget: set per tier in content.                                                                                                     |

## 3. CC0 sources

| What                             | Source and ID                                                                                                                                                  | Licence  |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Large slab paving                | ambientCG `PavingStones*` (179, large-format ones such as `PavingStones150`–`153`); Poly Haven `concrete_pavers_02/03`, `granite_tile`, `granite_tile_02`–`04` | CC0      |
| Stone cladding                   | ambientCG `Granite*`, `Marble*`, `Travertine009`; Poly Haven `marble_tiles`, `stone_tiles_02/03`                                                               | CC0      |
| Curtain walls                    | ambientCG `Facade021A`–`025C`                                                                                                                                  | CC0      |
| Indoor floors seen through glass | ambientCG `Terrazzo001`–`019L`, `Tiles131`–`144`                                                                                                               | CC0      |
| Metal                            | ambientCG `Metal032`–`064`                                                                                                                                     | CC0      |
| Planters, benches (decimate)     | Poly Haven `planter_box_01`–`03` (8,094 triangles for `_01`), `modular_street_seating` (25,156)                                                                | CC0      |
| Shrubs and grasses               | Poly Haven `shrub_01`–`04`, `grass_medium_02` (bake to cards); EZ-Tree for trees                                                                               | CC0, MIT |
| Interior-mapping rooms           | Render our own cube maps from Lane 7's interior kit (no external source needed)                                                                                | Ours     |
| Kit                              | Quaternius Downtown City MegaKit, free part (CC0 on its page)                                                                                                  | CC0      |

## 4. Who uses it

- **Lane 11:** the plaza complex, shopfronts, brand signs, screens and wayfinding
  content, the food court.
- **Lane 10:** the podium-and-tower section, canopies, the car park beneath, lobbies.
- **Lane 2:** paving, planting, water, the shared surface, lighting.
- **Lane 1:** sitters, queues, waiting (R-22).
- **Lane 12:** slow traffic on the shared surface, the drop-off lay-by, the car-park
  ramp in use.
- **Lane 7:** the interiors that the interior-mapping cube maps are rendered from.

## 5. Never do

- **An empty square.** A plaza with nobody on it, or one big paved rectangle with
  nothing to divide it.
- **Shop windows that are opaque coloured panels**, or glass with nothing behind it.
- **Mismatched furniture:** five styles of bench on one plaza.
- **Huge floating shop names or icons** over buildings.
- **A real brand, logo or trade dress**, even as a joke (BUILD-FLOW ruling 5).
- **Saturated toy colours on paving and walls.** Colour belongs to signs, planting and
  people.
- **Planters with a flat green lid** instead of plants.
