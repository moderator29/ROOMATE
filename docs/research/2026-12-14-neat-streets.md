# Neat streets: a reference board

Lane 9, 14 December 2026, late night. This board is study only. Learn the technique;
never copy the art, the signs or the layouts.

**The founder's ruling**, word for word
(`docs/refs/chat-prompts/2026-12-14-neat-uncrowded-streets.md`):

> Also don't make it crowded in street no much characters and stuffs.... you get bro make
> it organized neat street!!!

He also said the opposite risk out loud
(`2026-12-14-frontend-transformation-camera-world-map.md`): "A busy shopping street should
feel like a busy shopping street. A residential neighbourhood should feel inhabited."

**The test:** neat means ordered and sparse, never empty. Every frame below has fewer
people than our market bursts. None of them is dead.

Folder short names are as in `QUALITY-BOARD.md`:

- `bar` = `2026-12-14-quality-bar`
- `high` = `2026-12-14-high-gen`
- `next` = `2026-12-14-next-gen`
- `veh` = `2026-12-14-vehicles-residential`
- `video` = the frames in `bar` named after the recordings

**Duplicate:** `bar/ref-residential-street.jpg` and `high/ref-modern-duplex-street.jpg`
are the same file (same checksum). Cite either one; this board cites the `high` copy,
which CLAUDE.md §5 names.

---

## 1. What makes these streets read as neat

1. **One rhythm per side.**
   - Trees, lamps, bollards and benches repeat at a fixed spacing, usually 8 to 12 m.
   - The eye reads the order before it reads the objects.
   - Disorder comes from objects placed one by one.
2. **Clear zones.**
   - Each strip of the street section has one job: carriageway, kerb, furniture strip,
     walking strip, frontage strip.
   - Furniture lives only in the furniture strip.
   - The walking strip is always clear.
3. **Few people, spread out, doing one thing each.**
   - Two to six people in a residential frame. Eight to twenty in a shopping frame, and
     there in groups of one to three with gaps between.
   - Nobody stands in the road. Nobody overlaps the player.
4. **Parked cars in their places.** Cars sit in driveways, bays or along the kerb. Most
   move slowly or not at all.
5. **Clean ground with crisp edges.**
   - Kerbs, joints, verges and hedges are trimmed straight.
   - The detail is in the edges, not in props.
6. **A quiet background.**
   - The skyline and far facades are simple and evenly lit.
   - The hero frontage carries the detail.
   - Signs are few, and in one family per street.
7. **Light does the busy work.**
   - At dusk and night, lit windows, shopfronts and lamp pools make a street feel alive
     with almost no people in it.

---

## 2. The board

| Image                                        | Street type              | Look at                                                                                                                         | People in frame           |
| -------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `high/ref-modern-duplex-street.jpg`          | Residential              | A curved road with a stone kerb; hedges trimmed to one height; houses set back behind lawns; one parked car; walkers in pairs   | 4, in two pairs           |
| `veh/ref-curved-villas-street-dusk.jpg`      | Residential, dusk        | Planted island in the foreground; the garden strip lit low; two cars; people only on terraces and at a gate                     | 3                         |
| `high/ref-neighbourhood-evening.jpg`         | Mixed main road, evening | A median of low clipped shrubs; three cars moving; lit ground-floor shops; no pedestrians, yet clearly lived in                 | 0                         |
| `next/ref-pedestrian-retail-street-dusk.jpg` | Pedestrian retail        | Long paving bands toward a vanishing point; one central planter island; umbrellas and lanterns in one family; crowd in clusters | About 30, in groups       |
| `bar/ref-plaza-bollards.jpg`                 | Plaza                    | Planters, a pipe bollard and a bench on one line; wide clear paving; signs on posts and totems, not on the ground               | 4                         |
| `bar/ref-night-corner-cafe.jpg`              | Corner, night            | The corner unit as the hero; lit trees; a railing to the terrace; a wet crossing; no crowd                                      | 0 visible                 |
| `video/f5bed3e1-06.jpg`                      | City junction            | Crossing paint, signal poles, tactile paving and bollards; an empty junction still reads as a city                              | 1 (the player)            |
| `video/1ce1749c-08.jpg`                      | City avenue              | Planters and bollards on the kerb line; skybridges; one player running a clear road                                             | 1 (the player)            |
| `veh/ref-stylised-city-street-car.jpg`       | Stylised shopping street | Proof that a stylised city can be dense in signs and still tidy: railings, a yellow box junction, a small group crossing        | About 10, on the crossing |

