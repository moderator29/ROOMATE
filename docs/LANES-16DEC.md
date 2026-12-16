# Six lanes, 16 December 2026 (afternoon)

The founder asked for six agents: one on the landing page and five on the game, each with a full queue.
His words are in `docs/refs/chat-prompts/2026-12-16-landing-and-city-transformation.md` (read all of it, including the
three pasted documents) and `docs/refs/chat-prompts/2026-12-16-interiors-directive.md`. The images sit beside each file.
The real-brand photos are references for layout, light and banner technique only. Never copy a real brand, logo or slogan.

## Rules for every lane

- Integration branch is `claude/audit-2026-12-09`. Merge it into your branch before you start and again before each hand-back.
  Never push to `main`. Commit each green step on your own branch; the coordinator merges.
- Pick up the earlier agents' unfinished work named in your lane: merge their branch, and look at their uncommitted files
  (`git -C <worktree> status` / `diff`). Keep what is good, finish it and commit it.
- Every character in the world is one of OUR raccoons. Background ones are simpler and vary in size. No humans anywhere.
- All in-world text is spelled correctly. Names are original and fictional. No garbled letters, no blurred names, no AI-looking text.
  Readable at the distance the camera sees it.
- Light in the day and at night: bulbs, street lights, lit signs, warm windows. Colour is deliberate, never random. Controlled glow, no blown-out signs.
- Locked style: polished stylised realism (`docs/ART-DIRECTION.md`). Not photoreal, not cyberpunk, not toy.
- Checks before every commit: `nice -n 19 pnpm -s typecheck`, prettier on changed files, vitest on the files you touched. Never skip or loosen a test.
- Memory is tight (4 cores, 16 GB, six agents). Open ONE browser at a time, only when `free -g` shows 3 GB or more available, run with
  `nice -n 10`, and close the browser and vite when done. Shoot stills at 844x390 first, then 1180x820 and 1440x900.
- Performance: instancing, LOD, simple distant traffic and crowds, few real-time lights. First load under 8 MB.
- No new dependency without a dated line in `docs/DECISIONS.md`. Assets CC0 or CC-BY only, logged in `ASSETS.csv` and `CREDITS.md`. No purchases.
- Hand back to `main` after each queue item with: commit hash, what changed, still paths. Then start the next item without waiting.
- Look at your stills beside the founder's references before calling anything done. If it reads dry or cheap, it is not done.

## Lane 1: Streets, brands, banners, lights, skyscrapers, trees

Picks up: buildings (`interiors-push-16dec`) and the city HD look (`worktree-agent-a289576fdfc88575b`, 7 commits and 2 files not merged: lumpy kerb snow, festoons, lit crowns, night fog).

1. Merge the HD look work and finish the snow to the founder's references: lumpy, settled on top surfaces, roads clear and wet, slush at the edges.
2. Banners everywhere they belong: vertical banners on lamp posts (district sequences, not on every pole), overhead banners across one shopping street,
   tall vertical banners on facades (ref `facade-vertical-banners-night.png`), lit shop-top signs, roadside billboards, bus-shelter panels.
3. Skyscrapers: corporate names and lit crowns, one curved digital screen corner like `curved-screen-billboard-night.png` with original fictional ads that change slowly.
   One signature landmark tower with its own identity.
4. The signature commercial boulevard: rhythm of facades, lit shopfronts with real fit-outs in the nearest shops, awnings, planters, benches, bus shelters.
   Then the day-to-night change: lights come on in groups, not all at once.
5. Trees: replace the current tree look with a varied library (several species, sizes, seasons), placed by district, not the same tree everywhere.
6. A public plaza with fountain, benches, public art and lights.
7. District identities for Market Row, Lampside, The Green and Saltmere (palette, banners, light temperature, planting).

## Lane 2: Traffic, crossings, cyclists, crowds, street life

Picks up: city life (`worktree-agent-aaa7ff85fca68edc6`, 1 commit and 6 files not merged).

