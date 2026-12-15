# The high-gen build flow (14 December 2026, night)

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

**Every agent reads this file first, then `docs/LANES.md` for its own lane.** Where this file and any older plan disagree, this file wins. The founder's words are in `docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md`; read them in full, line by line.

## The goal in one line

A modern city that looks like a high-end third-person city game, with our own raccoons living in it. Every sim system stays: needs, rent, jobs, chores, money. **Nothing on screen may look like a life-sim.** His words: "it should be sim but no one should notice it at all."

## What we match

Study these before every scene. Board crops live in `docs/refs/benchmark/2026-12-14-high-gen/`, the others in `docs/refs/benchmark/2026-12-14-quality-bar/`. Districts and their kits: `docs/design/DISTRICT-KITS.md`. Lane 9's study per category: `docs/research/`. Each hand-back names the reference its screenshot sits beside.

| Category (image 3, `ref-six-category-board.jpg`)                | Our references                                                                                                    | Where it applies                                  |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| City scale: broad, open, inhabited                              | `high-gen/ref-board-city-scale.jpg`, `benchmark/2026-12-14-quality-bar/ref-skyline-boulevard.jpg`, video frames   | Skyline from every street, the map, the opening   |
| Street-level realism: detail, pedestrians, crossings, wet light | `high-gen/ref-board-street-level.jpg`, `ref-downtown-crossing.jpg`, video frames                                  | Every road and crossing                           |
| Commercial district and public space                            | `high-gen/ref-board-commercial-plaza.jpg`, `ref-plaza-car.jpg`, `ref-plaza-signage.jpg`, `ref-plaza-bollards.jpg` | Tower Quay, the plaza complex, the mall           |
| Everyday neighbourhood streets                                  | `high-gen/ref-neighbourhood-evening.jpg` (warm evening, parked cars, hedges, mixed shops)                         | Mixed streets with homes and corner shops         |
| Nightlife and restaurants                                       | `high-gen/ref-board-nightlife.jpg`, `ref-night-corner-cafe.jpg`                                                   | Restaurant rows, clubs, night lighting            |
| Residential architecture                                        | **`benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`**                                                  | **Every home. This is the ROOMATE architecture.** |

Our own and unchanged: the approved raccoons and their T-poses, barefoot by default, the humour, the game rules. **Never** another game's assets, names, logos or layouts. **Never** a real brand.

## Rulings (recorded in `docs/DECISIONS.md`, 14 December night)

1. **The ROOMATE architecture is modern, as in image 2.**
   - Shape: flat roofs with thin dark parapets, and cantilevered upper storeys.
   - Materials: light timber-look or cream cladding over a charcoal stone or brick base.
   - Openings: large black-framed windows with real glass and visible interiors or blinds, and glass balconies.
   - Grounds: hedges, lawns and young trees; concrete driveways and garages; stone kerbs.
   - Older styles appear only where a district is meant to be old, and then at the same fidelity. Nothing stays at the old level.
2. **Buildings are tall and real.**
   - Storey heights: 3.0 m residential, 3.5 m office, 4.5 m shop ground floor.
   - Building heights: houses 2 to 3 storeys; city blocks 4 to 12; towers 20 to 60.
   - Roofs carry plant, tanks, solar panels, terraces and lift overruns.
   - A skyline is visible from every street. Far towers are cheap stand-ins.
3. **Characters read smaller.**
   - One scale table, `packages/content/src/world/scale.ts`. Lane 3 owns it, agreed with Lane 10. It sets doors, ceilings, counters, seats, steps and the raccoon heights.
   - The default follow camera keeps the player at about **a fifth of the screen height on a phone in landscape**, with street and buildings above. Today the player fills about half.
   - The approved models are never squashed. The look comes from the camera and from true world scale.
4. **The interface gets smaller and sharper, first page to last.**
   - Controls are 36 to 40 px to the eye, inside a 44 px touch area.
   - Icons are 18 px. Chips are 28 px to the eye. Text is never under 14 px.
   - On the neutral base, place colour is the accent layer.
   - The HUD takes under 10% of a 780x360 screen, measured in a test.
   - Every container, button and icon moves to design system v2.
5. **Brands are ours.**
   - Real chains (he named a fried-chicken one) are inspiration for the category only.
   - Every brand gets an original name, its own mark drawn by us, its own colours, a menu or stock list with honest prices, staff roles and a uniform.
   - No real name, logo, mascot or trade dress, ever.
   - Names go in `docs/world/NAMING.md` and `packages/content/src/brands/`.
6. **Sleep and the speckle are the first fixes, before anything new.**
   - Nobody stands on a bed or kneels on one.
   - Close characters never break into dots.
7. **The founder sees no screenshots** until the new frontend system is done from the first page to the last.
   - Lanes and the coordinator still shoot and review every change. That is how we find our defects.
   - The founder sees the finished sweep, once, at all four sizes.
8. **Flat 3B gets the interior upgrade too.** He asked for every inside to be high end.

## The team: twelve lanes, one coordinator

