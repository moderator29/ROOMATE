# High-rise commercial and the skyline

**Where it applies:**

- Tower Quay;
- the business core;
- every skyline seen from any street (BUILD-FLOW ruling 2);
- hotels and mixed-use towers.

**Related study:** `docs/research/city-scale.md` (skyline band, fog, impostors).

## 1. What to match

**Our images**

- `docs/refs/benchmark/2026-12-14-next-gen/ref-rainy-downtown-taxi-sportscar.jpg`:
  - glass towers whose curtain walls show the **mullion grid and the floor plates**;
  - lit interiors at random floors;
  - towers fading into rain haze by distance;
  - overhead wires, palms and planting at the kerb;
  - a ground floor of lit shopfronts.
  - The car brands in it are real and are never reproduced.
- `docs/refs/benchmark/2026-12-14-quality-bar/ref-skyline-boulevard.jpg` (city
  scale) and `ref-downtown-crossing.jpg` (street level).

**Pages found today**

- Indexes:
  - <https://www.archdaily.com/category/skyscrapers>
  - <https://www.archdaily.com/tag/skyscraper>
  - <https://www.archdaily.com/tag/high-rise>
  - <https://www.archdaily.com/category/office-buildings>
  - <https://www.archdaily.com/category/mixed-use-architecture>
  - <https://www.archdaily.com/category/hotels>
  - <https://www.e-architect.com/skyscrapers>
- Searches to open:
  - designboom: `https://www.designboom.com/?s=tower`
  - CGarchitect: `https://www.cgarchitect.com/search?q=tower`
  - ArtStation: `https://www.artstation.com/search?query=modular%20skyscraper%20game%20environment`

## 2. Construction principles

1. **Podium, shaft, crown.**
   - The **podium** is 2 to 5 storeys, built to the street edge, with shops and a
     lobby, and often a terrace on its roof.
   - The **shaft** is set back from the podium.
   - The **crown** is a plant screen, a sloped top, a sky garden or a mast.

   The directive asks for "distinctive architectural silhouettes". The crown is
   where most of that silhouette comes from.

2. **Facade systems, at real dimensions.**
   - **Unitised curtain wall:** mullions every 1.5 m, a spandrel band at each floor
     (3.5 to 4.0 m floor-to-floor for offices), the glass slightly tinted.
   - **Punched stone:** windows 1.5 x 2.2 m in a 3 m bay.
   - **Fins:** vertical fins every 0.75 to 1.5 m.
   - **Diagrid:** for one landmark only.

   Each is a facade module in Lane 10's kit, tiled by the grammar.

3. **Glass is not a blue wall.**
   - Reflection from the environment map, low roughness, with **per-panel variation**
     (a hash on the panel coordinate nudges roughness, tint and reflection angle), so
     the reflection breaks up like real glass.
   - Behind the glass, **interior mapping** (high tier) or a lit-room atlas (mid). A
     **lit-window mask** sets occupancy by sim time.
4. **The ground floor carries the street.**
   - A double-height lobby (6 to 9 m) with a revolving door and a canopy.
   - Retail bays 6 to 9 m wide, using the shopfront slot (R-31).
   - A service and loading door on the side street.
5. **Roofs are busy.** Plant rooms, cooling towers, a maintenance cradle, aircraft
   warning lights (red, blinking at night) and helipads on a few towers only.
6. **Distance tiers.**
   - Near: full modules.
   - Mid: a merged mesh per tower, with baked facade textures.
   - Far: impostor cards in the skyline ring (R-30).
   - Aerial perspective (height fog and a desaturated tint by distance) is what makes
     depth read.
7. **Variety across a skyline.** A palette of 6 to 8 tower recipes. No two
   neighbours share both shape and facade. One landmark per district gets a bespoke
   model: a hero asset, per the second directive's §14.

**Costs**

- A near tower with modules batched by material is about 4 to 6 draw calls.
- The far skyline ring is one draw call (instanced impostors).
- Interior mapping is a fragment-shader cost on the facade pixels only. It is high
  tier only.

## 3. CC0 assets

| What                          | Source and ID                                                                                                                     | Licence | Notes                                                                                                                                                          |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Modular downtown buildings    | Quaternius Downtown City MegaKit (315 pieces, May 2026)                                                                           | CC0     | Free version only. The paid Source tier waits for the founder (`DECISIONS.md`). Its style is brick downtown; use its trims and street pieces, not its identity |
| Modular building pieces       | Kenney Modular Buildings (100), City Kit Commercial (50)                                                                          | CC0     | Blockout and trims                                                                                                                                             |
| Concrete and stone facades    | Poly Haven `concrete_tile_facade`, `precast_concrete_wall`, `concrete_panels`, `rectangular_facade_tiles`, `ribbed_concrete_wall` | CC0     |                                                                                                                                                                |
| Metal panels, fins            | ambientCG `SheetMetal001`–`004`, `Metal032`–`064`; Poly Haven `metal_plate`, `box_profile_metal_sheet`                            | CC0     |                                                                                                                                                                |
| Lobby floors                  | ambientCG `Marble012`, `Travertine009`, `Terrazzo001`–`019L`; Poly Haven `marble_tiles`, `large_grey_tiles`                       | CC0     |                                                                                                                                                                |
| Roof plant                    | Kenney City Kit Industrial (40)                                                                                                   | CC0     | Tanks, vents, units                                                                                                                                            |
| Office interiors behind glass | Poly Haven `metal_office_desk`, `modern_arm_chair_01`; Kenney Furniture Kit                                                       | CC0     | Rendered into the interior-mapping atlas, not placed                                                                                                           |
| Lighting                      | Poly Haven `wide_street_01`, `_02`, `urban_street_04`; at night `modern_buildings_night`; skies `DaySkyHDRI0xx` (ambientCG)       | CC0     |                                                                                                                                                                |

## 4. Who uses it

- **Lane 10:** recipes, modules and the landmark.
- **Lane 2:** placement, the skyline ring, fog and glass reflections.
- **Lane 11:** podium shops and the hotel brand.
- **Lane 7:** lobbies and interior-mapping atlases.
- **Lane 13:** rooftop lounges.
- **Lane 17:** office workers at rush hour.

## 5. Never do

- A skyline of identical boxes, or towers with no crown.
- Glass as a flat blue or mirror wall with no mullions and no floors.
- Every window lit, or none. Lit windows follow occupancy and time.
- A tower meeting the pavement with a blank wall. The ground floor is always active.
- A real tower's silhouette, or a real brand on a crown sign.
