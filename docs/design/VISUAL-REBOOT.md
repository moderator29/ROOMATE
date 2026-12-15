# The visual reboot: why it still looks like a dollhouse sim, and what changes (15 December 2026)

The founder, word for word (`docs/refs/chat-prompts/2026-12-15-visual-reboot.md`): "still giving sims vibes … follow the refs I give you 90% to that and beyond … pull from many 3d library or any sources or any areas games GitHub … I'm not impressed".

This document is binding for every agent. It sits on top of `docs/HIGH-GEN-UPGRADE.md`, which still applies. The founder's chat outranks GRAPHICS.md and the identity boards wherever they disagree with this file.

## 1. Why it reads as a dollhouse sim: the honest diagnosis

Looking at every recent shot beside his references, eight things make the game read as a dollhouse sim rather than a modern city:

| #   | Cause                                                                                                                   | Where it shows                         | His references do instead                                                                           |
| --- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1   | **The camera.** A high, steep three-quarter view looking down into a cut-away room is the signature of a dollhouse sim. | Every interior and street shot         | Eye-level and over-the-shoulder views for play, cinematic drone views for places                    |
| 2   | **Flat colour.** Surfaces are a single colour with no texture, grain, wear or reflection.                               | Floors, walls, roads, counters, towers | Every surface carries a real material: stone veining, wood grain, asphalt, glass reflecting the sky |
| 3   | **Toy palette.** Saturated orange, green and purple; pure-white walls.                                                  | Flat 3B, the airport, the HUD          | Warm neutrals, oak, concrete, black steel, cream; colour comes from light and signage               |
| 4   | **Ambient, shadowless light.** Everything is lit the same from everywhere.                                              | All scenes                             | A sun and sky, contact shadows, light pools under lamps, a warm-against-cool contrast               |
| 5   | **Cut walls and floating stubs.**                                                                                       | Interiors                              | Whole rooms seen through a doorway, a window or a camera that fades the wall nearest it             |
| 6   | **Sparse sets.** Few props, big empty floors.                                                                           | Streets, airport, mall                 | Dense: signage, planters, bollards, wires, crowds, traffic                                          |
| 7   | **Code-built props.** Boxes standing in for furniture, counters, cafés and vehicles.                                    | Everywhere                             | Real modelled objects                                                                               |
| 8   | **A cartoon HUD.** Chunky purple panels and big rounded type over the scene.                                            | The HUD and menus                      | Thin, translucent, minimal overlays that let the world be the star                                  |

Fixing any one alone will not change the verdict. All eight change together.

## 2. The reboot, as rules

### 2.1 Camera (owner: SYSTEMS, with WORLD for interiors)

- **Outdoors:** a third-person chase camera behind and slightly above the raccoon (about 1.6 to 2.4 m up, 3.5 to 5 m back), a 50 to 60° vertical field of view, a smooth spring arm with collision, and the horizon visible. The player can drag to orbit and pinch to zoom between an over-the-shoulder close view and a raised view. The old high isometric view stays only as the map and planning view.
- **Indoors:** no more roofless dollhouse. A lower camera (about 30 to 40° down) inside the room. The walls nearest the camera fade to a soft dither or a thin outline, never cut to stubs. Ceilings, downlights and pendants are visible.
- **Cinematics:** arrival shots, catch cam and the welcome flow use drone-style establishing shots with depth of field.

### 2.2 Light and atmosphere (owner: SYSTEMS, the render foundation)

- The scene is lit by its HDRI through PMREM; the sun has soft shadows; N8AO is tuned for contact shadows.
- **Physical sky and aerial perspective.** Proposed library: `@takram/three-atmosphere` (MIT, precomputed atmospheric scattering) for sky, sun and aerial perspective matched to the hour, plus `@takram/three-clouds` (MIT) for volumetric clouds on desktop and tablet, with a 2D cloud layer on phones. Each new dependency gets its dated line in DECISIONS before it lands.
- **Screen-space reflections** on wet roads, polished floors and glass: proposed `realism-effects` (MIT; SSR, temporal reprojection). Phones get a cheaper planar or cubemap reflection.
- An AgX tone map plus a per-district, per-hour LUT. Gentle bloom only on emissive signs and lamps. A faint vignette and film grain on desktop.

