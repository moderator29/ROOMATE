# City scale: broad, open and inhabited

**Board frame:** the top-left image ("the life-sim city reference": a boulevard of
towers, a footbridge, a park, traffic, sun haze). We hold the same view at full size
as `docs/refs/benchmark/2026-12-14-quality-bar/ref-skyline-boulevard.jpg`.
**Where it applies (BUILD-FLOW):** the skyline from every street, the map, the
opening shot, Tower Quay and the Ring Road.

## 1. What makes it read as high end, not as a life-sim

**Proportions.**

- The road is wide: about 30 to 40 m between building lines, six lanes plus a
  central bus lane and verges. The towers on the left stand 25 to 60 storeys.
  Width and height are both real, so the eye reads a city, not a set.
- Heights are **graded**. A podium of 3 to 5 storeys meets the street, mid-rise
  slabs of 10 to 20 storeys sit behind, and a few towers break the skyline. The tallest
  building is not in the centre of the frame; it sits on a third.
- The footbridge gives the scale: its railing is 1.1 m, its stairs are human,
  and it crosses six lanes. One human-sized object in the foreground calibrates
  everything behind it.

**Materials.**

- Glass towers reflect the sky, and different panes reflect slightly differently
  (subtle per-panel tint and roughness noise). No tower is one flat blue.
- Stone and pale concrete slabs alternate with glass, and the near buildings show
  mullions and spandrel bands.
- The road surface brightens towards the sun because of specular sheen. This comes
  from roughness, not from a lighter texture.

**Light.**

- Low sun, back-lit and slightly to the right, with a bright haze that lifts the far
  buildings towards the sky colour (**aerial perspective**). The distant layers lose
  contrast and turn blue-grey. This is the main depth cue in the frame.
- Long shadows across the road. Trees are rim-lit.

**Density.**

- Hundreds of cars in queues with taillights, a bus, motorbikes. Pedestrians are small
  but present on every path.
- Trees in **continuous rows**, in pits along the boulevard, and as masses in the park.
  Green is a third of the frame.
- No empty lot, no grey gap. Every layer is filled out to the horizon.

**Signage.** Almost none at this distance: a few rooftop names, a lit lobby screen.
At city scale, restraint reads as expensive.

**Landscaping.** A park with curved paths, lawns, a pond, mixed tree species and
heights, and planted central reservations. Planting is layered (ground cover,
shrubs, trees), not single trees on bare grass.

**Camera.** About 15 to 25 m up, a wide lens (roughly 60 to 70 degrees horizontal on
the original), looking **along** the road to a vanishing point near the centre, with
the horizon a little above the middle. It is an elevated eye, not a top-down plan.

## 2. Techniques in three.js WebGL2, by tier

