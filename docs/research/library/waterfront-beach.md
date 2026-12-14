# Waterfront and beach

**Where it applies:**

- the new waterfront with a ferry pier and beach activities (BUILD-FLOW: Lanes 14 and
  18);
- Saltmere's coast;
- the river edge in Riverside.

**What the directive asks for** (first directive §3): "Waterfront or coastal areas with
their own environmental design". From §11: beaches, swimming pools, water sports.

## 1. What to match

**Our images:** none of the founder's images is a beach. The nightlife boulevard
(`ref-nightlife-boulevard-neon-facades.jpg`) has the beach-boulevard character:
palms, art-deco blocks, a green verge. For the shoreline itself, the pages below are
the references.

**Pages found today**

- ArchDaily, checked today:
  - <https://www.archdaily.com/tag/waterfront>
  - <https://www.archdaily.com/tag/beach>
  - <https://www.archdaily.com/category/pier>
  - <https://www.archdaily.com/category/landscape-architecture>
  - <https://www.archdaily.com/category/public-space>
- Searches to open:
  - designboom: `https://www.designboom.com/?s=waterfront%20promenade`
  - CGarchitect: `https://www.cgarchitect.com/search?q=waterfront`
  - ArtStation: `https://www.artstation.com/search?query=beach%20boardwalk%20environment`

## 2. Construction principles

1. **A section from the road to the sea.**

   | Zone              | Width      | What is in it                                                                |
   | ----------------- | ---------- | ---------------------------------------------------------------------------- |
   | Boulevard         | —          | Traffic, parking, palms                                                      |
   | Promenade         | 8 to 15 m  | Paving, benches, kiosks, cycle lane, lamp posts                              |
   | Sea wall or steps | 1 to 3 m   | The level change, with railings                                              |
   | Dry sand          | 30 to 60 m | Umbrellas, loungers, a volleyball court, lifeguard towers every 100 to 200 m |
   | Wet sand          | 5 to 10 m  | Darker and reflective                                                        |
   | Surf and water    | —          |                                                                              |

   Every zone is a strip that Lane 2 lays along a shoreline spline.

2. **Water is a shader, not a texture.**
   - Two scrolling normal maps at different scales.
   - A fresnel reflection of the sky environment.
   - **Depth colour**: shallow water is turquoise, deep water is blue, read from the
     sea-bed height baked into a texture.
   - A **foam line** where depth nears zero, animated.
   - Wet-sand darkening driven by the same shoreline distance.

   Mid tier: all of it in one material. Low tier: a coloured, scrolling normal and
   fresnel only. No planar reflection on the sea; it is too large.

3. **The pier and the ferry.**
   - A timber or concrete deck 4 to 8 m wide, on piles every 3 to 4 m.
   - Lamp posts, rails, a ticket kiosk, and the ferry berth with a gangway.
   - The ferry timetable is Lane 14's, on the sim clock.
4. **Beach life is the identity.** Umbrellas in rows, towels, swimmers, a lifeguard,
   ice-cream and juice kiosks (Lane 11), beach volleyball (Lane 18), boats offshore,
   gulls. All of it changes by hour and by weather. It empties when it rains.
5. **The skyline from the water.** The waterfront is the best view of the city, so
   the skyline band (R-30) and Tower Quay must hold up from the pier.

**Costs**

- The sea is one large plane with a single material, tessellated more near the
  shore.
- Umbrellas and loungers are instanced.
- Boats are a few hero models plus far impostors.

## 3. CC0 assets

| What                 | Source and ID                                                                                                                      | Licence | Notes                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------ |
| Sand, dry and wet    | Poly Haven `coast_sand_01`–`05`, `damp_beach_sand`, `_02`, `damp_sand`, `aerial_beach_01`–`03`; ambientCG `Ground054`, `Ground080` | CC0     |                                                                                      |
| Promenade paving     | Poly Haven `seaworn_stone_tiles`, `concrete_pavers_02`, `hexagonal_concrete_paving`                                                | CC0     |                                                                                      |
| Boardwalk, pier deck | Poly Haven `wood_floor_deck`, `weathered_planks`; model `modular_wooden_pier` (84,780)                                             | CC0     | Rebuild the pier from the reference as kit pieces                                    |
| Sea wall, rocks      | Poly Haven `seaside_rock`, `low_tide_rocks`, `coast_land_rocks_01`                                                                 | CC0     |                                                                                      |
| Boats                | Kenney Watercraft Kit (45); Quaternius Ships (February 2018)                                                                       | CC0     |                                                                                      |
| Beach props          | Poly Haven `lifebuoy` (10,728), `ocean_buoy` (12,240), `life_jacket`                                                               | CC0     | Decimate                                                                             |
| Kiosks, furniture    | Kenney Mini Shop, Furniture Kit; Poly Haven `wooden_picnic_table`                                                                  | CC0     |                                                                                      |
| Lighting HDRIs       | Poly Haven `secluded_beach`, `fish_hoek_beach`, `beach_parking`, `small_harbour_sunset`, `simons_town_harbour`, `petit_port`       | CC0     | Lighting only. These show real coastlines, so never use them as a visible background |
| Palms                | Lane 2 builds them (trunk spline plus frond cards)                                                                                 | Ours    |                                                                                      |

## 4. Who uses it

- **Lane 2:** the shoreline strips, the water shader, the promenade and planting.
- **Lane 18:** beach activities, swimming and water sports.
- **Lane 14:** the ferry and the pier.
- **Lane 11:** kiosks and beach bars.
- **Lane 17:** beachgoers, lifeguards and vendors.
- **Lane 16:** surf, gulls and promenade music.
- **Lane 3:** swimming and lying-down animations, and the beach camera.

## 5. Never do

- A flat blue plane for the sea, with no shoreline foam and no depth colour.
- Sand that meets water with a hard line.
- An empty beach at noon in sun, or a full beach in a storm.
- A recognisable real coastline or landmark in the backdrop.
- Characters swimming on top of the water plane, or walking under it.
