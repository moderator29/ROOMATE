# The quality bar (14 December 2026, founder's order)

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

His words: "this is the fucking level the founder want and force every agent building to move at this level of fronted quality for the entire game and flow … but still keeping our identity". The verbatim message is in `docs/refs/chat-prompts/2026-12-14-quality-bar.md`. The reference frames are in `docs/refs/benchmark/2026-12-14-quality-bar/`. Every lane reads this file before its next job and checks every screenshot against those frames, not against our old screens.

## What the reference does that we do not

1. **Real materials.** Asphalt with grain and wet patches, concrete paving slabs, brick, glass, metal, painted kerbs. Nothing is a flat colour.
2. **Real light.** The sun has a direction, soft shadows sit under every object, the shade is bluish and the sunlit areas warm, and there is ambient occlusion in corners. Fog and haze give depth.
3. **Density with order.** The roads have markings (lane lines, stop lines, zebra crossings, yellow hatching, painted arrows, the word STOP). Junctions have traffic lights, bollards, lamp posts, signal poles, planters, trees, street stalls, awnings, benches and bins. Every shopfront has a sign, a window and an awning.
4. **No void, ever.** Every view ends in buildings, an overpass, trees or a skyline. Nothing floats in grey.
5. **A low third-person camera behind the character**, looking down the street, so the city fills the frame.
6. **People with purpose,** spread along pavements and crossings, never clumped.
7. **Cars that look like cars:** glossy paint, real wheels, lights, reflections.

## What stays ours

The raccoons, as approved in `docs/refs/characters/`. The humour. The global and neutral setting, with invented names on signs and never real brands. The interface identity (purple surfaces, gold for the one action that matters, cream for text), now used with restraint. The reference's city is dark sci-fi; ours is warm and everyday. We copy its quality, never its look, names or assets.

## How we get there in a phone browser (WebGL 2, three.js)

An honest note: the reference is a desktop console engine. A phone browser cannot match it frame for frame. We can get much closer than today with these techniques, scaled by device tier (low, mid, high), and the high tier on desktop and recent phones should read as the same class of image.

- **Lighting:** one directional sun with cascaded or fitted soft shadows (PCF soft), an HDRI environment (CC0, Poly Haven) for image-based lighting and reflections, a hemisphere fill, ACES or AgX tone mapping, correct sRGB, and exponential height fog for depth.
- **Post-processing by tier:** ambient occlusion (N8AO or SSAO), subtle bloom on lamps, signs and tail lights, a colour grade, and FXAA or SMAA. Off on the low tier.
- **PBR materials** from CC0 libraries (ambientCG, Poly Haven): asphalt, paving, brick, plaster, wood, tile, metal and glass, with roughness and normal maps, compressed to KTX2 and streamed after first load. Trim sheets and decals for road markings, kerb paint, puddles, drains and wear.
- **Kits, not boxes:** modular building kits with window frames, sills, cornices, awnings and roof edges; instanced street furniture; LOD for distance; a skyline backdrop of low-poly towers in haze.
- **Contact shadows** under every character and prop, so nothing floats.
- **New libraries** (for example `postprocessing` or `n8ao`) get a dated line in DECISIONS.md, pinned versions, and a bundle-size check.

## The founder's bug list from this message (each owned and tested)

| What he saw                                                    | Owner                                     | Fix                                                                                                                                                                                             |
| -------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A room floating in grey void, "like another planet"            | Lane 7 (interiors), Lane 2 (exteriors)    | Every interior has walls, ceiling, windows with a real outside view, and a building around it. Every map edge ends in buildings or landscape. A test fails if the camera sees the clear colour. |
| No windows, no roofs                                           | Lane 7, Lane 2                            | Windows with frames and glass in every room. Roofs on every building. Ceilings indoors, faded only for an overhead camera.                                                                      |
| Walks through walls, out of the house without the door         | Lane 6 (bug), Lane 3 (movement)           | Solid colliders on every wall. Doors are the only way through. Tests walk into every wall.                                                                                                      |
| Walks through the wardrobe "like a spirit"                     | Lane 6, Lane 7                            | Every furniture piece has a collider footprint. Tests.                                                                                                                                          |
| Sleep makes the character kneel, not lie down                  | Lane 3                                    | A real lie-down pose on the bed: approach, sit, lie, sleep, get up. Checked by screenshot.                                                                                                      |
| Slippers offered while wearing shoes; the swap is not physical | Lane 3 (animation), Lane 6 (option logic) | Offer "change into slippers" only when wearing shoes and owning slippers. Bend, take the shoes off, put the slippers on, stand. The model and inventory update.                                 |
| Characters jam-packed in one place                             | Lane 3 (crowd)                            | Spread with spacing and purpose, density caps per place.                                                                                                                                        |
| Yellow and blue everywhere                                     | Lane 5                                    | The needs bars and accents are toned down. Colour is kept for meaning, and the whole UI is quieter.                                                                                             |
| Played upright, the full HUD showed instead of the rotate card | Lane 6 (check), Lane 5                    | Confirm the rotate card shows on the deployed build when held upright. The deployed site may be an older build.                                                                                 |
| Huge HUD covering the scene                                    | Lane 5                                    | Compact HUD, as already queued.                                                                                                                                                                 |