| Need                    | Low                                                                           | Mid                                                                                                                                              | High                                                                                      | Cost notes                                                                                                                                                          |
| ----------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Skyline layers**      | One ring of camera-facing tower impostors (a textured quad per tower), in fog | Three layers: near kit buildings (LOD0/1), mid **boxes with a façade atlas** (LOD2), far **impostor ring**                                       | Same, with emissive window masks on the mid layer and one hero tower at LOD1 out to 600 m | The far ring is one `InstancedMesh`: one draw call. The mid boxes batch by material: one or two calls per district. The skyline should cost under 6 calls in total. |
| **Aerial perspective**  | `FogExp2` coloured to the horizon sky                                         | Height fog: a fog that thins with altitude, added through `onBeforeCompile` the way `detailShaderPatch` already patches                          | Height fog plus a sun-direction tint (warmer fog towards the sun)                         | Free to light. The single largest win at city scale, and it hides the cull distance.                                                                                |
| **Glass towers**        | Lambert with a baked sky gradient in the façade texture                       | `MeshStandardMaterial`, metalness 0.0 to 0.2, roughness 0.05 to 0.2, HDRI reflection, **per-instance tint and roughness jitter** so panes differ | Plus a cheap fake interior (an emissive floor-band mask) on the lower 10 floors           | Reflection comes from the PMREM environment already paid for. Per-instance jitter costs nothing extra.                                                              |
| **Traffic at distance** | Only red and white light sprites on lanes past 150 m (instanced points)       | Low-poly car boxes to 150 m, sprites beyond                                                                                                      | Same with headlight sprites at dusk                                                       | Lane 12's fleet: far cars are one instanced call. Light sprites are one more.                                                                                       |
| **Trees in mass**       | Billboard impostors (two crossed quads) beyond 40 m                           | EZ-Tree LOD1 near (about 40% of full), **octahedral or simple impostors** beyond 60 m, instanced                                                 | LOD0 near the camera with wind (EZ-Tree's `update(time)`), impostors beyond               | Trees are the easiest way to blow the triangle budget: see the Poly Haven warning in the README. Instanced impostors are one call per species.                      |
| **Sky**                 | Our gradient sky                                                              | An ambientCG **sky-only HDRI** for the visible dome (no real skyline in it), a Poly Haven HDRI for the lighting                                  | Same, with a sun disc and a bloom halo on the sun                                         | The visible sky must never be a recognisable real city (`CLAUDE.md` §5): use sky-only HDRIs or `*_puresky` variants for the background.                             |
| **Streaming**           | Own district plus silhouettes                                                 | Own district plus the next, as `STREETS.md` §4 says                                                                                              | Same, with a larger mid ring                                                              | LOD bands in `world/lodTuning.ts` (45 / 110 / 260 m) need a fourth band, **skyline, 260 to 1,500 m**, served only by impostors.                                     |

## 3. CC0 sources

| What                         | Source and ID                                                                                                               | Licence  | Notes                                                              |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------ |
| Curtain-wall façades         | ambientCG `Facade021A` to `Facade025C`                                                                                      | CC0      | Tile per storey; use the metalness and roughness maps as provided. |
| Stone and concrete towers    | Poly Haven `concrete_tile_facade`, `rectangular_facade_tiles`, `rectangular_facade_tiles_02`; ambientCG `Concrete023`–`049` | CC0      |                                                                    |
| Modular towers               | Quaternius **Downtown City MegaKit** (free part, pack page says CC0)                                                        | CC0      | Lane 10 evaluates it as the kit base (R-08).                       |
| Lighting HDRI, day           | Poly Haven urban, midday and partly cloudy categories                                                                       | CC0      | Lighting only.                                                     |
| Visible sky, day and evening | ambientCG `DaySkyHDRI0xx`, `EveningSkyHDRI0xx`, `MorningSkyHDRI0xx` (440 HDRIs in all); Poly Haven `*_puresky`              | CC0      | Sky only, so no real place shows.                                  |
| Trees                        | **EZ-Tree** (MIT, three.js, exports GLB with LODs) for species we design; Poly Haven tree models only as bake sources       | MIT, CC0 | MIT needs the licence text kept: add it to `CREDITS.md`.           |
| Park ground                  | ambientCG `Grass001`–`008`, `Gravel020`–`043`; Poly Haven `grass_path_2`, `grass_path_3`                                    | CC0      |                                                                    |

## 4. Who uses it

- **Lane 2:** fog, the sky, the far ring, the park and the boulevard layout, the
  fourth LOD band.
- **Lane 10:** the skyline buildings at three levels of detail, and the rooftop
  silhouettes (plant, tanks, lift overruns) that make the far ring read as real
  buildings.
- **Lane 12:** distant traffic as light streams.
- **Lane 5:** the opening shot over the city and the map's city level, drawn from the
  same layout.
- **Lane 3:** a "city view" camera stop (elevated, wide, looking along a road).

## 5. Never do

- **A city that ends.** A visible edge, a flat grey ground plane to the horizon, or a
  skybox floor. Every view ends in buildings, trees or haze.
- **Towers of one colour per box.** Flat-tinted cuboids with a window grid are the
  clearest toy cue at this scale.
- **Everything the same height.** A row of equal blocks reads as a model village.
- **A narrow lens from far away.** A telephoto view down onto a city makes it a
  miniature. Use a wide lens close to the subject.
- **Spherical or lollipop trees.** Our district trees are icosahedron blobs today
  (`districtMaterials.ts`, the `blob` batch): replace them before any city shot.
- **Even, shadowless light.** At city scale the sun direction and the haze make the
  depth.
- **Real skylines in the background.** Never a recognisable tower or a real city in
  the visible sky.
