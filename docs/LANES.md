# The lanes (14 December 2026; eighteen lanes since late night)

**Read `docs/BUILD-FLOW.md` first. It is the master plan since 14 December night and wins where this file disagrees.** Then read this file and your own lane below, the newest section first.

Every agent reads this file, then its own lane below. The founder's chat is the
authority (`CLAUDE.md` §0). His own words for every area are in
`docs/refs/chat-prompts/`; the two that matter most now:

- `2026-12-14-main-session-reset.md`: the reset, size and movement, places complete down to the waste bin.
- `2026-12-14-world-expansion-camera-admin-copilot.md`: homes by character, varied streets, vehicles, airport and flights, hotels, trains, beach, market, weather and seasons, camera modes, movement speeds, animation coverage, phone and streaks, help and admin, the AI copilot, story mode.

Older ones are still live where they do not conflict: `2026-12-10-identity-experience-frontend-upgrade.md` (menu, creator, wardrobe, accessories, locations, back buttons), `2026-12-10-worldwide-humour-system.md`, the story-mode prompts of 10 December.

His benchmark screens: `docs/refs/benchmark/2026-12-14/` (read its README). Interface boards: `docs/refs/identity/`, `docs/refs/current-build/`, accessory sheets `docs/refs/accessories/`. Characters: `docs/refs/characters/` (preserved, never replaced). Decisions already made: `docs/DECISIONS.md`, both 14 December sections.

## Rules for every lane

- Work in your own git worktree on your own branch. Small commits. Never push, never touch `main`. The coordinator reviews, re-audits and merges into `claude/audit-2026-12-09`.
- Before each hand-back: `git merge claude/audit-2026-12-09`, resolve conflicts keeping your content, `pnpm format`, then `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, all green. Redirect output to a file and echo the exit code; `| tail` hides failures.
- Run the game on your own port so lanes do not collide: Lane N uses `vite --port 518N`, Playwright with `E2E_BASE_URL=http://localhost:518N --workers=1 --trace off`.
- Screenshot your work at 844x390, 780x360, 1180x820 and 1440x900 into `docs/screens/<area>/`. Open every shot and look at it beside the reference. Fix what is not at industry standard, then shoot again. Screenshots are for you to find your own defects, not proof that a screen exists.
- Complete down to the little things. A place has everything that belongs in it, and people using it.
- Tuning numbers in `packages/content`. `packages/sim` stays pure (no `Math.random`, `Date.now`, timers). Strict TypeScript, no `any`. Server validates every client message with zod.
- Money: integer minor units; a reward or purchase is announced only after the real transaction succeeded; a joke never disguises an amount.
- No emoji in the interface; Lucide icons. Touch targets 44 px, text 14 px. Controls make no sound; world events may. Global: no real brands, logos, flags or currencies. Barefoot by default.
- Third-party assets: CC0 preferred, licence checked on the exact download page, logged in `ASSETS.csv` (and `CREDITS.md` if attribution is needed).
- Meshy only in Lane 3, each spend logged with its reason before it is made.
- Never claim a frame rate (no GPU here); measure CPU cost instead.
- Hand back after each finished item: what changed, files, commits, screenshot paths, what is still a placeholder, what you need. Then carry on with the next item without waiting.

## Lane 1 — Travel and vehicles

1. The Mend complete: a doctor, patients waiting and in beds, staff moving, the visit flow (door, desk, wait, called, seen, treated, pay the exact bill, leave), ward sounds, the small things (sharps bin, glove box, clipboards, hand gel, privacy screen, posters with no real logo, vending machine, clock). Existing: `packages/content/src/city/hospital.ts`, `packages/sim/src/hospital`, `apps/client/src/world/hospital/`.
2. The airport and the full flight journey: book in a travel app (no visa, the world is open), taxi there, forecourt, doors, check-in, bag drop, departure board, security, shops, gate with people sitting, boarding bridge, the inside of the plane, take-off, flight, landing, arrivals, luggage belt, out. Several aircraft on the apron. Modern and high quality. Extend `packages/content/src/transit`, `packages/sim/src/travel`.
3. Vehicles: many kinds from CC0 sources (Kenney, Quaternius, Poly Pizza CC0), never a badge; taxis you request and ride; ownership and garage through the real wallet; walk up, door, sit, drive, park, exit.
4. Trains (stations, platforms, tickets, boarding, seats, arrival) and buses.
5. Hotels of several kinds: booking, reception, a lift that visibly moves, corridor, room, sleep, checkout, bill.

## Lane 2 — Homes, streets and places

1. Homes by character: each playable character starts in a home that fits who they are (The Boss: big duplex with pool and garage; The Freeloader: a small room; others studios, flats, bungalows, family homes). Roommates still share. Furnished interior styles. Working fans (blades turn, on and off, speed), AC (on and off, sound, room comfort), wall-mounted and standing TVs, laptops, desks, lamps, curtains, rugs, clutter.
2. Varied streets: a modular house system with real variants (modern bungalows of several designs, duplexes, blocks, older houses, gated estates), driveways, gates, AC units, bins, parked-car slots (models from Lane 1).
3. Insides for The Late Shelf, Second Thread, Nail and Bucket, Market Hall, The Long Room, The Short Lease: keeper, stock, honest prices, props, sound, a reason to come back. Pattern: `city/grocer.ts`, `city/social-venue.ts`.
4. The school, from Lane 7's `docs/design/SCHOOL.md` (or the founder's words in the reset prompt if it is not there yet).
5. The beach, the market and roadside stalls, shops by category, parks and a forest with wildlife, police and fire stations.

## Lane 3 — Characters, movement and camera

