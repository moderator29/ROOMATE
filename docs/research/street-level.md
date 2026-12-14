# Street-level realism: detail, pedestrians, crossings, wet light

**Board frame:** the top-right image ("the engine city demo": a stone tower on a
corner, a stop sign, zebra crossings, a wet road, a crowd crossing). We hold it at
full size as `docs/refs/benchmark/2026-12-14-quality-bar/ref-downtown-crossing.jpg`.
The founder's recordings (`1ce1749c-*`, `5c27d63f-*`, `f5bed3e1-*`, `ref-plaza-*`) add
the same quality at player-camera height.
**Where it applies:** every road and every crossing, in every district.

## 1. What makes it read as high end, not as a life-sim

**Proportions.**

- The camera is at **human eye height, about 1.6 m**, so the stone tower fills
  the frame and its top goes out of shot. Looking **up** at architecture is the
  single strongest "real city" cue.
- People are life-sized relative to the kerbs (0.15 m), the door openings (3 to 4 m
  arched ground floor), the sign post (2.2 m) and the cars.
- The crossing is about 4 m deep with 0.5 m bars, and the road is about 15 m wide.

**Materials.**

- The road is **wet**. Its roughness is low in patches, so lamps and windows draw
  long vertical streaks. Dry areas sit beside wet ones; the wetness is not uniform.
- The road paint is worn, broken and slightly grey, not pure white.
- The stone façade has carving, deep window reveals (30 to 50 cm), vertical piers
  and horizontal cornices. Depth makes shadow; shadow makes detail.
- The kerb has a visible stone edge, and tactile paving (yellow) at the crossing.

**Light.** Overcast with a cool fill. Warm lit windows scattered across the façade
(not all lit), street lamps already on, a car's amber indicator. Contrast between
cool ambient light and warm practical lights is the mood.

**Density.**

- About 30 people in frame, moving in **different directions** at different speeds,
  some in pairs, at the crossing and on both pavements.
- Parked and moving cars at the kerb; a vanishing street with more lamps, more
  people and more buildings.
- Small street furniture everywhere: signal poles, lamp columns, bollards, a hydrant,
  bins, newspaper boxes, banners on the façade.

**Signage.** Real-scale and functional: a stop sign, street-name plates, shop
banners hung vertically from the façade. No floating labels.

**Landscaping.** Bare street trees in pits, in a row. Even in a stone canyon there is
a rhythm of trees.

**Camera.** Eye height, slightly wide, the horizon a third of the way up the frame,
the crowd crossing the foreground so the viewer is **among** them.

## 2. Techniques in three.js WebGL2, by tier