**Caution:** `next/ref-pedestrian-retail-street-dusk.jpg` shows a real fashion house's storefront. Study the street; never reproduce a real brand (CLAUDE.md §12).

**For contrast, as what not to copy:** `bar/ref-downtown-crossing.jpg` and
`high/ref-board-street-level.jpg` (the same scene). They are strong for architecture and
crossing paint. For people, they show a crowded commuter flow. They are the density
ceiling for a business district at rush hour, not a default.

---

## 3. Numbers to build to

These are proposals for Lanes 22 and 1 (people), 21 (roads) and 10 (city). Tuning lives
in `packages/content`. Each number is a cap per 50 m of street in view.

| Street section (ROADS.md §10) | People, day | People, night | Parked cars          | Moving cars | Furniture spacing               |
| ----------------------------- | ----------- | ------------- | -------------------- | ----------- | ------------------------------- |
| Estate road, villas           | 2 to 4      | 0 to 2        | 1 per driveway       | 0 to 1      | Lamps 25 m, trees 10 m          |
| Residential street            | 3 to 6      | 1 to 3        | Half the kerb length | 1 to 2      | Lamps 25 m, trees 8 m           |
| Mixed main road               | 6 to 10     | 3 to 6        | Bays only            | 3 to 5      | Trees 10 m, bins 30 m           |
| Pedestrian retail street      | 10 to 20    | 6 to 14       | None                 | None        | Planters 12 m, lanterns 8 m     |
| Station or plaza forecourt    | 8 to 16     | 4 to 8        | Taxi rank only       | 1 to 3      | Bollards 1.5 m on the kerb line |
| Nightlife lane                | 4 to 8      | 10 to 18      | None                 | 0 to 1      | Lit signs one per frontage      |

**Rules that go with the numbers:**

- **Groups:**
  - 60% of people alone, 30% in pairs, 10% in threes.
  - Never four or more standing together, except in a queue at a counter.
- **No twins:** no identical outfit twice in one frame. The test is the same idea as
  W-02's no-two-neighbours test.
- **A personal space ring:**
  - NPCs keep at least 1.5 m from the player unless they are talking to them.
  - At most two NPCs inside a 3 m ring at once.
- **The walking strip stays clear:** no idle NPC stands in it for more than 3 s.
- **Market and queues:** queues are lines at counters, not clouds around a stall. That
  matches the Lane 22 commit "queues that keep moving".

---

## 4. How it is tested

- **A crowd-count test in `packages/sim`:** for each section, at noon and at 21:00, the
  count in a 50 m window stays inside the caps.
- **Shots:** W-01's street frame for each section, by day and at dusk, set beside the row
  in §2 that matches it.
- **Today's failures to re-shoot against this board:**
  - `docs/screens/street/motion/` market bursts: about 20 people around the player, with
    repeated outfits.
  - `docs/screens/roads/`: no people and no cars at all. This is empty, not neat.

---

## 5. Owners

- **Lane 22 and Lane 1:** the caps, grouping and spacing rules, and the no-twins rule.
- **Lane 21:** the furniture strip and its spacing, per section.
- **Lane 10:** the quiet background and one sign family per street.
- **Lane 31:** W-22, the neat-street rule as one content table and one test (see
  `docs/IDEAS.md`).