1. Size: everyone about 0.88 of today, adults 0.9 to 1.05 of that, young versions about 0.72 with child proportions by bone scaling. Doors, seats and counters still fit.
2. Crowd spacing: personal space, no clumps, a cap per spot. Measure before and after.
3. Human movement: hip sway, spine counter-rotation, arm swing by speed, level head, lean into turns, start and stop, no foot slide. Player, roommates, crowd (cheaper far away).
4. Movement speeds: slow walk, walk, brisk, jog, run. Joystick push sets pace on touch, keys on desktop. Animation matches ground speed.
5. Camera modes: first-person eye view (character hidden, no clipping), third-person follow from behind, close, wide, elevated, overhead with floor cutaway (benchmark 03), orbit, photo. Drag to look, pinch to zoom; mouse on desktop. Saved settings. Smooth switching, tested indoors, stairs, corridors, crowds.
6. Animation coverage: lie down and get up, bend and pick up, carry, phone in hand, laptop, TV, cook, clean, desk, eat, drink, greet, react to rain. Interaction anchors so nothing floats or clips. Meshy clips where they pay.
7. The dog and the cat as real four-legged animals from a CC0 pack: walk, run, sit, sleep, bark, steal food. Dogs on leads on the street.

## Lane 4 — Menu, creator, wardrobe, pause, phone and social

1. The phone: contacts, open any conversation, history, type and send, replies, group chats, timestamps, delivered and read, typing; persistent; real online and offline from presence, never faked. Expose a hook for Lane 3's phone-in-hand animation.
2. Daily streaks: rules, current and best, reminder, banner, milestones at 3, 7, 14, 30, 60, 100 days, rewards granted once through the real wallet, felt in the world. The notification system.
3. The creator stage: large raccoon, rotate, face and body view, randomise per category with locks, undo. Accessory library from the nine sheets with real thumbnails and owned, locked and selected states, previewed on the actual raccoon.
4. The main menu to `docs/refs/identity/02`, the pause hub to his redrawing in `docs/refs/current-build/`. Every button real. Compact: "the bigger buttons should be smaller".

## Lane 5 — Interface system, compact HUD, map and weather

1. One container system (panel, card, sheet, chip, row, header with back) used by every screen. Audit every screen and bring it onto the system.
2. Compact HUD at every size: smaller, sharper controls, no oversized buttons or dead space, a hide-HUD toggle (benchmark 05), the needs bars fold into one chip, the stick appears under the thumb. Under 15% of a 780x360 screen, measured in a test.
3. Map and location selector as one city discovery experience; back on every screen, Escape on desktop, no dead ends.
4. Weather and seasons by region: a warm coastal city, a snowy region, the temperate home city; a world calendar; sun, heat, cloud, sudden rain with puddles, wet roads and rain sound, storms, snow that settles. Expose the weather state for Lane 3 and the crowd.

## Lane 6 — Bugs, help and admin

1. The owed re-audit of `git diff 2bd14ec..HEAD` with fresh eyes, then the open findings in `docs/AUDIT-2026-12-09.md`, then play every area and fix every console error and broken layout. Each fix gets a test that fails on the old code.
2. Every bug the founder reports, forwarded by the coordinator, first in first fixed.
3. In-game Help and Report into a real support table (Supabase, RLS): bug, question, optional screenshot, safe context, confirmation, status. Never a fake success.
4. The admin panel: overview from real data only, player search, reports and moderation with statuses, support cases, economy oversight with an audit trail, granular roles checked on the server, sensitive actions confirmed and logged.

## Lane 7 — Recommendations and designs

Write buildable designs in `docs/design/`, one file each, in this order: `SCHOOL.md`, `AIRPORT.md`, `HOMES.md`, `STREETS.md`, `WEATHER.md`, `VEHICLES.md`, `HOTELS.md`, `TRAIN.md`, `BEACH.md`, `MARKET.md`, `PHONE-AND-STREAKS.md`, `COPILOT.md`, `ADMIN.md`, `ACTIVITIES.md`. Each one: why go, what you do, who is there, costs and pay, the flow step by step with nothing skipped, every prop, sounds, humour lines, data shapes, which lane builds what, acceptance tests. Then a ranked list in `docs/IDEAS.md`. Hand back after the first two straight away.

## Lane 8 — Story mode

1. Read the story-mode prompts of 10 December, `docs/design/STORY-MODE.md`, `docs/design/STORY-SOUND.md`, the frames in `docs/refs/video/`, and section 15 of the 14 December directive.
2. The story bible in `docs/design/STORY-BIBLE.md`: premise, cast (the approved raccoons), relationships, arcs, chapters, side stories, key decisions, tone (funny, warm, grounded).
3. The mission system in `packages/sim` and `packages/content`: objectives, triggers, progress, rewards through the real economy, consequences, checkpoints, save and resume.
4. The story-mode presentation he asked for: when the player sends their character somewhere or taps "Finding people", the character is shown doing it by itself in quick cinematic shots with its own blended sounds, then the player is there. Not a loading bar. Then chapter one, playable end to end.

---

# Re-split, 14 December evening

The founder sent `docs/refs/chat-prompts/2026-12-14-frontend-transformation-camera-world-map.md` (read all of it, line by line). He asked for related work to move to the lanes that already do similar work, and for two lanes to be freed for the new work. **Lane 5 and Lane 7 are the two freed lanes.** Where this section and the queues above disagree, this section wins. Every lane reads the new prompt in full and the sections named for it here.

Every lane also keeps `docs/TODO.md` current with the founder's statuses: Not started, In progress, Blocked, Implemented, Tested, Needs improvement. Each status carries an owner and evidence (a screenshot path or test name). Compiling is never "Tested".

## What moved

- **Weather and seasons** move from Lane 5 to **Lane 2**. The spec is `docs/design/WEATHER.md`.
- **Lane 7's remaining design files** (TRAIN, BEACH, MARKET, PHONE-AND-STREAKS, COPILOT, ADMIN, ACTIVITIES) move to the lanes that build them. Each lane writes its own short design brief in `docs/design/` before it builds: Lane 1 takes TRAIN; Lane 2 takes BEACH, MARKET and ACTIVITIES; Lane 4 takes PHONE-AND-STREAKS; Lane 6 takes COPILOT and ADMIN. Lane 7 finishes `HOTELS.md` first, because it is in progress.
- **Interiors** (furnishing and finish inside homes and workplaces) move from Lane 2 to the new **Lane 7**. Lane 2 keeps exteriors, streets and districts, and builds the device logic (fans, AC, comfort) from HOMES.md alongside Lane 7.

## Lane 5 — Frontend transformation (freed, new work)

