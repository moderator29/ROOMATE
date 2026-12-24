# Ideas

The live recommendation queue, kept by Lane 9 (recommendations and research).

**Reset twice on 14 December 2026:**

- **First reset**, under the master directive. Everything proposed before it is kept,
  word for word, in `docs/ideas/ARCHIVE-2026-12-14.md`.
- **Second reset, late night**, under the founder's world-expansion and next-generation
  quality directives (`docs/refs/chat-prompts/2026-12-14-vehicle-collection-and-directives.md`).
  They ask the recommendation agent to clear its active queue of old-standard items,
  keep the history, and publish a fresh programme.
  - Items R-01 to R-48 and C-1 to C-7 are now in **Archive (superseded 14 December)**
    at the bottom of this file, word for word.
  - The table just below gives each one's status: implemented, adopted by a lane,
    routed as a bug, superseded, or carried into the new programme.

How this file works:

- **Only live ideas.** It holds nothing already built, nothing already owned as a task
  in `docs/LANES.md` or `docs/TODO.md`, and nothing that looks good in a screenshot but
  does not change what a player does.
- **Ranked.** The programme is in the order Lane 9 would build it. Each tier says what
  it proves.
- **Each item says:**
  - why it matters;
  - the system it touches;
  - the owning lane;
  - what it depends on;
  - roughly how big it is;
  - what the player gets;
  - how it is tested.
- **Small polish** inside a lane's own scope is done by that lane without asking. An
  item here that changes scope or what the founder sees waits for his yes, or the
  coordinator's under the delegation in `CLAUDE.md` §0.
- **Evidence.**
  - What we aim at: `docs/research/QUALITY-BOARD.md` (the video is the primary
    benchmark).
  - Where we fall short: `docs/research/2026-12-14-quality-gaps.md`.
  - The architecture study: `docs/research/2026-12-14-galleries.md`.
- **Naming.** Reference games are described, never named
  (`tools/guards/naming.test.ts`).

**Effort:** **S** is under a day for one lane, **M** two to four days, **L** a week or
more.

---

## Status of the earlier queue (R-01 to R-48, C-1 to C-7)

Checked against the code and docs at `claude/audit-2026-12-09` (2f30871), 14 December,
late night. "Adopted" means a lane owns the work in `docs/LANES.md` or
`docs/DECISIONS.md`, so it leaves this queue. "Carried" means the idea lives on,
rewritten at the new standard, as the W item named.

| Item | Title                                          | Status                     | Evidence or new home                                                                                                            |
| ---- | ---------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| R-01 | Render foundation                              | **Adopted**, not yet built | Approved 14 Dec 19:40 (DECISIONS). Lane 2. Gap 1 in the quality-gap review                                                      |
| R-02 | The ground as a built thing                    | **Adopted**                | "The ground is a hero asset", 14 Dec 19:00. Lane 21's road kit with Lane 2                                                      |
| R-03 | Nothing floats                                 | **Partly implemented**     | People and indoor props have contact shadows (`scene/props/Prop.tsx`). Cars and street furniture are part of Gap 1, Lane 2      |
| R-04 | One place registry for map and world           | **Implemented**            | 077d2bc, "One destination registry the map and the world both read" (Lane 15), merged into `claude/audit-2026-12-09` at b3f7850 |
| R-05 | One junction that works                        | **Superseded**             | Lane 21's road kit (`docs/design/ROADS.md`)                                                                                     |
| R-06 | Night with reflections, signs and glow         | **Superseded**             | Lane 2 (render, Gap 1) and Lane 13's signage                                                                                    |
| R-07 | Shopfronts you can see into                    | **Superseded**             | Lane 11, every venue built. The shopfront slot is R-31                                                                          |
| R-08 | Tower Quay from a kit                          | **Superseded**             | Lane 10's kit version 1 and Lane 11's plaza complex                                                                             |
| R-09 | A kit card for every district                  | **Implemented** as a spec  | `docs/design/DISTRICT-KITS.md`. Lane 2 still owes the typed `districtKit` table                                                 |
| R-10 | Six speeds from a CC0 animation library        | **Carried**                | W-08                                                                                                                            |
| R-11 | Rain that changes what people do               | **Superseded**             | Lane 2 weather (`docs/design/WEATHER.md`)                                                                                       |
| R-12 | Terraces you can sit at                        | **Carried**                | W-07                                                                                                                            |
| R-13 | A few hero cars                                | **Superseded**             | The vehicle collection programme (Lane 19, first milestone)                                                                     |
| R-14 | Street vendors as tiny shops                   | **Superseded**             | Lane 11, every venue built                                                                                                      |
| R-15 | Today in the city                              | **Archived**               | Old standard. Live events now come through W-20 and Lane 17                                                                     |
| R-16 | A contrast guard for the interface             | **Superseded**             | Lane 25's identity system                                                                                                       |
| R-17 | Comfort settings                               | **Archived**               | Inside Lane 5's scope as polish                                                                                                 |
| R-18 | Characters near the camera dissolve            | **Routed as a bug**        | Lane 3 (camera), Lane 6 test. Not confirmed fixed in the shots                                                                  |
| R-19 | One purse, said plainly                        | **Routed as a bug**        | Lane 6 check, Lane 5 labels                                                                                                     |
| R-20 | The Mend needs a building                      | **Superseded**             | Lane 10 owns civic exteriors. The front is still a canopy (Gap 2)                                                               |
| R-21 | One sim clock that survives a reload           | **Implemented**            | `state/flatSave.ts` (cloud-b-life merge d5ea829); W-09 keeps only its end-to-end test                                           |
| R-22 | One "people in a place" component              | **Adopted**                | Lane 1 builds it first (`docs/LANES.md`)                                                                                        |
| R-23 | Staff who lead you                             | **Archived**               | Inside Lane 1's scope                                                                                                           |
| R-24 | A receipt in Papers                            | **Archived**               | Inside Lane 4's scope. The Mend charges through the wallet; no Papers receipt yet                                               |
| R-25 | Queue numbers that move                        | **Archived**               | Optional polish, Lane 1                                                                                                         |
| R-26 | Camera spec per mode, retire the 28% floor     | **Adopted**                | Ruled (DECISIONS, R-26). Lane 3. Gap 3                                                                                          |
| R-27 | Budgets in the hand-back gate, 8 MB first load | **Adopted**                | Ruled. Lane 23                                                                                                                  |
| R-28 | One asset intake script                        | **Adopted**                | Ruled. Lane 23                                                                                                                  |
| R-29 | Trees and hedges from EZ-Tree                  | **Adopted**                | Ruled. Lane 28                                                                                                                  |
| R-30 | A skyline band beyond 260 m                    | **Adopted**                | Ruled. Lanes 10 and 2. Gap 3                                                                                                    |
| R-31 | A shopfront slot in the building kit           | **Adopted**                | Ruled. Lanes 10 and 11                                                                                                          |
| R-32 | Every outdoor hand-back by day and night       | **Adopted**                | Ruled. All lanes                                                                                                                |
| R-33 | One brand mark pipeline                        | **Adopted**                | Ruled. Lane 11                                                                                                                  |
| R-34 | Board crops                                    | **Implemented**            | `docs/refs/benchmark/2026-12-14-high-gen/`                                                                                      |
| R-35 | The city built in ordered stages               | **Carried**                | W-04                                                                                                                            |
| R-36 | A facade grammar per family                    | **Carried**                | W-02                                                                                                                            |
| R-37 | Crowds by distance                             | **Adopted**                | Lane 23 (LODs, streaming) with Lane 17                                                                                          |
| R-38 | Six pre-filtered skies                         | **Carried**                | W-05                                                                                                                            |
| R-39 | Interiors by building type and price band      | **Superseded**             | Lane 26, homes by price tier                                                                                                    |
| R-40 | Prefetch on "Go here"                          | **Adopted**                | Lane 23 owns district streaming                                                                                                 |
| R-41 | Baked light for the big interiors              | **Carried**                | W-19                                                                                                                            |
| R-42 | A hero block per district                      | **Carried**                | W-02                                                                                                                            |
| R-43 | A viaduct generator                            | **Superseded**             | Lane 21 (bridges, elevated road) with Lane 14                                                                                   |
| R-44 | Water and shoreline as one shader              | **Carried**                | W-11                                                                                                                            |
| R-45 | A nightlife sign and light kit                 | **Superseded**             | Lane 13, with Lane 11's mark pipeline (R-33)                                                                                    |
| R-46 | Junctions to real street dimensions            | **Superseded**             | Lane 21's road kit                                                                                                              |
| R-47 | Car parks as data                              | **Superseded**             | The vehicle programme: Lane 12 owns parking, ownership and storage                                                              |
| R-48 | Megascans                                      | **Waiting on the founder** | See "Waiting on the founder" below                                                                                              |
| C-1  | "Not been yet" filter, places-found count      | **Superseded**             | Lane 15's map                                                                                                                   |
| C-2  | Colourways                                     | **Archived**               | Old standard                                                                                                                    |
| C-3  | Saved outfits                                  | **Archived**               | Old standard                                                                                                                    |
| C-4  | Weather chooses the coat                       | **Archived**               | Old standard                                                                                                                    |
| C-5  | A passenger seat and a lift                    | **Superseded**             | The vehicle programme (Lanes 12 and 3)                                                                                          |
| C-6  | A want on every roommate, and gifts            | **Archived**               | Old standard. Social life comes back through W-17                                                                               |
| C-7  | An invented civic system                       | **Superseded**             | Lane 10, civic buildings                                                                                                        |

---

## The active programme (world-expansion standard, 14 December, late night)

Drawn from five sources:

- reading the repository: the place list in `packages/content/src/city/places.ts`, the
  building content, the lighting code, the clip set;
- the screenshot review in `docs/research/2026-12-14-quality-gaps.md`;
- the galleries study;
- the founder's directives;
- the lanes' incoming ideas.

The directive's own lists of districts and destinations are already owned by lanes.
These items are what connects them, proves them or fills what is missing.

**Tier A: prove the standard.** W-01 to W-06. The residential showcase cannot pass the
directive's §12 review without these.

**Tier B: make the places alive.** W-07 to W-12. A beautiful home nobody can use fails
the directive's "every interaction should have purpose".

**Tier C: connect and expand.** W-13 to W-21. They give reasons to travel and come back.

### W-01. One review harness: every place at five distances, by day and at dusk — Tier A

- **Why:** the directive's §12 asks every place to be judged from a distance, at
  street level and on approach. Today each lane shoots one or two frames its own way,
  and the newest shots of the districts are four days old.
- **What:**
  - **The shots:** one Playwright script takes any place id from the registry and
    shoots a fixed set at 844x390:
    - an aerial at 300 m;
    - a street view at 60 m;
    - the low follow camera at 10 m;
    - the entrance at 2 m;
    - one interior frame.

    Each is shot by day and at dusk. The 780x360 and 1440x900 sizes are added for the
    street frame.

  - **The contact sheet:** the script writes a sheet that puts each frame beside the
    board frame named for that category in `docs/research/QUALITY-BOARD.md`.
  - **The cost:** it saves the cost JSON (draw calls, triangles, texture memory) for
    each frame.

- **System:** test tooling. **Owner:** Lane 6, with Lane 23 for the cost read-out.
- **Depends on:** the registry (R-04, built).
- **Effort:** M.
- **Player benefit:** indirect but large. Every later item is judged the same way, so
  weak work is caught before the founder sees it.
- **How tested:**
  - The script runs on two existing places (the corner-shop street, the Mend).
  - It produces the sheet.
  - It fails if a frame shows the clear colour.

### W-02. Designed variation: lot recipes, one strong move, and a no-twins test — Tier A

- **Why:**
  - **The directive:** "no repetitive buildings, identical streets, cloned houses";
    "variation must be designed and curated".
  - **The galleries:** every memorable house has one strong move and two materials,
    and no two neighbours share a move.
  - **Today:** every block in the shots is the same box with the same roof.
- **What:**
  - **A lot recipe** in Lane 10's kit data with seven curated axes:
    - massing;
    - material pair;
    - roof;
    - the one move (floating roof, planted split, raised box, curved wall, glass
      lantern, courtyard tree);
    - boundary;
    - planting set;
    - light set.
  - **A district's allowed values** for each axis come from its kit card
    (`DISTRICT-KITS.md`).
  - **A hero lot per district:** one lot that breaks the district's rules on purpose
    (from R-42).
  - **No random variation.** Recipes are written by hand or picked from a curated list.
- **System:** building content and layout. **Owner:** Lane 10, with Lane 2 placing.
- **Depends on:** kit version 1.
- **Effort:** M.
- **Player benefit:** streets you can tell apart, and homes you remember.
- **How tested:** a vitest fails if two adjacent lots share more than four of the seven
  axes, or share a move. W-01's aerial shows it.

### W-03. Two seams for the showcase: the planter slot and the glass threshold — Tier A

- **Why:**
  - **Planting:** in all sixteen architecture images the planting is part of the
    building. In our kit it would be placed afterwards, by a different lane.
  - **The threshold:** every high-end interior reference opens a glass wall onto a
    terrace or garden. Flat 3B has no way out but the front door.
- **What:**
  - **The planter slot.** Lane 10's facade modules carry planter slots (balcony
    trough, slab-edge planter, roof bed, podium bed) that Lane 28 fills by climate
    band. It works like the shopfront slot (R-31): neither lane edits the other's
    files.
  - **The threshold module.** Lane 7's kit gains a sliding or French glass wall that
    is a door, with a terrace or balcony floor beyond it that continues the
    interior's level.
  - **Colliders** let the raccoon walk through only where the glass is open.
- **System:** building kit, interior kit, planting. **Owners:** Lanes 10, 28 and 7.
- **Depends on:** kit version 1 and Lane 28's library.
- **Effort:** M.
- **Player benefit:** homes that open to a garden or a view, and balconies used as
  rooms.
- **How tested:**
  - A walk test from the sofa through the open glass to the rail, and back.
  - A test that a closed pane blocks.
  - A shot showing every planter slot filled.

### W-04. The showcase as one walk: a street that climbs from bungalows to the penthouse — Tier A

