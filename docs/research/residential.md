# Residential architecture: the ROOMATE architecture

**Board frame:** bottom-right, the same image the founder sent on its own as image 2:
`docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`. His words:
**"that's how the roomate architecture should look."** It is BUILD-FLOW ruling 1,
and the reference for every home. It also appears, earlier, as
`docs/refs/benchmark/2026-12-14-quality-bar/ref-residential-street.jpg`.
**Where it applies:** every home, every residential street, homes by character
(Lane 10), Larkhill first, Hillcrest scaled up.

## 1. What makes it read as high end, not as a life-sim

Read from the frame, measured against the people in it (adults about 1.75 m).

**Proportions.**

- **Two storeys, about 6.5 to 7 m to the parapet**: a 3.0 m ground floor plus a
  3.0 m upper floor plus a 0.4 to 0.6 m parapet. Each house is about 9 to 11 m wide on
  the street.
- **The upper storey is a cantilevered box** that oversteps the ground floor by
  about 1 to 1.5 m at one corner. The ground floor is recessed and darker, so the
  light box appears to float. This is the defining move.
- **Corner windows** wrap round the cantilever: about 2.4 m wide by 1.8 m high, with
  deep black frames (10 to 15 cm) set back about 20 cm from the cladding face.
- Houses are **set back 5 to 7 m** from the road behind hedges, with a 1.5 to 2 m
  footpath separated by a grass verge.
- The road is **about 5.5 to 6 m wide** and **curves**, with no centre line. The
  curve hides the far end and makes the street feel like a place.

**Materials.**

- **Upper box:** pale timber-look or cream cladding in long horizontal boards, with
  fine shadow lines every 15 to 20 cm. Matte, warm, slightly varied board to board.
- **Ground floor:** charcoal split-face stone or brick in long, thin courses, with a
  rough surface that catches light. Dark against light is the whole composition.
- **Trim:** thin dark-grey metal parapet coping, black window frames, dark garage door
  (a flush panel), frameless glass balustrade on the upper terrace.
- **Ground:** a pale concrete driveway in large panels; a granite kerb with a
  bevelled edge; dark grey asphalt, smooth and newly laid.

**Light.** Soft, high, partly cloudy daylight. Soft shadows under the cantilever and
in the window reveals. Glass reflects the sky and is dark inside. Nothing is
saturated except the green.

**Density.** Low: two couples walking, one parked car. Calm is the point of the
place, but it is never empty.

**Signage.** None, except a large house number (a single numeral) beside the door.

**Landscaping.**

- **Clipped hedges** about 1.2 to 1.5 m high along every frontage, made of real leaves
  with light and shadow inside them.
- **Lawns** between the hedge and the footpath, and young trees in the gardens.
- Big mature trees in the foreground, so the frame has depth.
- Green covers about half the image. Hard and soft surfaces are balanced.

**Camera.** About 1.7 m high, standing at the road's edge, looking along the curve.
A wide lens (about 60 degrees horizontal), the horizon at about 45% of the frame's
height. The houses lead the eye from right foreground into the distance.

## 2. Techniques in three.js WebGL2, by tier