| Lane                                       | Owns                                                                                                                                                                                                                                                                                               | Main folders                                                                                                            |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 1 Travel and people in places              | Shared people-in-a-place system (seat first, density cap, staff lead), airport and flights, trains and stations, hotels, ferry                                                                                                                                                                     | `world/transit`, `world/place`, `sim/travel`, `content/transit`, `content/travel`                                       |
| 2 World look and city layout               | Render pipeline (ground, sky, light, materials, post), districts and layout, roads, pavements, crossings, street furniture, landscaping, parks, forest, weather, night lighting                                                                                                                    | `world/*.tsx` street and district files, `scene/`, `world/streetSurface.ts`, `content/world.ts`, `content/city/` layout |
| 3 Characters and camera                    | Sleep and lie (first), speckle (first), the scale table and framing, movement, camera modes, interactions, animals; the only lane that spends Meshy                                                                                                                                                | `scene/` characters, `game/` movement, `content/character`                                                              |
| 4 Phone, social and creator                | Inbox, DMs, groups, streaks, notifications, character studio, menu and pause content, on Lane 5's system                                                                                                                                                                                           | `screens/` phone, creator, menu; `content/social`                                                                       |
| 5 Frontend system                          | Design system v2 (smaller), every screen first page to last, HUD, opening, map and navigation                                                                                                                                                                                                      | `ui/`, `hud/`, `styles/`, `map/`, `overlay/`                                                                            |
| 6 Bugs, help, admin                        | Collision, slippers option, portrait card, purses, sim clock, support, admin, copilot design, repo-wide audit of old-look leftovers                                                                                                                                                                | Anywhere, for fixes; `screens/` help and admin                                                                          |
| 7 Interiors and people at work             | High-end interior kit (full-height walls, windows, ceilings, light fittings, floors, furniture, plants, working TVs); every interior upgraded, Flat 3B and the Mend ward first; cast at work, costumes, courthouse inside                                                                          | `world/hospital` interior, `world/venue` interiors, `content/apartment`, `content/work`                                 |
| 8 Story                                    | Mission system, chapter one, missions in the new places                                                                                                                                                                                                                                            | `story/`, `sim/story`, `content/quests.ts`                                                                              |
| 9 Research and recommendations             | A reference study per category of image 3; a critique of each screenshot round; the ranked queue. Docs only                                                                                                                                                                                        | `docs/RESEARCH.md`, `docs/IDEAS.md`, `docs/research/`                                                                   |
| **10 Architecture (new)**                  | The building kit and every building: modern duplexes and family homes (image 2), terraces, 4 to 12 storey blocks, glass and stone towers, roofs and rooftops, facades with real windows, lobbies, stairs and lifts as shells, multi-level car parks, home garages, the construction site structure | `world/building/`, `content/building/`                                                                                  |
| **11 Commerce and brands (new)**           | The brand bible; the plaza complex (mall podium, food court, cinema, car park below, plaza above); restaurants, shops, cafes, bars and clubs, each stocked with workers and customers; signage and shopfronts; menus and stock through the real wallet                                             | `world/venue/` shopfronts and commerce, `content/brands/`, `content/shop.ts`, `content/city/` venues                    |
| **12 Vehicles, traffic and parking (new)** | Vehicle set (CC0; Meshy only through Lane 3), traffic on roads with lights, parked cars, taxis and buses, the full lifecycle (walk up, door, sit, drive, park, exit), car parks and garages in use, fuel station, dealership                                                                       | `world/vehicle/`, `sim/vehicle`, `content/vehicle/`                                                                     |

**Added 14 December late night: six more lanes** (`docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`, images in `docs/refs/benchmark/2026-12-14-next-gen/`):

| Lane                               | Owns                                                                                                                                                                                                                                                                                                                                                   | Main folders                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| **13 Nightlife and entertainment** | The nightlife quarter (neon boulevard, club street), clubs with entry rules, queue, security, DJ booth, dance floor, bar and light shows, rooftop lounges, a live music venue, late-night food, an events system (discover, tickets through the wallet, attend). Clubs and bars move here from Lane 11; brand marks still come from Lane 11's pipeline | `world/nightlife/`, `content/nightlife/`, `sim/events` |
| **14 Rail and transit network**    | Trains, a metro or monorail on viaducts, stations (architecture, ticket machines, departure boards, platforms, waiting areas), boarding, journeys and arrivals on a connected network, bus routes, stops and the bus terminal, the ferry. Trains, buses as a network and the ferry move here from Lanes 1 and 12                                       | `world/rail/`, `content/rail/`, `sim/transit`          |
| **15 Map and navigation**          | The map as a product: city, district, local and destination levels, search, filters, nearby first, the place panel, real distance and time, "Go here", confirm, transport options computed from the real network, the journey flow and arrival. Owns the one destination registry the world and the map both read. The map moves here from Lane 5      | `map/`, `content/destinations.ts`, `sim/navigation`    |
| **16 Sound and atmosphere**        | Ambience per district and per interior, traffic, rain and wind, shop and restaurant rooms, club music (original or properly licensed), stations and the airport, spatial audio, one sound intake with licences checked, the mix. Controls stay silent                                                                                                  | `audio/`, `content/audio.ts`, `assets/audio`           |
| **17 City life**                   | Pedestrians with schedules and destinations, groups and families, delivery and maintenance workers, street vendors, security staff, people waiting for transport, reactions to events, birds and animals, crowd detail by distance. Crowds and animals move here from Lane 3; inside venues it uses Lane 1's people-in-a-place system                  | `world/life/`, `sim/ai/crowd`, `content/life/`         |
| **18 Recreation and activities**   | Sports centre, football, basketball and tennis courts, gym workouts, swimming pools, beach and water activities, bowling, an arcade, cinema showings, parks activities, rooftop events, parachuting as a full experience (plane, jump, descent, landing)                                                                                               | `world/activity/`, `sim/activity`, `content/activity/` |

