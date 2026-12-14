# Mall interior

**Where it applies:** the plaza complex's mall podium (Lane 11's Phase 1 plan). It
includes the atrium, shop floors, the food court, the cinema foyer, and the car park
link below.

**What the directive asks for** (second directive, §5): main entrances, atriums,
several floors, escalators, lifts, balconies over the atrium, a food court, fashion,
electronics, a supermarket, beauty, sportswear, a cinema, games, toilets, seating,
information desks, wayfinding, staff and customers, and service areas.

## 1. What to match

**Our images:** none of the founder's images shows a mall interior. The plaza frames
(`ref-plaza-*.jpg`) show its outside.

**Pages found today**

- Indexes:
  - <https://www.archdaily.com/category/shopping-centers>
  - <https://www.archdaily.com/tag/shopping-mall>
  - <https://www.archdaily.com/category/retail-interiors>
  - <https://www.archdaily.com/category/interior-design>
  - <https://www.e-architect.com/retail-buildings>
- An atrium under a curved roof: Jewel Changi (ArchDaily's coverage of curved
  airport roofs, which also applies to malls):
  <https://www.archdaily.com/1020495/shaping-space-with-curves-explore-the-architectural-fluidity-in-4-modern-airport-projects>
- Searches to open:
  - designboom: `https://www.designboom.com/?s=shopping%20mall`
  - CGarchitect: `https://www.cgarchitect.com/search?q=mall`
  - ArtStation: `https://www.artstation.com/search?query=shopping%20mall%20interior%20environment`

## 2. Construction principles

1. **The atrium is the hero.**
   - A void of 2 to 4 storeys, 15 to 25 m wide, under a skylight.
   - Galleries round it, 4 to 6 m deep, with frameless glass balustrades about 1.1 m
     high.
   - **Escalator pairs** cross the void, at 30 degrees with steps 1 m wide.
   - A glass lift on one side.
   - The player should see three floors of activity from any gallery.
2. **Floors at mall dimensions.** 5 to 6 m floor to floor. Shop bays 8 to 12 m wide.
   A bulkhead sign band at about 3.5 to 4 m. Corridors 6 to 10 m wide.
3. **Floors reflect.** Large-format porcelain or terrazzo, polished. A mall without
   floor reflections reads as a warehouse.
   - Mid tier: one **reflection probe** (a cube map captured once per atrium) on a
     low-roughness floor.
   - High tier: planar reflection on the atrium floor only.
4. **Light is baked.** The shell never moves, so its light, AO and skylight bounce are
   **baked in Blender into a lightmap** (R-41).
   - Shopfront glow and the sign band are emissive with bloom.
   - Real lights are reserved for the player's surroundings on the high tier.
5. **Shops are real rooms, not posters.**
   - Each bay opens into an interior from Lane 7's kit, at the type's dimensions.
   - At distance, interior mapping or a lit card.
   - The two or three bays nearest the player are true geometry.
6. **The food court** is a ring of counters (each a brand from the bible) round a
   seating field of 100 to 300 seats, with trays, queue rails and menu screens. It
   uses Lane 1's people-in-a-place system (R-22): people queue, carry trays, sit and
   clear tables.
7. **Wayfinding.** Hanging signs at decision points, a floor directory at each
   escalator, colour per floor, and toilets and lifts signposted. The same names
   appear on Lane 15's map.
8. **The service world.** A corridor behind the shops, a loading bay, cleaners and
   security (Lane 17). These are what make it feel operational.

**Costs**

- Baked lightmaps cost texture memory: at most one 2K lightmap per atrium on mid, 1K
  on low.
- Escalator steps are one instanced mesh with a scrolling offset.
- Crowds are the main cost, as on the street.

## 3. CC0 assets

| What                   | Source and ID                                                                                                                                                   | Licence | Notes                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------- |
| Polished floors        | ambientCG `Terrazzo001`–`019L`, `Tiles138`–`144`, `Marble012`, `Marble016`; Poly Haven `terrazzo_tiles`, `large_grey_tiles`, `long_white_tiles`, `marble_tiles` | CC0     |                                                    |
| Shop fittings, shelves | Kenney Mini Shop (30), Furniture Kit (140); Poly Haven `wooden_display_shelves_01` (3,174), `Shelf_01` (182), `worn_metal_rack`                                 | CC0     |                                                    |
| Food court             | Kenney Food Kit (200); Quaternius Ultimate Food, Junk Food packs                                                                                                | CC0     |                                                    |
| Seating, planters      | Poly Haven `modular_street_seating`, `planter_box_01`–`03`, `potted_plant_04` (6,097)                                                                           | CC0     | Decimate                                           |
| Ceiling, cladding      | ambientCG `SheetMetal001`–`004`; Poly Haven `metal_plate`                                                                                                       | CC0     |                                                    |
| Indoor lighting HDRIs  | Poly Haven `newman_lobby`, `phone_shop`, `decor_shop`                                                                                                           | CC0     | Lighting only; bake reflections from our own scene |
| Toilets, fixtures      | Quaternius Ultimate Home Interior                                                                                                                               | CC0     |                                                    |

## 4. Who uses it

- **Lane 11:** shops, brands, food court counters and stock.
- **Lane 7:** shop interiors, the cinema foyer and fittings.
- **Lane 10:** the shell, atrium, skylight and car park link.
- **Lane 1:** queues and seating (R-22).
- **Lane 17:** shoppers, staff, cleaners and security.
- **Lane 16:** the atrium's echo and music.
- **Lane 15:** the directory, which is the same data as the map.

## 5. Never do

- A mall as one floor of doors along a corridor.
- Shopfronts as flat posters with nothing behind the glass.
- Matte floors under a skylight.
- An empty food court, or one where people sit without trays or food.
- Escalators that do not move, or that lead nowhere.
- Real store brands, real mall names, or real cinema chains.