Owns how every screen looks and flows: prompt sections "Complete visual, frontend…" 1–3, 6, 8–10, "Complete game transformation" 2–3, the HUD parts of the camera prompt (§4.3–4.5, 5, 6), and the whole world map prompt (the UI side).

1. **Design system**: tokens for type scale, spacing, colour use, corners, elevation, icon rules, states, motion. Smaller and sharper, purple, gold and cream used with restraint, no thick borders everywhere, no giant cards. Written in `docs/design/DESIGN-SYSTEM.md` and built as shared components.
2. **Compact HUD** (in progress): chrome under 15% of 780x360, contextual actions that appear only near a target and never offer an impossible action (no slippers when already wearing shoes), an expandable secondary menu, a hide-HUD toggle, a customisable layout with reset, opacity and size settings.
3. **First seconds**: a new opening using the live game world with a camera move, an animated identity, "Slow is smooth. Smooth is fast." used with taste, fast returning-player and first-time flows, a skip option.
4. **Map and navigation** as a real navigation product (Apple Maps used as inspiration only): current location, city, district and street zoom, search over real destination records, saved places, collections, nearby-first discovery with filters, a place panel with real distance and time, Go here, confirm, travel options that exist (walk, bike, own vehicle, taxi, bus, train, flight), confirm before any charge, route line, arrival card. Lane 1 owns the journeys; Lane 5 owns the screens.
5. **Every other screen** onto the system: pause, settings (camera, comfort and audio sliders), notifications, wallet, inventory, jobs, housing, travel, leaderboards, help, loading, empty and error states, and the vehicle dealership with a rotating 3D preview, compare and specs.

## Lane 7 — People at work, interiors and costumes (freed, new work)

The founder's words: every character has a place where they do their work; the boss and landlord can do other things too; the crypto bro's home is full of crypto setup; construction sites with the right workers; a court with a lawyer in it. Homes get upgraded: new colours and looks, chairs, flowers, tables, TVs, and **full-height walls between rooms, not low dividers**. TVs in the hospital switch on and work. Everything clean and high end.

1. **First, and reported straight back: a cast costume audit.** Go through every character in `packages/content` (playable and staff) and list who wears the wrong or no work costume, and what each one should wear for their job. This goes in `docs/design/CAST-COSTUMES.md` and is sent to the coordinator, so the founder can design for them.
2. **A workplace for every character**, in `docs/design/CAST-AT-WORK.md` and then built: where each works, what they do there in a schedule, the props, and their other side jobs (the Boss is also a property developer; the landlord also runs a business). The crypto bro's home has a trading desk with several screens, a cold wallet safe, a mining rig with fans, and ring lights.
3. **A construction site** with hoardings, scaffold, a crane, a cement mixer, barrows, hard hats and hi-vis workers on real routines, the foreman and a site cabin, and a job the player can take.
4. **A courthouse** with a courtroom, bench, witness box, gallery, a lawyer at work, a clerk and a usher, and a small-claims flow that fits the life sim (rent disputes and deposit claims).
5. **The interior upgrade**: full-height walls with doors between rooms, a new interior colour and material set per home style, modern furniture, flowers and plants, rugs, lamps, and TVs that are on with a picture where they are on (the hospital too). Flat 3B keeps its look unless the founder rules; every other interior gets the upgrade. Clean and high end, checked beside the benchmark images.

## Additions to the other lanes