**New districts** (Lane 2 lays them out, the owning lanes fill them), adding to the seven Riverside districts and keeping Market Row, Lampside, The Green, Saltmere and Number 14 as they are named:

- an airport district with a tower, terminal, apron, rail link and car parks (Lanes 1, 14, 10);
- a gated villa estate of modern homes with roof terraces and pools (Lane 10);
- a nightlife quarter (Lane 13);
- a pedestrian retail street with planters, umbrellas, kiosks and crowds (Lane 11);
- a waterfront with a ferry pier and beach activities (Lanes 14, 18).

**Machine rule for every lane:** this machine has 4 CPUs and 15 GB shared by every lane. Run every typecheck, lint, test, e2e and build through `tools/dev/heavy.sh` (two at a time across all lanes), and start `vite` only to shoot, then stop it.

Folders shared by two lanes: the lane named first in the table edits them, and the other asks through the coordinator. When a lane needs a change in a folder it does not own, it says so in its hand-back. It never edits another lane's work in progress.

## Phases and gates

**Phase 1: foundations (now). Each lane's first hand-back is its foundation.**

| Lane | Foundation                                                                                                                                                                 |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3    | Sleep and lie fixed on every bed, the speckle fixed, the scale table, the new framing.                                                                                     |
| 2    | The render pipeline (ground, sky, light, materials, post) and the ground as hero.                                                                                          |
| 10   | Kit version 1: the image-2 duplex in three variants, one 6-storey block, one glass tower, one multi-level car park, and the kit's data shape in `content/building/kit.ts`. |
| 5    | Design system v2 tokens and components, and the HUD under 10%.                                                                                                             |
| 11   | The brand bible (at least 30 brands across the categories below), and the plaza complex plan.                                                                              |
| 12   | The vehicle set and the traffic plan.                                                                                                                                      |
| 7    | The interior kit, with Flat 3B and the Mend ward rebuilt with it.                                                                                                          |
| 1    | The people-in-a-place system.                                                                                                                                              |
| 6    | Collision, slippers, portrait card and the sim clock.                                                                                                                      |

**Phase 2: rebuild.**

- Every district is rebuilt with the kits: Lane 2 lays it out, Lane 10 puts up the buildings, Lane 11 fits the ground-floor shops, Lane 12 adds roads in use and parking.
- Every interior is rebuilt with the interior kit.
- Every screen moves to design system v2, first page to last.

**Phase 3: fill and life.** Workers in every place (Lane 7 cast, Lane 1 system), crowds with purpose, traffic, night identity, weather, story missions in the new places.

**Phase 4: the founder's review.**

1. The coordinator sweeps every screen and every place at the four sizes, beside the references.
2. Lane 9 writes a critique, and the lanes fix it.
3. Only then does the founder see it.

**Gate for every hand-back** (also: outdoor work shot by day and by night; draw calls, triangles and texture memory reported for the scene):

- The coordinator opens the screenshots beside the named reference, and asks: **would anyone tell this is a life-sim from this frame?**
- It is sent back if it has any of these:
  - a flat untextured surface, void or floating room;
  - a building shorter than its storeys;
  - a character clipping, floating, standing on furniture or speckled;
  - a control larger than the tokens;
  - a place without the things and people that belong in it.

## Categories for Lane 11 (inspiration only, every name ours)

- **Food:** fried chicken, burgers, pizza, coffee, a bakery, noodles, a grill house, ice cream, bubble tea, a juice bar, a food court.
- **Shops:** a supermarket, a convenience store, a pharmacy, phones and electronics, sneakers and sportswear, fashion, beauty, home and furniture, hardware and tools, a bookshop, a florist, a barber, a laundromat.
- **Leisure and services:** a cinema, a club, a bar, a gym, an arcade, a bank with ATMs, a fuel station with a shop, a car dealership (with Lane 12).

Every place has staff in uniform on routines, customers who queue and sit (Lane 1's system), and things that work: tills, menus, fryers, shelves, fitting rooms.

## Every lane, every day

- **Think wide.** Before building, list everything that belongs in the place or screen. Then build all of it.
- **Check the whole repository in your area for old-look leftovers.** Put each one in `docs/TODO.md` as "Needs improvement", with an owner.
- **Do not stop.** When an item ends, the next one starts. The only reasons to stop are in `CLAUDE.md` §2.
