# The eight lanes (14 December 2026)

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
