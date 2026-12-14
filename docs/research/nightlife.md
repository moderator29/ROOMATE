# Nightlife and restaurants: warm shopfront light, street activity, a night identity

**Board frame:** bottom-left (a corner restaurant and café at night: a six-storey
stone building, warm lit awnings wrapping the corner, a vertical neon blade sign, a
glazed entrance with a chandelier, trees wrapped in string lights, wet asphalt with
reflections, zebra crossings, traffic lights). We hold it at full size as
`docs/refs/benchmark/2026-12-14-quality-bar/ref-night-corner-cafe.jpg`. The night
frames in the founder's recordings (`1ce1749c-*`) add wet neon streets with cars.
**Where it applies:** restaurant rows, cafés, bars and clubs (Lane 11), Lampside, The
Long Night's street, every district after dark.

## 1. What makes it read as high end, not as a life-sim

**Proportions.**

- A **big building with a lit base**: the restaurant occupies only the ground floor of
  a six-storey block. The dark mass above, with scattered lit windows, frames the
  glow. A one-storey restaurant box would lose this completely.
- The corner is chamfered, the entrance sits on the corner, and the awnings wrap both
  façades. The building "turns the corner".
- Outdoor seating in a railed terrace a few metres deep.

**Materials.**

- **Wet asphalt is the hero material at night.** Every light source is doubled in a
  long vertical reflection. Without wetness, night is just dark.
- Warm glass: the interior glows through large panes with thin black frames; awnings
  are fabric lit from beneath; brass and black metal.
- Stone above, lit from below by the awning glow, so the light fades up the façade.

**Light.**

- **Colour temperature contrast**: the shopfront is very warm (2200 to 2700 K), the
  sky and shadow deep blue-violet, the neon a single saturated accent (violet), and
  the traffic light a small green.
- Many small lights instead of one big one: bulbs under the awnings, string lights in
  the trees, lamps, lit windows. Light density reads as life.
- A soft haze or mist, so lights have halos (bloom) and the far street fades.

**Density.** Tables set, a few people at them, people entering, cars at the junction.
At night the light carries the density as much as the people do.

**Signage.** Lit lettering along the awning fascia, one tall vertical blade sign,
small lit menus and a metro-style lit sign. **One identity per venue**: the letter
style, the colour and the sign form are its brand.

**Landscaping.** Trees along both façades, lit by string lights, planters along the
terrace rail.

**Camera.** Across the junction, at eye height or a little above, so the whole corner
is in frame with the wet road as the foreground.

## 2. Techniques in three.js WebGL2, by tier

| Need                            | Low                                                                                    | Mid                                                                                                                                                                                                                     | High                                                                                     | Cost notes                                                                                                                                  |
| ------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Night lighting model**        | Ambient very low and blue; emissive surfaces only; lamp pools as ground decals (exist) | Night HDRI for ambient (Poly Haven `modern_buildings_night`, `cobblestone_street_night`, `warm_restaurant_night`); emissives with **bloom**; tone mapping that rolls off highlights (AgX or ACES, chosen by screenshot) | Plus 2 to 4 real point lights nearest the camera (the venue's own light on the pavement) | Real lights are the expensive part: three.js forward lighting pays per light per pixel. Everything else is emissive plus decals plus bloom. |
| **Wet reflections**             | Darken and slightly lighten the road under lamps                                       | Roughness lowered by the puddle mask × `wetness`; **instanced vertical streak quads** under every emissive near the camera (signs, windows, lamps, headlights), stretched towards the camera                            | Planar reflection on the hero venue's street segment only                                | Streaks: one call. Planar reflection: a second render of the visible scene, high tier only.                                                 |
| **Awnings and bulb strings**    | Emissive strip on the awning edge                                                      | Awning mesh with an emissive underside gradient; bulbs as **instanced emissive points** (one call for all the bulbs on the street)                                                                                      | Same                                                                                     | Thousands of bulbs cost one draw call as instanced points.                                                                                  |
| **Neon blade signs**            | Emissive texture on a box                                                              | Emissive letters (an SDF text or a drawn sign texture from the brand bible) with bloom, a soft glow decal on the wall behind                                                                                            | Plus a subtle flicker on one tube in ten                                                 | Signs come from Lane 11's brand bible: one atlas per district.                                                                              |
| **Lit windows above**           | Per-instance lit-window mask (exists)                                                  | Same, with occupancy by time (thinning after midnight), warm and cool mixes                                                                                                                                             | Plus interior mapping on lit windows                                                     | Already in our renderer; keep it.                                                                                                           |
| **Haze**                        | Exponential fog, dark blue                                                             | Height fog, and bloom radius doing the halos                                                                                                                                                                            | Same                                                                                     | Halos come from bloom, not from a volumetric pass. Volumetrics are out of scope on phones.                                                  |
| **Interiors seen from outside** | Lit texture behind glass                                                               | **Real interior** for the venue itself (Lane 7's kit), seen through the glass; interior mapping for neighbours                                                                                                          | Same                                                                                     | The venue's own interior is enterable anyway; reuse it rather than fake it.                                                                 |

## 3. CC0 sources

| What                                 | Source and ID                                                                                                                                  | Licence |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Night lighting HDRIs                 | Poly Haven `modern_buildings_night`, `cobblestone_street_night`, `rooftop_night`, `hansaplatz`, `neuer_zollhof`, `night_bridge`, `street_lamp` | CC0     |
| Indoor night HDRIs (venue interiors) | Poly Haven `warm_restaurant_night`, `warm_bar`                                                                                                 | CC0     |
| Visible night sky                    | ambientCG `NightSkyHDRI001`, `NightSkyHDRI003`, `NightSkyHDRI007`, `NightSkyHDRI008`; Poly Haven `*_puresky` night skies                       | CC0     |
| Dark asphalt for reflections         | ambientCG `Asphalt033`; Poly Haven `asphalt_02`                                                                                                | CC0     |
| Puddle masks                         | ambientCG `Ground050`                                                                                                                          | CC0     |
| Dark stone and brick                 | Poly Haven `dark_brick_wall`, `granite_wall`                                                                                                   | CC0     |
| Fabric for awnings                   | ambientCG `Fabric0*` (123)                                                                                                                     | CC0     |
| Props                                | Poly Haven `CoffeeCart_01` (27,659 triangles: decimate), `CashRegister_01`, `street_lamp_02`                                                   | CC0     |

## 4. Who uses it

- **Lane 11:** every venue's night identity (sign, awning, window, terrace), drawn from
  the brand bible; opening hours (R-04) decide what is lit.
- **Lane 2:** the night lighting model, wetness, streaks, haze, string-lit trees.
- **Lane 7:** venue interiors seen through the glass.
- **Lane 10:** the large buildings that venues sit in, with their dark upper mass and
  lit windows.
- **Lane 12:** headlights, tail lights and their reflections.
- **Lane 3:** people dressed for a night out, groups at tables, queues at clubs.

## 5. Never do

- **Night as the day scene with a dark blue overlay.** Night is a different lighting
  model.
- **A dry road at night.** Without reflections, the night has no depth.
- **Every venue the same colour**, or neon on every building. One accent per venue,
  and controlled.
- **Big bloom on everything.** Only emissives bloom; a white wall must not glow.
- **A venue in a one-storey box.** Venues sit in the ground floor of real buildings.
- **Empty terraces at peak hours.**
- **Real brand names or marks on signs**, ever.