| Need                    | Low                                                                        | Mid                                                                                                                                                                                        | High                                                                                            | Cost notes                                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Road surface**        | Lambert with a 1K diffuse asphalt texture and a darker gutter band         | PBR asphalt (colour, roughness, normal) with **macro variation** (a second, low-frequency noise sampled at 1/20 scale breaks the tiling)                                                   | Same with 2K on the hero street                                                                 | Two texture samples more than today. No extra draw calls inside the existing batches.                                             |
| **Road paint and wear** | Flat paint quads (today)                                                   | **Instanced decal quads** from one atlas: lane lines, zebra bars, stop lines, arrows, patches, oil, manholes, drains, cracks; worn edges from the alpha                                    | Same with normal maps on the decals so paint catches light                                      | One draw call for all decals. Use polygon offset to stop z-fighting. Atlas 2K: ambientCG `RoadLines*`, `ManholeCover*`, `Grate*`. |
| **Wet road**            | A darker road tint in rain                                                 | Roughness lowered by a **puddle mask × `wetness`**, so the HDRI reflects in patches; **stretched vertical light streaks** (instanced additive quads) under each lamp, window and headlight | Plus `Reflector`-style planar reflection on one hero street segment, or screen-space reflection | Streaks: one call. A planar reflection renders the scene again (roughly doubles the street cost): high tier only, one plane.      |
| **Kerbs**               | A box with height and a lighter top face                                   | Kerb mesh with a chamfer, granite edge texture, a darker gutter strip; dropped kerb and tactile paving (ambientCG `TactilePaving001`–`007`) at crossings                                   | Same with a wet-edge darkening                                                                  | Kerbs batch with the road.                                                                                                        |
| **Façade depth**        | Window reveals baked into the texture                                      | Real geometric reveals on the near 2 storeys (LOD0), parallax-free texture above                                                                                                           | Parallax-occlusion or a simple offset-mapping shader on stone façades                           | Real reveals add triangles only near the camera; LOD swaps them out at 45 m.                                                      |
| **Contact and AO**      | Blob shadows under people, cars and props                                  | Blob shadows plus **baked AO in vertex colour** at the base of walls and under ledges                                                                                                      | N8AO at half resolution, quality "Performance"                                                  | N8AO is the most expensive item on this page; keep it to the high tier.                                                           |
| **Crowd**               | Far crowd as baked vertex animation (we have `crowdBake.ts`)               | Near people skinned with full clips (Lane 3), mid people with reduced bone updates, far baked; directional flow at crossings (Lane 1's system)                                             | Higher near-crowd cap                                                                           | Measure skinned characters per frame; cap near-skinned at about 12 on mid.                                                        |
| **Practical lights**    | Emissive lamp heads, lit-window masks (exist)                              | Plus bloom on emissives only (threshold high)                                                                                                                                              | Plus a few real point lights nearest the camera (2 to 4)                                        | three.js forward lighting pays per light per pixel. Never more than 4 real point lights in a street view.                         |
| **Camera**              | Eye-height follow: camera about 1.4 to 2.0 m above ground, 3 to 4 m behind | Same, with collision against simplified boxes                                                                                                                                              | Same                                                                                            | Not a rendering cost. See the README on today's 35-degree, 27-degree-pitch camera.                                                |

## 3. CC0 sources

| What                          | Source and ID                                                                                                                                                               | Licence |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Asphalt                       | Poly Haven `worn_asphalt`, `asphalt_02`, `road_damaged_clean`; ambientCG `Asphalt031`, `Asphalt033`                                                                         | CC0     |
| Road markings                 | ambientCG `RoadLines001`–`011` (with alpha)                                                                                                                                 | CC0     |
| Manholes and drains           | ambientCG `ManholeCover001`–`011`, `Grate001`, `Grate002`                                                                                                                   | CC0     |
| Puddle masks                  | ambientCG `Ground050`, `Leaking006`                                                                                                                                         | CC0     |
| Tactile paving                | ambientCG `TactilePaving001`–`007`                                                                                                                                          | CC0     |
| Stone façades                 | Poly Haven `granite_wall`, `stone_tile_wall`, `plaster_stone_wall_01/02`; ambientCG `Granite001A`–`007B`                                                                    | CC0     |
| Street props (decimate first) | Poly Haven `street_lamp_01` (30,610 triangles), `street_lamp_02`, `fire_hydrant` (86,316), `water_manhole_cover`; Kenney City Kit Roads (90) for low-poly signals and signs | CC0     |
| Overcast HDRI                 | Poly Haven `kloofendal_overcast`, `binnenalster`, `cambridge`, `limehouse`                                                                                                  | CC0     |

## 4. Who uses it

- **Lane 2:** road, decals, kerbs, wetness, practical lights, AO.
- **Lane 10:** façade depth (reveals, piers, cornices) and lit-window masks.
- **Lane 12:** cars at the kerb with blob shadows, indicators and brake lights; cars
  stopping at the line (R-05).
- **Lane 1:** directional crowd flow at crossings (the people-in-a-place system,
  R-22).
- **Lane 3:** eye-height camera, the crowd's near tier, walking pace changes.

## 5. Never do

- **The camera above the rooftops looking down.** A street seen from above is a
  board game.
- **Clean, uniform ground.** One asphalt colour edge to edge, paint as pure white
  bars, kerbs without height.
- **A crowd that walks in one line or one direction, or stands clumped.**
- **Floating labels over people or places** in the 3D view. Names belong on signs,
  doors and the phone.
- **Every window lit, or no window lit.** Real façades are partly lit.
- **Bright saturated surfaces.** A pastel-blue road or candy-coloured kerbs.
- **Hover-glow outlines on everything interactable.** Use a small, quiet prompt
  near the thumb instead.