- **Why:**
  - **The directive:** it asks for the five-home residential showcase first, and for
    "believable transitions" between places.
  - **The risk:** five homes built as five islands are five demos.
  - **The answer:** built along one street as a transect, they prove the variety and
    the transition at once (R-35's ordered stages, at the new standard).
- **What:** one route, about 400 to 600 m:
  1. the bungalow lane;
  2. the duplex estate's gate;
  3. the walled luxury compound;
  4. the boulevard;
  5. the tower podium;
  6. a lift to the penthouse.

  A density field (plot size, height, street section) rises along it. It ends at
  Tower Quay, so the showcase joins the city.

- **System:** city layout. **Owner:** Lane 2 (layout), with Lanes 10, 26, 28 and 21.
- **Depends on:** W-02, W-03 and Lane 21's sections.
- **Effort:** L.
- **Player benefit:** a walk that shows the whole range of homes and makes them want
  the next one up.
- **How tested:**
  - W-01 run at each of the five homes.
  - A recorded walk from end to end with no load screen.
  - The cost JSON every 100 m.

### W-05. Dusk as the hero hour: a long blue hour and light slots on every building — Tier A

- **Why:**
  - **The references:** half of the sixteen architecture images and much of the video
    are shot at dusk or night. Warm interiors behind glass, soffit downlights, step
    lights and a lit pool sell a home more than any texture.
  - **Today:** we have lit windows and lamp pools, and nothing else.
- **What:**
  - **The time-of-day rig** (R-38's six pre-filtered skies) holds a long blue hour:
    about 20 sim minutes between sunset and full night.
  - **Light slots.** Lane 10's kit modules carry light slots: soffit downlight, step
    light, wall washer, pool light, tree uplight. Each is an emissive point with a
    light card on low and mid tiers, and a real light only for the few nearest on
    high.
  - **Interior emissive at about 2700 K**, seen through the glass.
- **System:** lighting, building kit. **Owner:** Lane 2 (rig), Lane 10 (slots),
  Lane 28 (uplights).
- **Depends on:** R-01 (Gap 1).
- **Effort:** M.
- **Player benefit:** the city looks its best at the hour players are most likely to be
  online after work.
- **How tested:** W-01's dusk frames beside `arch/ref-modern-villa-evening` and
  `arch/ref-retail-street-towers-dusk`, and the light count per tier in the cost JSON.

### W-06. Pools and water as a construction kit — Tier A

- **Why:**
  - **The references:** eight of the sixteen architecture images have a pool. A pool
    drawn as a blue box is the fastest way to look cheap.
  - **The founder:** he asked for "big duplex swimming pull" by name.
- **What:**
  - **One pool kit:**
    - coping of 0.3 to 0.4 m;
    - steps and a ladder;
    - an infinity-edge option;
    - an underwater light;
    - a turquoise floor;
    - caustics as a scrolling texture on low and mid tiers.
  - **One water surface** shared with lakes and the shore (R-44), with a ripple when
    something enters.
  - **Towels and loungers** as placeables.
- **System:** world props, materials. **Owner:** Lane 27, shared with Lane 26 for
  private pools and Lane 2 for lakes.
- **Depends on:** R-01.
- **Effort:** M.
- **Player benefit:** a pool that looks like a pool, and a reason to throw a party.
- **How tested:** a shot of a pool at 2 m and at 60 m beside
  `arch/ref-lake-resort-pool`, and a test that every pool has coping and a way out.

### W-07. Interaction points from furniture kinds — Tier B

- **Why:**
  - **The directive:** "every interior should feel lived in"; "every interaction
    should have purpose".
  - **Today:** interactions are written per place. The new homes, terraces, resorts
    and mall will hold hundreds of seats.
- **What:**
  - **Points from kinds.** Every furniture and prop kind in content declares its
    interaction points: seat, lie, lean, cook, wash, watch, swim entry. Placing the
    piece places the points.
  - **Sharing.** Points are used by the player and by Lane 1's people-in-a-place
    system.
  - **Terraces:** the seat-steps of a rooftop are a row of seat points (R-12 at the
    new standard).
- **System:** content and sim. **Owner:** Lane 7 (kinds), with Lanes 1 and 3.
- **Depends on:** R-22 (Lane 1) and W-08 for the clips.
- **Effort:** M.
- **Player benefit:** anything that looks usable is usable, by you and by everyone
  else.
- **How tested:**
  - A vitest that every furniture kind with a seat has a seat point.
  - A walk test that sits at a random seat in each new home.

### W-08. The clips the new places need — Tier B, a dependency to flag

- **Why:** the character set has about ten clips (`docs/TODO.md`). The new places need
  poses it does not have:
  - swim;
  - lie on a lounger;
  - sit on a step;
  - lean on a rail;
  - climb stairs;
  - stand in a lift;
  - sit at a bar stool;
  - cook at an island.

  Without them, W-06, W-07 and every resort are blocked, and the directive asks for
  blockers to be reported plainly.

- **What:**
  - **The list:** in Lane 3's queue, ranked by the places that need each clip.
  - **The source, in order:**
    1. CC0 libraries first (R-10's research);
    2. Meshy within the founder's allowance;
    3. hand-keyed poses.
  - **The approved T-poses** are unchanged.
- **System:** animation. **Owner:** Lane 3.
- **Depends on:** nothing. Meshy credits come from the allowance he set.
- **Effort:** M to L.
- **Player benefit:** a raccoon that swims, lounges and leans, instead of standing in
  the pool.
- **How tested:** a clip test per pose and a screenshot of each pose at its place.

### W-09. One sim clock that survives a reload — Tier B

> **Implemented, found 14 December late night** (`docs/design/BACKEND-FRONTEND-PARITY.md` §6): `state/flatSave.ts` saves the clock, household and needs. What is left is the end-to-end test below (a booked hotel night survives a reload), once hotels exist.

- **Why:** carried from R-21, which is still unbuilt. Hotel nights (Lane 27),
  timetables (Lane 14), rent, shifts and the dusk hour (W-05) all need one clock that a
  reload does not reset. The Mend already had to rebase its stay around this gap.
- **What:**
  - **Saving:** the sim clock is saved with the game and restored on load.
  - **Offline time:** time away is applied by one rule (capped).
  - **One source:** every system reads the same clock.
- **System:** sim and save. **Owner:** Lane 6, with Lane 2 for the client.
- **Depends on:** nothing.
- **Effort:** M.
- **Player benefit:** a booked room is still booked, and the evening is still evening.
- **How tested:** a vitest that a save and reload keeps the minute, and an end-to-end
  test that books a hotel night, reloads and still holds it.

### W-10. Homes that look lived in by who lives there — Tier B

- **Why:**
  - **The directive:** "every home should have its own personality".
  - **The references:** they are full but tidy.
  - **Today:** set dressing is the same whoever lives there.
- **What:**
  - **A lived-in profile per character:**
    - mess level;
    - personal objects (the Boss's trophies, the Freeloader's takeaway boxes);
    - laundry;
    - a pet's bowl;
    - books and plants.
  - **Driven by the sim:** the profile places set dressing from Lane 26's lists, and
    changes as the sim changes (chores done, money in the jar).
- **System:** content, sim state. **Owner:** Lane 26, with Lane 7.
- **Depends on:** W-07.
- **Effort:** M.
- **Player benefit:** you know whose room it is before anyone speaks, and doing chores
  visibly changes it.
- **How tested:**
  - Two characters' homes, shot side by side.
  - A test that doing the dishes removes the dish pile.

### W-11. The roof as a park — Tier B

- **Why:** two references (`arch/ref-rooftop-pool-amphitheatre`,
  `veh/ref-tower-lobby-rooftop-pool`) make the roof the best place in the tower. A
  rooftop is also where the directive's "The Terrace" district and a home party
  belong.
- **What:**
  - **The roof kit**, for podium and tower roofs:
    - deck, seat-steps and garden on three levels;
    - a pool from W-06;
    - planters from W-03;
    - fire-pit circles;
    - a bar counter.
  - **Access:** reached by the tower's lift.
  - **Events:** a film night or a set from Lane 13 or Lane 18 uses the seat-steps.
- **System:** building kit, events. **Owner:** Lanes 10 and 27, with Lanes 13 and 18.
- **Depends on:** W-03, W-06 and W-07.
- **Effort:** M.
- **Player benefit:** a place to watch the city at dusk with friends.
- **How tested:** a lift ride to the roof, and W-01 at the roof.

### W-12. Estate life: the gate, the guard and the clubhouse — Tier B

- **Why:** the gated estate and the clubhouse are in the references and the directive
  (Kingswell, Crownwood, Stonebridge). An estate with an unmanned gate is a set, not a
  place.
- **What:**
  - **The gate:** a gatehouse with a guard on a routine, a barrier, visitor parking,
    and a visitor log. A friend visiting is let in, and a stranger is turned away
    politely.
  - **The clubhouse:** pool, gym and court slots booked from the phone, paid through
    the real wallet.
  - **Events:** residents' events on the estate board.
- **System:** places, sim, phone. **Owner:** Lane 27 (clubhouse), Lane 10 (gate), Lane 4
  (booking), Lane 1 (staff).
- **Depends on:** W-09 and R-22.
- **Effort:** M.
- **Player benefit:** living somewhere exclusive feels exclusive, and visiting a friend
  there is a small event.
- **How tested:** an end-to-end test of a visitor let in and a court booked and paid.

### W-13. Built, open, planned and locked, said plainly on the map — Tier C

- **Why:** the directive's §2: "clearly distinguish built, accessible, planned and
  locked destinations". As the world expands faster than it is built, a player must
  never travel to a promise.
- **What:**
  - **A status field** per destination in the registry (R-04).
  - **The map** draws each status differently. "Planned" can be seen but not
    travelled to.
  - **Unlocks:** a locked place says how to unlock it.
- **System:** registry, map. **Owner:** Lane 15.
- **Depends on:** R-04 (built).
- **Effort:** S.
- **Player benefit:** trust: every "Go" leads somewhere real.
- **How tested:** a vitest that no unbuilt place offers a journey.

### W-14. The day trip: countryside and forest reached by train — Tier C

- **Why:**
  - **The directive:** Priorities 3 and 4 ask for a countryside destination and a
    forest.
  - **The rail sim:** Lane 14's Tailway network now has a pure sim with timetables
    and fares (209df72, merged into `claude/audit-2026-12-09` at b3f7850).
  - **The fit:** the two should meet, so the first nature destination is reached by a
    journey, not a teleport.
- **What:**
  - **The route:** one line out of the city to a small station.
  - **The places:**
    - a farm shop;
    - a field path;
    - a woodland trail to a lake with benches, a picnic area and a visitor hut.
  - **The look:** Lane 28's pine and temperate bands.
  - **Activities:** walk, picnic, fish and photograph, then the train home before the
    last departure.
- **System:** destinations, rail, landscape. **Owner:** Lane 18 (recreation), with
  Lanes 14, 28 and 2.
- **Depends on:** W-09 (the last train must be real) and W-13.
- **Effort:** L.
- **Player benefit:** a reason to leave the city, and a journey that feels like going
  somewhere.
- **How tested:** an end-to-end test that buys a ticket, rides, walks the trail and
  rides home, and W-01 at the lake.

### W-15. The everyday places that are missing — Tier C

- **Why:** the seed world has thirteen places (`content/city/places.ts`). The
  directive's "missing everyday facilities" are the places a life sim's days are made
  of. None of these exist yet:
  - pharmacy;
  - launderette;
  - parcel lockers;
  - fuel and charging station;
  - barber;
  - vet;
  - car wash;
  - recycling point.
- **What:** each as a small complete place on the kit, with one action that touches a
  sim system:
  - **launderette:** clean clothes for the wardrobe;
  - **parcel lockers:** shop deliveries;
  - **charging station:** the vehicle programme;
  - **vet:** the pet;
  - **pharmacy:** the Mend's prescriptions.

  Names come from Lane 11's brand bible.

- **System:** places, sim. **Owner:** Lane 11, with Lanes 10 and 1.
- **Depends on:** kit version 1.
- **Effort:** M each, small ones first.
- **Player benefit:** errands that make a day feel like a day.
- **How tested:** for each place, a test that the action changes the system it touches.

### W-16. Home listings: the spec line and a dusk tour — Tier C

- **Why:**
  - **The founder:** he wants richer characters in richer homes, and moving to a
    better one.
  - **The galleries:** they present homes with three facts and an image.
  - **Today:** there is no screen to browse a home before moving.
- **What:**
  - **The listing card:** a picture rendered from the game, bedrooms, area and district
    (Lane 25's spec line), then the price and one action.
  - **The tour:** "Tour" plays a 20-second dolly through the home at dusk, using the
    same camera rig as the vehicle showroom.
- **System:** UI, camera. **Owner:** Lane 25, with Lanes 4 and 26.
- **Depends on:** W-04 (homes to list) and the showroom rig.
- **Effort:** M.
- **Player benefit:** a goal to save for, which they can see.
- **How tested:** listing cards at 844x390 and 780x360, and a tour recorded end to end.

### W-17. Open house: invite people round — Tier C

- **Why:** a beautiful home is a social object. The directive asks every place to have
  social reasons to visit.
- **What:**
  - **The invite:** a housewarming or viewing sent from the phone to friends and
    roommates.
  - **The guests:** they arrive (Lane 1's people-in-a-place), use the interaction
    points (W-07), and react to the home (a mark above the head, from the home's tier
    and tidiness).
  - **The host:** buys snacks through the real wallet.
- **System:** social, sim. **Owner:** Lane 4, with Lanes 26, 1 and 8.
- **Depends on:** W-07 and W-10.
- **Effort:** M.
- **Player benefit:** something to do with the home you worked for.
- **How tested:** an end-to-end test with three guests that checks the wallet and the
  reactions.

### W-18. The street sections, named and placed by district — Tier C

- **Why:** the boulevard, the estate road and the pedestrian street are different
  places in the references. Today every road in the shots has the same section.
- **What:**
  - **The sections:** Lane 21 writes four to six named street sections:
    - a boulevard with a cycle lane and median;
    - a high street;
    - an estate road with an arrival loop;
    - a pedestrian street;
    - a country lane.
  - **Choice by district:** each district's kit card picks its sections, and Lane 2's
    layout uses them.
- **System:** roads, layout. **Owner:** Lane 21, with Lane 2.
- **Depends on:** Lane 21's road kit.
- **Effort:** M.
- **Player benefit:** every district feels different from the moment you arrive.
- **How tested:** the W-01 street frame in each district, side by side.

### W-19. The big interiors lit once and well — Tier C

- **Why:** the mall atrium, hotel lobby and terminal are large and seen for a long
  time. Real-time lights at that size are too costly on phones (R-41, carried).
- **What:**
  - **Baked light** (lightmaps or baked vertex colour) for the static shell of each
    big interior.
  - **Dynamic light** for people and moving parts only.
  - **The atrium:** its skylight drives the bake.
- **System:** render pipeline. **Owner:** Lane 23, with Lanes 20 and 27.
- **Depends on:** R-01 and the intake script.
- **Effort:** M.
- **Player benefit:** the mall looks like the reference, on a phone.
- **How tested:** the atrium frame beside `arch/ref-mall-atrium-skylight`, with the cost
  JSON on each tier.

### W-20. A Saturday at the mall — Tier C

- **Why:** a mall that is only shops is a menu. The references are full of people, and
  the directive asks for "evening crowds" and events.
- **What:**
  - **The rhythm:** rush hours from Lane 17's routines.
  - **Atrium events** on the sim clock: a seasonal market, a fashion show from our own
    brands, a band.
  - **Film times** at the cinema.
  - **The food court** fills at lunch.
- **System:** venues, crowds, events. **Owner:** Lane 20, with Lanes 17, 11 and 13.
- **Depends on:** W-09 and R-22.
- **Effort:** M.
- **Player benefit:** a reason to go on a particular day.
- **How tested:** a sim test of crowd counts by hour, and W-01 at noon and at 21:00.

### W-21. Story consequences you can see in the world — Tier C

- **Why:** this is Lane 8's incoming ideas 1 and 4, ranked. A choice that only changes
  a number is forgotten. One seen in the flat is remembered.
- **What:**
  - **Trust:** when a story choice moves a roommate's trust, a warm or cool mark rises
    over them the next time you meet.
  - **Remarks:** their idle remarks refer to it for a sim day.
- **System:** story, remarks. **Owner:** Lane 8.
- **Depends on:** W-09 for "a sim day".
- **Effort:** S.
- **Player benefit:** the story lives in the home, not in a log.
- **How tested:** a test that the mark shows once and the remark flag clears after a day.

### Refill, 14 December late night: W-22 to W-29

These come from tonight's critiques:

- `docs/research/2026-12-14-critique-lane36-lane25.md`
- `docs/research/2026-12-14-critique-rail-roads-street.md`
- `docs/research/2026-12-14-neat-streets.md`
- `docs/research/2026-12-14-shop-inventory-ui.md`

The proposed split: W-22 to W-26 go to Lane 31 (the world and how it looks); W-27 to W-29
go to Lane 32 (life and systems). The coordinator assigns.

### W-22. The neat-street rule: crowd caps per street section, and a test — Tier A

- **Why:**
  - The founder, 14 December: "don't make it crowded … make it organized neat street".
  - The market bursts show about 20 people around the player, with repeated outfits.
  - The road shots show nobody at all.
- **What:**
  - One content table of caps per street section and hour, as numbers per 50 m:
    people, parked cars, moving cars.
  - Grouping odds.
  - A personal-space ring around the player.
  - A no-twins rule for outfits in one frame.
  - The numbers are in `docs/research/2026-12-14-neat-streets.md` §3.
- **System:** crowd spawning, content. **Owner:** Lane 31, with Lanes 22 and 1 adopting it.
- **Depends on:** Lane 21's street sections (ROADS.md §10).
- **Effort:** S.
- **Player benefit:** streets that look cared for, and a player who is never mobbed.
- **How tested:**
  - A sim test that counts stay inside the caps at noon and at 21:00.
  - W-01 street frames beside the board.

### W-23. Night facades: lit windows that read as rooms, and a sky fill — Tier A

- **Why:**
  - In the roads shots at night, the facades are pure black and the windows are flat
    orange squares of one value.
  - The residential night frame is nearly black.
- **What:**
  - A window material driven per building:
    - 30 to 60% of windows lit;
    - a warm-to-cool range;
    - a blind or interior card behind the glass;
    - a few that change over the evening.
  - A moon or sky fill, so unlit facades still read.
- **System:** building materials, light. **Owner:** Lane 31, with Lanes 26 and 10.
- **Depends on:** W-05 (dusk light slots).
- **Effort:** M.
- **Player benefit:** the city at night looks inhabited, not switched off.
- **How tested:**
  - Junction and residential night shots beside `bar/ref-night-corner-cafe.jpg` and
    `high/ref-neighbourhood-evening.jpg`.
  - A luminance check that no frame averages below a floor.

### W-24. Skyline stand-ins with a face — Tier A

- **Why:** the residential shots show the skyline as untextured white extrusions. The
  rail aerial repeats one box tower.
- **What:**
  - Impostor towers drawn from W-02's lot recipes:
    - a facade atlas;
    - a base, a middle and a top;
    - roof plant;
    - a height hierarchy toward the centre.
  - Each costs one draw call per batch.
- **System:** city backdrop. **Owner:** Lane 31, with Lane 10.
- **Depends on:** W-02.
- **Effort:** M.
- **Player benefit:** every street has a skyline worth looking up at.
- **How tested:**
  - Rail aerial and residential day shots retaken.
  - Draw calls reported.

### W-25. The furniture strip: street furniture placed by rule — Tier B

- **Why:** the rail forecourt is an empty field, and the junction corner has no signal
  pole, bin or bollard. Placing objects one by one is what makes streets messy.
- **What:**
  - Each street section gets a furniture strip, with spacing per object:
    - lamps;
    - trees;
    - bollards;
    - bins;
    - benches;
    - cycle stands;
    - signal poles at crossings;
    - a map totem at squares.
  - A placement pass fills the strip and never the walking strip.
- **System:** roads, city. **Owner:** Lane 31, with Lane 21 adopting it.
- **Depends on:** W-18 and W-22.
- **Effort:** M.
- **Player benefit:** neat, believable streets with no hand placement.
- **How tested:** a test that the walking strip is clear, and the forecourt and junction
  retaken.

### W-26. Item thumbnails rendered from the game's own assets — Tier B

- **Why:**
  - Shop, Bag, Larder and Work cards lead with a line icon (critique A-2).
  - The forecourt's vehicle thumbnails are flat renders on beige.
- **What:**
  - One studio rig:
    - a three-quarter view;
    - a soft key light;
    - a contact shadow;
    - a charcoal set.
  - It renders a thumbnail for every item, wearable, furniture kind and vehicle at build
    time, as KTX2 or WebP sprites in an atlas.
- **System:** asset pipeline. **Owner:** Lane 31, with Lane 34 (the gallery render path)
  and Lane 36 using it.
- **Depends on:** the asset register.
- **Effort:** M.
- **Player benefit:** shops that sell things you can see.
- **How tested:**
  - Shop and Bag shots at four sizes.
  - Thumbnail atlas size reported against the 8 MB first load.

### W-27. One proof save for every shot — Tier A

- **Why:** the shots contradict each other.
  - Day 1 against Day 200.
  - 00:00 against 14:02.
  - "Food 82%" against "No food in".
  - A half-full friendship bar against "No shared days yet".
    Proof the founder cannot believe is no proof.
- **What:**
  - One seeded save in content:
    - one day and hour;
    - one balance;
    - a stocked larder;
    - one shared week with each roommate;
    - a lapsed paper;
    - an owed debt.
  - Every Playwright shot spec loads it by name.
- **System:** test fixtures, save. **Owner:** Lane 32.
- **Depends on:** W-09 (the save format, built).
- **Effort:** S.
- **Player benefit:** none directly. Every lane's proof becomes coherent.
- **How tested:** a test that every shot spec loads the proof save.

### W-28. Place furniture in the live room — Tier B

- **Why:** "Put it down" places furniture from a form, with no view of the room. A home
  should feel personal.
- **What:**
  - The room stays visible.
  - A slim edge strip holds the item list.
  - The item appears as a ghost at a valid spot, with on-world nudge and turn handles,
    snapping to Lane 7's spots.
  - One "Put it here" key sits bottom-right.
- **System:** flat edit. **Owner:** Lane 32, with Lanes 7 and 36.
- **Depends on:** W-07 (interaction points per furniture kind).
- **Effort:** M.
- **Player benefit:** decorating becomes play, not paperwork.
- **How tested:**
  - Place, turn and confirm in an end-to-end test.
  - Shots at four sizes.

### W-29. A route quote for every destination — Tier B

- **Why:**
  - The founder's §8 asks that a selected destination show distance, travel time,
    methods, cost and opening.
  - The Kerb and Map show names and a line of copy.
- **What:**
  - One sim function: from here to a place, it returns for each way of travelling the
    time, the fare and whether it is open on arrival.
  - The Kerb and Map panels read it.
- **System:** transit, map. **Owner:** Lane 32, with Lanes 12 and 36.
- **Depends on:** W-13 (built, open, planned and locked) and W-09.
- **Effort:** S.
- **Player benefit:** choose where to go with the facts in front of you.
- **How tested:** sim tests for the walk, bus, rail and taxi quotes, and the Kerb shot
  with the panel filled.

---

## Waiting on the founder

These need his money, his account or his ruling. Nothing is bought, and no account is
opened.

- **R-48, Megascans:** his own Epic or Fab account, and a ruling on a web game serving
  textures.
- **Paid vehicle models:** Lane 19's shortlist (licence, format, triangles, price),
  for his word, per the vehicle programme's money rule. CC0 bases need no decision.

---

## Incoming from the lanes

Ideas lanes add after a job land here, word for word. Lane 9 ranks them into the
queue at its next round and records the result above, keeping each lane's original
wording below.

### 14 December — Lane 1, the Mend visit (ranked: R-21 to R-25)

- **A shared "people in a place" component.** `MendPeople` (sitters on rest
  anchors plus walkers on rounds) is exactly what the airport, the station
  and the hotel lobby need. Lift it to `world/people/` with the sitters and
  rounds passed in as data. Small; saves each place a copy.
- **Queue numbers that move.** The now-serving board and the ticket machine
  could show the player's own ticket number and step through the numbers as
  the list moves. Small, and it makes the wait readable at a glance.
- **A nurse walks the player to the bed.** When called, Pip leaves her round,
  stops beside the player and leads the way to bed one. Medium; the rounds
  planner already walks clear legs.
- **The sim clock saved with the game.** A reload starts the flat's clock over;
  the Mend now rebases a stay, but rent, shifts and flights all want one clock
  that survives a reload. Medium, touches `localGame.ts` (Lane 6 to review).
- **Get-well card in Papers.** The paid bill lands in the phone as a receipt
  with the itemised lines, so a player can see where 162 coins went. Small.

### 14 December — Lane 8, story missions (ranked: 1 and 4 as W-21; 2 and 5 are inside Lanes 8 and 4; 3 goes to Lane 29)

1. **Story trust you can see.** When a story choice moves a roommate's trust, a small mark rises over that roommate's head in the flat the next time you see them (a warm or a cool one), so the consequence is felt in the world, not read in a log. Small: the trust hook already knows the delta.
2. **Replay a finished chapter** from the pause hub, in a sandbox that does not pay twice and does not touch the live save, so players can try the other side of a decision (the directive asks for replay). Medium.
3. **Roommate voice barks on story lines.** Each raccoon gets three or four short non-word vocal sounds (a grunt, a sigh, a laugh) played under their dialogue lines, so scenes have voices without recorded speech. Medium: CC0 sourcing plus a small mapping.
4. **Story-aware remarks.** After `tab-paid` or `tab-home`, the Freeloader's idle remarks in the flat pick up a line about it for a day. Small: a flag check in the remark picker.
5. **A missions page in the phone.** One app that lists the chapter, the mission in hand and the ones done, so the story is findable from the phone as well as the HUD pill. Small to medium, Lane 4's phone frame.

### 15 December — MALL, the mall full of life (not ranked yet)

1. **Shop with the crowd.** A shopper the player bumps into turns, says a short line
   and steps round; a cashier looks up when the player reaches the till. Small; the
   marks and the near tier of the crowd are already there.
2. **The ad screens play the player's story.** One cell in the screens' strip shows a
   live line from the sim ("Flat 3B paid rent on time"), so the mall reacts to the flat.
   Small; a canvas cell redrawn when the event lands.
3. **Real retail fixtures.** Shortlist CC0 gondolas, wall bays and counters (Poly Haven,
   Kenney retail sets with their licence pages checked) to replace the last code-built
   shelving inside the shops. Medium, through the gallery register.
4. **Rush hours you can feel.** Lunch and after-work peaks already swell the crowd; add a
   queue spill outside the busiest food counters and a guard who closes a shutter at
   closing time. Small.
5. **Mall sound zones.** The walla is one bed today; a soft food-court clatter, a cafe
   grinder and the supermarket's checkout beeps as positional sources near their units.
   Small; quiet by default, never on the controls.

---

## Archive (superseded 14 December)

Everything in the active queue before the second reset, word for word. Headings are one level lower than before. Each item carries its status line from the table at the top of this file. Nothing here is live: an idea that still matters has been rewritten as a W item.

### What the game looks like today, and what the queue answers

Read on 14 December from the newest merged street shots
(`docs/screens/audit/district-after/street-day-844x390.jpg` and `-night-`) beside
`docs/refs/benchmark/2026-12-14-quality-bar/`:

- **Already there, so not proposed again:** a laid-out street with lane lines, centre
  dashes and zebra crossings; kerbs and pavements; signal posts and bollards at
  crossings; instanced trees, lamps and benches; a crowd walking with pace changes;
  parked and moving cars that turn their wheels and yield to walkers; lit windows and
  lamp pools at night; facades with bands and balconies.
- **What separates it from the frames:** every surface is one flat colour with no
  grain, wear or wetness; cars, street furniture and buildings have no soft contact
  with the ground (people and indoor props already do); cars are boxes
  with a cabin; the shopfronts are coloured panels with nothing behind the glass; the
  night has light but no reflection, no signage and no glow; the camera sits high, so
  the city never fills the frame (Lane 3 owns the camera already).

The queue below goes after those gaps, in the order that unlocks the most. Items 1 to
10 are **high impact**; 11 to 15 **medium**; 16 and 17 **optional**. R-18 to R-20
come from the first screenshot review (below the queue) and rank before R-04. R-21 to
R-25 are Lane 1's Mend ideas, ranked; R-21 (the saved clock) goes first of all,
because the time-based items depend on it.

---

### The ranked queue (new standard, 14 December)

#### R-01. The render foundation: device tiers, PBR, an HDRI and KTX2 — high impact

> **Status, 14 December late night:** **Adopted**, not yet built. Approved 14 Dec 19:40 (DECISIONS). Lane 2. Gap 1 in the quality-gap review.

- **What:** a quality tier picked on the first frames (low, mid, high) and stepped
  down on sustained slow frames; `MeshStandardMaterial` in the existing batches on mid
  and high, Lambert kept as the low tier; a CC0 HDRI per time of day through PMREM;
  KTX2 textures from the glTF-Transform pipeline; and a CPU-side cost harness that
  reports draw calls, passes, triangles and texture memory per scene, since this
  machine cannot measure frames.
- **Why it matters:** every other visual item (the ground, night, cars, glass) needs
  materials that can show roughness and reflection. The batches already exist, so the
  upgrade adds no draw calls; KTX2 is what keeps PBR sets inside phone memory.
- **System:** renderer, asset pipeline, settings. **Lane:** 2, with Lane 6 owning the
  cost harness and the tier test.
- **Depends on:** a dated `DECISIONS.md` line reversing the 5 December "no HDRI"
  ruling for the world, and one for KTX2 on world textures. Sources and costs in
  `docs/RESEARCH.md` §F6 and §G.
- **Effort:** L. **Player gets:** a world that reads as real at a glance, on the
  phone they have, without the game running hot.

#### R-02. The ground as a built thing — high impact

> **Status, 14 December late night:** **Adopted**. "The ground is a hero asset", 14 Dec 19:00. Lane 21's road kit with Lane 2.

- **What:** a tiling PBR base per surface (asphalt, slab paving, brick paving,
  concrete, grass) with large-scale tone variation; one instanced **decal batch** for
  road paint with worn edges, patches, oil, drains, manholes and puddles; kerbs as
  meshes with 0.12 to 0.15 m height, a granite edge strip and darkening along the
  gutter; tactile paving and dropped kerbs at every crossing; and one shared
  `wetness` value that every ground material reads.
- **Why it matters:** the founder named the ground "especially". It is most of every
  frame at player height. The plaza and residential frames are mostly ground.
- **System:** district kit in `packages/world` and `apps/client/src/world`. **Lane:** 2.
- **Depends on:** R-01. Assets: ambientCG `Asphalt031`, `Road*`, `RoadLines001–011`,
  `TactilePaving001–007`, `ManholeCover001–011`, `PavingStones*`; Poly Haven
  `worn_asphalt`, `concrete_pavement_02`, `brick_pavement` (all CC0, `RESEARCH.md` §F1).
- **Effort:** L. **Player gets:** the thing they look at most stops looking like a
  board game.

#### R-03. Nothing floats: blob shadows and a grounding test — high impact

> **Status, 14 December late night:** **Partly implemented**. People and indoor props have contact shadows (`scene/props/Prop.tsx`). Cars and street furniture are part of Gap 1, Lane 2.

- **What:** the crowd, the player and indoor props already have ground shadows
  (`world/life/GroundShadow.tsx`, `scene/props/Prop.tsx`). Extend the same soft
  contact to every moving and parked car, bench, bin, planter, stall, lamp and
  building base, drawn as one instanced quad batch (one draw call for all); and a
  test that walks every placed prop and vehicle and fails when its base is more than
  2 cm above or below the surface under it (wheels included).
- **Why it matters:** floating objects are on the founder's list of what to avoid, and
  the cheapest, most visible fix in the whole queue. It works on the low tier too.
- **System:** world rendering, prop placement. **Lane:** 2 (props), 1 (vehicles),
  3 (characters).
- **Depends on:** nothing. **Effort:** S. **Player gets:** a world where things stand
  on the ground.

#### R-04. One place registry for the map and the world — high impact

> **Status, 14 December late night:** **Implemented**. 077d2bc, "One destination registry the map and the world both read" (Lane 15), merged into `claude/audit-2026-12-09` at b3f7850.

- **What:** one record per place (ID, district, category, entrance position and facing,
  opening hours, price band, activities, availability) that both the map and the 3D
  world read; a test that every map place has a world entrance and every enterable
  world door has a map place; the place sheet shows "Open until 9" and "Closed, opens
  at 7" from the sim clock, the opening-hours data the counters already use.
- **Why it matters:** the directive's §18 asks for exactly this, and without it the
  map, the journeys and story mode will drift into three lists. A player can today pay
  a fare to a shut door.
- **System:** `packages/world` place data, map screens, journeys. **Lanes:** 2 (data),
  5 (map), 1 (journeys).
- **Depends on:** nothing new; it gathers data that exists. **Effort:** M.
- **Player gets:** the map never lies, and nobody travels to a closed shop.

#### R-05. One junction that works — high impact

> **Status, 14 December late night:** **Superseded**. Lane 21's road kit (`docs/design/ROADS.md`).

- **What:** at one crossing per district, traffic lights that cycle on the sim clock;
  cars that stop at a painted stop line on red and move off on green; pedestrians who
  wait at the kerb and cross on the green man; the player's own car held to the same
  rules, and a horn when the player walks out in front. Cars re-materialled from the
  CC0 car kits: clear-coat paint, emissive headlights, brake lights that light when
  the car slows, tyres that sit on the road (the wheels already turn).
- **Why it matters:** the downtown-crossing frame is a junction full of people
  crossing. Today the signals are props (`packages/world/src/district/street.ts`):
  they never change, and cars yield to walkers wherever they meet them rather than at
  a line, so the crossing has no rhythm and the player no rule to read. The founder's
  "no toy cars" rule starts with how the fleet is lit and shaded.
- **System:** traffic, crowd, vehicles. **Lanes:** 1 (traffic and cars), 3 (crowd).
- **Depends on:** R-01 for the paint material; Kenney Car Kit or Quaternius Cars
  (CC0). **Effort:** M. **Player gets:** a street that behaves like a street, and a
  reason to look both ways.

#### R-06. Night with reflections, signs and glow — high impact

> **Status, 14 December late night:** **Superseded**. Lane 2 (render, Gap 1) and Lane 13's signage.

- **What:** lit windows and lamp pools already exist; add wet-asphalt reflection
  (roughness lowered by `wetness`, stretched emissive streaks under lamps and signs),
  lit shop signs and one vertical sign per venue street, shop interiors that glow onto
  the pavement, subtle bloom on mid and high, car head and tail lights, and a night
  HDRI.
- **Why it matters:** the founder's night-café frame is a corner made of light on a wet
  road. Ours has light but nothing reflects it. Night is also when the Long Night and
  the club work happens.
- **System:** lighting, materials, post-processing. **Lane:** 2.
- **Depends on:** R-01, R-02 (wetness). **Effort:** M. **Player gets:** a night out
  that looks like one.

#### R-07. Shopfronts you can see into, that say open or shut — high impact

> **Status, 14 December late night:** **Superseded**. Lane 11, every venue built. The shopfront slot is R-31.

- **What:** a shallow lit interior behind every shop window (shelves, stock that
  matches what the shop sells, a keeper at the counter during opening hours), done
  with an interior-mapping shader or a two-plane diorama; a shutter or "closed" sign
  when the place is shut; and the door that opens is the one in the registry (R-04).
- **Why it matters:** the directive's commercial streets "must not be boxes with
  signs". This ties the look of a street to what a player can actually do there.
- **System:** building kit, venues. **Lanes:** 2 (shopfronts), 7 (interior dressing).
- **Depends on:** R-04 for hours and doors; R-01 for glass. **Effort:** M.
- **Player gets:** they can tell from the pavement what a shop sells and whether it is
  open.

#### R-08. Tower Quay from a kit, with doors that lead somewhere — high impact

> **Status, 14 December late night:** **Superseded**. Lane 10's kit version 1 and Lane 11's plaza complex.

- **What:** a one-day spike that builds one Tower Quay block from the free part of the
  Quaternius Downtown City MegaKit (CC0 on its pack page) on a 3 m storey grid,
  measures it (triangles, calls, KB) and writes the result to `DECISIONS.md`, with a
  recommendation on whether the paid Source tier (fake interiors, vertex wear) is
  worth the founder's money. Then: every tower has at least one usable entrance (a
  hotel lobby, an office job, a rooftop event), never a façade with nothing behind it.
- **Why it matters:** skyscrapers are the founder's first word in the 14 December
  message. A kit gets there in days rather than weeks of hand-built boxes, and the
  "usable entrance" rule keeps the towers part of the life sim.
- **System:** district kit, Tower Quay. **Lane:** 2.
- **Depends on:** R-01. **Effort:** S for the spike, L for the district.
- **Player gets:** a skyline to walk under, and a reason to go inside it.

#### R-09. A kit card for every district — high impact

> **Status, 14 December late night:** **Implemented** as a spec. `docs/design/DISTRICT-KITS.md`. Lane 2 still owes the typed `districtKit` table.

**Status, 14 December evening:** written, `docs/design/DISTRICT-KITS.md`. It covers
all nine names and raises a district-naming conflict for the coordinator to rule
on. Waiting for Lane 2 to adopt it.

- **What:** one page per district (Market Row, Lampside, The Green, Saltmere, Tower
  Quay, the residential streets) naming its ground set, façade set, street furniture,
  sign style, night light colour, sound bed, crowd mix, typical businesses and the
  accent colour the map and place sheets use. Written by Lane 9 from the references,
  agreed by Lane 2, read by Lanes 1, 3, 5 and 7.
- **Why it matters:** the directive wants a district recognisable "before the player
  reads its name". Seven lanes building one city need one sheet to build to, or the
  districts drift. The accent colours connect the world to the neutral interface's
  place colour layer (`docs/QUALITY-BAR.md`).
- **System:** art direction, map, interface accents. **Lane:** 9 writes, 2 owns.
- **Depends on:** nothing. **Effort:** S. **Player gets:** districts that feel like
  different places.

#### R-10. Six speeds from a CC0 animation library — high impact

> **Status, 14 December late night:** **Carried**. W-08.

- **What:** a spike that retargets the Quaternius Universal Animation Library (CC0 on
  its pack page; jog, sprint, eight-way locomotion, sit, emotes) onto one raccoon rig,
  checks foot contact and head clearance at slow walk, walk, brisk, jog, run and
  sprint, and reports which clips work as-is, which need fixing, and which still need
  Meshy or Mixamo.
- **Why it matters:** Lane 3 owns the six speeds and the animation coverage, and the
  Mixamo route has waited on an Adobe login since 5 December. This unblocks it without
  an account.
- **System:** animation. **Lane:** 3.
- **Depends on:** nothing. **Effort:** S for the spike. **Player gets:** a raccoon
  whose feet match the ground at every pace.

#### R-11. Rain that changes what people do — medium impact

> **Status, 14 December late night:** **Superseded**. Lane 2 weather (`docs/design/WEATHER.md`).

- **What:** when Lane 2's weather turns wet: the crowd opens umbrellas or hurries,
  some shelter under awnings and bus shelters, café terraces empty, taxis are harder to
  get and cost a little more (through the real fare table), and indoor venues fill.
- **Why it matters:** the directive says weather must be visible in the world, not a
  HUD icon. Behaviour is the cheapest, clearest sign, and it gives rain a gameplay
  effect.
- **System:** weather, crowd, transport fares. **Lanes:** 3 (crowd), 1 (taxi fare),
  2 (weather state).
- **Depends on:** the weather state; R-02 for wet ground. **Effort:** M.
- **Player gets:** a rainy day that plays differently.

#### R-12. Terraces you can sit at — medium impact

> **Status, 14 December late night:** **Carried**. W-07.

- **What:** outdoor café and restaurant terraces with tables that are seat anchors,
  NPC diners on schedules, a waiter who takes the order, and the player able to sit,
  order through the venue's existing counter flow, and watch the street.
- **Why it matters:** both the night-café and the plaza frames are full of outdoor
  seating, and the directive lists outdoor café furniture and people sitting as street
  life. This turns street dressing into a place to spend time with friends.
- **System:** venues, seating, crowd. **Lanes:** 2 (terrace), 3 (sit and dine), 4 if
  ordering needs a screen.
- **Depends on:** the venue counter flow (built). **Effort:** M.
- **Player gets:** somewhere to sit outside with a roommate.

#### R-13. A few hero cars worth owning — medium impact

> **Status, 14 December late night:** **Superseded**. The vehicle collection programme (Lane 19, first milestone).

- **What:** two to four original cars (a sports car, an executive saloon, a city car,
  an SUV) built to the racing-series presentation standard (clear coat, wheel depth,
  emissive lights, an interior visible through the glass), under 8,000 triangles at
  LOD0, used for ownership and the dealership preview; the CC0 fleet stays for traffic.
- **Why it matters:** the founder asked for premium cars by category. CC0 kits cover
  traffic, not aspiration. Ownership is an economy sink and a status signal.
- **System:** vehicles, economy, dealership screen. **Lanes:** 1 (cars), 3 (Meshy spend),
  5 (dealership screen).
- **Depends on:** R-01; a logged Meshy spend or a Blender build; no car maker's shape
  or badge. **Effort:** M. **Player gets:** a car to save up for.

#### R-14. Street vendors as real tiny shops — medium impact

> **Status, 14 December late night:** **Superseded**. Lane 11, every venue built.

- **What:** coffee carts, a fruit stall, a snack van on the plazas and market streets,
  each a small venue with a keeper, a short menu, honest prices, a queue of NPCs and
  opening hours in the registry.
- **Why it matters:** the directive lists street vendors twice. They fill a plaza with
  purpose (people queue, buy, walk off eating) and they are the cheapest venue to
  build. Poly Haven `CoffeeCart_01` is a CC0 start.
- **System:** venues, crowd, economy. **Lane:** 2.
- **Depends on:** R-04 for hours. **Effort:** S to M per vendor type.
- **Player gets:** a coffee on the way to work, from someone they recognise.

#### R-15. Today in the city — medium impact

> **Status, 14 December late night:** **Archived**. Old standard. Live events now come through W-20 and Lane 17.

- **What:** one or two street events a day drawn from a seeded table: a market day on
  the square, roadworks with barriers and a diverted crossing, a busker on the plaza, a
  delivery van blocking a lane. Each shows on the map with its time and is physically
  there in the world.
- **Why it matters:** a detailed street seen twice is scenery; a street that changes
  gives a reason to go out. It reuses the props the ground and street work brings in.
- **System:** sim events, world props, map. **Lanes:** 2 (world), 5 (map marker), sim
  rules in `packages/sim` with tuning in `packages/content`.
- **Depends on:** R-04. **Effort:** M. **Player gets:** a city that is different today.

#### R-16. A contrast guard for the interface over a brighter world — optional

> **Status, 14 December late night:** **Superseded**. Lane 25's identity system.

- **What:** a Playwright check that samples the pixels behind each HUD text box in the
  day, night and rain shots at the four sizes and fails under a 4.5:1 contrast ratio.
- **Why it matters:** PBR, bloom and lit signs make the world brighter and busier
  behind a neutral, lighter interface. Readability is a gameplay requirement.
- **System:** HUD. **Lane:** 5, with 6. **Depends on:** R-01, R-06.
- **Effort:** S. **Player gets:** text they can read on any street.

#### R-17. Comfort settings for the new camera and world — optional

> **Status, 14 December late night:** **Archived**. Inside Lane 5's scope as polish.

- **What:** reduce motion (no camera bob or shake, gentler transitions), a field-of-view
  slider, a graphics setting (Auto, Battery saver, Best) mapped to R-01's tiers, and
  colour-blind-safe category colours on the map.
- **Why it matters:** more camera modes and a richer world raise motion and battery
  costs. These keep the game playable for more people.
- **System:** settings, camera, map. **Lanes:** 5 (settings), 3 (camera).
- **Depends on:** R-01, Lane 3's camera modes. **Effort:** S.
- **Player gets:** a game that suits them and their phone.

---

### Review round 1: the Mend, 14 December evening

Shots reviewed beside `docs/QUALITY-BAR.md` and the reference frames:
`docs/screens/street/the-mend-front-844x390.jpg`, `the-mend-desk-844x390.png`,
`the-mend-ward-844x390.png`, and `docs/screens/mend/01` to `05`, plus
`docs/screens/pause/hub-844x390.jpg`. Each claim below was checked in the code
where the code could settle it. Three findings become new queue items; the rest go
to work a lane already owns, with the evidence.

#### R-18. Characters near the camera dissolve into noise — high impact

> **Status, 14 December late night:** **Routed as a bug**. Lane 3 (camera), Lane 6 test. Not confirmed fixed in the shots.

- **Seen:** in the ward, desk and bill shots, every raccoon between the camera and
  the player is drawn as a coarse stipple of pixels: four or five characters in a
  single frame. It reads as a rendering fault, and it sits on the most-viewed part
  of the screen.
- **What:** fade only **static occluders** (walls, screens, shelving) with the
  dither. For **characters** between the camera and the player, either a smooth
  alpha fade with depth written (no stipple), or a finer blue-noise pattern with
  temporal jitter on mid and high tiers. Never fade a character the player is
  talking to or queueing beside.
- **System:** camera occlusion. **Lane:** 3 (camera), with Lane 6 adding a test that
  counts dithered characters in a crowded interior shot.
- **Depends on:** nothing. **Effort:** S to M. **Ranks:** before R-04.
- **Player gets:** a waiting room full of people who look like people.

#### R-19. One purse, said plainly, before a bill — high impact

> **Status, 14 December late night:** **Routed as a bug**. Lane 6 check, Lane 5 labels.

- **Seen:** the HUD's coin pill shows the **household jar** (250, a coin icon:
  `hud/CoinPill.tsx` reads `household.balance`). The Mend's bill panel shows the
  **player's own coins** (1.3K, a crown icon: `MendVisit.tsx` reads the profile's
  `coinsMinor`). The bill is 162. On screen, the player sees two different balances
  with two different icons and no word for either, and cannot tell which one pays.
- **What:** Lane 6 confirms which purse the Mend charges and that both screens agree.
  Lane 5 gives the two purses names on every money screen ("Your coins", "The jar",
  from `docs/world/NAMING.md`), one icon set, and says on the bill which one pays
  before the player confirms.
- **Why:** money must never be ambiguous (`CLAUDE.md` §0 and the money rule in
  `docs/LANES.md`). This is the first paid service flow, and every later one (hotel,
  flights, taxis) will copy it.
- **System:** wallet, bills, HUD. **Lanes:** 6 (check), 5 (labels and icons).
- **Depends on:** nothing. **Effort:** S. **Ranks:** before R-04.
- **Player gets:** they know whose money they are spending.

#### R-20. The Mend needs a building, not a canopy — high impact

> **Status, 14 December late night:** **Superseded**. Lane 10 owns civic exteriors. The front is still a canopy (Gap 2).

- **Seen:** `the-mend-front`: a teal canopy beam on posts, two large red hearts on
  white slabs, a blank wall behind, flat asphalt and an unmarked pavement. Inside, the
  Mend is now one of the most complete places in the game. Outside, it does not read
  as a hospital, or as a building at all.
- **What:** a two- or three-storey clinic block on the city kit: glazed entrance with
  automatic doors, a drop-off lay-by and an ambulance bay (Lane 1's vehicles), an
  illuminated invented name in letters (the 14 December signage ruling), a health mark
  that is not a cross (the red cross is a protected emblem), benches and a smokers' shelter for staff, the ground set of
  its district card (`docs/design/DISTRICT-KITS.md`, Market Row). The front door is the
  registry entrance (R-04).
- **System:** exteriors. **Lane:** 2, with Lane 1 for the ambulance bay.
- **Depends on:** R-02 for the ground. **Effort:** M.
- **Player gets:** a hospital they can recognise from across the road.

#### Routed to work a lane already owns (evidence, not new items)

| Seen                                                                                                                                                                                       | Evidence                                     | Owner and the work it belongs to                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A patient in a suit and shoes **stands upright on a ward bed**; the player, "in bed", is curled face-down. The founder reported the same class of bug ("sleep makes the character kneel"). | `the-mend-ward`, `mend/03-in-bed`            | Lane 3: the lie-down pose (`LANES.md` Lane 3 item 6). Lane 1: the patient anchors in `MendPeople` should use the lie-down state, not the stand state. Shoes off in bed, barefoot by default. |
| About eight raccoons stand clustered within a few metres of the desk while waiting seats are empty.                                                                                        | `the-mend-desk`                              | Lane 3: crowd spacing and density caps (`QUALITY-BAR.md` "jam-packed"). Lane 1: waiting patients should sit on the free seats first.                                                         |
| The status line is cut mid-word: "In a bed, wired up, getting better. 12 m…".                                                                                                              | `mend/03-in-bed`                             | Lane 5: the line needs to fit at 844x390, or the time goes on its own line. A fit check over clamped HUD text would catch the rest (archived idea, 10 December).                             |
| "Playing offline" takes a whole HUD row on a 390 px-tall screen, in every shot.                                                                                                            | all Mend shots                               | Lane 5: compact HUD. Fold it into a small icon on the clock pill, with the retry behind a tap.                                                                                               |
| "Drag to walk." shows in every shot, including in bed. The tip correctly clears once the player walks (`screens/FlatTips.tsx`); the shots are staged without walking.                      | all Mend shots                               | Lane 1 (the spec that takes the shots): mark the lesson learned in the staged profile, so the shots show the HUD a player actually sees.                                                     |
| The interface is still purple with gold buttons ("Front desk", "Back to it", the bill's total in gold).                                                                                    | `the-mend-desk`, `mend/04-bill`, `pause/hub` | Lane 5: the neutral-base migration (`DECISIONS.md`, 14 December 19:00). Tracking only.                                                                                                       |
| Ward walls are low dividers. That is right for the overhead cutaway, but at player height the founder asked for full-height walls.                                                         | `the-mend-ward`                              | Lane 7: the interior upgrade (full-height walls, faded for the overhead camera only), checked at player height.                                                                              |
| The street in front of the Mend has the flat ground the founder singled out: no kerb paint, no drains, no wear.                                                                            | `the-mend-front`                             | Lane 2: R-02.                                                                                                                                                                                |

#### What is good, and should be kept

The ward is complete in the way the founder asked for (beds with curtains,
clipboards, drip stands, sharps bins, a trolley, a desk with a screen, a queue
ticket machine, a now-serving board). The bill is itemised in plain words before
payment, and the line "You look awful. That is a professional opinion." is the
game's voice at its best. The close camera in `the-mend-front` is the low,
present framing the quality bar asks for.

---

### Carried forward from before the reset

Still valid against the new standard, still unbuilt on 14 December, still tied to
play. The original wording is in the archive.

#### C-1. Discovery you can read: a "not been yet" filter and a places-found count

> **Status, 14 December late night:** **Superseded**. Lane 15's map.

- **What:** one more filter chip on the map ("Not been yet"), and a lifetime "places
  found" count on the Mileposts beside chores done and rent paid.
- **Why:** the per-player discovery record exists and the first-visit reward is paid,
  but nothing lets a player use the record to choose where to go next. The directive's
  map section asks for discovery that is "fast, attractive and understandable".
- **System:** map and discovery; Mileposts. **Lane:** 5 (screens).
- **Depends on:** the discovery record (built, 11 December).
- **Effort:** S. **Impact:** medium.
- **Player gets:** an errand list for exploring the city, and a number that grows.

#### C-2. Colourways instead of new items

> **Status, 14 December late night:** **Archived**. Old standard.

- **What:** a colour choice per wearable, driven by the cut system that already
  separates shape from colour; owned colourways listed under the piece.
- **Why:** the accessory sheets are mostly one shape in many tints. Colourways
  multiply the wardrobe without a mesh or a credit, and they give the shop a reason to
  be revisited.
- **System:** wardrobe, creator studio, shop. **Lane:** 4.
- **Depends on:** the creator studio redesign (Lane 4, in progress).
- **Effort:** M. **Impact:** medium.
- **Player gets:** a look that is theirs, not one of fifteen identical caps.

#### C-3. Saved outfits that close their own loops

> **Status, 14 December late night:** **Archived**. Old standard.

- **What:** "Keep over this one" on each saved-outfit card when all four slots are
  full; and when a saved outfit names a piece the player no longer owns, the toast
  offers to buy it again at the shop's real price.
- **Why:** today the refusal names an action the screen does not offer, and the
  missing-piece toast is a dead end. Both break the directive's "no dead ends".
- **System:** wardrobe, shop, wallet. **Lane:** 4.
- **Depends on:** nothing new. **Effort:** S. **Impact:** low to medium.
- **Player gets:** no sentence that tells them about a thing they cannot do.

#### C-4. Weather chooses the coat

> **Status, 14 December late night:** **Archived**. Old standard.

- **What:** when the player leaves home into rain or cold, the game suggests the
  owned outfit that suits it (one tap to change, never automatic), and NPCs in the
  street dress for the weather.
- **Why:** weather must be visible in the world (directive §5). Raincoats and
  umbrellas on people are the cheapest, clearest signal that it is raining.
- **System:** weather, wardrobe, crowd. **Lanes:** 2 (weather state), 4 (suggestion),
  3 (crowd dressing).
- **Depends on:** the weather state Lane 2 is building. **Effort:** M.
- **Impact:** medium. **Player gets:** a city that reacts to the sky.

#### C-5. A passenger seat, and a roommate who asks for a lift

> **Status, 14 December late night:** **Superseded**. The vehicle programme (Lanes 12 and 3).

- **What:** a second seat in owned cars and taxis; a roommate occasionally asks for a
  lift to work or the market; the player can say yes, drive them, and drop them at the
  door.
- **Why:** a car that only carries the player is a vehicle, not a life-sim object.
  This ties the vehicle lifecycle to relationships and the household.
- **System:** vehicles, roommate relationships. **Lane:** 1 (seat and drop-off), 3
  (sit-in animation).
- **Depends on:** enter, drive, park and exit (Lane 1 queue). **Effort:** M.
- **Impact:** medium. **Player gets:** a reason to own a car beyond getting somewhere.

#### C-6. A want on every roommate, and gifts that answer it

> **Status, 14 December late night:** **Archived**. Old standard. Social life comes back through W-17.

- **What:** each roommate carries one small, visible want (a snack, a lamp, a quiet
  evening); the gift action gives the thing in the player's paws, and meeting a want
  moves the relationship.
- **Why:** shopping and relationships are separate systems today. A want makes a shop
  visit a social act.
- **System:** relationships, inventory, shops. **Lane:** 3 (roommate behaviour) with
  `packages/sim` rules; 4 for the chip.
- **Depends on:** nothing new. **Effort:** M. **Impact:** medium to high.
- **Player gets:** a reason to buy something for someone else.

#### C-7. An invented civic system, written down before the police station is built

> **Status, 14 December late night:** **Superseded**. Lane 10, civic buildings.

- **What:** a one-page design of an invented civic body (name, uniform, what it does,
  what it never does, how a report or a fine works), country-neutral, with the humour
  rules.
- **Why:** Lane 1 builds the police station next. `CLAUDE.md` §5 forbids a
  country-specific setting, and police procedure is the most country-specific thing in
  the game. Writing it first stops a real country's police leaking in.
- **System:** police station, safety, events. **Lane:** 1 writes it with Lane 9's help.
- **Depends on:** nothing. **Effort:** S. **Impact:** high for that one place.
- **Player gets:** a police station that belongs to ROOMATE's world.

---

### Ranked from the lanes: Lane 1's Mend ideas (14 December, late)

Ranked against the queue above. Where each one fits in the overall order is given
under **Ranks**.

#### R-21. One sim clock that survives a reload — high impact

> **Status, 14 December late night:** **Implemented**. `state/flatSave.ts` (cloud-b-life merge d5ea829).

- **What:** the sim clock (day and minute) is saved with the game and restored on
  reload, so the day does not start again. A test reloads mid-stay and mid-shift and
  checks that the day and the minute come back. Today the flat keeps the clock only
  in memory (`game/localGame.ts`, `startClock`), so a reload restarts day one.
- **Why it matters:** rent due dates, shifts, hospital stays, opening hours (R-04),
  daily street events (R-15), flights and hotel nights all count time. If a reload
  resets time, each of these is either exploitable (reload to skip rent) or wrong
  (a shop shows the wrong hours).
- **System:** sim clock, save. **Lane:** 6 (platform and review), with Lane 1, whose
  Mend already rebases a stay and so is the first test case.
- **Depends on:** nothing. **Effort:** M. **Ranks:** first among R-04, R-15 and
  every travel item, because they depend on it.
- **Player gets:** the day they left is the day they come back to.

#### R-22. One "people in a place" component for every venue — high impact

> **Status, 14 December late night:** **Adopted**. Lane 1 builds it first (`docs/LANES.md`).

- **What:** lift `world/hospital/MendPeople.tsx` (people sitting at rest anchors,
  plus walkers doing rounds) into `world/people/`, with seats, rounds, staff and a
  density cap passed in as data. Two rules go into the component so every venue gets
  them: a waiting visitor takes a free seat before standing, and no more than the
  cap stand within a given radius. Those two rules fix the crowding at the Mend's
  desk (review round 1).
- **Why it matters:** the airport gate, the station platform, the hotel lobby, the
  mall food court and the club all need the same thing: people who sit, wait and work
  there. One component means one place to fix spacing and seating, instead of a copy
  per venue.
- **System:** venue crowds. **Lanes:** 1 (lifts it, first users: the airport and
  the station), 3 (reviews it against the crowd-spacing rules).
- **Depends on:** nothing. **Effort:** S to M. **Ranks:** with R-05, before Lane 1
  builds the airport gate.
- **Player gets:** every public place looks used, and nobody stands on top of
  anyone.

#### R-23. Staff who lead you, not a jump to the spot — medium impact

> **Status, 14 December late night:** **Archived**. Inside Lane 1's scope.

- **What:** when the player is called at the Mend, the nurse leaves her round,
  stops beside the player, and walks them to the bed. Once it works, the same
  pattern goes to the hotel porter (to the lift and the room), the restaurant host
  (to a table, R-12) and the gate agent.
- **Why it matters:** the directive rules out instant-complete actions where a
  character should physically do something. Being led is also the clearest way to
  show where to go in a new interior, without an arrow on the floor.
- **System:** staff behaviour, interaction flows. **Lanes:** 1 (the Mend, the hotel),
  3 (walk-beside and hand-off animation).
- **Depends on:** R-22 for the staff rounds. **Effort:** M.
- **Player gets:** places that receive them, the way real ones do.

#### R-24. A receipt in Papers for every paid service — medium impact

> **Status, 14 December late night:** **Archived**. Inside Lane 4's scope. The Mend charges through the wallet; no Papers receipt yet.

- **What:** each paid service (the Mend first, then hotels, flights, taxis) leaves an
  itemised receipt in Papers on the phone, from the same lines the bill showed,
  written only after the wallet took the money (`state/mend.ts` already orders it
  that way). A get-well note from a roommate can be attached when one visited.
- **Why it matters:** money has to be traceable. It also answers R-19 after the
  fact: which purse paid, and what for.
- **System:** wallet, phone, Papers. **Lanes:** 4 (the phone), 1 (each service
  writes its lines).
- **Depends on:** R-19. **Effort:** S per service.
- **Player gets:** they can see where 162 coins went.

#### R-25. Queue numbers that move — optional

> **Status, 14 December late night:** **Archived**. Optional polish, Lane 1.

- **What:** the ticket machine gives the player a number, the now-serving board steps
  through the numbers as patients are called, and the player's number is shown in
  their status line. The same pattern fits the post, the bank and the airport
  check-in.
- **Why it matters:** it makes the wait readable at a glance, at very low cost.
- **System:** waiting rooms. **Lanes:** 1, with 5 for the status line.
- **Depends on:** R-22. **Effort:** S.
- **Player gets:** they know how long they have left to wait.

---

### Review of BUILD-FLOW.md and the six reference studies (14 December, night)

The six studies are in `docs/research/` (index: `docs/research/README.md`). Writing
them against `docs/BUILD-FLOW.md` found the gaps below. Each is something the plan
does not yet say, or says in a way that collides with code already merged. Lane
numbers from here on use the twelve-lane table in BUILD-FLOW. Older items keep the
lane numbers they were written with; the coordinator maps them.

#### R-26. A camera spec per mode, and retire the 28% floor — high impact

> **Status, 14 December late night:** **Adopted**. Ruled (DECISIONS, R-26). Lane 3. Gap 3.

- **What:** one table in Lane 3's scale and framing work giving, for each camera mode
  (street follow, interior, close-in, map), the vertical field of view, the pitch,
  the height above the ground, the distance, and whether the bearing follows the
  player. For the street follow camera, the studies point to a vertical field of
  view of about 45 to 50 degrees, a pitch of 10 to 15 degrees, a distance of about
  8 to 10 m, and a bearing that follows movement. With today's 1.6 m raccoon, that
  puts him at about a fifth of the screen height. Lane 3 confirms the numbers by
  screenshot at 844x390, beside the six references.
- **Why it matters:**
  - BUILD-FLOW ruling 3 sets only the result (the player at about a fifth of the
    screen height). It does not say how to get there.
  - The code holds the opposite rule. `CAMERA_READABILITY.minRestingFraction` is
    0.28 (`packages/content/src/palette.ts`), and `scene/cameraLadder.ts`
    `restingRung` pulls every scene's resting camera in until the raccoon fills at
    least 28% of the screen. `cameraLadder.test.ts` holds the resting framing between
    28 and 34%. Any lane that frames a fifth will be pulled back in by the rig or
    fail that test.
  - The diorama cues are a fixed compass bearing of 45 degrees, a narrow 35 degree
    lens and a 27 degree pitch. Every study lists these as the main giveaway that the
    game is a life-sim (`docs/research/README.md`). All six references are shot
    from eye height or a little above, with a wider lens.
  - The flat's camera is built around walls cut for that one bearing. So the
    interior mode keeps its own row in the table, and the street mode does not
    inherit the bearing.
- **System:** camera, scale. **Lane:** 3, with 2 for the street layout's sight lines
  and 7 for the interior mode.
- **Depends on:** the scale table (Lane 3, Phase 1). **Effort:** M.
- **Ranks:** first of this section. It is inside Lane 3's Phase 1 foundation, and
  every screenshot gate after it depends on it.
- **Player gets:** a city seen from the street, not a model village seen from a
  crane.

#### R-27. Budgets in the hand-back gate, and the 8 MB first load — high impact

> **Status, 14 December late night:** **Adopted**. Ruled. Lane 23.

- **What:** add three numbers to BUILD-FLOW's "Gate for every hand-back", read by the
  cost harness already approved in DECISIONS (14 December, 19:40), for the place in
  the screenshot, per device tier:
  - draw calls;
  - triangles in view;
  - texture memory.
    The gate also needs a ruling on how the new look fits the 8 MB first-load budget
    (`docs/BUILD_SPEC.md`). The proposal:
  - The first load carries only the opening, the flat and the street outside it,
    with a 1K lighting HDRI and 1K KTX2 sets.
  - Every other district, its 2K hero textures and its night HDRI stream in when the
    player first travels there, behind the travel transition Lane 1 already owns.
- **Why it matters:**
  - Today's city costs zero downloaded bytes, because it is procedural boxes
    (DECISIONS, the district-as-data entry).
  - Every study adds textures, HDRIs and models. A single 2K HDRI is several
    megabytes, and one PBR set at 2K is several more.
  - The gate today lists only visual faults. So a lane can pass it while blowing the
    budget, and the cost shows up only when someone tries a phone.
- **System:** render budgets, asset loading. **Lanes:** 2 (budgets, streaming), 6
  (the harness as a test), 1 (the travel transition the streaming hides behind).
- **Depends on:** R-01, the cost harness. **Effort:** M.
- **Player gets:** a game that opens fast on a phone and still looks like the
  references once it is in.

#### R-28. An asset intake pipeline: decimate, bake, compress, log — high impact

> **Status, 14 December late night:** **Adopted**. Ruled. Lane 23.

- **What:** one script in `tools/` that every imported model and texture goes
  through:
  1. glTF-Transform simplify to a triangle budget per kind (for example, a lamp
     under 1,500, a planter under 800, a bench under 1,200);
  2. LOD1 and LOD2 written out;
  3. meshopt compression, with textures to KTX2 at 1K and 2K;
  4. a row appended to `ASSETS.csv`.
     The script refuses an asset whose source licence is not on the CC0 list in
     `docs/RESEARCH.md`, and stops when the source has no licence.
- **Why it matters:**
  - The Poly Haven models the studies name are photogrammetry. `street_lamp_01` is
    30,610 triangles, `fire_hydrant` 86,316 and `jacaranda_tree` 312,356 (Poly Haven
    API; every number is in `docs/research/README.md`). Dropped in raw, one hydrant
    costs more than a street of houses.
  - Lanes 2, 10, 11 and 12 will all import. Without one pipeline, each lane will
    meet the budget its own way, or not at all.
- **System:** asset pipeline. **Lanes:** 2 (owns it), used by 10, 11 and 12.
- **Depends on:** R-27 for the budgets. **Effort:** M.
- **Player gets:** detailed props that do not cost the frame rate.

#### R-29. Trees and hedges from a real pipeline — high impact

> **Status, 14 December late night:** **Adopted**. Ruled. Lane 28.

- **What:** replace the icosahedron `blob` tree crowns (`world/districtMaterials.ts`,
  a 20-face `IcosahedronGeometry`), and add hedges, which the world has none of
  today:
  - Trees are generated with EZ-Tree, offline, as a generator. It is MIT, and its
    licence text goes in `CREDITS.md`. Eight to ten species are exported as GLB with
    its own LODs (about 40% and 20% of full detail).
  - Far trees become impostor cards.
  - Hedges get a rounded core with instanced leaf cards (ambientCG `LeafSet*`).
  - Leaves get wind from one shared time uniform.
- **Why it matters:**
  - Four of the six references are framed by mature trees and clipped hedges. Image
    2 is about half green.
  - A sphere crown is the single fastest "toy town" cue in our frames today.
  - Used offline, EZ-Tree adds no runtime dependency. Only its exported meshes ship.
    DECISIONS still needs a dated line for it as a tool.
- **System:** landscaping. **Lane:** 2. **Depends on:** R-28. **Effort:** M.
- **Player gets:** streets that feel grown, not placed.

#### R-30. A skyline band beyond 260 m — high impact

> **Status, 14 December late night:** **Adopted**. Ruled. Lanes 10 and 2. Gap 3.

- **What:** a fourth level-of-detail band, from 260 to about 1,500 m. It is a ring of
  tower impostors in one draw call, with lit-window masks for night, faded by height
  fog. Lane 10's towers provide the silhouettes, and Lane 2 places the ring per
  district so that Tower Quay is always on the horizon. Detail is in
  `docs/research/city-scale.md`.
- **Why it matters:** BUILD-FLOW ruling 2 says a skyline is visible from every
  street, with far towers as cheap stand-ins. Today's bands end at 260 m, so beyond
  that there is nothing to stand in for. With the eye-height camera of R-26, the
  horizon comes into frame for the first time.
- **System:** level of detail, city layout. **Lanes:** 2, 10.
- **Depends on:** R-26 (the horizon must be in frame), Lane 10's first tower.
  **Effort:** M.
- **Player gets:** the sense of a big city from any street.

#### R-31. A shopfront slot in the building kit — medium impact

> **Status, 14 December late night:** **Adopted**. Ruled. Lanes 10 and 11.

- **What:** `content/building/kit.ts` (Lane 10) defines a shopfront slot on
  ground-floor bays. The slot gives:
  - the width in bays;
  - the clear height (4.5 m, from ruling 2);
  - the fascia band;
  - the awning anchor and the blade-sign anchor;
  - the interior-mapping room it shows through the glass.
    Lane 11 fills the slots from the brand bible in `world/venue/` without editing
    Lane 10's folder.
- **Why it matters:** BUILD-FLOW Phase 2 says that Lane 10 puts up the buildings and
  Lane 11 fits the ground-floor shops. Those lanes own different folders, and the
  plan does not say where the two meet. Without an agreed slot, one lane edits the
  other's work in progress, or the shops float in front of the walls. The
  commercial, neighbourhood and nightlife studies all depend on this seam.
- **System:** building kit, shopfronts. **Lanes:** 10 (the slot), 11 (the fronts).
- **Depends on:** kit version 1. **Effort:** S.
- **Player gets:** shops that are part of their buildings.

#### R-32. Every outdoor hand-back shot by day and by night — medium impact

> **Status, 14 December late night:** **Adopted**. Ruled. All lanes.

- **What:** two changes to the plan.
  - The gate asks for each outdoor screenshot twice, at midday and at 22:00, and
    once wet where the place has weather.
  - The night version of each Phase 1 deliverable moves into Phase 1:
    - Lane 2's pipeline includes the night lighting model, wetness and the
      light-streak pass;
    - each brand in Lane 11's bible includes its night sign form (lit fascia,
      blade sign or awning glow);
    - Lane 10's kit includes lit-window masks.
- **Why it matters:**
  - The night reference is a different lighting model, not a darker day
    (`docs/research/nightlife.md`).
  - Night identity sits in Phase 3. By then every Phase 2 venue would have been
    built without a night form, then opened again.
  - Shooting at night catches the cheapest faults to fix: dry roads, glowing walls,
    every venue the same colour.
- **System:** review gate, night. **Lanes:** coordinator (the gate), 2, 10, 11.
- **Depends on:** R-01, R-06. **Effort:** S for the gate; the night work moves
  earlier rather than growing.
- **Player gets:** a city that is worth going out in after dark.

#### R-33. One brand mark pipeline — medium impact

> **Status, 14 December late night:** **Adopted**. Ruled. Lane 11.

- **What:** each mark from the brand bible is drawn once as a vector. A script turns
  it into:
  - a day sign texture and an emissive night texture, packed into one atlas per
    district, as KTX2;
  - a flat version for the interface, for receipts (R-24) and the map;
  - a uniform patch for Lane 7's costumes.
    The colours come from the brand's entry in `content/brands/`, not from the image.
- **Why it matters:** at least 30 brands, each on signs, cups, bags, uniforms, the
  map and the phone. Drawn by hand per use, they will drift and multiply the
  draw calls. A single atlas per district keeps every sign on a street in one
  material.
- **System:** brands, signage. **Lanes:** 11 (owns it), 2 (atlas and material), 7
  (uniforms), 5 (interface and map).
- **Depends on:** the brand bible. **Effort:** M.
- **Player gets:** brands that look designed and look the same everywhere they appear.

#### R-34. The reference table names every district and the missing crop — optional

> **Status, 14 December late night:** **Implemented**. `docs/refs/benchmark/2026-12-14-high-gen/`.

- **What:** two additions to BUILD-FLOW's "What we match" table:
  - a column linking each of the seven ruled districts to the category reference it
    is matched to, and to its card in `docs/design/DISTRICT-KITS.md`;
  - the neighbourhood frame of the board, saved as a crop. Today the
    "everyday neighbourhood streets" row points to `ref-residential-street.jpg`,
    which is the same street as image 2. The board's own neighbourhood frame (an
    evening mixed street with corner shops) exists only inside
    `ref-six-category-board.jpg`.
    The coordinator saves the crop as
    `docs/refs/benchmark/2026-12-14-high-gen/ref-neighbourhood-evening.jpg`.
- **Why it matters:** every hand-back has to name the reference its screenshot sits
  beside. Two categories pointing at one image hides the neighbourhood brief, and the
  district cards are not linked from the master plan at all.
- **System:** review. **Lane:** coordinator. **Depends on:** nothing. **Effort:** S.
- **Player gets:** nothing directly. Reviews get sharper.

---

### From the founder's links and the reference library (14 December, late night)

Sources: [`docs/research/founder-links.md`](research/founder-links.md) (his eight
links, each answered against the seven questions of §13) and
[`docs/research/library/`](research/library/README.md) (one reference file per
district type). Lane numbers follow BUILD-FLOW's eighteen-lane table. Each item is
written in the founder's format: problem, why it matters, the improvement, owner,
dependencies, effort, priority, player impact, how it is tested.

**Needs the founder's money or account:**

- **R-48 (Megascans): his own Epic or Fab account, and his ruling.**
- The Unity pack ($399) and a studio commission were studied and are **not
  recommended**. Nothing was bought, and no account was opened.

#### R-35. The city built in ordered stages, with leftover lots and a massing view — high

> **Status, 14 December late night:** **Carried**. W-04.

- **Problem:** our districts are data, but there is no fixed order of generation. A
  change to one street can leave lots, buildings and furniture out of step. Leftover
  land becomes gaps.
- **Why it matters:** the engine city demo's procedural rebuild works because its 18
  graphs run in a fixed order. Each stage reads only the stages before it, and the
  odd-shaped leftover lots become plazas, planting and parking. That is what keeps a
  generated city from looking generated.
- **The improvement:** `content/city/` runs nine stages, each a pure, seeded function
  with its own test:
  1. city shape;
  2. districts;
  3. streets by class;
  4. lots;
  5. leftover lots, which become plazas, pocket parks or car parks;
  6. buildings by family;
  7. roofs;
  8. hero buildings, held clear by an exclusion zone;
  9. silhouettes (the R-30 band).

  Plus a developer-only **massing view**: every lot as a tinted box with its family
  code, so a district's layout can be reviewed in one screenshot before art is spent.

- **Owner:** Lane 2, with Lane 10 for stages 6 to 8.
- **Depends on:** R-04 (one place registry). **Effort:** M to L.
- **Priority:** first of this section. Every new district (airport, estate, nightlife
  quarter, retail street, waterfront) is laid out through it.
- **Player impact:** a city where every corner has a reason to be there.
- **How tested:**
  - A vitest per stage: same seed, same output.
  - Every lot has an owner.
  - No leftover polygon larger than a bay is left unassigned.
  - Every street connects to the network.
  - Massing screenshots of each new district are reviewed beside its reference.

#### R-36. A facade grammar per architectural family — high

> **Status, 14 December late night:** **Carried**. W-02.

- **Problem:** kit version 1 is a set of buildings. The directive asks for variety:
  bungalows, townhouses, duplexes and villas, towers with distinct crowns, older-style
  streets at the same fidelity. It also says "Avoid repeating the same building model
  with only different colours".
- **Why it matters:** the engine city demo styles every building volume with a shape
  grammar: a base style, a separate top, and modules placed by rule. Variety then
  comes from recipes, not from more models.
- **The improvement:** `content/building/kit.ts` holds one grammar per family. A
  grammar has:
  - base, middle, top and corner rules;
  - the shopfront slot (R-31);
  - roof uses;
  - allowed materials.

  A building becomes a recipe, meaning a family plus a seed. Start with:
  - the four home families in `library/modern-residential.md`;
  - three tower families in `library/high-rise-commercial.md`;
  - one older-style frontage family from `library/pedestrian-retail-street.md`.

- **Owner:** Lane 10. **Depends on:** kit version 1, R-31. **Effort:** L.
- **Priority:** high, straight after kit version 1.
- **Player impact:** no two streets look the same, and every street still belongs to
  its district.
- **How tested:**
  - A test that no two adjacent lots share both family and recipe.
  - Every recipe's storeys match the scale table.
  - Each family is screenshotted at the four playing sizes beside its reference.

#### R-37. Crowds by distance: skinned near, vertex-animated in the middle, cards far — high

> **Status, 14 December late night:** **Adopted**. Lane 23 (LODs, streaming) with Lane 17.

- **Problem:** the references (the retail street, the nightlife boulevard, the
  airport) need dozens to hundreds of people in view. Skinned characters cost a draw
  call and a skeleton update each.
- **Why it matters:** the engine city demo does exactly this. Near people are fully
  rigged; far people are "vertex-animated Static Meshes". On a phone this is the only
  way to reach reference density.
- **The improvement:** Lane 17's crowd uses three bands:
  - **near** (about 12 people): skinned, animated and interactive;
  - **middle:** instanced meshes driven by **vertex-animation textures**. Walk, idle
    and sit cycles are baked once offline into a float texture and played in the
    vertex shader, one draw call per outfit set. WebGL2 supports reading textures in
    the vertex shader;
  - **far:** impostor cards.

  People move between bands with a short cross-fade.

- **Owner:** Lane 17, with Lane 3 for the baked clips.
- **Depends on:** R-10 (the clips), the cost harness (R-27). **Effort:** L.
- **Priority:** high. Phase 3 depends on it.
- **Player impact:** streets, malls and terminals that look busy without the phone
  stalling.
- **How tested:**
  - The cost harness reports draw calls and triangles with 200 people in view.
  - Band changes are invisible in a recorded walk-through at 844x390.
  - The near band never exceeds its cap.

#### R-38. One time-of-day rig: six pre-filtered skies blended by the sim clock — high

> **Status, 14 December late night:** **Carried**. W-05.

- **Problem:** the founder wants day, overcast, morning, golden hour, sunset and
  night as "a completely different atmosphere". Re-capturing the sky every frame, as
  the engine's sky light does, is too costly on a phone.
- **Why it matters:** in the engine's lighting docs, the sun, the sky light, the
  atmosphere and the height fog always agree. That agreement is what reads as
  quality.
- **The improvement:** Lane 2's pipeline adds:
  - **six pre-filtered environment maps** (dawn, morning, noon, golden hour, dusk,
    night), built once and **blended by sim time**;
  - one directional light for the sun or the moon, following the clock;
  - fog colour sampled from the sky's horizon, so fog and sky never disagree;
  - two scrolling cloud layers on the sky dome;
  - an overcast and a rain variant, driven by the weather state.
- **Owner:** Lane 2. **Depends on:** R-01, R-21 (the saved sim clock). **Effort:** M.
- **Priority:** high. It is the night identity (R-32) and the weather system's base.
- **Player impact:** the city changes with the hour, and every player sees the same
  hour.
- **How tested:**
  - Screenshots of one street at 06:00, 12:00, 18:00 and 22:00, beside the day and
    night references.
  - A vitest that the blend weights sum to one at every minute.
  - The cost harness shows no extra pass.

#### R-39. Interiors generated by building type and price band — high

> **Status, 14 December late night:** **Superseded**. Lane 26, homes by price tier.

- **Problem:** the directive asks that players can go into buildings and that places
  have their interiors. Hand-building a room behind every door cannot scale to a
  city.
- **Why it matters:** the browser open-world site the founder linked says "Every door
  opens onto an interior made to suit the building". It does this by generating each
  room set from the building's type. That is the right idea, and we have an interior
  kit (Lane 7) to fill it from.
- **The improvement:** each enterable building type gets a room-set recipe:
  - flats by price band;
  - offices;
  - shops by brand category;
  - cafés;
  - lobbies.

  Recipes are built from Lane 7's kit pieces and seeded per building. Hand-built
  hero interiors (Flat 3B, the Mend, flagship venues) override the recipe.

- **Owner:** Lane 7, with Lane 10 for the shells' door and stair data.
- **Depends on:** the interior kit, R-36. **Effort:** L.
- **Priority:** high, after the interior kit.
- **Player impact:** doors that open almost everywhere, onto rooms that fit the
  building.
- **How tested:**
  - A vitest that every recipe fits its shell, with clear paths from door to every
    seat and counter.
  - Screenshots of three generated interiors per type beside the hand-built heroes.

#### R-40. No pop-in: prefetch the destination when a journey is confirmed — medium

> **Status, 14 December late night:** **Adopted**. Lane 23 owns district streaming.

- **Problem:** the browser open-world site admits that "the first moment after you
  arrive somewhere new can look empty". R-27 streams districts in. Without a plan,
  ours would have the same moment.
- **Why it matters:** the founder's journey flow (first directive §9) has a confirm
  step and a transport choice. That gives us seconds, before the player arrives, to
  load what they will see.
- **The improvement:**
  - When the player confirms "Go here", Lane 15's route names the destination tile
    and the tiles along the way. The loader fetches them during the transition Lane 1
    owns.
  - Walking players prefetch one tile ahead in their direction of travel.
  - The arrival frame is never shown before its tile reports ready.
- **Owner:** Lane 15, with Lanes 2 and 1. **Depends on:** R-27, R-35. **Effort:** M.
- **Priority:** medium, before districts stream.
- **Player impact:** you arrive in a finished place, every time.
- **How tested:** a Playwright run on a throttled network profile travels to each
  district and asserts that the tile was ready before arrival. Screenshots of the
  first arrival frame.

#### R-41. Baked light for the big interiors — high

> **Status, 14 December late night:** **Carried**. W-19.

- **Problem:** the mall atrium, the terminal hall, the station concourse, the car
  park and the club are large spaces. Real-time lights in them cost too much on a
  phone, and without them the spaces look flat.
- **Why it matters:** in every reference for these spaces, the quality comes from
  soft bounced light and ambient occlusion. Those shells never move, so the light can
  be computed once.
- **The improvement:**
  - Bake light, AO and sky bounce for each static shell in **Blender, offline**, into
    a lightmap on a second UV set. three.js materials read it through `lightMap`.
  - One reflection probe per hall for its floor.
  - Emissive and bloom for signs and screens.
  - Real lights only near the player, on the high tier.
  - The bake is a script in `tools/`, so it re-runs when the shell changes.
- **Owner:** Lane 7, with Lane 2 for the pipeline and Lanes 10 and 11 for the shells.
- **Depends on:** R-28 (the intake). **Effort:** M.
- **Priority:** high, before the mall, terminal and station interiors are built.
- **Player impact:** big indoor spaces that look lit by daylight, not by a flat
  ambient.
- **How tested:**
  - The cost harness shows the texture memory per hall within budget (at most one 2K
    lightmap on mid).
  - Screenshots of the atrium at the four sizes beside the mall pages in the library.

#### R-42. A hero block per district — high

> **Status, 14 December late night:** **Carried**. W-02.

- **Problem:** a generated district can be consistent and still have nowhere that
  stops you.
- **Why it matters:** a web studio the founder linked pairs a 2,400-building
  generated city with one hand-modelled **hero block**: metre-accurate UVs, scanned
  materials and curated night lighting. The second directive's §14 says the same:
  "bespoke hero assets for important landmarks and visually prominent destinations".
- **The improvement:** every district names one hero block in its kit card
  (`docs/design/DISTRICT-KITS.md`): where the player arrives, where the map's photo is
  taken, and where screenshots are judged. It is modelled to the highest standard:
  bespoke facades, a hand-placed street and its own lighting. The kit recipes fill the
  rest. Start with:
  - Market Row's corner;
  - the estate's gatehouse street;
  - the retail street's closing landmark.
- **Owner:** Lane 10, with Lanes 2 and 11. **Depends on:** R-36. **Effort:** M per
  district.
- **Priority:** high.
- **Player impact:** every district has a place worth standing in.
- **How tested:** the hero block is the BUILD-FLOW gate frame for its district, shot
  by day and by night, at the four sizes, beside the district's reference.

#### R-43. One generator for viaducts, flyovers and elevated decks — medium

> **Status, 14 December late night:** **Superseded**. Lane 21 (bridges, elevated road) with Lane 14.

- **Problem:** the airport images show a monorail on a viaduct and a flyover
  system. Lane 14 needs elevated lines, and Lane 2 needs flyovers and bridges.
  Building them separately doubles the work and the look will drift.
- **Why it matters:** both the engine city demo (an elevated highway graph) and the
  browser open-world site (bridges lifted onto decks with piers and smooth ramps)
  treat this as one tool.
- **The improvement:** one spline-swept deck generator:
  - profiles for a box girder, a monorail beam, a road deck with parapets, and a
    footbridge;
  - piers placed every 25 to 30 m and dropped to the ground;
  - expansion joints;
  - ramps with transition curves;
  - collision for vehicles.
- **Owner:** Lane 14, with Lane 2. **Depends on:** R-35 (streets by class).
  **Effort:** M.
- **Priority:** medium, before the airport district.
- **Player impact:** trains and roads that fly over the city.
- **How tested:**
  - Every pier reaches the ground.
  - Clearance under the deck is at least 6 m over roads.
  - Ramps stay under the maximum slope.
  - Screenshots beside `ref-airport-terminal-monorail-viaduct.jpg`.

#### R-44. Water and shoreline as one shader — medium

> **Status, 14 December late night:** **Carried**. W-11.

- **Problem:** the waterfront, pools, the river and the ferry all need water. There is
  none today.
- **Why it matters:** a flat blue plane is the fastest giveaway of a cheap world. The
  shoreline is what reads: depth colour, foam and wet sand.
- **The improvement:** one water material:
  - two scrolling normal maps;
  - fresnel against the sky environment;
  - depth colour from a baked sea-bed height;
  - an animated foam line where depth nears zero;
  - the same shoreline distance darkening the wet sand.

  A pool variant (tiled floor, calmer normals) and a river variant (flow direction).
  Detail is in `library/waterfront-beach.md`.

- **Owner:** Lane 2, with Lane 18 for use. **Depends on:** R-38. **Effort:** M.
- **Priority:** medium, before the waterfront.
- **Player impact:** a beach and pools that look like water.
- **How tested:** screenshots of the beach and an estate pool at noon and dusk. The
  cost harness shows one draw call for the sea.

#### R-45. A nightlife sign and light kit — medium

> **Status, 14 December late night:** **Superseded**. Lane 13, with Lane 11's mark pipeline (R-33).

- **Problem:** the nightclub reference is layered signage: marquee bulbs, neon
  script, blade signs, LED walls, searchlights, cove lighting along floor lines.
  None of these exists as a reusable piece.
- **Why it matters:** the nightlife quarter is a new district and depends on these
  pieces. Without a kit, each venue would hand-make its signs, and the quarter would
  cost too many draw calls.
- **The improvement:** pieces driven from Lane 11's brand atlas (R-33):
  - a neon-script sign (an SDF outline from the brand's vector mark, emissive with
    bloom);
  - a bulb marquee (instanced emissive points along an outline);
  - an LED wall (a video texture, or a sequence from the events data);
  - cove-light strips along slab edges;
  - searchlight cones (additive, depth-faded).

  Each venue picks one form and one accent colour.

- **Owner:** Lane 13, with Lane 11 (marks) and Lane 2 (bloom budget).
  **Depends on:** R-33. **Effort:** M.
- **Priority:** medium, Phase 2 for the quarter.
- **Player impact:** a night district you can recognise from across the road.
- **How tested:** the quarter's signs fit in its draw-call budget in the cost
  harness. Night screenshots sit beside `ref-nightclub-district-signage.jpg` and
  `ref-nightlife-boulevard-neon-facades.jpg`, and no venue shares another's form and
  colour.

#### R-46. Junctions generated to real street-design dimensions — medium

> **Status, 14 December late night:** **Superseded**. Lane 21's road kit.

- **Problem:** roads need corner radii, stop lines, crossings with dropped kerbs,
  turn arrows, box hatching, drains, signal poles and a kerb with height. They must
  not be one country's system.
- **Why it matters:** the Global Street Design Guide (NACTO and GDCI, free online) is
  an international standard. It gives lane widths (3.0 m urban lanes) and small
  urban corner radii, which make junctions read as designed. One generator applies
  them everywhere.
- **The improvement:** Lane 2's street generator takes a street class and a junction
  type (signalised, zebra, roundabout, T) and produces:
  - the cross-section;
  - the kerb returns;
  - markings from one decal atlas;
  - drains every 20 to 30 m;
  - furniture placed by rule.

  Signals are wired to Lane 12's state (R-05). Detail is in
  `library/roads-junctions.md`.

- **Owner:** Lane 2, with Lane 12. **Depends on:** R-35. **Effort:** M.
- **Priority:** medium, Phase 2.
- **Player impact:** crossings, kerbs and junctions that look built.
- **How tested:**
  - A vitest that every crossing has dropped kerbs at both ends.
  - Signals at every signalised junction.
  - Screenshots beside `ref-rainy-downtown-taxi-sportscar.jpg` and
    `ref-downtown-crossing.jpg`.

#### R-47. Car parks as data the cars use — medium

> **Status, 14 December late night:** **Superseded**. The vehicle programme: Lane 12 owns parking, ownership and storage.

- **Problem:** kit version 1 has a multi-level car park. Lane 12 owns parking in use.
  Nothing yet says that a bay is a record: whether it is occupied, by whose car, and
  at what price.
- **Why it matters:** the directive asks for parking as part of the vehicle
  lifecycle, and for the map and the world to share one reality. A player who parks
  on level 3 should find the car there, and the map should know where it is.
- **The improvement:**
  - Lane 10's car park kit writes every bay (position, level, number) into content
    data.
  - Lane 12 fills bays from it, and saves the player's car to its bay.
  - Lane 15 adds "where is my car".
  - Barriers and pay machines charge through the real wallet.
  - Each level gets its own wayfinding colour and number.
- **Owner:** Lanes 10 and 12, with 15. **Depends on:** kit version 1, R-04.
  **Effort:** M.
- **Priority:** medium.
- **Player impact:** you always find your car, and it is where you left it.
- **How tested:**
  - A vitest that parking and reloading keeps the car in its bay.
  - No two cars share a bay.
  - The map pin matches the bay.

#### R-48. Megascans: a founder decision — needs his account

> **Status, 14 December late night:** **Waiting on the founder**. See "Waiting on the founder" below.

- **Problem:** the CC0 libraries are good but thin for scanned ground surfaces:
  asphalt, paving, kerbs, worn plaster.
- **Why it matters:** in November 2026, Epic made the Megascans library free on Fab,
  reported "for good", under the **Fab Standard License**. Fab's licence summary says
  usage "is not limited to Unreal Engine", and commercial use is allowed. The
  restriction is on redistributing assets "on a standalone basis".
- **The improvement:** two things only the founder can provide:
  1. **His own Epic or Fab account** (CLAUDE.md §11: accounts belong to ROOMATE and
     are never opened for him).
  2. **His ruling**, after the full Fab EULA is read, on whether a web game that
     serves textures to the browser is acceptable. Lane 9's proposal: use Megascans
     **surfaces only**, recompressed to KTX2 inside our own materials, logged in
     `ASSETS.csv`.

  Until he rules, CC0 sources only.

- **Owner:** the coordinator, to put it to the founder. **Depends on:** nothing.
  **Effort:** S to decide.
- **Priority:** medium. It raises the ceiling on ground quality.
- **Player impact:** ground and walls that look scanned, because they are.
- **How tested:** if he agrees, each surface goes through R-28's intake. Its licence
  line in `ASSETS.csv` is checked by the coordinator before merge.

---

## Incoming from the lanes

Ideas lanes add after a job land here, word for word. Lane 9 ranks them into the
queue at its next round and records the result above, keeping each lane's original
wording below.

### 14 December, later — Lane 24, the copilot's sheet

- **A shared "keep focus while typing" rule for in-game fields.** Nosy's field lost focus on
  every keystroke because the dismiss hook re-ran on a new close callback. `useDismissable`
  could take its callback through a ref so no caller can trip it. Small; Lane 5's file.
- **WASD stops at text fields, everywhere.** Nosy stops key propagation in its field;
  `input/useInput.ts` could ignore keys whose target is an input, which also fixes the
  chat field. Small; Lane 3 or Lane 5.
- **A fake-slow transport in the dev harness.** One switch in the dev panel that plugs a
  delayed transport into `setNosyTransport`, so the loading and error states can be shot
  and reviewed without the engine. Small.

### 14 December — Lane 23, the budget harness

- **A budget badge in every shot spec.** A helper in `tests/e2e/helpers/` that calls
  `window.__roomateBudget.sample()` after each screenshot and writes the row beside
  the PNG, so every proof pack carries its cost. Small; it makes the gate's numbers
  free for every lane.
- **Split the title from the game.** The title screen preloads `FlatGame`,
  `HouseScene` and `WornItems` (776 KB as served). A title that loads only itself and
  prefetches the rest after first paint gets the first screen up sooner on 4G.
  Medium; Lane 23.
- **A production "measure" build.** A build flag that keeps the `?at=` instrument and
  nothing else, so script time and heap are measured on minified code rather than the
  dev server. Small to medium; Lane 23, with a ruling on keeping it off Vercel.
- **A main-thread flame for the street.** The street spends about 120 ms of script a
  frame on the measuring machine against 23 ms in the flat. A Chrome trace of one
  frame, split by system (traffic, crowd, city life), would show which one to make
  cheaper far away. Small; Lane 23.
- **A cost trend.** Keep each CI run's `scenes.json` as an artifact and plot draw
  calls and triangles per scene over time, so a slow creep is seen before it becomes a
  failure. Medium.

### 14 December — Lane 24, the copilot

- **Nosy on the map.** A "Show on map" proposal opens Lane 15's map with the
  place pinned and its card open. Small once the map takes a place id; it is
  the most useful thing a lost player can be given.
- **"Why can't I?" answers.** When a key is greyed out (a shift not open, a
  till that refuses), a long press asks Nosy, which already knows the refusal
  reason from `canTakeShift`. Small; turns every disabled button into help.
- **One bindings table.** Move every keyboard and touch binding into
  `content/input/bindings.ts` so help, Nosy, the Den and any future rebinding
  read the same data. Medium; removes three hand-kept copies.
- **A daily "nosy note".** On waking, one optional line from Nosy built from
  the same knowledge layer ("The hall wants porters till noon. Rent in two
  days."). Small; replaces nothing, can be turned off with the hints switch.
- **Voice questions later.** Push-to-talk into the same text field, only where
  the browser does recognition on the device. Medium; needs a privacy ruling.

### 14 December — Lane 1, the Mend visit (ranked: R-21 to R-25)

- **A shared "people in a place" component.** `MendPeople` (sitters on rest
  anchors plus walkers on rounds) is exactly what the airport, the station
  and the hotel lobby need. Lift it to `world/people/` with the sitters and
  rounds passed in as data. Small; saves each place a copy.
- **Queue numbers that move.** The now-serving board and the ticket machine
  could show the player's own ticket number and step through the numbers as
  the list moves. Small, and it makes the wait readable at a glance.
- **A nurse walks the player to the bed.** When called, Pip leaves her round,
  stops beside the player and leads the way to bed one. Medium; the rounds
  planner already walks clear legs.
- **The sim clock saved with the game.** A reload starts the flat's clock over;
  the Mend now rebases a stay, but rent, shifts and flights all want one clock
  that survives a reload. Medium, touches `localGame.ts` (Lane 6 to review).
- **Get-well card in Papers.** The paid bill lands in the phone as a receipt
  with the itemised lines, so a player can see where 162 coins went. Small.

### 14 December — Lane 10, building kit v1

- **Buildings that fade in, not pop.** When a building changes tier, cross-fade
  the two merged meshes over a quarter second with a dither in the shader.
  Small; hides the one visible seam of the LOD.
- **Facade wear by district.** A per-district grime and streak map (rain
  streaks under sills, darker at the base) multiplied into the facade sets.
  Medium; the difference between "new render" and "lived-in city".
- **Window life at night.** Rooms already light by their own hours; let one
  in twenty flicker blue (a screen) and one in fifty switch on or off while
  the player watches. Small, shader-only.
- **A building inspector in the harness.** Click a building to list its
  doors, slots and floor shells as overlays, so lanes 7, 11 and 2 can check
  the seams by eye. Small; developer tool.
- **Shared rooftop life.** Rooftop items as anchors for Lane 17's city life:
  a worker at the plant, someone on a terrace at dusk. Medium; needs Lane 17.

## Lane 18 — recreation (14 December 2026, late night)

- **A jump video in the phone.** Record the jump's state every half second (it is
  already pure data) and replay it as a short clip with the chase camera in the
  phone's gallery. Shareable, costs almost nothing. Small to medium.
- **Weekly league nights.** Bowling on Tuesdays, five-a-side on Thursdays, with a
  table on the venue's board built from settled grades. Gives a reason to return on
  a day. Medium; data plus a board prop.
- **Personal bests per skill.** The settled grade and a few numbers (landing
  distance, lengths swum) kept per activity, shown on the Den's profile. Small.
- **Roommates come along.** A roommate with a high social or a fitness habit (the Gym
  Bro) books the same session and is on the court with the player, through the AI
  schedule. Medium; touches Lane 17's schedules.
- **Weather-aware suggestions.** In rain the phone's activity card leads with the
  indoor ones (pool, bowling, cinema). Small, reads the weather Lane 2 owns.

### 14 December — Lane 22, people at work (item 1)

- **Shift change you can watch.** At 07:00 and 19:00 the Mend's night nurse
  hands over to the day nurse at the desk: two raccoons, a clipboard passed, a
  yawn. The rota already knows the minute; the client needs a two-person beat.
  Small, and it is the single best proof that the city runs without you.
- **"Where is everyone?" on the phone.** A contacts card that says where a cast
  member is right now ("At Plot Seven until three", "Off today") from
  `atWorkState`. Lets a player find the Crypto Degen to talk to him. Small; Lane 4
  owns the phone.
- **A work-board pin for side jobs.** The cast's side jobs (flyers on Lantern
  Parade, the Saturday shelf job at the Green Crate) offered to the player as
  one-off shifts when the cast member is off sick. Medium; reuses `work/jobs.ts`.
- **Staff remember the player.** A keeper who has served you five times says a
  different greeting; a nurse who treated you asks how the arm is. Medium; the
  relationship store already exists.
- **The rota as a dev overlay.** A debug panel (dev builds only) with a week
  strip per workplace showing who is on, so lanes can see cover holes at a
  glance. Small; reads `auditRota`.

### 14 December — Lane 3, sleep, speckle, scale and the street camera

- **A camera debug overlay.** With `?debug=1`, draw the player's measured
  share of the screen height, the lens, pitch and distance in a corner, so
  every hand-back screenshot carries its own framing numbers. Small.
- **Get into bed from either side.** `lieStage` already sits him on the side
  he came from; a double bed could pick the free side when a roommate is in
  it, and two sleepers would lie side by side. Small to medium.
- **Story shots from the camera director.** Lane 8 can script establishing
  shots (a slow pull from the doorstep to the street camera) with
  `directShot` and an eased `releaseShot`; a few named presets in
  `content` (doorstep, over-shoulder, two-shot) would keep every scene's
  framing consistent. Small.
- **Read the scale table in the guards.** A unit test that walks every
  interior and building kit part and fails when a door, counter or seat is
  more than 5 cm off `SCALE`, so the world cannot drift back to two rulers.
  Small.

### 14 December — Lane 8, story missions

1. **Story trust you can see.** When a story choice moves a roommate's trust, a small mark rises over that roommate's head in the flat the next time you see them (a warm or a cool one), so the consequence is felt in the world, not read in a log. Small: the trust hook already knows the delta.
2. **Replay a finished chapter** from the pause hub, in a sandbox that does not pay twice and does not touch the live save, so players can try the other side of a decision (the directive asks for replay). Medium.
3. **Roommate voice barks on story lines.** Each raccoon gets three or four short non-word vocal sounds (a grunt, a sigh, a laugh) played under their dialogue lines, so scenes have voices without recorded speech. Medium: CC0 sourcing plus a small mapping.
4. **Story-aware remarks.** After `tab-paid` or `tab-home`, the Freeloader's idle remarks in the flat pick up a line about it for a day. Small: a flag check in the remark picker.
5. **A missions page in the phone.** One app that lists the chapter, the mission in hand and the ones done, so the story is findable from the phone as well as the HUD pill. Small to medium, Lane 4's phone frame.

### 14 December — Lane 12, vehicles and traffic

1. **Wet-road reflections of the lamps.** A stretched, soft quad under each lit headlamp and tail lamp, drawn in one instanced batch from the shape's light anchors, so a rainy night street glows the way `ref-rainy-downtown-taxi-sportscar.jpg` does without screen-space reflections. Small to medium; needs Lane 2's wetness value.
2. **Green-wave offsets.** Time each junction's cycle from its distance along the main street, so a car leaving a green meets the next one green at the street's speed. Small: one number per junction, and a test that a car on the main street stops less.
3. **Indicators from the route, not the steer.** Let the sim pick each vehicle's next lane a few seconds before a junction, so it signals before it turns and drifts to the right lane. Medium; it is also what lets cars turn at junctions instead of running rings.
4. **A parked car that pulls out.** Now and then a kerbside car indicates, waits for a gap and joins the traffic, and a moving one takes its place: the street stops looking like a car park. Medium; the parked list and the lanes already meet in `Traffic.tsx`.
5. **Paint by the light.** A per-kind paint "flake" value (metallic, pearl, solid) in the design sheet, read by the clearcoat shader, so a premium coupe and a city hatch do not shine the same. Small; one more channel in the batch colour.

## Lane 25 — identity, iconography and motion (14 December, late night)

1. **A shared-element hand-over for places.** When the player taps a place on the map, its card grows into the destination screen's header instead of a page slide, so the eye follows one object across the change. Medium: a small FLIP helper on top of the motion tokens.
2. **Press haptics tuned per family member.** Primary gets a firmer tick than secondary, the skip a soft double; still no sound. Small: a table in `ui/haptics.ts`.
3. **An in-game identity sheet at `#gallery`** that renders every icon at every step and every control in every state, day and night, so Lane 5 and the founder can review the whole family on one phone screen. Small: the gallery route already exists.
4. **Hour-tinted veil.** The flow veil and loading identity pick up the hour (a dawn warmth, a night blue) so a hand-over at night feels like the world dimming, not a black card. Small: one more token per `data-hour`.
5. **Icon audit by meaning.** Several glyphs mean the same thing in different screens (three clocks, two homes, two links); fold each meaning to one glyph. Small: a list in IDENTITY.md and a guard on the icon list.

### 14 December — Lane 29, sound library

- **A listening page in the dev tools.** `?debug=1` lists every catalogue entry with a play button, its level, source and licence, so the founder can audition the set on his phone. Small; reads `SOUND_CATALOGUE`.
- **Rain on what you stand under.** Under an awning, a bus shelter or the square's bandstand, the rain bed switches to drumming on a roof. Small with Lane 21's cover volumes; one CC0 loop.
- **Raccoon vocal barks.** Three or four non-word chitters per character (pleased, annoyed, startled) under emotes and story lines. Medium; CC0 animal vocals pitched per character, no words.
- **Night birds by district.** An owl over the square, a fox in Larkhill, gulls going quiet on the waterfront at dusk, each a night scatter in its district's timetable. Small once each night bed lands.
- **A day-one walla recording session.** One clean CC0 crowd murmur per density (light, busy, packed) checked for no intelligible words, so every crowded place shares a cleared base. Small; unblocks Lane 17's density hook.

### 14 December — Lane 16, the sound engine

- **A sound debug layer in the debug overlay.** Draw each emitter as a dot in
  the world (green voiced, grey virtual), the portals as boxes and the zone
  name in the corner, from `window.__roomateSound`. Small; makes every lane's
  emitter placement checkable on a screenshot instead of by ear.
- **Hear the next room before you enter it.** Sub-zones per room in the Mend
  and the terminal (reception and ward, landside and airside) with their own
  portal at each doorway, so a ward's hush opens as you step through. Small
  on the engine side, data from Lane 1.
- **Footsteps on the engine.** Move `Footsteps` from Howler to `playAt` at the
  raccoon's feet, so other players' steps are placed in the room and count
  against the voice cap. Small; one less decoded copy of each step.
- **A crossing that carries sound through it.** On a door crossing, keep the
  room you are leaving audible through the closing door for its hold time
  (a closed-door portal that shuts as the wipe ends). Small; the beds are
  already in phase across zones.
- **A hidden-tab end-to-end test.** Hide the tab with the Page Visibility
  emulation, check the probe's `contextState` is `suspended`, show it, check
  `running`. Small; acceptance line 9.

### 14 December — Lane 22, costumes drawn (item 2)

- **Skinned kit.** Bake the tabard, apron and gown as skinned meshes weighted
  to the spine and hips, so they bend with a lean and a turn instead of riding
  the chest joint rigidly. Medium; needs Lane 23's intake for the glTF.
- **Kit in the brand's colours.** Lane 11's uniform colours fed straight into
  the kit pieces per venue (one material per brand), so a burger counter and
  a chicken counter read apart at street distance. Small.
- **A clocking-on beat.** At the door, the worker takes the hat or tabard off a
  hook and puts it on (two seconds), so the costume never just appears. Small
  once Lane 3's reach clip exists.
- **Costume wear.** Dust on the site crew's hi-vis by the afternoon, a spill
  on the cook's apron by the dinner rush, both gone the next morning: the day
  shows on the clothes. Small; a decal per piece.

## Lane 18 — the sports centre (14 December 2026, late night)

- **Set counter on the treadmill console.** The console screen shows the goer's own
  time and distance from the station machine, readable in a close shot. Small.
- **Spotting.** A second raccoon stands behind a bench presser and helps the bar back
  onto the hooks: a pair interaction on the existing pair system. Medium.
- **Queue manners.** When every treadmill is taken, the waiting goer leans on the
  water cooler instead of standing in the aisle. Small; one anchor kind.
- **Pool lane etiquette.** Slow, medium and fast lane signs at the shallow end, and
  the swimmers sorted by pace. Small; data on the lane anchors.

## Lane 24b, 14 December: Nosy's engine

- **A shared limit store.** Move the per-player counters from instance memory to the
  `copilot_usage` table (one upsert that returns today's count), so limits hold
  exactly across Vercel instances. Small; one extra database call per model question.
- **An eval set before the key goes live.** Forty real questions with the knowledge
  answers as the expected facts, graded on "no invented fact" and "twelve words", run
  once against the real model to tune effort and the prompt. Small; costs a few cents.
- **Prompt caching that actually hits.** The system prompt and tools are fixed, but
  likely under the fast tier's minimum cacheable size. Measure
  `cache_read_input_tokens` on the first live day; if zero, fold the controls table
  into the cached prefix so it crosses the threshold. Small.
- **Brand facts in `find_place`.** When the brand bible merges, give each place its
  brand's one-liner and signature item, so "where's good coffee" can answer with the
  brand's own voice, still only from data. Small.
- **A "why this answer" tap.** Each card already carries its citations; a long-press
  could show "from the job board, 10:00" so players learn Nosy never guesses. Medium;
  needs Lane 24's sheet.

### 14 December — Lane 11, the brand bible

- **Receipts in the phone with the flat mark.** Every till purchase lands in Papers
  as a receipt drawn with the brand's receipt mark, its lines and the total. The
  pipeline already makes the mark; small once the till intent exists.
- **Loyalty stamps that are honest.** A card per café brand: the tenth coffee is
  free, and the stamp count is saved. A reason to pick Slow Pour over Grindshift,
  and it is a real saving (tested like a combo). Small to medium.
- **Brand adverts from the pipeline.** The media wall at Glasswharf, bus shelters
  and the phone's feed show ads composed from mark, palette, tagline and one menu
  line, so no advert is ever drawn by hand or off-brand. Medium.
- **Recognise it without reading.** A tiny quiz in the phone's city guide shows a
  flat mark and asks which place it is; a player learns the city's brands the way
  the brief wants (§12). Small, and a good test of whether the marks work.
- **Night price boards.** After 22:00, Still Open and Last Drop show a different
  hot-food board, from the same data with an `hours` field per line. Small.
- **A ticket number over the counter (Lane 11, 14 December night).** After an order at Forkyard the counter's screen shows your number and calls it when the food is up; you walk to collect. Medium: a small timer per order on the server.
- **Receipts in the phone.** The served orders the server already keeps (`receiptsKept`) shown as a receipt list with each brand's flat mark. Small to medium.
- **Tray in hand.** The raccoon carries a tray from the counter to a seat and the seat then plays the eating rest. Medium; reuses carrying.
- **Busy hours.** Queue length at each Forkyard counter follows the sim clock (lunch rush, dead mid-afternoon), from a per-brand curve in content. Small.
- **Window shopping marks.** Walking past a Glasswharf front shows the brand's mark and hours as a small world tag. Small.

## Lane 17 — city life (14 December 2026, late night)

- **Stop at the back of the line.** A walker who will pause at a busy kerb stops where the line ends rather than walking to the kerb and stepping back: plan the pause point from the post office before the walk arrives. Removes the last visible correction in the crowd. Small to medium.
- **Pairs walk shoulder to shoulder.** Groups with a 0.6 m in-group gap (CITY-LIFE §3) are the single biggest difference between our street and the retail reference. Medium.
- **A crowd heat strip in the debug harness.** Colour each pavement ring by people per metre at the current hour, so tuning `CROWD.posts` and the hour curve is looking, not guessing. Small.
- **Pigeons that scatter.** A seeded flock on each plaza that lifts when anybody walks through it: cheap, instantly reads as a real city, and gives the player something to run at. Small to medium.
- **Doors that people use.** The 0.4 s turn-and-fade at shop doors, with a bag on the way out, makes shops look trading from the street. Medium.

### 14 December — Lane 27, leisure

1. **A sunset swim hour.** Between 19:00 and 20:00 the roof's lights come up under the water, the bar plays one song louder, and a swim then restores more sanity than at noon. Gives the roof a reason to visit at a time. Small.
2. **Key card in Papers.** The live stay as a plum card in the phone's Papers (room, floor, checkout time), tapping it shows the route. Small, with Lane 4.
3. **The towel trick.** Leave a towel on a lounger and it is yours until you leave the roof; other guests walk past it. Comedy and a tiny territory game. Small.
4. **Hotel as a roommate escape.** When the flat's mood is bad, the phone suggests a night at the Overnight with the price shown; coming home the next day, the roommates react. Medium, with Lane 8.
5. **Lift with a view.** The roof lift house gets a glass back, so the last two floors of the ride show the skyline before the doors open. Small, once the moving car lands.

### Lane 26 (homes by price tier), 14 December late night

1. **Material swap per home in the kit** (Lane 7, small): apply `materialSwap(interior.id)` where `Scenery` paints, so one prop set gives every home its own materials. Biggest single visual gain for every home after Flat 3B.
2. **A viewing camera for homes** (Lane 3, medium): on arrival, a slow three-second glide across the room before the follow camera takes over, so a home is shown like a listing.
3. **Window light that follows the hour** (Lane 7 or Lane 2, small): the glazed wall's floor pool moves and warms with the sun, so the studio's balcony glass reads as glass.
4. **Home tours in the Go sheet** (Lane 15, small): homes grouped by tier with the weekly figure, so the ladder is visible before the Homes app exists.
5. **Lived-in drift** (Lane 32, W-10, medium): mugs and the laptop move between the table, the sofa arm and the balcony through the week, read from the sim clock.

### 14 December — Lane 28, landscape and planting

- **Trees that answer the player.** Walking through a hedge gap or under a low branch
  rustles it (a short shiver uniform on the nearest plants) and a leaf or two drops. Small:
  one uniform and a nearest-plant lookup; the sound is a world event, not a control.
- **Gardens that show who lives there.** Each home's planting reads from its owner's
  personality: the Boss's clipped and symmetrical, the Freeloader's overgrown with a
  dead pot by the door. Medium: a "tidiness" input to the rules, drawn from the homes table.
- **A gardening job.** The grounds worker trims a hedge module by module on a route
  (the hedge visibly grows and is cut back in sim days), and the player can take the shift.
  Medium, with Lane 22's people at work.
- **Seasons in the street.** Autumn colour and falling leaves in Riverside, blossom week for
  the cherries, snow lying on conifer whorls in Whitepine. Medium: a season tint per species
  and a crown-density uniform.
- **Lamp-lit trees.** At night, trees inside a street lamp's pool take a warm uplight on the
  crown's underside, as `ref-curved-villas-street-dusk.jpg` does. Small: the lamp positions
  as a uniform array in the plant material.

- **The queue hears the drop.** When a club's set reaches a cheer bar, Lane 17's
  queue outside sways and a few heads turn to the door. Small: the rig already
  knows the bar; one event out of the engine.
- **A light show on the bar clock.** Lane 13's lights pulse on the club's beat
  and flash on the drop, read from the same `startedAt` and tempo as the stems,
  so lights and music never drift. Small; one shared clock.
- **Night has weather too.** A wet night on Lampside: the night bed plus tyre
  hiss, rain on the club awnings, the queue under umbrellas going quieter.
  Medium; needs Lane 2's cover volumes.

### 14 December — Lane 33, free-asset sourcing

- **One material pass for photoreal props.** Poly Haven props are photoreal and the
  raccoons are stylised. A shared pass at intake (lower normal strength, a narrow
  palette shift, a soft rim) would pull them into one world. Medium; decides whether
  the Poly Haven shortlist can be used at all.
- **Text guard on candidates.** Several good models carry English words or a maker's
  mark. A field in the register ("carries text: yes, repaint needed") and a gallery
  filter would stop one slipping through. Small, Lane 34.
- **A founder download list in the gallery.** One page listing every candidate that
  needs a person: the Sketchfab logins, and the Kenney, Quaternius and OpenGameArt
  packs that turn AI agents away. He downloads once; the files drop into
  `candidates/<id>/` and the tools measure them. Small.
- **Lit-window facade for the skyline.** ambientCG Facade 021 A has an emission map:
  one material gives tower stand-ins lit windows at night. Small, Lanes 2 and 10.
- **CREDITS page from the register.** CC BY assets need their credit line shown. The
  register already stores it; generate `CREDITS.md` and an in-game credits screen from
  it at intake. Small.

### 14 December — Lane 34, the Asset Gallery

- **Proposal, not built: a player-facing "collection" view.** The gallery's viewer (orbit,
  zoom, saved angles, a raccoon for scale) is the same thing a player wants when deciding on a
  sofa or a car: turn it, see it beside a raccoon, read three facts, buy. Reuse `ModelViewer`
  as the 360° stage for the furniture shop, the dealership showroom (Lane 25's card) and a
  "things I own" page in the phone. It would read `packages/content` items, never the
  register. Medium; needs the main coordinator's yes, and Lane 25 and Lane 5 own the surfaces.
- **A decision session page.** Everything Shortlisted or conditionally approved on one page,
  grouped by the slot it fills, four angles each, with the approve and reject commands. Turns
  a review into ten minutes. Small to medium; queued as Lane 34 item 3.
- **Slots, not just assets.** Group by `replaces` and show the current placeholder beside its
  candidates, so the gallery answers "what is still a box?" as well as "what did we find?".
  Medium; queued as item 4.
- **The founder's shopping list, generated.** Paid and account-only candidates as one
  document with price and licence, rebuilt from the register, never typed. Small; item 5.
- **Before and after the intake.** The production file beside the source in compare, with
  bytes and triangles, so a simplification that hurt the silhouette is seen before a lane
  builds on it. Small once Lane 23's script lands; item 8.

### 14 December — Lane 33, free-asset sourcing

- **One material pass for photoreal props.** Poly Haven props are photoreal and the
  raccoons are stylised. A shared pass at intake (lower normal strength, a narrow
  palette shift, a soft rim) would pull them into one world. Medium; decides whether
  the Poly Haven shortlist can be used at all.
- **Text guard on candidates.** Several good models carry English words or a maker's
  mark. A field in the register ("carries text: yes, repaint needed") and a gallery
  filter would stop one slipping through. Small, Lane 34.
- **A founder download list in the gallery.** One page listing every candidate that
  needs a person: the Sketchfab logins, and the Kenney, Quaternius and OpenGameArt
  packs that turn AI agents away. He downloads once; the files drop into
  `candidates/<id>/` and the tools measure them. Small.
- **Lit-window facade for the skyline.** ambientCG Facade 021 A has an emission map:
  one material gives tower stand-ins lit windows at night. Small, Lanes 2 and 10.
- **CREDITS page from the register.** CC BY assets need their credit line shown. The
  register already stores it; generate `CREDITS.md` and an in-game credits screen from
  it at intake. Small.

### 14 December — Lane 30, the vehicle collection

- **A vehicle sized for a raccoon.** The raccoon stands as tall as a scooter is long, so a
  correctly scaled scooter looks like a toy under him (`docs/screens/lane30-vehicles/
game-nippa-biscuit-2-kerb-844x390.png`). Give each model a draw scale agreed with
  Lane 3's world scale, checked by a test that seats the rig on every model. Small; it
  changes how every two-wheeler reads.
- **"Get on", not "Get in", for two wheels.** The prompt says "Get in" with a car icon
  for a scooter. One word and one icon by `form`. Small, Lane 12's prompt.
- **A turntable on the forecourt card.** The card shows a still PNG per kind. The same
  `buildVehicle` the street uses can turn slowly in the card, in the paint the player is
  about to pay for. Medium, with Lane 25.
- **Headlamps that light the road at night.** The lamp anchors are in the contract; a
  cheap projected pool of light under each owned vehicle at night would do more for the
  night look than any mesh. Medium, with Lane 2.
- **The HUD's coin chip should read the same purse the forecourt charges.** In the proof
  the forecourt took the price from the saved purse while the street's chip showed 250.
  One balance on every screen. Small, but it is the money rule.

## Lane 10, the vertical kit (14 December 2026, late night)

- **Ride-along lift camera.** When the raccoon steps into a car, the camera eases to a fixed corner of the car and the floor display ticks up; doors open on the new floor. Turns a portal fade into a moment. Medium.
- **Lift etiquette gags.** NPCs hold the doors, press every button, or wait for the next car; the machine already has `liftHoldDoors` and car calls. Small, with Lane 17.
- **Glass atrium lift in the mall.** The kit's `glazed` bank in Lane 20's atrium, cars lit at night, seen from the food court. Small once the mall shell lands.
- **Escalator ride.** Inclines already carry speed: let a raccoon stand still and be carried, with a hand on the rail. Small.
- **Floor directory on every lobby totem.** Read the shaft's plate and each floor's place names onto the totem's lit face. Small.

### 14 December — Lane 1, the airport flight flow

- **Gate announcements that use the board.** When a group is called, the gate's
  departures row blinks and a soft chime plays once; a raccoon not at the gate
  gets a phone nudge. Small: the call time already exists (`groupCalledAt`).
- **A dropped bag you can watch.** The tagged case rides the belt behind the
  desks into the flap tunnel, with the player's tag colour on it. Small to medium.
- **Missed flight, kindly.** Gate closed: Marlo rebooks onto the next departure
  for a small change fee, paid through the wallet, never silently. Medium.
- **Security trays with your stuff.** At the pass gate, the player's worn
  accessories appear in a grey tray on the belt and come back on the far side.
  Medium; reads as care and costs no new art.
- **Window seat or aisle.** The seat map sheet offers a free choice in Comfort
  and a small fee in Economy; the seat feeds the in-flight scene. Small once the
  seat map lands.

### Lane 26 (homes by price tier), 14 December late night

1. **Material swap per home in the kit** (Lane 7, small): apply `materialSwap(interior.id)` where `Scenery` paints, so one prop set gives every home its own materials. Biggest single visual gain for every home after Flat 3B.
2. **A viewing camera for homes** (Lane 3, medium): on arrival, a slow three-second glide across the room before the follow camera takes over, so a home is shown like a listing.
3. **Window light that follows the hour** (Lane 7 or Lane 2, small): the glazed wall's floor pool moves and warms with the sun, so the studio's balcony glass reads as glass.
4. **Home tours in the Go sheet** (Lane 15, small): homes grouped by tier with the weekly figure, so the ladder is visible before the Homes app exists.
5. **Lived-in drift** (Lane 32, W-10, medium): mugs and the laptop move between the table, the sofa arm and the balcony through the week, read from the sim clock.

### 14 December — Lane 34, the Asset Gallery

- **Proposal, not built: a player-facing "collection" view.** The gallery's viewer (orbit,
  zoom, saved angles, a raccoon for scale) is the same thing a player wants when deciding on a
  sofa or a car: turn it, see it beside a raccoon, read three facts, buy. Reuse `ModelViewer`
  as the 360° stage for the furniture shop, the dealership showroom (Lane 25's card) and a
  "things I own" page in the phone. It would read `packages/content` items, never the
  register. Medium; needs the main coordinator's yes, and Lane 25 and Lane 5 own the surfaces.
- **A decision session page.** Everything Shortlisted or conditionally approved on one page,
  grouped by the slot it fills, four angles each, with the approve and reject commands. Turns
  a review into ten minutes. Small to medium; queued as Lane 34 item 3.
- **Slots, not just assets.** Group by `replaces` and show the current placeholder beside its
  candidates, so the gallery answers "what is still a box?" as well as "what did we find?".
  Medium; queued as item 4.
- **The founder's shopping list, generated.** Paid and account-only candidates as one
  document with price and licence, rebuilt from the register, never typed. Small; item 5.
- **Before and after the intake.** The production file beside the source in compare, with
  bytes and triangles, so a simplification that hurt the silhouette is seen before a lane
  builds on it. Small once Lane 23's script lands; item 8.

### 14 December — Lane 33, free-asset sourcing

- **One material pass for photoreal props.** Poly Haven props are photoreal and the
  raccoons are stylised. A shared pass at intake (lower normal strength, a narrow
  palette shift, a soft rim) would pull them into one world. Medium; decides whether
  the Poly Haven shortlist can be used at all.
- **Text guard on candidates.** Several good models carry English words or a maker's
  mark. A field in the register ("carries text: yes, repaint needed") and a gallery
  filter would stop one slipping through. Small, Lane 34.
- **A founder download list in the gallery.** One page listing every candidate that
  needs a person: the Sketchfab logins, and the Kenney, Quaternius and OpenGameArt
  packs that turn AI agents away. He downloads once; the files drop into
  `candidates/<id>/` and the tools measure them. Small.
- **Lit-window facade for the skyline.** ambientCG Facade 021 A has an emission map:
  one material gives tower stand-ins lit windows at night. Small, Lanes 2 and 10.
- **CREDITS page from the register.** CC BY assets need their credit line shown. The
  register already stores it; generate `CREDITS.md` and an in-game credits screen from
  it at intake. Small.
- **The queue hears the drop.** When a club's set reaches a cheer bar, Lane 17's
  queue outside sways and a few heads turn to the door. Small: the rig already
  knows the bar; one event out of the engine.
- **A light show on the bar clock.** Lane 13's lights pulse on the club's beat
  and flash on the drop, read from the same `startedAt` and tempo as the stems,
  so lights and music never drift. Small; one shared clock.
- **Night has weather too.** A wet night on Lampside: the night bed plus tyre
  hiss, rain on the club awnings, the queue under umbrellas going quieter.
  Medium; needs Lane 2's cover volumes.

### 14 December late night — Lane 1, the desk and the shell

- **Window or aisle at a glance.** Mark seats A and F with a small window
  edge and C and D with the aisle on the seat map, and add a "Window" quick
  pick that takes the first free window seat. Small; reads `SEAT_LETTERS`.
- **Seat-mates.** A taken seat next to yours shows which raccoon sits there
  once aboard, so the in-flight scene seats the same faces. Medium; needs
  the in-flight scene and a seeded passenger list per flight.
- **Pass in the hand.** At the gate, the raccoon holds up a pass prop while
  the agent scans it, with the scanner's green light. Small; one prop and
  one clip (Lane 3).
- **Gate change.** A seeded one-in-ten chance that a flight moves gate after
  check-in: the board flashes, the pass chip updates, and the old gate's
  agent sends you on. Small in the sim; the wrong-gate refusal already
  exists.
- **The roof from inside.** A camera rise when the player stands still in
  the concourse for a few seconds, framing the vault and its glazed crown.
  Small, but it is Lane 3's camera to change.

## Lane 24b, 14 December: the eval and shared limits

- **Grow the eval from real questions.** Once the model is live, sample question lengths and topics from the usage counts (never the text) to see which topics players ask most, and add cases there. Small.
- **A nightly mocked eval report.** Write the eval summary to `docs/screens/copilot/eval.txt` in CI so a drop in "model answered" shows up in review. Small.
- **Limit headers for the sheet.** Return the remaining model questions for the minute in the stream's first event, so Nosy can say "two more this minute" before the player hits the wall. Small; Lane 24 draws it.

## 15 December 2026: from the visual reboot (docs/design/VISUAL-REBOOT.md §4)

1. Photo mode: free camera, depth of field, filters, share card. Medium.
2. Weather that changes the city: wet reflective roads, puddles, umbrellas. Medium.
3. A live city layer: timetabled buses, trams, aircraft overhead, delivery bikes, performers, pigeons. Large.
4. Hour-by-hour lighting signatures with matching LUTs and sound beds. Small.
5. A drone fly-in when arriving in each district. Small.
6. Lived-in interior kits driven by the sim's real state. Medium.
7. A road and traffic kit with engineered junctions. Medium.

## 15 December 2026: from the districts (DISTRICTS agent)

1. **A ride the tram moment.** The raccoon boards at the halt and the chase camera rides along the coast to the next district: travel as a scene, not a loading screen. Medium.
2. **District arrival cards.** A two-second drone fly-in with the district's invented name in the game's type, on first visit only. Small.
3. **Shared hedgerow and field kit.** The coast's fields and hedgerows could fill the edges of every district map so no edge ever shows void. Small.
4. **Golden-hour photo spots.** Each district marks one spot and one hour when it looks its best, and the phone camera app hints at it. Small.
5. **Timetable sound.** The crossing bell, tram brakes and the door chime, keyed to the sim's tram times, so you hear the tram before you see it. Small.

## CITY (Agent 4), 15 December 2026

- **Per-tower reflection probes for the hero towers.** One extra cube bake from the hero's own position, so its glass mirrors the street it stands on rather than the district's middle. Small.
- **Facade detail textures from ambientCG** (stone, brushed metal, glass grime) layered over the painted tiles with a second UV scale, so a facade holds up at two metres as well as two hundred. Medium; on Systems' texture loader.
- **A "hero vantage" camera list per district** used by the proof pack, the drone fly-in and photo mode alike: one place where the best frames live. Small.
- **Lit-window animation at dusk:** rooms switch on floor by floor over half an hour of sim time instead of all at once. Small.
- **Skyline LOD:** ring towers past 300 m drawn as impostor cards baked from the real geometry, freeing budget for density nearer the street. Medium.

### From AIRPORT (15 December 2026)

1. **Watch the plane you just boarded take off.** After boarding, a short drone shot follows your aircraft from push-back to take-off, on the real airfield clock. Small.
2. **A window seat.** The gate seats by the glass get a "watch the planes" sit that slowly drifts the camera toward the apron. Small.
3. **Arrivals meet-and-greet.** Roommates waiting at the arrivals hall when a friend's flight shows "Landed", with the board as the cue. Medium.
4. **Lost bag comedy.** Your bag fails to come out on the belt the board names, and you have to go to the desk. Medium.
5. **A night airfield.** Apron floodlights, runway edge lights, beacon on the tower and aircraft strobes, all on the same clock. Small to medium.

## 15 December 2026, CHARACTERS (Lane C)

1. **Reaction chains from the director.** When something funny happens near raccoons (a slip, a burnt pan), each one in sight picks a reaction from his temperament (laugh, facepalm, double take) on a short random delay, so a room reacts as people do, one after another. Small, all in place: `duetAt` plus a reaction table.
2. **Speech-mark faces in chat.** A typed emote in multiplayer chat (`:angry`) sets the sender's expression for three seconds, so players can pull faces at each other. Small.
3. **Face close-up on a punchline.** For a comedy beat the camera eases in a step and back out, so the expression reads on a phone. Small, camera-side.
4. **Sauce, crumbs and toothpaste.** The face shader already smears sauce; add crumbs and a toothpaste ring for breakfast and bathroom gags. Small.
5. **Duets for three.** The thief, the one who catches him and the one who walks in late: a third part per beat in the duet table. Medium.

### From LOOK (Lane B), 15 December 2026

1. **Photo mode on the directed stager.** The same clock and glide that film the pitch let a player scrub a recorded bit and frame a still. Small.
2. **Bake an AO lightmap for each flat's shell** (walls, floor, fixed fittings) in the asset pipeline, swapped onto `.lightMap` at load: contact darkness in corners at no run-time cost on phones. Medium.
3. **Fridge door shelves and a door-mounted light** so the open fridge reads as full from the cutaway camera, not only its back shelves. Small.
4. **Directed scenes as unlockable "flat memories".** Each comedy bit the flat has lived through replays as a short directed scene from its memory log. Medium.
5. **Weather through the window follows the world clock** (snow, rain, clear), using `WinterView` as the first case. Small to medium.

### From Lane A, the city in winter (15 December 2026)

1. **Snow that remembers footsteps.** A small trail texture around the camera where raccoons walk, so a path shows across a snowy square and fills in again. Medium.
2. **A street gag picked by who is out.** The street story picks its comedy beat from the library by which flatmates are standing on the pavement, so the slip lands on whoever is the most fun to watch fall. Medium.
3. **Snowball duet.** A new duet kind, `snowball`: one throws, the other ducks or takes it in the face, with the "surprised" then "smug" expressions. Small, on Lane C's duet system.
4. **Season switch on the phone's weather app.** The founder or a tester flips summer, rain and snow live, with the same grade and slush uniforms. Small.
5. **Film mode as a photo mode.** The film camera's spline keys, set by hand in the game, become a share clip a player records of their own street. Medium.

### From Lane A, city polish round 2 (15 December 2026)

1. **Hero corners for every landmark.** `HERO_CORNER` as a list, one per landmark the player calls home or visits most, so each gets real windows and its own front door. Small per corner once the first exists.
2. **Windows that switch on as you watch.** The hero rooms follow `paneGlow`'s own evening, so lights come on one by one at dusk on the windows a player is actually looking at. Small.
3. **A face at the window.** Now and then a raccoon silhouette crosses a lit hero room, or a curtain twitches when the slip gag happens below. Small, and pure comedy.
4. **Shop interiors from the sim.** The fitted shops' painted interiors come from the shop's real kind (bakery, café), and the café's queue shows through the glass. Medium.

### From Lane C, sound (15 December 2026)

1. **A voice picker in the character creator.** Each raccoon's voice is six numbers in content already. Let the player nudge pitch and pace with two sliders and hear a line. Small; it uses `renderVoice` as it is.
2. **Babble on typed chat.** Online players' chat bubbles spoken in their raccoon's voice, with a mute in settings. Small; `NetSpeechLayer` would call the same `speak`.
3. **Footsteps from the real floor.** The flat's footsteps read the floor under each raccoon (rug, tile, wood) from the room plan, not one floor for the scene. Medium.
4. **A sting family for every comedy beat.** Pratfall, reveal, awkward silence and smug win, each with three takes built in code and tuned by ear with the founder. Small to medium.
5. **A sound pass on the clip tool.** The comedy clips players share carry the same mixed track the films do: the film tool's mixer run on the replay's timeline. Medium.

## 15 December 2026: recommendations lane (Agent F), the best 20

These are taken from `docs/RECOMMENDATIONS.md`, which has the full list (260 items, each with its screenshot and how to build it). Each one below either changes scope or is a big system, so it waits for a yes.

1. **CH-01 Tail and ear bones on every raccoon.** Add a scripted tail chain and ear joints, with spring-driven wag, tuck and ears back. The tail and ears are a raccoon's best acting tools, and the rig has neither. Large.
2. **CH-02 A fur material with normal, roughness, sheen and rim.** Ends the shingled, pine-cone fur in close shots. Medium.
3. **CH-14 Mouths that move with the voiced lines.** Bake visemes from the ElevenLabs files into a mouth-open uniform. Medium.
4. **CH-05 Eye contact and listening nods** in every scene. Medium.
5. **MA-01 Townsfolk at the raccoons' finish and adult scale** (ruled: they stay; Lane C is on it). Large.
6. **AP-14 An airliner cabin as a place:** rows, bins, blinds, crew trolley, and a window showing the real airfield. Large.
7. **CA-01 A hero car interior with face cameras** and the tail-in-the-door gag. Large.
8. **NI-01 The Deep End's interior,** a club in drained Victorian baths. Large.
9. **CO-01 A comedy trigger table,** so the library's scenarios fire on their own from sim state. Large.
10. **CO-05 Fridge ownership and a food-theft economy.** Six library gags run on this one mechanic. Medium.
11. **CO-10 Burnt toast to fire alarm to the whole building out in the snow.** Medium.
12. **LU-01 Daily schedules for every named raccoon,** by personality. Large.
13. **LU-06 Staff work loops in every place,** as one content type. Large.
14. **LU-07 Thirty crowd micro-stories** that play out near the camera. Medium.
15. **SO-01 Airport radio chatter and ground dispatch,** keyed to the airfield clock (the founder asked for this). Medium.
16. **UI-08 A social feed app** in the phone for clips, photos and auto-posts. Large.
17. **UI-12 Photo mode.** Medium.
18. **CO-18 Clip it:** re-render the last 8 seconds of a comedy beat as a shareable MP4. Medium.
19. **LU-10 A flat creator and a scene director** for player-made comedy. Large.
20. **PT-01 A dated contact sheet of every area at four sizes** on every run, so regressions and progress show in one image. Medium.

## 15 December 2026, Lane B

- **Dressing that arrives room by room.** `LATE_DRESSING` brings the whole flat's dressing in at once, six seconds after the player is in. It could instead dress the room the player is in first, then the rooms next to it. Phones would never fetch the far rooms' plants until someone walks there. Small: one ordering by room distance inside `LateDressing`.
- **Tuesday walks between her spots.** She fades between spots today. With the 16 clips and the flat's nav grid she could walk the floor path, with a jump clip onto the sofa or the worktop. Medium.
- **Charge the cat's costs in the game loop.** The pet sim already returns drain, mess, money and larder deltas. Wire them into `localGame` beside the household step, and add a phone line for a raid. Medium; needs a DECISIONS line because it changes the economy.
- **A splashback and shaker fronts as kit pieces.** The kitchen unit model's diamond-pattern fronts read as a placeholder. A kit run with shaker fronts and slim pulls (plus a tiled splashback panel) would let every home's kitchen use it. Medium (Lane G intake).
- **Window views with real duplex fronts.** The duplex-row view is still boxes. Pull two or three kit house fronts (roof, windows, a tree) into the view ring, within the 20k-triangle phone budget. Medium to large.

## 15 December 2026: Lane H (frontend identity), after the motto

1. **The stamp on the clip.** When a shared clip contains the sting that earned a "Never smooth." stamp, stamp the same frame in the video, so the brand moment travels with the joke. Small; `recordClip.ts` already draws a frame per tick.
2. **A calm-to-chaos camera grammar.** Interface-driven camera moves (entering a room, opening the phone) ease on the smooth curve; comedy catches cut or snap on chaos. One easing helper shared by the UI and the camera rig. Medium; needs Lane A to agree on the rig's side.
3. **Personality-specific stamps.** The Freeloader's bits stamp "Never smooth." in a lazy slant, the Boss Lady's in a hard upright: one stamp, five inks. Small, but only if the founder wants more than one stamp voice.
4. **Haptic signature for the motto (no sound).** A long soft pulse for smooth transitions on Android, a quick double tap for a chaos beat. Small; respects the silent-controls rule because it is touch, not sound.
5. **A loading line that knows the flat.** One calm line in four picked from the save ("The sink can wait. It has waited since Tuesday.") using real flat state, never invented. Medium; reads `flatSave` the way the front door's glance does.

## Lane H, 15 December night

1. **Nameplates that fade after two seconds** (S). Show a roommate's name only when you meet them or come near, then let it go; clears faces in the middle of the screen (UI-186).
2. **A "safe zones" overlay in dev** (S). `?debug=1&zones` draws the thumb arcs, the middle ninth and the top strip, so every lane can see the HUD rules while it works.
3. **A per-model retry** (S). A `ModelBoundary` that failed retries once after 20 s, then stays quiet; a dropped chair on a flaky train comes back without a reload.
4. **A clip preview on the Clip sheet** (M). Play the recorded file in the sheet with the end card, before Share, so the player sees what goes out.
5. **The raccoon gag of the first-run beat, in 3D** (M). One of the title's cast trips on the kerb on the twist line, in place of the portrait popping up.

## Lane H, 16 December

1. **A quest-moment still in e2e** (S). Force a quest win through `?debug` and shoot the gold moment at four sizes, so the pill's best beat is never untested.
2. **Short labels for the hotbar at Larger text** (S). Give each Home key an optional short label ("Kerb" for "The Kerb") used only when the full word does not fit, measured, never guessed.
3. **One "fits the screen" helper for every shot spec** (S). The page-never-scrolls check from `larger-text-shots.spec.ts` as a shared helper, run at all four sizes in every screenshot spec.
4. **A light-finish pass for the remaining dark sheets** (M). Settings and Home still wear the night glass while the order, recap and trip sheets are paper; one finish across all of them.
5. **Saved quest record on the server** (M). `roomate.quests.v1` moves to the room state once rooms persist, so a quest paid on one device is not paid again on another.
6. **A helmet-off rider for nights out.** A model variant (or a texture swap plus a head) so the delivery rider can dance. Medium.
7. **A camera glance to the door when the landlord knocks.** Half a second towards the hall, then back: the knock lands. Small.
8. **soften-fur on the rest of the cast's backs.** The same tuft calming at a lower strength wherever a back reads scaly in the flat light. Small.
9. **A save fixture switch for proofs** (`?fixture=rent-owed`), so screenshots of late-game states need no save surgery. Small.

## Lane A, 16 December (station aerial and city detail)

- **A shared street-light kit.** The station's lamp columns, warm pools and lit tree bases are now one small pattern in `rail/Surroundings.tsx`; lifted into the road kit, every district gets the same lit streets at night from its road network. Medium.
- **Penthouses and roof signs at night.** A lit top floor or a rooftop sign on a few towers per block, so the night skyline has landmarks, not only lit flats. Small.
- **Taxis in a fleet colour.** The rank taxis use the procedural taxi's first paint and read white from the air; a fleet livery (one colour, the roof lamp lit) makes them read as taxis at any distance. Small.
- **Windows that switch off through the night.** Drive `TOWER_ROOMS.occupancy` from the sim clock, so flats go dark one by one after midnight and come back on at dawn. Small to medium.

## Film 2 agent, 16 December (the city at night, and the lift)

- **The lift cabin as the in-play ride.** Draw `LiftCabin` full screen during Number 14's ride, the player's raccoon and whoever rode with him inside, in place of the floor-indicator card. The machine and the cabin are built; this is the camera and the cast. Medium.
- **Lift etiquette as comedy systems.** Roommates who hold the doors for you (or do not), a Freeloader who presses every floor when he is bored, a mirror they check themselves in. Each is a small behaviour on the cabin's press calls. Small each.
- **A camera rail checker for the films.** Ray-test every film camera key and the path between keys against the street's buildings at build time, so an aerial can never skim a roof (the first city aerial did). Small.
- **Render farm for the films.** Frame-stepped swiftshader renders take 1.5 s a frame on a shared machine and crash when three films render at once. A cloud sandbox per shot would cut a three-hour film to twenty minutes. Medium, needs an account.
- **Landing dressing per floor from data.** The lift landing knows G and 3; read the building's floors (`NUMBER_14_STOPS` and their places) so every landing is dressed from what is behind it, taped-over first floor included. Small.

## Film 3, 16 December (Take Off)

1. **A coastal lineside for the ride to Gull Point** (M). `Lineside` draws the city either side of every line; a lineside chosen by destination (sea wall, beach huts, the water at the window) would make the Gull Point ride the postcard the founder asked for, in the game and in the films.
2. **A film cut list as data** (S). Each film set's shots, extras and sound cues keyed to one list of cuts, so inserting a beat moves everything after it without shifting numbers by hand in six files.
3. **Glass the coast tram's windows** (S). The tram draws its windows opaque, so nobody can be seen riding it; real glass makes every tram in every district read as full of people.
4. **Steam off sunburn in the cold, in the game** (S). The film's steam sprite on any sunburnt raccoon who walks into snow or sleet: a free, readable gag the street can play on its own.
5. **A "find your seat" highlight on trains and planes** (S). A soft gold outline on the seat the ride walks you to, so the player always knows the seat is theirs before they sit.

## Flows builder, 16 December (train, plane, car)

- **Passengers in the hero car on the real street.** The film trip seats four, but in the game he always drives alone. Flatmates who are home could hop in on a "Lift?" prompt, using the same `tripAt` choreography for the back doors. Medium.
- **A "next stop" strip in the carriage.** A lit line diagram over the doors, ticking along with `trainRideAt`'s `runM`, so the ride reads as going somewhere even with the window out of shot. Small.
- **The trolley comes to his row.** In the flight's cruise the crew stops at his row, he takes a cup (`fizz-can` or tea), and it goes on the tray. This is a real purchase only if the fare did not include it. Medium.
- **Station and cabin sound beds.** The train ride has no sound yet: add `trainRun` scaled by speed, `trainDoorChime` at both stops and `trainBrakes` on the run in. Small.
- **Lift riders in Glasswharf.** People who ride the glass lifts with the car (floor height from the lift machine), so the lifts are never empty boxes going up and down. Medium.

## Second unit, Film 1, 16 December (physical actions)

1. **A roommate who sweeps when the floor is bad.** Roommate AI already picks chores; weight Sweep Floor by the worst patch's dirt, and have the crumbs move for him as they do for the player (the store needs his progress). Small.
2. **Footprints in the hall on sleet days.** Wet prints from the door that dry over an hour, and that only the mop takes away. Reuses the crumb instancing. Medium.
3. **The AC remote as a thing in the flat.** One remote, on the coffee table, that someone has to hold to use: two raccoons reaching for it is the gag, and the game gets a reason to argue about the temperature. Medium.
4. **Dust under the rug.** If a raccoon sweeps on the rug and the dustpan phase is interrupted, the pile goes "under the rug" and comes back as a smell bubble a day later. Small, and very on-brand.
5. **Hold-to-sweep on touch.** On phones a long press on Sweep plays the strokes for as long as the thumb is down, so you feel the crumbs move. Small.

## 16 December 2026: places lead

1. **The restaurant takes your order.** A seat mark becomes a sit-down: tap a free table, a waiter raccoon brings that restaurant's own tableware (the pizza board, the noodle bowl and its steam) and the bill lands in the shared expenses. Medium; the seats, tables and tableware are already there.
2. **The supermarket shelf runs out.** Once the shop flows are declared, a price strip under an empty facing shows a gap until the restocker's trolley comes by, and a roommate sent for milk can find none. Small on top of the flows.
3. **Market-hall closing time.** After 18:00 the stall awnings roll up, crates stack on the counters and the fishmonger hoses the tile. The same props, a second pose. Small.
4. **Receipts as comedy.** The corner shop's till prints a receipt prop that the roommates can leave on the fridge ("who bought 4 energy drinks at 2 am"). Small, and it ties to the shared-money gags.
5. **A lighting probe for the mall's units.** A debug view (`?glow=1`) that tints each unit by its fake-light coverage (pools, glow, dusk), so a dark or flat shop shows at a glance before a still is shot. Small, and it is a tool for the team.

## Lane 1, 16 December (city brands and towers)

1. **Keyhole Lettings' office on the Row** (M). The landlord's head office is the tallest tower; a small walk-in branch on the Row where rent is paid would tie the skyline to the rent loop.
2. **Rent-day countdown on the curved screen** (S, once the screen exists). The corner screen counts down to rent day in the landlord's gold, between the adverts.
3. **Your tower's name on your papers** (S). Residence plates name the homes; show the name of the building a player lives in on their lease and their map pin.
4. **Crowns light up by height at dusk** (S). Tower crowns and roof signs come on in groups, lowest first, so the skyline switches on in a wave rather than all at once.

## 16 December: selling the game before anyone plays

- Cut-downs of Film 4: a 15 s hook and a 30 to 45 s cut, plus vertical 9:16 versions for short-video apps. Small once Film 4 exists.
- A waitlist on the landing page: email sign-up for early access, confirmed through Resend. Builds a launch list. Small.
- The landing hero plays a looping muted clip from Film 4. Small.
- A "pick your raccoon" teaser on the landing page that saves your choice for when the game opens. Medium.
- Invite rewards: invite a friend who joins and you both get a cosmetic (never money). Small.
- A shareable raccoon card: your raccoon, username and flat, as an image to post. Small.
- A press and creators page: trailer, stills, logos and a short fact sheet. Small.
- A launch-night event in the city: fireworks over the skyline, everyone online gathered at the crown. Medium.

## 16 December: accounts (lane 7)

1. **"Continue as @pebble" on a known browser after the ten days.** The username stays in this browser and the password box opens already filled in by the password manager: one tap back in, not a full sign-in. Small (half a day).
2. **Magic first name.** When the username step opens, start the box with a free name built from the raccoon picked on the landing page (`boss` becomes `boss.den`), so most players tap "That is me" and are in. Small.
3. **Passkeys later.** Supabase Auth's WebAuthn sign-in, on the same accounts, would remove the password for phones that support it. Medium; needs the founder's yes and a dashboard setting.
4. **Bot check on sign-up only.** Cloudflare Turnstile or Vercel BotID on `signup-start` and `reset-start` before the per-address limits are ever reached. Small, but a new service: founder's yes.
5. **"Signed in on a new phone" email.** A quiet heads-up from hello@getroomate.app when an account signs in from a new browser. Medium (needs a device stamp table).

## 22 December: districts (districts lane)

1. **A bridge you can walk.** Join Tower Quay to Market Row with a river bridge and a boulevard, so the map journey becomes a five-minute walk with the skyline growing. Needs district streaming (stage 2 of `docs/world/DISTRICTS-PLAN.md`). Large (a week).
2. **The clock strikes.** On the hour the Meridian Clock chimes and the pigeons on the square lift; at rent hour it tolls once, slowly. Small (half a day, one sound).
3. **Ledger Coffee sells coffee.** Make the kiosk a real counter with the commerce lane's `buyOnce`, a cup the raccoon carries and drinks, and an energy bump. Medium (two days, needs the cup prop and the drink clip).
4. **Lunch hour.** At noon the lobbies empty onto the quay benches and the kiosk queue triples; at six the towers' windows go dark floor by floor. Medium (the crowd's timetable already exists on Market Row).
5. **The viewer shows something.** Looking through the quay viewer pushes the camera in on the far bank for five seconds, where one window has a raccoon waving. Small (a day).

## 22 December 2026: recommendations lane, the top 5 of the upgrades list

The full list is `docs/recommendations/UPGRADES-22DEC.md`: 208 items by area, a top 30 and twenty small things. It was made from the pictures in `docs/screens/` and the code, and it cites this file where an idea was already here. These five change what the founder sees first.

1. **U-037 The sofa sit, done right, and U-205 the raccoon at one sixth of the screen.** Hips to the back cushion, knees over the front edge, shins hanging; and a default flat framing that shows a room with him in it. His two points of today. Medium and small; bodies, motion, controls.
2. **U-054 A held-object system with five grips, proved by U-053 drinking from a bottle.** Cylinder, handle, pinch, flat and two-hand grips cover about ninety objects; approach, align, reach, hold, act, put back, leave. The gap between the 130 written flat actions and what the body does. Large; motion.
3. **U-097 and U-098 Getting into the car is the start of driving.** Door, seat, the camera swings behind, and an upright phone layout with steering under the left thumb and a pedal strip under the right. Large; drive, controls, HUD.
4. **U-020, U-021 and U-022 The HUD on the edges, one action key, and presses with weight.** Choice cards become bottom sheets, one round key shows the nearest thing, every key sinks and ticks with a haptic and no sound. Small to medium; HUD, design.
5. **U-001, U-005, U-006 and U-010 The first three screens as one product.** Loading is the flat's front door, one ink logo, the title is the live flat, and character creation puts the raccoon on a stage that fills the screen. Small to medium; load, design.

## Landing, round two (22 December 2026, lane `d22-landing2`)

1. **Which flatmate are you?** Five dry questions in one full-screen sheet, a result set in type (no picture needed), and that raccoon waiting at Play. Adds a flow people share. Medium.
2. **The rota follows your own flat.** For a returning player the 10:00 section reads the save on the device: chores done today, coins in the jar, days to rent. Adds a reason to open the page again. Medium.
3. **A "what was done to this picture" line.** A small key on every picture that opens its entry in the picture record: untouched, graded or retouched, and how. Adds trust; nobody else shows it. Small.
4. **One full-screen postcard between sections.** A single clean frame, edge to edge, with only the place's name on it, starting with Fairlight Square at dusk. Adds scale and breath to a page that is mostly type. Small, once three clean frames exist.
5. **A being-built strip from the build itself.** The districts in progress, read from the game's own district table with their state, so the page cannot promise a place the game does not have. Adds the big-world pitch honestly. Medium.

## The walk (22 December 2026, lane `d22-walk`)

1. **Wet feet.** Out of the shower or in from rain he leaves prints that dry, and shakes one foot. The plants are known to the centimetre, so prints land where feet do. Small.
2. **Sneaking.** The lightest stick at night walks on the toes, tail held still, ears turning to each room. Gives pranks a body. Medium.
3. **Two on one heavy thing.** A sofa or a wardrobe carried by two roommates, one walking backwards. A joke and a reason to cooperate. Large.
4. **Tiredness in the step.** Low energy shortens the bounce and drops the tail, so a need is seen before a bar is read. Small.
5. **A bag left where he drops it.** Put down early, the bin bag stays on that spot for a roommate to trip over, complain about or quietly kick along. Medium.

## Goods (22 December 2026, lane `d22-goods`)

1. **The thing you bought is the thing you carry.** The same goods model in the raccoon's paws on the way home, by its `hold` (wrap, handle, pinch, tray, both). Adds proof that a purchase is real. Medium; needs the motion lane's carry poses.
2. **Colourway as a choice at the shelf.** The registry already holds two to four for every good; let the buyer pick, and keep the pick in the flat. Adds ownership for almost no art. Small for commerce, plus one field in the save.
3. **Shelves that empty.** A bay drawn from stock counts, with gaps where the last one went and a ticket that says so. Adds life and a reason to come back tomorrow. Medium; the bay already lays out by facings.
4. **A label a flatmate can write on.** The storage box says MINE or NOT YOURS; let the owner choose the word from a short list. Adds comedy between roommates. Small.
5. **A goods stage in the pipeline.** `goods.html?view=sheet` shot on every pull request that touches a maker, so nobody ships a model unseen. Small.

Round two (22 December 2026, lane `d22-goods`):

1. **The shelf notices him.** The thing nearest his paw leans out a centimetre and its ticket tips up. Adds life to a shop and says what can be picked up without a prompt. Small.
2. **Reduced to clear.** One faded good a day at the end of the bottom shelf, marked down by hand on a yellow ticket, with a dent. Adds a reason to look at every bay. Small, plus a price rule for commerce.
3. **A flatmate's facing.** Each bay turns one thing the wrong way round, and tidying it earns a nod from the keeper. Adds a joke that is also a thing to do. Small.

## Everyday things (22 December 2026, lane `d22-everyday`)

1. **He tastes it.** Now and then the wooden spoon goes from pan to mouth, and his face tells the flat how supper is going. The arm to the face and the spoon are both built. Small.
2. **The last of the tea, carried.** A mug too full is walked across the room slowly, eyes on the rim; a roommate running past is the joke. Medium.
3. **The tray with one thing too many.** Each extra plate makes him step more carefully, and the stack leans before it goes. Needs the two-paw hold. Medium.
4. **The good knife.** One roommate owns it and notices from any room when somebody else picks it up. Small.

## Seats (23 December 2026, lane `t23-seats`)

1. **The other player sits down in the flat too.** In public rooms the room's `holds` say who is in which seat, and he is drawn in it. In the flat the game never asks for one, so a second player stands beside the sofa on your screen. The flat's own claim (`claimSeat` in `localGame.ts`) would have to be sent: the piece he is on, which place on it, the verb (sitting or lying), and the thing he is working at where that is another piece (the table, from chair 3); then the same hold drives the same frame. Until then he is drawn standing, never on the floor. Medium.
2. **"Budge up."** With every place on the sofa taken, a press asks the nearest sitter to move, and he does or he does not, by temperament. Turns "Seat taken" into a joke. Small.
3. **His chair.** Each roommate has one dining chair he believes is his, and says so when somebody else is in it. Small.

## The train's picture (23 December 2026, lane `t23-smooth`)

The five dearest things in the ride's dearest frame, 636 thousand triangles (`pnpm perf:late --places train --largest`):

1. **Trees and fence along the line, 224 thousand.** Nearly all of it is tree crowns of 320 triangles each, out to 900 metres. A plainer crown beyond 135 metres should save over 100 thousand for one more draw. Small.
2. **Raccoons in full, 164 thousand:** 82 in the picture and 82 again in the sun's shadow picture. A lighter body for the shadow alone should save about 40. Medium, and it would serve every place with a sun.
3. **The station, 116 thousand:** 83 in the picture, 33 in the shadow. Only what stands near the platform needs a shadow. Small.
4. **The train's inside, 99 thousand,** two cars whole. The hand straps are over a quarter of a whole car. Small.
5. **The crowd on the platform, 9 thousand.** Leave it.

And for the household: **the first jobs of the morning are few.** The laptop is the opening job a third of the time, so many mornings open alike. More things to be found doing, weighted by who it is and the hour. Small.

And from the street that day: **other sheets as wide as a district** (the station's and Leafy Lane's 1,400 metres, the night quarter's 560, the airport's far ground) can cover what lies just above them as Market Row's did; `wideGround` is there for them. **The hard edge at the crossing** by -50, 24: the lane has wheel tracks and slush and the crossing none, and they meet in a straight line. Both small.

## 23 December 2026, session D

- **People on the benches of Market Row.** The road kit's benches stand empty all day; the only outdoor seats used there are the square's four stools. Give each bench a sitter with a coffee, a phone or a nap, by hour. Small: seats and rule exist (`legsAlong`, `seating.ts`).
- **Other players seen sitting online.** The network sends no action, so a second player in the flat is always drawn standing. Send the action and the seat id. Medium.
- **The game loads while the landing page is read.** Code only, when idle, never with data saving on: about 2.6 s sooner from tap to door on 12 Mbps. Small to medium, planned for the next round.

## 23 December 2026: from the founder's villa recording

- **Walk me round.** One tap in the eye view and the lens walks itself through the home, room by room, at eye height. Sells a home before it is rented. Medium.
- **The room's name, quietly.** Two words at the foot of the glass on crossing into a room, gone in a second. Small.
- **A plan you can step into.** Tap a room on the home's floor plan and stand in it, looking through his eyes. Medium.
- **Day, dusk, night.** Three small lights on the home's card: the same room at each hour before he moves in. Small to medium.
- **A mirror that shows him.** In the eye view nobody sees his own raccoon; the bathroom mirror and dark windows would. Medium; needs a cheap reflection on phones.

## 23 December 2026: from the doors to the street

- **The quay on foot.** Tern House and Keyhole both open on it: thirty metres of quay, rail, water and the two fronts, so he can walk between them instead of home. Medium to large.
- **The motor road.** Keyturn and the Short Lease stand side by side: one short pavement joins them and the plaza. Medium.
- **A cab at the airport's stand.** One is always waiting there now: tap it from the kerb and ride, at the fare Go asks. Small to medium.
- **The barrier's joke.** The Short Lease's arm comes down again a moment too early on whoever dawdles, and beeps. Small.

## 23 December 2026: from the driver's seat

- **Indicators that blink.** Lean on the wheel at a junction and the arrow by the dial ticks, on the dash and on the car. Small.
- **The dash map shows the real street.** The screen has a painted map; the guide's own small map could be drawn there when a trip is on. Small to medium.
- **A roommate beside him.** In the passenger seat, seen by looking right, with a remark about his driving. Medium.
- **Something on the mirror.** A hanging trinket he picks in the shop, swinging a little in a bend. Small, and something to earn.
- **Wipers.** They sweep when it rains or snows. Small.
