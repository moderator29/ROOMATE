# Visual target

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

What the Stage 0 demo must look like. Taken from the founder's references:
the apartment from `docs/refs/03` to `06` with `04` as the main target, and the
interface from the concept boards `01` and `02`.

Measured by eye from the reference images on 5 December 2026. Every value here
is also a token in `apps/client/src/styles/tokens.css` or a field in
`packages/content`.

---

## Palette

| Role        | Hex       | Where it comes from                     | Used for                                      |
| ----------- | --------- | --------------------------------------- | --------------------------------------------- |
| Wall green  | `#7ba169` | The panelled lower wall in 04           | Lower two thirds of every wall                |
| Wall upper  | `#e8ead9` | The pale band above the panelling in 04 | Upper wall and ceiling                        |
| Floor wood  | `#c49a6e` | The plank floor in 04                   | Living room and kitchen floor                 |
| Floor pale  | `#ddc9a8` | The pale checked floor in 03            | Alternate plank, laid in a subtle two-tone    |
| Trim white  | `#f4f2e9` | Kitchen units and the table in 04       | Units, counter, table, chairs, fridge body    |
| Wood warm   | `#8a5a3b` | The sideboard and side table in 04      | Sideboard, table legs, shelves, picture frame |
| Fabric      | `#cf5a44` | The plant pot and warm accents in 04    | Sofa, rug, cushions                           |
| Plant green | `#4f9a4a` | The big leaves in 04                    | Plant foliage                                 |
| Accent      | `#f0a92b` | The brand yellow on the concept boards  | Interface highlights, interactable outline    |
| Shadow tint | `#46503f` | The soft floor shadows in 04            | Contact shadow colour, page background        |

Nothing is pure white or pure black. Shadows are tinted green-grey, never grey.

## Walls and floor

- **Walls.** Flat colour, no texture map. A vertical panel groove every 0.5 m on
  the lower part, as in 04: the groove is a 0.02 m darker inset, not a texture.
  The green stops at 1.6 m and the pale band runs to the ceiling.
- **Heights.** North and west exterior walls full height at 2.6 m. Every other
  wall is drawn 1.1 m so nothing hides the characters, with collision on the
  full footprint. This is what gives 05 its cut-away look.
- **Floor.** Planks 0.3 m wide running east to west, alternating between floor
  wood and floor pale with a very low contrast, so it reads as one warm floor
  rather than a checkerboard. No normal map, no gloss.
- **Skirting.** A 0.08 m trim-white band where wall meets floor.

## Camera

From `docs/BUILD_SPEC.md` "Apartment world spec", checked against 04 and 05.

- Perspective, 35 degree field of view.
- Looking north-west, 50 degrees down.
- 14 m from the target at mid zoom, 9 m at near zoom.
- Target clamped to the flat's bounds, smoothed over 150 ms.
- The raccoon stands about one sixth of the frame height at mid zoom: small in
  a big room, as in 04.

## Light

The budget allows one directional and one hemisphere light, blob shadows only.

- **Hemisphere.** Sky `#eef1e4`, ground `#8d8c76`, intensity 1.1. This is what
  makes the reference images read as soft even daylight.
- **Directional.** From the window, south-east, elevation 48 degrees, colour
  `#fff6e2`, intensity 1.6. Shadows soft and short.
- **Contact shadows.** One blob under each character and each large prop,
  tinted with the shadow colour, never pure black.
- **Emissive, not lights.** The lamp and the open fridge are emissive
  materials with a painted floor pool, not real lights.

## Props in the demo room

Kitchen and living area only. Chunky, simple, flat colour, low detail, matching
the silhouette weight of 04.

Kitchen: fridge (rounded retro body, the one hero prop), cooker, sink, counter
run, wall cupboard.
Living: sofa, TV on a stand, coffee table, rug, lamp, wall picture.
Shared: dining table and four chairs, two large leaf plants in terracotta pots,
one small plant on the sideboard, window with a simple pelmet.

Every prop is either a clean mesh built to the palette or a CC0 model recoloured
to it. Nothing carries a logo, and nothing is copied from the reference games.

## Type and interface

From concept boards 01 and 02.

- **Display face.** Baloo 2, heavy, rounded, slightly condensed. Used for the
  ROOMATE wordmark, screen titles and button labels.
- **Text face.** Nunito. Used for body copy, nameplates and chips.
- **Panels.** Cream `#fffdf6` cards with a 2 px near-black edge and a hard
  offset shadow, corners 14 to 22 px. The chunky cartoon panel look of 01.
- **Buttons.** Pill shaped, 2 px edge, brand yellow when primary, cream when
  secondary. Every one has hover, pressed and disabled states.
- **Icons.** Lucide only, plus the game's own art. No emoji anywhere.
- **Copy.** Short, warm, funny. Twelve words or fewer per line in game.
- **Minimums.** Text 14 px, touch targets 44 px, contrast 4.5 to 1.

## What would count as wrong

- Grey or blue-grey walls instead of green.
- Hard black shadows, or visible specular highlights on walls and floor.
- A camera low enough to see the ceiling, or high enough to read as top-down.
- Detailed or realistic props next to the chunky ones.
- A generic purple-gradient web look in the interface.