| Need                         | Low                                                          | Mid                                                                                                                                                                                                                       | High                                                              | Cost notes                                                                                                                                                                                |
| ---------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The kit**                  | Same kit, LOD2 meshes (boxes with baked façades) beyond 45 m | Kit pieces on a **0.3 m grid**: cantilever box, recessed ground floor, corner window, flush garage door, parapet coping, glass balustrade, door with numeral; each house a recipe of pieces (BUILD-FLOW Lane 10 kit data) | Same with real window reveals and frame depth on LOD0             | One house at LOD0 should be about 3,000 to 6,000 triangles; a street of 12 houses is under 60,000 near the camera. Batched by material, a street of houses costs about 5 to 8 draw calls. |
| **Timber or cream cladding** | 1K texture with the board lines                              | PBR cladding (ambientCG `WoodSiding005`, `008`, `009`, or Poly Haven `exterior_wall_cladding`, `_02`, `_03`), **board-to-board tint variation** by a hash in the shader                                                   | Plus a normal map for the shadow lines at 2K on the nearest house | Board variation is what stops it reading as flat paint. Free in the shader.                                                                                                               |
| **Charcoal stone base**      | Dark texture                                                 | PBR split-face stone (Poly Haven `stone_tile_wall`, `granite_wall`; ambientCG `Bricks1*` dark variants) with a strong normal map                                                                                          | Same, 2K                                                          | The base should be the most textured surface in the frame.                                                                                                                                |
| **Glass**                    | Dark tinted plane with a sky gradient                        | `MeshStandardMaterial`, low roughness, HDRI reflection; **blinds or curtains** as a texture plane 20 cm behind the glass on some windows, lit rooms in the evening                                                        | Interior mapping for front rooms                                  | No transparency sorting: glass is opaque with reflection plus a faked interior behind.                                                                                                    |
| **Cantilever shadow**        | A dark decal under the overhang                              | CSM shadow plus baked AO in vertex colour under the overhang                                                                                                                                                              | N8AO adds the soft contact                                        | Without the dark recess the cantilever does not read.                                                                                                                                     |
| **Hedges**                   | Rounded box with a leaf texture                              | Rounded core plus **alpha-tested leaf cards** (ambientCG `LeafSet*` textures), instanced per metre of hedge                                                                                                               | Plus subtle wind                                                  | Measure per metre: about 200 to 400 triangles at LOD0. Beyond 30 m, the rounded core with a normal map alone.                                                                             |
| **Lawns**                    | Grass texture                                                | PBR grass (ambientCG `Grass004`, `Grass005`) with macro variation; **grass-blade cards** only along edges near the camera                                                                                                 | Instanced blade field within 10 m of the camera                   | A full blade field is expensive; edges only on mid.                                                                                                                                       |
| **Trees**                    | Impostor cards                                               | EZ-Tree deciduous species with LODs (40% and 20%), instanced                                                                                                                                                              | LOD0 near with wind                                               | Never sphere crowns.                                                                                                                                                                      |
| **Driveway and kerb**        | Textured planes                                              | Poly Haven `grooved_concrete_driveway` or `concrete_pavers_02` in panels; granite kerb mesh with bevel; dropped kerb at each driveway                                                                                     | Same                                                              | The dropped kerb at each drive is a small detail that sells "real street".                                                                                                                |

## 3. CC0 sources

| What                         | Source and ID                                                                                                      | Licence |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------- |
| Timber-look cladding         | ambientCG `WoodSiding005`, `WoodSiding008`, `WoodSiding009`; Poly Haven `exterior_wall_cladding`, `_02`, `_03`     | CC0     |
| Cream render (variant)       | Poly Haven `white_plaster_rough_01`, `grey_plaster_02`; ambientCG `Plaster001`–`007`                               | CC0     |
| Charcoal stone base          | Poly Haven `stone_tile_wall`, `granite_wall`, `stone_tiles_02`; ambientCG `Granite00*`                             | CC0     |
| Metal trim                   | ambientCG `Metal032`–`064` (dark powder-coat look by tint)                                                         | CC0     |
| Driveways, paths             | Poly Haven `grooved_concrete_driveway`, `concrete_pavers_02`, `interlocking_concrete_pavers`                       | CC0     |
| Road                         | Poly Haven `clean_asphalt`                                                                                         | CC0     |
| Grass, leaves                | ambientCG `Grass004`, `Grass005`, `LeafSet024`–`030`                                                               | CC0     |
| Trees                        | EZ-Tree (MIT)                                                                                                      | MIT     |
| Lighting HDRI                | Poly Haven partly-cloudy or overcast skies, e.g. `kloofendal_overcast`; visible sky from ambientCG `DaySkyHDRI0xx` | CC0     |
| Interiors seen through glass | Lane 7's interior kit, rendered to cube maps                                                                       | Ours    |

Kenney's City Kit Suburban (40, CC0) and the other low-poly house kits are the wrong
style for this reference. They are pitched-roof toys. Use them only as blockout.

## 4. Who uses it

- **Lane 10:** the kit and every house (three variants of the image-2 duplex first,
  per BUILD-FLOW Phase 1), homes by character, the gated estate.
- **Lane 2:** the curved street, verges, hedges, lawns, trees, the kerb, and the
  street layout's set-backs.
- **Lane 7:** what is seen through the windows: blinds, lit rooms, and the interior
  kit those rooms come from.
- **Lane 12:** the parked car on the drive, the garage in use.
- **Lane 3:** residents walking in pairs; the eye-height camera.

## 5. Never do

- **Pitched toy roofs with bright tiles on the ROOMATE house.** The house is
  flat-roofed with a thin dark parapet (ruling 1).
- **Doll's-house cutaways from outside.** Walls are solid outside; a cutaway is only
  for an overhead camera indoors.
- **Pastel walls in saturated colours**, or one colour per house as the only variety.
- **Windows as flat dark rectangles on the wall surface.** Windows are recessed, framed
  and glazed.
- **Small front doors on big characters.** The door is 2.1 m, the raccoon is far
  smaller, and the camera shows both.
- **Box hedges, sphere trees, a flat green plane for the lawn.**
- **Houses that sit on the ground with no plinth or shadow.**
- **Identical houses down the street.** Variety comes from recipes (the cantilever on
  the left or the right, a garage or not, a terrace or not), not from paint.