1. Traffic lights that work: a signal state machine per intersection with offset timings, cars slow, stop at the line, queue with spacing, go on green,
   turn correctly, never drive through each other or block the box. Lit signal heads readable from the approach.
2. Pedestrian phases: walk and stop signals, raccoons wait at the kerb, cross on the zebra, finish safely.
3. Road markings: lane lines, stop lines, turn arrows, zebras, cycle lanes with painted symbols (ref `intersection-cycle-lanes.png`), corner ramps, islands.
4. Raccoons on bicycles: several bike types, seated properly, feet on pedals, wheels turning, steering, braking, obeying lights. Bike racks.
5. Crowd: finish the raccoon conversion everywhere (street, mall, airport, restaurants), walking pairs, phone checkers, shopping bags, window shoppers.
6. The snow plough and raccoon snow crew, and small funny moments from `docs/founder/COMEDY-LIBRARY.md` (too many bags, rushing for the bus, bell at a distracted walker).

## Lane 3: Restaurants, shops, mall, hospital, stations

Picks up: places (`worktree-agent-a4a76bd0470eeb65b`, 5 commits and 3 files not merged) and transit (`worktree-agent-af6d09e4f51b5c8e7`, 14 uncommitted files).

1. FIRST, the founder's top complaint: the restaurants read dry (ref `restaurants-still-humans.png`). Raccoon diners only. Modern quality chairs and stools,
   plates with food, cups, glasses, drinks and bottles on the tables, menus, readable lit signs and menu boards inside, warm pendant light, wall art, plants.
   Every restaurant different and lovely.
2. Restaurant fronts on the street: lit name signs, awnings, terraces with tables and chairs outside that keep the pavement clear, menu boards,
   heaters, people seated (ref `restaurant-frontage-terrace.png`).
3. Shops: Aisle Nine, a convenience shop, the market hall, a gym, a salon, each with its own identity inside and out.
4. Mall: entrance branding, directory, banners, food court life.
5. Hospital: lit name, entrance, wards complete (beds, nurses, equipment).
6. Transit round 2: the underground passage like ref v4, a next-stop board driven by the ride, lighter platform gate housings, the sign kit in the mall and street.

## Lane 4: Vehicles, airport, plane, cabins, rides

Picks up: vehicles (`worktree-agent-a8344081310451fd7`, 5 commits and 2 files not merged) and flows (`worktree-agent-ad761dbcf4177087d`, 1 commit and 1 file not merged).

1. Airport: a fictional airport name and lit terminal sign (ref `airport-terminal-night-sign.png`), drop-off kerb signs, numbered check-in desks with
   backlit airline signs (ROOMATE plus two fictional airlines), gates and zones, live departure boards, raccoons at the gates, kiosks and a branded cafe.
2. Raccoon drivers and passengers in the moving traffic (low tier, instanced) and riders on buses.
3. The four hero cabins from the drafts in the earlier agent's scratchpad hold folder: copy them into the repo first, then build them one at a time.
4. Flows: the belt lens, the train sip reshoot, the car belt check.

## Lane 5: Sea, coast, boats; then the films

Picks up: sea (`worktree-agent-a6d76c47b59ae4750`, 1 commit not merged).

1. Sea: deeper, cleaner water with sound, granite rocky shores (not grass), quay detail and pontoon timber, fix the dark triangle artefact.
2. Boats: ships, yachts, fishing boats, speedboats and jet skis with raccoon couples, each with its own crisp name and logo; some moving at sea.
3. A wooden jetty from where raccoons stand on land; a character walks along it, boards a boat, drives it, with the interior shown.
4. Then the films, one at a time, once lanes 1 to 4 have landed their first items: Film 1, Film 2, Film 3 recaptured in the new world
   (their branches and notes are in the earlier film agents' worktrees), then Film 4, the world showcase drone flythrough of every area.

## Lane 6: Landing page

See `docs/LANDING-BRIEF.md` once the landing agent writes it. Its full brief is the founder's first pasted document.
