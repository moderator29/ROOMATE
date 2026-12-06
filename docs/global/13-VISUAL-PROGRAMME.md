# 13 — The visual programme

**Design only. Gate 1 completes and is approved first.**

---

## 1. What I read, and what I am matching

I opened every image in `docs/refs/global/` with the reference set in
`docs/refs/` and `docs/refs/brand/` beside them.

**What the global references give us.** `01-floating-country-islands` is a
chunky low-poly diorama of landmark islands on a blue sea with soft cloud —
toy scale, flat colour, strong silhouettes, exactly our material language.
`02-world-map-city-pins` is a cartoon globe map with character-topped city
pins, a level badge per city, a lives/energy strip and a side list — the
clearest statement of what our world map screen should _do_.
`03-destination-select-list` is a scrolling list of destinations with a flag,
a completion bar, a rate and a VISIT button over a flat map.
`04-world-map-location-cards` is a city photo with building cards pinned over
it. `05-lowpoly-globe-menu` and `06-lowpoly-landmark-city` are landmark
mash-up cities. `07-toy-city-street` is the best of them: a toy street at
three-quarter view with chunky vehicles, animal characters at our scale, flat
saturated colour and soft shadows. `08-neon-globe` is a glowing political
globe. `09`, `10` and `11` are phone screenshots of the founder's own written
brief, including the 100-destination catalogue and the country-pack table.

**What I am matching, in two lines.** The _world_ takes `07`'s toy street —
chunky low-poly, flat colour, soft even light, three-quarter camera, animal
characters at raccoon scale — extended from our green apartment references
into exteriors. The _interface_ stays exactly `docs/refs/brand/10` and `11`:
night-deep surfaces, gold brand, ink outlines, hard bevels, Baloo 2 and
Nunito, Lucide icons, no emoji, no purple-gradient web look.

**What I am explicitly not taking.** The landmark mash-up in `01`, `05` and
`06` — a city with the Eiffel Tower next to a pagoda next to a Tokyo Tower is
a tourist-postcard image of the world and it is precisely the stereotype the
founder's own research rule forbids. The flags in `01` and `03` go too, for
the reason in `02 §4` and `04 §1`. The neon globe in `08` fights the warm
night-and-gold palette and would look like a different product.

That is a disagreement with three of the eleven references and it should be
put to the founder plainly rather than quietly designed around. The
alternative on offer is better: a country reads as itself through its
_ordinary_ street — a Lagos market shed, a London terrace, a Tokyo back street
with overhead cables — not through its monument.

---

## 2. The identity that must survive a hundred countries

Four things do not vary, ever:

1. **The raccoons.** One cast, one mesh set, one proportion. A country
   changes what they wear and nothing else (`03 §5.6`).
2. **The interface chrome.** Night deep `#171233` to night lift `#2e2459`,
   gold `#f5b427`, ink `#120e26`, cream `#fff6e4`. Category colours violet,
   jade, coral. The same panels, buttons, bevels and type in Lagos and in
   Sapporo.
3. **The material language.** Flat colour, no texture maps, chunky forms,
   soft contact shadows, a visible floor-edge line.
4. **The camera.** Fixed three-quarter, near walls cut low, smooth follow,
   never clipping.

What _does_ vary: the world palette, the prop kit, the light, the sound, the
signage style, the crowd's clothing. A country is a palette and a kit inside
an unchanging frame. That is both the art direction and the engineering
strategy, and it is why one team can make a hundred of them.

---

## 3. The fifteen surfaces

