# Everyday neighbourhood streets: human scale, warm evening

**Board frame:** middle-right ("neighbourhood": a two-lane street at dusk, two- and
three-storey rendered buildings with tiled roofs and arched windows, small shops
lit warm at street level, a tower in the distance, cars with headlights on, a planted
median with a low hedge, a palm). We do not have this frame at full size: it exists
only inside `ref-six-category-board.jpg`. **The coordinator should save a crop** as
`docs/refs/benchmark/2026-12-14-high-gen/ref-neighbourhood-evening.jpg` so lanes can
study it at size. `ref-residential-street.jpg` covers the homes half of the category.
**Where it applies:** mixed streets with homes and corner shops: Market Row's side
streets, the Old Lanes, Larkhill's café corner, Saltmere's front.

## 1. What makes it read as high end, not as a life-sim

**Proportions.**

- **Two to four storeys** with continuous frontages, a ground floor of shops at 4 to
  4.5 m, and windows set in a regular rhythm above. The street is 12 to 18 m between
  frontages, wider than the buildings are tall, so the sky stays open. That ratio is
  what makes it feel calm and everyday rather than a canyon.
- Roofs have overhangs, parapets, chimneys or tiles. Every roofline has a profile.
- Corner buildings are slightly taller or have a feature (a turret, a balcony), so
  junctions read as places.

**Materials.**

- Warm render and painted stucco in muted creams, ochres and whites, with **weathering**:
  darker at the base (splash zone), streaks below sills, slight colour variation per
  building.
- Clay roof tiles, timber shutters, painted metal railings.
- An older asphalt with a **yellow centre line** and a slightly lighter edge.

**Light.** **Golden hour into dusk.** Low warm sun on the upper floors, the street
already in shadow; shop windows and street lamps just switched on; car headlights.
The warm-cool split (warm lights, blue-grey shade) is the atmosphere of the category.

**Density.** Moderate: a few cars moving, some parked, a handful of people on the
pavement outside shops. Calm, not crowded; never empty.

**Signage.** Small: painted fascia lettering, a projecting sign, awnings. Domestic
scale, not commercial.

**Landscaping.** A planted median with a low hedge and occasional trees; palms or
street trees at intervals; window boxes and potted plants by doors.

**Camera.** Eye height at the roadside looking down the street towards the light,
so the buildings line up and lead to the horizon.

## 2. Techniques in three.js WebGL2, by tier

| Need                    | Low                                                              | Mid                                                                                                                                                  | High                                                    | Cost notes                                                                                                                 |
| ----------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Golden-hour light**   | A warm directional light at low elevation, gradient sky to match | Sunset HDRI for lighting (Poly Haven sunrise-sunset category), a **sun elevation of 5 to 15 degrees**, long CSM shadows                              | Plus a slight warm bloom on the sun-lit upper floors    | Low sun angles stretch shadows: increase the CSM far split so shadows do not vanish down the street.                       |
| **Weathered render**    | Per-instance colour tint (exists) with a darker base band        | PBR plaster (Poly Haven `white_plaster_rough_01`, `grey_plaster_02`) with **vertex-colour grime** at the base and under sills, blended in the shader | Plus a streak decal set under windows                   | Vertex colour costs nothing extra; it is the cheapest weathering in production.                                            |
| **Roof profiles**       | Gable and hip roof meshes with a tile texture                    | Roof kit with overhangs, ridge tiles, gutters and chimneys (Lane 10)                                                                                 | Plus solar panels and aerials as rooftop props          | Roofs are seen from the street at a shallow angle, so the eaves and the overhang shadow matter more than the tiles.        |
| **Warm shop windows**   | Emissive interior texture behind the glass                       | Interior mapping in shop windows; light spill on the pavement as a soft additive decal                                                               | Plus a real point light in the nearest one or two shops | The light-spill decal is how a small shop looks lit without a light per shop.                                              |
| **Headlights**          | Emissive lenses                                                  | Emissive lenses, bloom, and a **light-cone decal on the road** ahead of each moving car near the camera                                              | Plus two real spotlights for the nearest cars           | Lane 12. Cone decals are instanced: one call.                                                                              |
| **Hedges and planting** | A hedge box with a leaf texture                                  | **Hedge mesh with alpha-tested leaf cards** on its surface (shell or card technique), shrubs as impostors                                            | Plus wind                                               | A box hedge is a toy cue. Leaf cards on a rounded core read real at street distance for a few hundred triangles per metre. |

## 3. CC0 sources

| What                   | Source and ID                                                                                                                                                                                                           | Licence |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Render and plaster     | Poly Haven `white_plaster_rough_01/02`, `white_rough_plaster`, `grey_plaster_02/03`, `painted_plaster_wall`, `plastered_wall_02`–`05`, `red_plaster_weathered`; ambientCG `Plaster001`–`007`, `PaintedPlaster015`–`017` | CC0     |
| Roof tiles             | ambientCG `RoofingTiles012A`–`014A`                                                                                                                                                                                     | CC0     |
| Older asphalt          | Poly Haven `road_damaged_clean`, `asphalt_03`; ambientCG `Road007`                                                                                                                                                      | CC0     |
| Sunset HDRIs           | Poly Haven sunrise-sunset category (228), e.g. `evening_road_01`; ambientCG `EveningSkyHDRI045A`–`049B` for the visible sky                                                                                             | CC0     |
| Shrubs, leaves         | Poly Haven `shrub_01`–`04` (bake to cards); ambientCG `LeafSet024`–`030` for leaf-card textures                                                                                                                         | CC0     |
| Palms and street trees | EZ-Tree (MIT) for street trees; palms as our own card model                                                                                                                                                             | MIT     |

## 4. Who uses it

- **Lane 2:** golden-hour light, the street, the median, planting, the evening lamp
  switch-on.
- **Lane 10:** the terrace and mixed-use buildings, roof profiles, weathering.
- **Lane 11:** the corner shops, cafés and their fascia signs and window light.
- **Lane 12:** headlights and light cones, parked cars.
- **Lane 3:** a slower, calmer crowd pace for these streets.

## 5. Never do

- **One house repeated down the street** in different colours.
- **Clean, new-looking walls everywhere.** Everyday streets are weathered.
- **Flat roofs on a street meant to feel old**, or roofs with no overhang or edge.
- **Midday flat light for an "evening" scene**, or night made by darkening the day.
- **Box hedges and sphere trees.**
- **Tiny buildings beside a big raccoon.** A two-storey house must stand clearly
  taller than its door, and the door clearly taller than the raccoon (`content/world/scale.ts`).
