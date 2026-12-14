# Nightlife and clubs

**Where it applies:**

- the nightlife quarter: the neon boulevard and the club street (Lane 13, BUILD-FLOW);
- clubs, rooftop lounges, a live music venue, bars, late-night food;
- the events system.

**Related study:** `docs/research/nightlife.md` (night lighting model, wet streets,
bloom, light-spill decals).

## 1. What to match

**Our images**

- `docs/refs/benchmark/2026-12-14-next-gen/ref-nightclub-district-signage.jpg`:
  - **layered signage on a big podium**: a marquee arch outlined in bulbs;
  - neon tube lettering;
  - vertical blade signs;
  - a large LED billboard;
  - lightbox posters at street level;
  - searchlight beams into the sky;
  - a red carpet with stanchions;
  - glass ground floors glowing from inside.

  The **density of signs per facade** is the point. Every name and poster in it
  belongs to someone else, and none is reproduced.

- `docs/refs/benchmark/2026-12-14-next-gen/ref-nightlife-boulevard-neon-facades.jpg`:
  - a boulevard of art-deco blocks with **coloured cove lighting** along each floor
    line (teal, cyan, ice blue);
  - window reveals lit white;
  - palms wrapped in warm lights;
  - a club frontage with a lit marquee and dancing silhouettes;
  - restaurant terraces under awnings;
  - parked cars, a green verge, bollard lights.
- `docs/refs/benchmark/2026-12-14-quality-bar/ref-night-corner-cafe.jpg`.

**Pages found today**

- e-architect nightclub interiors index (checked today):
  <https://www.e-architect.com/nightclub-interiors>, and bars:
  <https://www.e-architect.com/bar-designs>
- Dezeen's nightclub interiors lookbook, which the founder named (from search):
  <https://www.dezeen.com/2024/07/07/nightclub-interiors-design-lookbooks/>
- Dezeen's DJ booth lookbook (from search):
  <https://www.dezeen.com/2025/09/21/dj-booth-interiors-dance-music/>
- Dezeen nightclubs tag (from search): <https://www.dezeen.com/tag/nightclubs>
- ArchDaily, checked today:
  - "Disco Balls and Design: The Architectural Performance of Night Clubs":
    <https://www.archdaily.com/973008>
  - <https://www.archdaily.com/category/nightclub>
  - <https://www.archdaily.com/category/bar>
- Searches to open:
  - designboom: `https://www.designboom.com/?s=nightclub`
  - ArtStation: `https://www.artstation.com/search?query=neon%20street%20night%20environment`

## 2. Construction principles

1. **Each venue has one identity.** Per venue, Lane 13 defines with Lane 11's brand
   pipeline (R-33):
   - one sign form (marquee bulbs, neon script, an LED wall, or a single lightbox);
   - one accent colour;
   - one door treatment (canopy, carpet, rope line).

   The quarter is varied **because** each venue is consistent.

2. **Light the architecture, not only the signs.**
   - **Cove lighting** along floor lines and parapets: an emissive strip mesh
     following each slab edge.
   - **Uplit reveals:** window reveals lit white.
   - **Palms and trees** wrapped in instanced emissive points.
   - **Searchlight beams:** additive, depth-faded cones, two or three per quarter.
3. **The queue is part of the facade.** Rope line, door staff (Lane 17), a guest list
   at the door, the queue on the pavement, taxis dropping off (Lane 12). The entry
   rules (age, dress, price, guest list) come from Lane 13's events data.
4. **Inside a club**, the directive's list:
   - reception and cloakroom;
   - a dance floor (8 x 8 m upwards) under an LED ceiling or truss with moving heads;
   - a DJ booth raised 0.5 to 0.8 m;
   - a bar with a backlit bottle wall;
   - booths, private areas, restrooms and a staff area.

   Light shows are **data-driven sequences** (colour, strobe and beam angle per beat)
   played from the venue's track. Haze is a screen-space fog with a beam mask, not
   volumetrics.

5. **The street at 23:00 is busy.** Groups arriving, smokers by the door, a
   late-night food window with a queue, taxis idling with their lights on, and wet
   asphalt reflecting it all.
6. **Rooftop lounges.** A glass balustrade, low seating, heaters, a bar under a
   pergola, string lights, and the skyline as the backdrop (R-30).

**Costs**

- The signs are one emissive atlas per quarter (R-33), so a quarter's signs are a
  handful of draw calls.
- Bulbs and string lights are instanced points.
- Moving heads in a club are additive cones, 8 to 16 per room.
- Real point lights stay within the nightlife study's cap of four near the camera.
- Strobes respect the reduced-flashing comfort setting (R-17).

## 3. CC0 assets

| What                 | Source and ID                                                                                                                                                         | Licence | Notes                                                 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------- |
| Signs and neon       | **Ours.** Drawn from the brand bible as vectors, rendered to an emissive atlas (R-33)                                                                                 | Ours    | No CC0 sign set is suitable; signs are brand identity |
| Club acoustic walls  | ambientCG `AcousticFoam001`–`003`                                                                                                                                     | CC0     |                                                       |
| Bar surfaces         | ambientCG `Marble0xx`, `Onyx010`, `Onyx011`, `Onyx013`, `Onyx015` (backlit onyx bars), `Leather0xx`                                                                   | CC0     |                                                       |
| Lounge furniture     | Poly Haven `mid_century_lounge_chair`, `sofa_02`, `bar_chair_round_01`; Kenney Furniture Kit                                                                          | CC0     |                                                       |
| Stage and truss      | Kenney City Kit Industrial (pipes, frames) as a base                                                                                                                  | CC0     | Rebuild trusses as instanced segments                 |
| Night lighting HDRIs | Poly Haven `modern_buildings_night`, `vignaioli_night`, `golden_bay`, `night_bridge`, `street_lamp`; interiors `warm_bar`, `music_hall_01`, `_02`, `neon_photostudio` | CC0     | Lighting only                                         |
| Palms                | Built by Lane 2 (trunk spline plus frond cards). No game-weight CC0 palm found                                                                                        | Ours    |                                                       |

## 4. Who uses it

- **Lane 13:** venues, entry rules, events and light shows.
- **Lane 11:** brand marks and sign forms.
- **Lane 2:** cove lighting, wetness, beams and the quarter's layout.
- **Lane 10:** the buildings.
- **Lane 7:** club and bar interiors.
- **Lane 16:** music (original or properly licensed) and the street mix.
- **Lane 17:** crowds, door staff and smokers.
- **Lane 12:** taxis and valet.
- **Lane 15:** events on the map.
- **Lane 5:** the ticket and event screens.

## 5. Never do

- Neon on every surface in every colour. One accent per venue.
- A club that is a door. Every club opens into a working interior.
- Lighting shows that ignore the music, or strobes with no comfort setting.
- Empty streets at peak hours, or the same crowd at 19:00 and 02:00.
- Real venue names, artists, drinks brands or posters.
- Night made by darkening the day scene.