- **Lane 1**: the full vehicle lifecycle (VEHICLES.md, plus the prompt's §5): mount and dismount with animation, a bicycle rider who pedals on the bike, parking with garage, street, rack and car park, retrieval, and the motorcycle test journey from the prompt. Then train stations (write TRAIN.md), police station, ferry, parachuting.
- **Lane 2**: distinct districts with their own sound and light, forests with species variety, clearings, streams and wildlife that behaves, restaurants (chicken, burger and pizza places with original names), a mall, a supermarket with checkout, a club, a cinema, a gym, a world naming map before any rename, weather (above), and the destination-content audit.
- **Lane 3**: the camera, movement and controls prompt in full: first-person with the body hidden, third-person with collision and fade, overhead, orbit, mode switching, comfort settings; six speeds; the physical interaction framework (approach, align, animate, state change) with the slippers, bed, chair, sink, cook, clean, phone and door flows; personality reactions and looking at targets.
- **Lane 4**: messaging upgraded to a real **inbox** listing every conversation, tap to open a direct message, **group chats with invite**, sending in groups, online dots, unread counts and moderation; the character studio redesign (large preview, rotate, zoom, categories, saved looks, wearables fitted on sockets).
- **Lane 6**: support tickets saved in Supabase with status the player can track; the admin queue with roles, server-side permission checks and audit log; COPILOT.md and ADMIN.md.
- **Lane 8**: story missions that use the new places (hospital, construction site, court) as they land.

# Master directive, 14 December 19:00

Every lane reads `docs/QUALITY-BAR.md` in full and `docs/refs/chat-prompts/2026-12-14-skyscrapers-plazas-master-directive.md` line by line. Then it records an acknowledgement in `docs/ACKNOWLEDGEMENTS.md` in its next hand-back. The acknowledgement covers: its ownership area, its deliverables, its dependencies, its testing duty, its visual-quality duty, and the first task it is doing now.

- **Lane 2** adds Tower Quay skyscrapers and plazas (glass towers, stone towers, a footbridge, a tree-lined boulevard) and puts the ground first.
- **Lane 5** moves the UI to the neutral base, with place colour as the accent layer.
- **Lane 9 — Recommendations and research (new).** It writes docs only, never game code. Its jobs:
  1. Archive the superseded active ideas in `docs/IDEAS.md` to `docs/ideas/ARCHIVE-2026-12-14.md`, keeping the history.
  2. Write `docs/RESEARCH.md` from the prompt's research library (§13 and §14): what was studied, why it works, which lane it helps, and its licence and performance notes.
  3. Keep a new ranked queue in `docs/IDEAS.md` to the new standard, each item with impact, system, dependencies, effort and player benefit.
  4. Each round, review the merged game's screenshots and propose fixes.

# High-gen reorganisation, 14 December night

The founder: `docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md`. The plan: `docs/BUILD-FLOW.md` (team table, phases, gates, rulings). Three lanes are added.

## What moved

- **Vehicles**, the whole lifecycle, parking and garages in use: from Lane 1 to **Lane 12**. Lane 1 keeps airport, trains, stations, hotels, ferry, and builds the people-in-a-place system first.
- **Every building's outside**: from Lane 2 to **Lane 10**. That covers homes by character, the house system, blocks, towers, the construction site structure and the courthouse building. Lane 2 keeps the render pipeline, the city layout, roads, pavements, street furniture, landscaping, parks, forest and weather, and places Lane 10's buildings.
- **Restaurants, shops, mall, supermarket, cinema, club and gym, and the shops at The Late Shelf, Second Thread, Nail and Bucket, Market Hall, The Long Room and The Short Lease**: from Lane 2 to **Lane 11**.
- **Fans, AC and the comfort logic**: from Lane 2 to **Lane 7**, inside the interior kit.
- **Lane 7** keeps interiors, people at work, costumes, the construction-site workers and the courtroom inside.

## Lane 10 — Architecture (new)

1. **Kit version 1**, in `packages/content/src/building/kit.ts`, with the client parts in `apps/client/src/world/building/`. The kit data has:
   - footprint, storeys and storey height;
   - a facade module per bay (wall, window, door, balcony, shopfront slot);
   - materials and roof type, with rooftop items;
   - a garage slot;
   - collision shells and doors that line up with interiors.

   The first buildings, all at real height:
   - the image-2 duplex in three variants;
   - a 6-storey residential block with a shopfront ground floor;
   - a glass office tower of 30 storeys;
   - a multi-level car park with ramps and marked bays.

2. **Every existing building replaced** with the kit, district by district, with Lane 2 placing them.
3. **Homes by character** on the new kit: the Boss's large duplex with pool and double garage; small rooms; studios; family homes; a gated estate.
4. **Towers and the skyline**, with cheap far stand-ins so every street has a skyline. **Rooftops**: plant, tanks, solar, terraces, lift overruns, antennas.
5. **The construction site structure**: hoarding, scaffold, crane, cement mixer, a half-built frame, a site cabin.
6. **The courthouse building**, and all the civic buildings: police station, fire station and school.

## Lane 11 — Commerce and brands (new)

1. **The brand bible.** At least 30 original brands across the categories in `docs/BUILD-FLOW.md`, written in `docs/world/BRANDS.md` and `packages/content/src/brands/`. Each brand has:
   - a name, its category and a tagline;
   - a mark we draw (vector, no real logo);
   - a palette and a signage style;
   - a menu or stock list with honest prices in minor units;
   - staff roles, a uniform and opening hours.
2. **The plaza complex** in Tower Quay:
   - a mall podium with a food court and a cinema on the top floor;
   - a multi-level car park below (with Lane 10 and Lane 12);
   - a plaza above, with planters, benches, bollards, a water feature and the signage of the reference plaza.
3. **Every venue built and working**: restaurants, shops, cafes, bars and clubs. Each has its shopfront, interior, counter, kitchen or stockroom, a till that charges through the real wallet, staff on routines, and customers that queue and sit (Lane 1's system). Night identity: warm shop light, signs that glow.
4. **The existing six shops** above moved onto the new standard.

## Lane 12 — Vehicles, traffic and parking (new)

1. **The vehicle set.**
   - Cars of several body types, taxis, buses, vans, motorbikes and bicycles.
   - Models: CC0 first. A Meshy model is requested through Lane 3 only where it pays.
   - Never a badge or a real car's likeness.
   - Lights, glass and wheels that turn.
2. **Traffic** on Lane 2's roads:
   - lanes, junctions and traffic lights;
   - cars that stop for crossings and for players;
   - parked cars along kerbs and in bays;
   - buses at stops.
   - It costs little far away.
3. **The full lifecycle**:
   - walk up, open the door, sit, drive, park, exit;
   - mount and dismount a bike or motorbike, with the rider pedalling;
   - a taxi you request, wait for and ride;
   - ownership, the garage and the car park through the real wallet;
   - a fuel station;
   - a dealership with a rotating preview (screens by Lane 5).

## Additions to every lane

- Read `docs/BUILD-FLOW.md`, then check your whole area across the repository for old-look leftovers and list them in `docs/TODO.md`.
- Build at the new scale (`content/world/scale.ts`, from Lane 3) and under the new render pipeline (Lane 2). Use design system v2 for every screen (Lane 5).
- Record your acknowledgement of the reorganisation in `docs/ACKNOWLEDGEMENTS.md` in your next hand-back.

# Six more lanes, 14 December late night

Read `docs/BUILD-FLOW.md` (the team tables, the new districts and the machine rule) and `docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`, which holds both pasted directives, line by line.

What moved:

- **Clubs and bars:** from Lane 11 to Lane 13.
- **Trains, the bus network and the ferry:** from Lanes 1 and 12 to Lane 14. Lane 12 keeps buses as vehicles in traffic.
- **The map:** from Lane 5 to Lane 15.
- **Crowds and animals:** from Lane 3 to Lane 17.
- **Sound:** to Lane 16. Nobody owned it before.
- **Recreation:** to Lane 18.

Every lane runs heavy commands through `tools/dev/heavy.sh`.

# Three machines and twenty-four lanes, 14 December late night

The founder approved more machines. Work now runs on three machines. Each machine has its own coordinator and its own lane agents.

| Machine                    | Coordinator branch                                       | Lanes                                                                                                                           |
| -------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **Main** (this session)    | `claude/audit-2026-12-09`, the integration branch; PR #2 | 1 to 12                                                                                                                         |
| **Cloud A — city build**   | `claude/cloud-a-city`                                    | 13 nightlife, 14 rail and transit, 15 map and navigation, 19 vehicle design, 20 the mall, 21 roads and street construction      |
| **Cloud B — life systems** | `claude/cloud-b-life`                                    | 16 sound, 17 city life, 18 recreation, 22 people at work and costumes, 23 performance and the asset pipeline, 24 the AI copilot |

The cloud coordinators follow `docs/CLOUD-SESSIONS.md`. The main coordinator merges both cloud branches into `claude/audit-2026-12-09`. Nobody pushes to `main`.

## What moved, again

- **Roads, pavements, crossings, kerbs, drains, markings, junctions and street furniture:** from Lane 2 to **Lane 21**. Lane 2 keeps the render pipeline (materials, the asphalt and stone material sets, sky, light, post), the city and district layout, landscaping and weather. Lane 21 builds its road kit with Lane 2's materials.
- **The mall interior** (atrium, floors, escalators, lifts, food court, cinema lobby, services): from Lane 11 to **Lane 20**. Lane 11 keeps the brand bible and mark pipeline, the plaza outside, the retail street, and the restaurants and shops. Lane 11's brands fill Lane 20's shop units.
- **Vehicle design:** **Lane 19** owns the original manufacturer family and the hero, premium and emergency vehicles, with interiors. They are built to Lane 12's vehicle data shape (dimensions; door, seat, wheel and light anchors). Lane 12 keeps the base traffic set it started, traffic, parking and the driving lifecycle.
- **People at work, costumes, keepers, the construction-site workers and the courtroom inside:** from Lane 7 to **Lane 22**. Lane 7 keeps the interior kit and every interior.
- **Performance and the asset pipeline:** **Lane 23** takes the first-load budget and its test (R-27, from Lane 6) and the asset intake script (R-28, from Lane 2). It also owns district streaming, the LOD and stand-in system, and a budget harness for draw calls, triangles and texture memory per scene, which every lane's gate uses.
- **The AI copilot:** from Lane 6 to **Lane 24**. Lane 6 keeps bugs, help and report, support tickets and admin.

## Lane 19 — Vehicle design (cloud A)

1. **Design the manufacturer family.**
   - Six original makers, each with a name, a mark we draw (never a real badge), a design language and a lineup.
   - Write it in `docs/world/VEHICLE-MAKERS.md` and `packages/content/src/vehicle/makers.ts`.
2. **Build the vehicles, category by category**, in this order:
   - luxury saloon, executive, sports car, supercar, SUV, family car, compact, hatchback, pickup;
   - van, delivery van, taxi;
   - police car, police van, ambulance, fire engine, bus;
   - motorbikes.
3. **Every vehicle meets the same standard:**
   - proportions that convince, wheel arches, detailed wheels and tyres;
   - head, tail, brake and indicator lights; glass; mirrors; door seams; grilles; bumpers;
   - an interior with seats, a steering wheel and a dashboard;
   - PBR paint with a clearcoat look on mid and high tiers;
   - LODs, compressed through Lane 23's intake.
4. **Rules:**
   - Built to Lane 12's data shape.
   - CC0 base meshes or our own modelling. A Meshy model only by request through the main coordinator.
   - No square wheels, no floating tyres, no boxes.
   - References: `docs/refs/benchmark/2026-12-14-next-gen/ref-rainy-downtown-taxi-sportscar.jpg` and `2026-12-14-quality-bar/ref-plaza-car.jpg`.

## Lane 20 — The mall (cloud A)

1. Write `docs/design/MALL.md`.
2. Build the mall interior inside Lane 11's plaza complex:
   - main entrances, an atrium over several floors, balconies, escalators and lifts that visibly move;
   - shop units for Lane 11's brands;
   - a food court with seating, a cinema lobby;
   - toilets, an information desk, directional signs, indoor planting;
   - security and staff, customers (Lane 1's people-in-a-place system), and parking access to Lane 10's car park.
3. Build on Lane 7's interior kit. Browsing and buying go through the real wallet. Complete down to the bins and the wet-floor signs.

## Lane 21 — Roads and street construction (cloud A)

1. Write `docs/design/ROADS.md`.
2. Build a road kit that Lane 2's layout uses:
   - **Road surfaces:** asphalt with variation, wear, patches and wet response; lane and centre markings, arrows; junctions, roundabouts and crossings.
   - **Edges and pavements:** kerbs with real height; drains, gullies and manholes; tactile paving; pavement slabs with joints; driveways and dropped kerbs; parking bays and loading zones.
   - **Street furniture and signals:** traffic lights (in sync with Lane 12's traffic), street signs, streetlights with pools of light at night, bus shelters, bollards, benches, bins, utility cabinets, bike racks, planters.
   - **Bridges** and an elevated road.
3. Cars sit on it with wheels touching. Pavements meet building entrances.
4. References: `ref-downtown-crossing.jpg`, `ref-board-street-level.jpg`, the plaza frames and `ref-modern-duplex-street.jpg` (the stone kerb).

## Lane 22 — People at work and costumes (cloud B)

1. Pick up `docs/design/CAST-COSTUMES.md` and `CAST-AT-WORK.md` and build:
   - a workplace and schedule for every character, with their side jobs;
   - work costumes on sockets, with no change to the approved T-poses;
   - keepers and staff routines in every venue (doctors and nurses at the Mend, cooks and cashiers in Lane 11's restaurants, security at Lane 13's clubs);
   - the construction-site workers, with hard hats and hi-vis, on real routines, and a job the player can take (the structure is Lane 10's);
   - the courtroom inside, with a lawyer, clerk and usher, and the small-claims flow (rent disputes, deposits).

## Lane 23 — Performance and the asset pipeline (cloud B)

1. **The budget harness.** A headless measurement of draw calls, triangles, texture memory and CPU time per scene. It runs in CI and writes `docs/perf/BUDGETS.md`. Every lane's gate reads it.
2. **The first-load test.** The first load stays under 8 MB.
3. **District streaming.** It runs behind the travel transition.
4. **The asset intake script.** It simplifies, writes LODs, compresses to KTX2 and meshopt, logs to `ASSETS.csv` and checks the licence.
5. **The LOD and stand-in system** for far buildings, trees and crowds, and device tiers with a measured switch.
6. **Never claim a frame rate.** Measure what this machine can measure.

## Lane 24 — The AI copilot (cloud B)

1. Write `docs/design/COPILOT.md`. It feels native to ROOMATE and is never a pasted chatbot. It covers the entry point, the conversation, contextual suggestions, loading and error states, and privacy controls.
2. Build the interface on Lane 5's design system v2, and a knowledge layer that reads only real game data (controls, the destination registry, the real wallet, jobs, rent).
3. The copilot never invents a place or a purchase. It never spends, sends or buys without the player confirming.
4. The language model sits behind a provider interface. Until the founder supplies a key, it answers from that knowledge layer. The empty key line goes in `.env.example`, and the founder is asked to paste the value himself.

## Cloud C and five more lanes (25–29), 14 December, late night

The founder sent sixteen architecture and interiors images (`docs/refs/benchmark/2026-12-14-architecture-interiors/`) and asked for more agents, a ROOMATE identity system across every icon, button and flow, story mode on the new flows, and many more sounds with where and when each plays. A third cloud machine, **Cloud C** (branch `claude/cloud-c-identity-homes`), runs five new lanes.

| Lane | Work                                  | Takes from                                                                                        |
| ---- | ------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 25   | Identity, iconography and motion      | Lane 5 keeps the screens; 25 owns the icon set, button family, motion tokens and flow transitions |
| 26   | Homes by price tier, furnished        | Lane 7 keeps the kit and Flat 3B; 26 builds every other home                                      |
| 27   | Resorts, hotels, leisure estates      | Hotels move from Lane 1                                                                           |
| 28   | Landscape and planting library        | Planting and EZ-Tree (R-29) move from Lane 2                                                      |
| 29   | Sound library and placement catalogue | Lane 16 keeps the engine and mixer                                                                |

## Lane 25 — Identity, iconography and motion (cloud C)

1. Write `docs/design/IDENTITY.md`: the ROOMATE identity system. One icon family drawn on one grid and stroke (Lucide as the base, our own glyphs where it has none), one button family (primary gold, secondary, ghost, icon, chip) with rest, hover, pressed, disabled and loading states, one motion language (durations, easings, enter and exit), and the sound each control makes: none (the founder's rule).
2. Build it as tokens and components on Lane 5's design system v2 and replace every older icon and button in the client. Lane 5 restyles screens with these parts; 25 never rewrites a screen's layout.
3. Flow transitions: first page to game, game to phone, map, shop, story stage and back. Every one eases; nothing pops.
4. Story mode uses the same parts (Lane 8's story card, sheet and cutscene stage).

## Lane 26 — Homes by price tier (cloud C)

1. Write `docs/design/HOMES.md`: studio, shared flat, family house, duplex, luxury villa, penthouse. For each: rooms, size, furniture list, materials, lighting, view, price.
2. Build them with Lane 7's interior kit: no voids, window holes that show the real outside, furniture colliders, full set dressing down to the cables and the fruit bowl.
3. References: the three interior images, `ref-penthouse-cutaway-pool.jpg`, `ref-modern-villa-evening.jpg`.

## Lane 27 — Resorts, hotels and leisure estates (cloud C)

1. Write `docs/design/LEISURE.md`: a lake resort, a city hotel with lobby, rooms and rooftop pool, a community clubhouse with pool and park.
2. Build them complete: reception and staff, loungers and towels, pool edges and water, changing rooms, a bar, bins, signs, guests (Lane 1's people-in-a-place), check-in through the real wallet.
3. References: `ref-lake-resort-pool.jpg`, `ref-rooftop-pool-amphitheatre.jpg`, `ref-community-clubhouse-pool-park.jpg`.

## Lane 28 — Landscape and planting (cloud C)

1. Write `docs/design/LANDSCAPE.md`: a planting library by climate band and setting (street trees, palms, pines, hedges, green walls, flower beds, lawns, pool planting, planters on roofs and balconies), with LODs and wind.
2. Build the library and the placement rules Lane 2's layout and Lane 10's estates call. EZ-Tree (MIT) generates trees offline only.
3. References: the villa, estate, pavilion and resort images.

## Lane 29 — Sound library and placement (cloud C)

1. Write `docs/design/SOUND-CATALOGUE.md`: every sound, the moment it plays, where, how loud, how often, and its licence. District beds, venue beds, weather, vehicles, footsteps by surface, doors, appliances, phone, story beats, rewards (only after the real transaction), crowds by density.
2. Source CC0 or credited CC-BY sounds, log them in `ASSETS.csv`, and wire them through Lane 16's engine. Controls stay silent.

## The vehicle collection programme, 14 December, late night

His directive (`docs/refs/chat-prompts/2026-12-14-vehicle-collection-and-directives.md`) asks for a real automotive world: cars from hatchbacks to hypercars, two-wheelers from retro scooters to superbikes, and real bicycles. Each model needs its own silhouette, and the collection belongs to fictional makers with dealerships, a 360° showroom and full gameplay. He asked for **no new agents and no duplicate owners**, so it runs on lanes that already exist:

| Owner                         | Part                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lane 19 (Cloud A)             | **The collection.** It runs his execution steps 1–3 and 6–7: the audit of the vehicle code, a sourced shortlist (Fab, CGTrader, Superhive, Sketchfab, Poly Haven, Quaternius, Kenney) with previews from several angles, licence, format, triangles, price; the fictional makers, model names and badges (with Lane 11's brand bible); the asset pipeline; expansion category by category. |
| Lane 12 (main)                | **Gameplay.** Steering, throttle, brakes, reverse, wheels that turn and spin, parking, ownership, storage, traffic, dealership purchase through the real wallet.                                                                                                                                                                                                                           |
| Lane 3 (main)                 | **Raccoon on board.** Door entry and exit, the seated driving pose, mounting and dismounting, riding poses for motorcycle and scooter. The approved T-poses are unchanged.                                                                                                                                                                                                                 |
| Lane 25 (Cloud C) with Lane 5 | **The showroom and the cards.** The 360° showcase (orbit, zoom, front, rear, sides, top, interior, paint swap, compare, specs, price class) on phone and desktop, and the premium purchase card.                                                                                                                                                                                           |
| Lane 23 (Cloud B)             | **Budgets.** Close inspection detail versus street distance, LODs, traffic stand-ins, texture sizes.                                                                                                                                                                                                                                                                                       |
| Lane 11 (main)                | **Dealerships** as complete places.                                                                                                                                                                                                                                                                                                                                                        |

**First milestone, his step 5:** one car, one superbike and one scooter that work in the running game, from purchase to driving or riding to parking. Expansion starts only after that.

**Money rule.** Nothing is bought or imported until the licence is checked. Every paid item goes to the founder as a shortlist with price and licence, and waits for his word. CC0 and credited CC-BY can be used under `CLAUDE.md` §12. Meshy stays with Lane 3, inside his allowance.

## The residential showcase, first (his fifth directive §13)

Before the world expands, prove the standard with five complete homes. Each has its exterior surroundings and accessible, furnished interiors:

1. a modern bungalow neighbourhood;
2. a family duplex estate;
3. a premium luxury compound;
4. a high-rise apartment development;
5. a luxury penthouse.

The owners are Lane 26 (interiors and homes), Lane 10 (exteriors and estates), Lane 28 (landscaping) and Lane 21 (estate roads). They must differ in architecture, layout, materials, lighting, furniture and character activities. The references are the three interiors sets and the villa and tower images in `docs/refs/benchmark/2026-12-14-architecture-interiors/` and `2026-12-14-vehicles-residential/`.

## Cloud D and five more lanes (30–34), 14 December, late night

His words: "this vechile program should be done by new agent", "get 2 more agents to start building the recommendations… pick 80% of it", plus the free-asset programme and the Asset Gallery (`docs/refs/chat-prompts/2026-12-14-new-vehicle-agent-assets-gallery-copilot.md`). His chat outranks the pasted line "do not create additional agents". **Cloud D** (branch `claude/cloud-d-assets-vehicles`) runs five lanes.

| Lane | Work                                                                        |
| ---- | --------------------------------------------------------------------------- |
| 30   | **The vehicle collection programme**, whole. It takes it over from Lane 19. |
| 31   | **Recommendations builder A**: world and quality items.                     |
| 32   | **Recommendations builder B**: life and connection items.                   |
| 33   | **Free-asset sourcing** across every category.                              |
| 34   | **The Asset Gallery** and the intake pipeline.                              |

### Lane 30 — Vehicle collection programme

It owns the directive's eight steps end to end: the audit, the sourced shortlist, `docs/design/VEHICLE-CONTRACT.md` (continuing whatever Lane 19 has written), the pipeline, the first proof (one car, one superbike, one scooter working in the game), then the expansion. Lane 19 (Cloud A) keeps the original design language, the fictional makers' look and traffic models, and hands its audit and contract draft to Lane 30. Lanes 12, 3, 25, 23 and 11 keep their parts.

### Lanes 31 and 32 — Building the recommendations

The coordinator picked 17 of Lane 9's 21 new recommendations (W-01 to W-21 in `docs/IDEAS.md`), which is 80%.

- **Lane 31:** W-01 review harness, W-02 designed variation with the no-two-neighbours test, W-03 planter slot and glass threshold, W-05 dusk light, W-06 pool kit, W-11 roof parks, W-12 estate gate and clubhouse, W-18 street sections by district.
- **Lane 32:** W-07 interaction points per furniture kind, W-08 missing animation clips (with Lane 3), W-09 sim clock that survives a reload (with Lane 6), W-10 homes that look lived in, W-13 built/open/planned/locked on the map, W-15 missing everyday places, W-16 home listings with a tour, W-21 story choices seen in the world (with Lane 8).
- **W-04**, the five-home showcase as one walk, stays with Lanes 26, 10, 28 and 21.
- **Not picked this round:** W-14, W-17, W-19, W-20. Each needs places that are not built yet.

Each item is built in the owning lane's files only by agreement through the coordinators; otherwise as a new module the owner adopts.

### Lane 33 — Free-asset sourcing

It researches Poly Haven, ambientCG, Kenney, Quaternius, OpenGameArt, Sketchfab, Fab, CGTrader's free section, BlenderKit, Smithsonian Open Access, NASA 3D and others. For every candidate it reads the licence itself (commercial use, modification, serving files to a browser, attribution) and records source, creator, licence, format, triangles, textures and scale. It presents candidates in the gallery as **Discovered** or **Shortlisted**. It never approves, never buys, never signs up for an account, and never bypasses a paywall or login. It starts with the most damaging placeholders from `docs/research/2026-12-14-quality-gaps.md`.

### Lane 34 — The Asset Gallery

A developer tool page (not shipped to players): categories, a 360° glTF viewer with zoom, side-by-side compare, licence and technical facts, and the status pipeline Discovered → Awaiting inspection → Under review → Shortlisted → Approved by the main coordinator → Assigned → Integrated → Tested and verified, plus Rejected and Needs improvement. Data lives in `assets/gallery/register.json` and `ASSETS.csv`. It also owns the intake script with Lane 23 (simplify, LODs, KTX2, meshopt, validation).

### Approval rule

Only the main coordinator moves an asset to **Approved**, after looking at it from several angles and reading the licence. Implementation lanes use the approved asset exactly; an incompatible asset comes back for a new decision. Old models are replaced only once collisions, interactions and navigation are preserved.

## Other rulings from the same message

- **Story mode is skippable** everywhere: every cutscene, line and cinematic travel beat, with no lost progress or reward (Lane 8). Story screens are restyled each time the game's look changes.
- **The copilot runs on the Claude API from Anthropic.** The key is `ANTHROPIC_API_KEY`, set by the founder in Vercel; an empty line goes in `.env.example`. Lane 24 builds the server engine: a provider interface, a zod-checked and rate-limited route, tool use limited to the real knowledge layer, a confirm step before anything consequential, and the offline fallback when there is no key.
- **Night.** Night-time in the world and the interface at night are one uniform look (Lanes 2, 5 and 25).

## Cloud E and two more lanes (35–36): the whole-frontend sweep (14 December night)

The founder, 14 December night: _"the frotnend upgrade entire frotnend upgrade should cover every things every little thing"_ (`docs/refs/chat-prompts/2026-12-14-sleeping-and-whole-frontend-promise.md`). Lane 5's inventory (`docs/design/FRONTEND-INVENTORY.md`) found about 70 surfaces, none New, 60 of them on Lane 5 alone. One lane cannot carry that, so the rows are split.

**Machine:** Cloud E, branch `claude/cloud-e-frontend`.

- **Lane 5 (main machine)** keeps the system: tokens, design system v2, the shared kit (inventory §9) and the in-play HUD (§3). It stays owner of the inventory's completeness, and every other lane builds on its kit.
- **Lane 35: shell and settings.** Inventory §1 (opening and shell: title, loading, rotate card, sign-in, lobby, transitions), §2 (character screens) and §5 (pause, settings, help). Lane 6 builds the Help and Report data and flows; Lane 35 owns how they look and works with it through the main coordinator.
- **Lane 36: life screens and places.** Inventory §6 (money, things, work, life: wallet, shop, inventory, jobs, Mend visit, counters) and §7 (travel, map, vehicles, places: portal, drive, lift and counter prompts, map).
- Phone apps (§4) stay with Lane 4 on Lane 5's kit; story (§8) stays with Lane 8.
- **Dependency:** Lane 25 on Cloud C (icon family, control family, motion language). Cloud E merges `claude/cloud-c-identity-homes` as Lane 25 lands, through the main coordinator. Until then, Lanes 35 and 36 build structure, flows, states and layout on Lane 5's v2 kit and put the families on as they arrive. Nothing is built in the old look.
- **Done** is the inventory's **New**: on Lane 25's families, shot at 844x390, 780x360, 1180x820, 1440x900 with close crops, day and night, beside the reference, passed by the main coordinator. Each lane ticks its rows in the inventory as they pass.

## Every building works (14 December late night)

The founder: _"make sure all malls etc etc have lifts and stuffs n skyscrapers with stuffs etc road etc"_ (`docs/refs/chat-prompts/2026-12-14-lifts-malls-skyscrapers-roads.md`). Binding on every lane that builds a place:

- **Vertical movement that works.** Every place with more than one floor has stairs and, where a real one would, lifts and escalators the player rides: call button, doors that open and close, a floor panel, the car moving with the player in it, a chime, arrival at the right floor, NPCs using them too. One shared lift and escalator system (Lane 10's kit plus `world/building/liftCar.ts`; Lane 20's mall lift state machine folds into it, never a second copy).
- **Malls**: escalators, lifts, stairs, atrium, directory totem, wayfinding, toilets, food court, seating, bins, planting, security, cleaners, shoppers, every unit dressed or shuttered (never an empty box).
- **Skyscrapers and towers**: lobby with reception and security gates, lift bank with floor display, stairwell, and real floors behind the glass: offices with desks, people and lights by the hour; residential floors with corridors and doors; plant room and roof. Window lights follow the time of day. A tower never reads as a lit box from the street.
- **Roads**: lanes and markings, kerbs, pavements, crossings, traffic lights that change, signs, street lights, drains, bus stops, parking bays, bins, trees, and traffic and pedestrians using them.
- Proof: ride it in the running game and shoot it at the four playing sizes.

Owners: Lane 10 (shared kit, lifts, stairs, tower shells), Lane 20 (malls), Lane 26 (residential towers and the high-rise development), Lane 27 (hotel towers), Lane 7 (the floors' interiors), Lane 21 (roads), Lane 17 (people using them), Lane 2 (window lights by the hour).

## Deep queues, and the frontend keeps up with the backend (14 December late night)

The founder: _"Load more works to all agent works and also know you would still update all frontend part to update to date same as backend"_ (`docs/refs/chat-prompts/2026-12-14-load-more-work-frontend-matches-backend.md`).

- **Queue depth.** Every lane keeps at least eight concrete items queued in `docs/TODO.md` under its lane heading, ordered, each with its proof. When a lane closes one, it adds one. A cloud coordinator checks this at every report.
- **Backend–frontend parity.** A backend feature is not done until a player can see and use it in the running game on the new look: its screen, prompt, feedback, sound, loading, empty and error states. Lane 9 keeps `docs/design/BACKEND-FRONTEND-PARITY.md`: every sim system, server intent, content set and database table, the surface that exposes it, its owner, and its status. Every row without a finished surface becomes a queued item for the named owner.

## Neat streets, not crowded (14 December late night)

The founder: _"don't make it crowded in street no much characters and stuffs.... make it organized neat street"_ (`docs/refs/chat-prompts/2026-12-14-neat-uncrowded-streets.md`). Binding on every lane that puts people or things on a street:

- **Few people, placed well.** A street has a handful of passers-by, not a crowd: walkers spaced out on the pavements, someone at a café table, a shopkeeper at a door. Lane 17 lowers the street densities in content and keeps them as tunables; busy moments (a club queue, a market morning) are local and short, never the whole street.
- **Ordered street furniture.** Lamps, trees, benches, bins and bollards sit on one rhythm along the kerb line, evenly spaced, aligned, never scattered. Clear walking lines, nothing blocking a doorway or a crossing. Lane 21 sets the rhythm in the road kit; Lane 28 plants to it.
- **Clean, not cluttered.** No random props on pavements, no overlapping signs, no piles. Every object has a reason to be where it is. Shopfronts are tidy (Lane 11), parked cars sit in bays (Lane 12).
- Proof: a street shot at the four sizes that reads calm and organised at a glance.

## Lanes 37–39 on Cloud D: the seafront and the welcome flow (14 December, late night)

The founder's directive (`docs/refs/chat-prompts/2026-12-14-coastal-rail-sea-sky-welcome.md`, arriving with Cloud D's push): make our train station, sea, sky, ground and sound like the seafront railway he sent, and bring the whole welcome flow to industry standard.

- **Lane 37: the seafront station and level crossing.** A new place on Cloud A Lane 14's timetable and rail sim. It builds new modules, and its changes to rail files go to Lane 14 as adoption patches. The tram-train is our own design.
- **Lane 38: sea, sky and ground.**
  - Lane 38 owns the ocean, beach, foam, wet sand and the ground material kit; Lane 27's pool adopts its water.
  - The golden-hour sky and light go to Lane 2 as an adoption patch.
  - The soundscape spec goes to Cloud C Lane 29, on Cloud B Lane 16's engine.
- **Lane 39: the welcome flow.** It owns boot → title → sign-in → creation → arrival end to end and edits those files directly. Cloud E Lane 35 drops title, loading, creator and the title reveal from its queue.
- References are technique only: no names, script, livery or landmark from the real line.