### 2.3 Materials and assets (owner: every agent in its own area)

- Every surface uses a CC0 PBR set (ambientCG, Poly Haven). Where a material needs extra detail on top of the standard shader (wetness, dirt, decals), use `three-custom-shader-material` (MIT, proposed).
- **Sources, in order:**
  1. Poly Haven (models, textures, HDRIs; CC0)
  2. ambientCG (textures and some models; CC0)
  3. Quaternius and Kenney (CC0), only where the style fits
  4. The Khronos glTF sample models and the three.js example assets (check each file's licence)
  5. Smithsonian Open Access 3D (CC0 items only)
  6. Sketchfab CC0 and CC-BY, once the founder adds an API token
  7. Meshy from our own prompts
  8. Fab and Megascans, downloaded by the founder himself

  Every file goes through the gallery register with its licence checked.

- No asset ripped from a game, and no logo. Learning a technique from an open-source project on GitHub is encouraged. Copying another game's art is not.

### 2.4 Palette (owner: every agent; checked by the coordinator)

- The world is warm neutrals, oak, concrete, stone, black steel and glass. Saturated colour appears only in signage, lit screens, cars, clothes and planting.
- Pure white surfaces, saturated orange floors and purple panels in the world are banned.

### 2.5 Density (owner: every place agent)

- A frame is full when every third of the screen holds something worth looking at. Each place agent keeps a "set dressing" list per scene and ticks it off in TODO.

### 2.6 HUD and interface v2 (owner: SCREENS)

- **Thin, translucent and minimal.**
  - Small objective tags with a thin accent line.
  - A compact clock and money chip.
  - Glass panels with a strong blur.
  - Thin, crisp type (an SF- or Inter-like weight for body text, the brand face for titles only).
  - Gold kept for the one important action.
- Controls stay on the edges at 44 px or more. The deep purple becomes a near-black ink with a purple tint, so it supports the world rather than competing with it.
- **Identity:** the identity boards' logo, gold and cream stay. The chunky cartoon panels go.

### 2.7 Characters (owner: SYSTEMS through Meshy; the T-poses are preserved)

- The approved raccoon models stay. What changes is how they are lit and how they move: soft fur shading with a sheen, rim light, many more animations (idle variants, sitting properly, eating, phone, waving, cleaning, dancing, carrying), and blended locomotion.

## 3. How the coordinator checks every frame

A shot passes only if it clears all of these:

1. **The squint test:** beside its reference at thumbnail size, can you tell which is the game?
2. **No flat-colour surface** larger than a hand.
3. **The camera** is not looking down into a roofless box.
4. **Contact shadows** under every object and person.
5. **At least 3 depth layers:** foreground, subject, background.
6. **The palette rule** holds.
7. **The density rule** holds.
8. **The HUD** covers less than 12% of the frame on a phone.

## 4. Recommendations beyond the references

Also logged in `docs/IDEAS.md`.

1. **Photo mode:** a free camera, depth of field, filters and a share card. The founder can make his own references from the game. _Medium._
2. **Weather that changes the city:** rain makes the roads wet and reflective, puddles form, umbrellas open, neon smears. _Medium_, on the render foundation.
3. **A live city layer:** buses on timetables, trams, aircraft overhead, delivery bikes, street performers, pigeons. _Large_, shared by the place agents.
4. **Hour-by-hour lighting signatures:** blue hour, golden hour and a neon night, each with its own LUT and sound bed. _Small_ once the foundation exists.
5. **A drone fly-in on every arrival:** each trip to a district opens with a three-second cinematic establishing shot (the founder's drone references), then settles into the chase camera. _Small._
6. **Interior "lived-in" kits:** mess, laundry, dishes and post that build up from the sim's real state, so the flat tells the story of the roommates. _Medium_, WORLD with SYSTEMS.
7. **A road and traffic kit:** a junction generator with proper markings, signals, crossings, kerbs and drains, so every district's roads look engineered. _Medium_, CITY.