| #   | Surface                        | Direction                                                                                                                                                                                                                                                                             | Reference it takes from                     |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| 1   | **World map**                  | A low-poly globe in the night-deep palette, slowly turning, with gold pins. Not `08`'s neon political globe and not a flag map. Pins are a small 3D object that reads as the place — a terrace roof, a market shed — with a gold ring and a status dot. Tap to zoom to a country card | `02` for behaviour, our own for look        |
| 2   | **Country card**               | A night-lift panel: the country's name, its emblem colour pair, a city list, a one-line researched fact with its source button (`02 §2`), and a status chip (Listed / Preview / Open)                                                                                                 | `03` for structure, brand `10` for look     |
| 3   | **City select**                | A vertical list of chunky menu rows, 84–96 px, the city's palette as the row's category colour, its climate and price feel as two small chips                                                                                                                                         | brand `10` menu rows, `03` for the list     |
| 4   | **Travel search**              | A results list with carrier, time, duration, cabin chips and price. The single most data-dense screen in the game: it must stay in the chunky-card language and not become a web table                                                                                                | brand `11` cards                            |
| 5   | **Booking and payment**        | One gold confirm, a clear total, a reversible step. Count the coins up, do not snap                                                                                                                                                                                                   | brand `10`                                  |
| 6   | **Packing**                    | A bag with a weight bar, items as chunky 3D thumbnails on a shelf, drag to pack. Tactile, not a list                                                                                                                                                                                  | our own                                     |
| 7   | **Airport terminal (3D)**      | High ceilings, pale floor with a visible joint, a band of signage at head height in the pack's motif, a crowd of ambient raccoons, strong directional floor markings. Reads as _transitional and neutral_ on purpose, so the arrival hall can land                                    | `11-travel-journey-airport`                 |
| 8   | **Cabin (3D)**                 | Four cabins, strongly distinguished by seat form, colour and spacing. The economy cabin's long perspective of seat-backs is one of the best compositions available to us                                                                                                              | `11`                                        |
| 9   | **Document venue (3D)**        | A counter, a numbered display, benches, a photo booth, a notice board carrying the `08 §0` notice in-fiction. Warm, slightly worn, slightly too bright                                                                                                                                | our own                                     |
| 10  | **The document object**        | A chunky gold-and-ink card with the raccoon's photo, a paw stamp, a stay length, and the game's wordmark. **Must never photograph as a real document** (`08 §4`)                                                                                                                      | our own; deliberately unlike any real thing |
| 11  | **Immigration desk (3D)**      | A single desk, one officer raccoon, a short queue, a hard pool of light. A two-minute scene that should feel like a held breath                                                                                                                                                       | our own                                     |
| 12  | **City street (3D)**           | The toy street. Three-quarter, chunky vehicles, raccoons at our scale, flat saturated colour, soft shadow, a dense skyline band behind. **This is the surface that makes or breaks the expansion**                                                                                    | `07`, strongly                              |
| 13  | **Country interior (3D)**      | The green-apartment language extended: cutaway box, visible floor thickness, skirting and cornice, dressed walls, ten small props per surface — in that country's materials                                                                                                           | `docs/refs/04`, brand `20`–`24`             |
| 14  | **Festival / event (3D + UI)** | A street scene re-dressed: bunting, stalls, lighting, a crowd. One template, a hundred dressings                                                                                                                                                                                      | `07` plus the pack                          |
| 15  | **Leaderboards and seasons**   | Coral category, chunky rows, friend tab first, a trophy object rather than an icon. Country scope shown as an emblem colour pair, never a flag                                                                                                                                        | brand `10`, `11`                            |

---

## 4. Per-country art, in practice

What an artist actually delivers for one open city:

| Deliverable      | Scope                                                               | Reuse                                                      |
| ---------------- | ------------------------------------------------------------------- | ---------------------------------------------------------- |
| Palette          | 8 colours: ground, facade, roof, trim, accent, foliage, sky, shadow | New per city                                               |
| Building kit     | 4–6 modular facades with 3 variants each                            | New per country, reused across its cities                  |
| Street furniture | 10–14 props                                                         | New per country                                            |
| Vehicles         | 2–4                                                                 | Often shared regionally                                    |
| Interior kit     | 1 dwelling layout, 20–30 props                                      | Mostly reused from the global prop registry with a re-skin |
| Food             | 11 dish meshes                                                      | New per country, small                                     |
| Clothing         | 8–12 garments on the shared raccoon rig                             | New per country                                            |
| Signage motif    | 1 plate style, 1 type treatment                                     | New per country                                            |
| Lighting curve   | daylight colour and angle over 24 h                                 | New per climate band, so shared                            |
| Ambience         | 3–4 loops                                                           | New per country                                            |

**Estimated 3 to 5 weeks of one artist per open country**, falling to 2 to 3
once the kits mature and a region's second country can borrow. Ten open
countries is therefore roughly 30 to 45 artist-weeks. That number belongs in
the gate plan and in the risk register.

---

## 5. The arrival moment

One surface deserves its own section because it carries the whole expansion.

The player has spent ten minutes in deliberately neutral spaces: a terminal, a
cabin, a corridor. Then a door, and in one beat:

- the destination's **light** — colour temperature, angle, intensity;
- its **palette**, across every surface at once;
- its **sound** — the ambience loop, at full level, cutting the cabin's hum;
- its **signage** in the pack's motif;
- its **crowd**, wearing that pack's everyday clothing, drawn from four
  entries so it is not a uniform.

Nothing else should be competing for attention: the HUD fades to the clock
pill only for three seconds, there is no toast, no quest card, no tutorial.
One beat of nothing but the place.

If the budget has to be cut somewhere in `07`, cut the terminal retail. Do not
cut this.

---

## 6. Performance, because the art direction has to survive a phone

The budgets from `01 §4.12`, restated as art constraints:

- ≤ 150k triangles on screen in a street scene, ≤ 40 draw calls.
- One material per kit, flat colour, vertex colour where possible, no texture
  maps on architecture. The existing world palette approach already does this.
- Instanced crowds and props; the ambient raccoons are one instanced mesh with
  per-instance colour.
- KTX2 for the few textures that exist; meshopt on every mesh, as the
  raccoons already use.
- Three LOD bands for buildings, which at this art style is a decimate rather
  than a remodel.
- Pixel ratio capped at 2 and lowered when the frame rate drops, as CLAUDE.md
  already requires.

A chunky flat-colour toy city is not just the right look for ROOMATE. It is
also the only look in this price range that runs at 30 fps on a 2021
mid-range Android with forty other raccoons in shot. The art direction and
the performance budget are the same decision.
