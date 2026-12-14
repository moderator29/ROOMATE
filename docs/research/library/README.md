# The reference library: one file per district type

Lane 9, 14 December 2026, late night. The founder asked for this in
`docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`: "Claude
should conduct its own wider research and build a reference library for every district
type, not just use these eight images". The eight images he sent are in
`docs/refs/benchmark/2026-12-14-next-gen/`. His links are studied in
[../founder-links.md](../founder-links.md).

| District type                       | File                                                             | Main lanes |
| ----------------------------------- | ---------------------------------------------------------------- | ---------- |
| Modern residential and villa estate | [modern-residential.md](modern-residential.md)                   | 10, 2, 7   |
| High-rise commercial and skyline    | [high-rise-commercial.md](high-rise-commercial.md)               | 10, 2      |
| Pedestrian retail street and plaza  | [pedestrian-retail-street.md](pedestrian-retail-street.md)       | 11, 2, 17  |
| Mall interior                       | [mall-interior.md](mall-interior.md)                             | 11, 7, 10  |
| Restaurants and fast food           | [restaurants-fast-food.md](restaurants-fast-food.md)             | 11, 7, 1   |
| Nightlife and clubs                 | [nightlife-clubs.md](nightlife-clubs.md)                         | 13, 11, 16 |
| Airport and terminal                | [airport-terminal.md](airport-terminal.md)                       | 1, 14, 10  |
| Rail station and elevated metro     | [rail-station-elevated-metro.md](rail-station-elevated-metro.md) | 14, 10, 2  |
| Waterfront and beach                | [waterfront-beach.md](waterfront-beach.md)                       | 2, 18, 14  |
| Parks and sports                    | [parks-sports.md](parks-sports.md)                               | 18, 2      |
| Roads and junctions                 | [roads-junctions.md](roads-junctions.md)                         | 2, 12      |
| Car parks and garages               | [car-parks-garages.md](car-parks-garages.md)                     | 10, 12     |

Each file has five parts:

1. **What to match**, with the founder's images and the pages we found.
2. **Construction principles**, with real dimensions.
3. **CC0 assets**, with IDs and checked licences.
4. **Which lane uses it.**
5. **A never-do list.**

They sit on top of the six category studies in `docs/research/`. Those studies hold
the device tiers, the shared techniques (wetness, decals, bloom, impostors, interior
mapping) and the costs. The library does not repeat them.

## How the sources were checked

- **Licences** were read on each source's own pages on 14 December 2026:
  - Poly Haven: everything is CC0.
  - ambientCG: everything is CC0.
  - Kenney: each pack page reads "CC0 License". Checked today for City Kit Roads,
    Commercial, Suburban and Industrial; Car Kit; Train Kit; Watercraft Kit; Furniture
    Kit; Nature Kit; Food Kit; Mini Shop; Modular Buildings; Road Block Kit.
  - Quaternius: each pack page reads "License CC0". Checked today for the packs
    listed in each file.
- **Asset IDs** were checked against Poly Haven's and ambientCG's own APIs today. The
  Poly Haven triangle counts are from its API. Re-check on the exact download page,
  and log each file in `ASSETS.csv`.
- **Architecture links:**
  - ArchDaily and e-architect pages were checked to resolve today.
  - Dezeen, ArtStation and CG Channel refuse automated fetches. Their links come from
    search results and are marked "(from search)".
  - ArtStation search links take the form
    `https://www.artstation.com/search?query=<terms>`. They are search entry points
    for a person to open; we did not run them.
- **Reference images never become assets.** A photo or a render is studied for its
  principles. Nothing in it is traced, copied or imported. Real brands seen in
  reference images (fashion houses, car makers) are never reproduced.

## Shared rules every file assumes

- **Scale** comes from Lane 3's `content/world/scale.ts`. Storeys are 3.0 m for homes,
  3.5 m for offices and 4.5 m for shop ground floors (BUILD-FLOW ruling 2).
- **Assets** go through the intake pipeline (R-28): simplify, LODs, meshopt and KTX2,
  a budget per kind, and an `ASSETS.csv` row.
- **A district is built from a hero block plus kit recipes** (R-42). One block is
  modelled to the highest standard. The rest come from the kit's grammar (R-36).
- **Everything is shot by day and by night**, with the scene's costs reported (the
  BUILD-FLOW gate).
- **Never:** a real brand, a real place or landmark, a country-specific sign or flag,
  a reference image used as a texture, or an asset whose licence was not read on its
  own page.