## How each lane proves it

Before calling anything done: a screenshot at 844x390 from the low third-person camera, placed side by side with a reference frame in the hand-back. If it does not look like the same class of game, it is not done.

## Added 17:15: the third recording and the wardrobe

- `1ce1749c-*.jpg` adds the same city at street level and from a driver's seat, and a night city with wet neon streets and cars. His words: "the city views looking at building everything areas houses etc… that's the quality bar in looks, not looking like mainly sims game anymore but… it's all still there". Every life-sim system stays. The look leaves the toy-box room view behind for a real city seen at eye level.
- `docs/refs/founder-bugs/2026-12-14/inside-wardrobe.png`: the character stands inside the wardrobe, dithered through it. It is a collision bug (Lane 6, Lane 7), not a camera fade. The dialogue list also sits over the scene and the characters (Lane 5).

## Added 17:25: colour that follows the place

His words: "This yellow and white branding… make them not feel like this anymore but real world, but still keeping the color flow… different color around the entire experience depending on how it's and the flow."

- No more cream cards with gold circles on every screen. The interface should feel like the real objects and signs of each place: glass, metal, paper, lit signage.
- **Context themes.** The brand stays as the base (deep purple surface, gold for the one action that matters), but each place and activity tints the interface with its own palette:
  - Hospital: clean teal and white.
  - Airport: cool slate and signal yellow.
  - Night out: neon magenta and cyan on near-black.
  - Market: warm terracotta and canvas.
  - Forest: moss and bark.
  - Beach: sand and sea.
  - Snow region: ice blue.
  - The phone: its own OS look.
  - Home: warm neutrals.
    The theme moves smoothly as the player moves.
- **Choices look like the place.** At a shop counter they read like a till screen; in the hospital, like a clinic display. Text stays readable, and touch targets stay 44 px.
- Gold is kept for the single primary action and anything earned. It is not a background colour.

## Added 19:00: skyscrapers, plazas, the ground, and the master directive

The verbatim prompt is `docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md`. Every lane reads all of it. The new frames are `ref-*.jpg`:

| Frame                    | What to take from it                                                                                                                                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ref-residential-street` | Modern two-storey houses in cream render over dark brick, flat roofs with dark fascia, glass balcony rails, clipped hedges, a curved road with a granite kerb, a pale driveway, people walking. This is the standard for Larkhill and the homes.         |
| `ref-night-corner-cafe`  | A corner building with warm lit awnings, a vertical neon sign, wet asphalt reflecting the light, zebra crossings, traffic lights, trees with string lights, many lit windows above. This is the standard for the night look and The Long Night's street. |
| `ref-skyline-boulevard`  | A wide tree-lined boulevard, glass towers, a footbridge with stairs, a park beside the road, traffic, sun haze. This is the standard for Tower Quay and the Ring Road.                                                                                   |
| `ref-downtown-crossing`  | Stone towers with detailed façades, lit windows, a stop sign, zebra crossings, wet road, a crowd crossing. This is the standard for downtown density and crowds.                                                                                         |
| `ref-plaza-*`            | Paved plazas with large stone slabs, bollards, planters, lamp posts, signage pillars, overhead walkways, shopfronts. **The ground is the focus**: slabs, joints, kerbs, drains and stains.                                                               |

**He named the ground especially.** The ground must look built: asphalt with grain, patching and wet patches, paving slabs with joints and edge stones, kerbs with height, drains, manholes, tactile paving at crossings, road paint that is worn at the edges.

### The interface colour, ruled again (supersedes the 17:25 entry where they differ)

The master directive asks for a black, charcoal and white base, with the world supplying the variety. His own chat asked for colour that changes with the place. Both hold:

- **The base interface is neutral**: near-black and charcoal surfaces, white and off-white text and surfaces, restrained greys, few borders, strong type. Core buttons are dark or neutral.
- **Place colour is the accent layer, not the surface.** District markers, category chips, place headers, the selected destination and event badges carry the place's colour (hospital teal, night neon, market terracotta and so on). The theme layer from the 17:25 entry still exists, but it tints accents only.
- **Yellow is no longer the brand accent.** Gold appears only for things earned. ROOMATE purple stays in the logo and the loading identity only.

### What does not change

- The engine stays three.js on WebGL 2. No engine change.
- The life sim stays whole.
- Raccoons as approved.
- Invented names and brands; no real logos (no real restaurant chain, no car maker).
- Existing place names stay: Market Row, Lampside, The Green, Saltmere, Market Hall, Number 14, Fairlight Square, The Long Night, The Mend, The Short Lease.
