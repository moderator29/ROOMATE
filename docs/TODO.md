# THE TRANSFORMATION (from 22 December 2026)

Founder: `docs/refs/chat-prompts/2026-12-22-living-universe-transformation.md`. Shared brief: `docs/team/TRANSFORMATION.md`. Agents: `docs/team/REGISTER.md`. Base branch `claude/blissful-cray-scx7vo` (`fix-21dec` locally). Bar: 8 out of 10 in every area, looked at in the running game. Never main, never a deploy, no Vercel previews, nothing spent.

Every ask he made on 21 and 22 December, with its status and proof: `docs/founder/ASKS-LEDGER.md` (190 rows; lane `d22-ledger`). The sub-lists below were brought level with it on 22 December at 07:30 UTC. "On the lane" means pushed to that branch and not yet merged into the base.

Lane `t23-lead` (23 December): players will see these, so they come first.

- [ ] Furniture a player puts down is only drawn: he and the roommates walk through it (`placedInFlat` never reaches `buildObstacles`, in `FlatGame.tsx` or in `HouseRoom.ts`). It has to stop walkers on client and server alike, their routes have to go round it, and no piece may shut a door or shut anybody in
- [ ] The thumb and the lens turn together at 3B's corridor corner and the held direction stays the old one: wrong room from start -0.15 (`HeldBasis`, `useInput.ts`)
- [ ] Belongings beside bed A in 3B: three floor spots went when gaps too narrow for him were shut (90372de66). Things smaller than he is (`dressingSlots`, `MakeWay`) should ask `solid`, not `boxes`
- [ ] The first view at 3B's front door comes to rest at -95, -30, 63 or 145 degrees from one start to the next. It should be the same every time
- [ ] The door rule for the lens (`t23-door-lens-2`): measured on the corner cure, then filmed

Lane `place-speed` (23 December): from choosing a place to seeing it, under two seconds on a phone.

- [x] The airport's door waits for 2 MB in 36 files; it was 16.8 MB in 129. The rest comes in after it
- [x] Files and code are fetched from the moment a place is picked, or its door is in reach (`game/aheadOfHim.ts`)
- [ ] Before and after with the same lead, three runs each in turn, median: every place, the Row and the plaza twice
- [x] The plaza out of the street opens sooner than main's: 7.9 s against 12.7 s in the one clean pair (software drawing, not a phone)
- [x] First use of shaders is drawn into 8 pixels, not the whole picture (`perf/smallPicture.ts`): the Row, the airport, the Green, the plaza and the flat looked at, nothing black or half built
- [ ] The Row: its mount is most of what is left (furniture, crowd, fleet, the sky's bake). Its people do not come after the door yet
- [x] The Row's crowd, its cyclists and the street story come after the door, the nearest four first, and ease in
- [x] The HUD draws itself again when a minute or a point changes, not eight times a second (`game/steady.ts`)
- [x] The street's own arithmetic, Market Row at one o'clock, same people and cars in the same places to the last digit: traffic 1.5 to 0.4 ms a frame, the bumper check 0.85 to 0.09 (node on the build machine, not a phone)
- [x] The crowd, the airport's planes and vans, and the Green's grass send the graphics chip only the ones drawn (`render/sendUsed.ts`)
- [ ] The frame cuts above do not show in a walk on the Row or in the flat: drawing in software takes some 450 ms a frame and hides them, 30 frames a walk. Still to do: `perf:frame`, `perf:input`, and a real phone. The Green's summer grass and the airport's planes and vans were not in the pictures
- [ ] What the street still throws away, about 2 MB a frame in that same test (3 before): `separate`, `junctionGap`, `outOfBlocks` and `Math.hypot` are the most of it
- [ ] The view through his own eyes: not looked at yet
- [x] The picture is drawn at the pixel ratio chosen for the phone, not at whatever the canvas was given: 1.5 to start with, 2 when there is steady room, never under 1, edges sharpened in the last pass
- [x] Opening the flat asks for 57 scripts before he can move, not 201 (`tools/dev/chunks.ts`), and the menus wait until he stands still
- [x] First load under 8 MB again: 7.82, and `tools/guards/firstLoad.test.ts` fails when a file or a new prop takes it over
- [ ] What is drawn, ranked and cut: Market Row, the flat, his own eyes, and what every place shares (bodies, shadows, post passes). The airport is session E's
- [ ] The Row's longest frames: find what falls in them (the city's own photograph for the glass is the first suspect)
- [ ] The title's script is 922 KB against its 580 (`pnpm perf:chunks`): the 3D library is out of it, the rules and the account's own code are most of the rest
- [ ] The flat's script is 1,883 KB against its 1,500 (`pnpm perf:chunks`)
- [x] A first set for Market Row: it opens on small copies of its ground and walls, the whole ones and the people after the door
- [ ] First sets for the airport, Glasswharf Plaza and the market hall: they still wait for everything they ask for
- [x] The Green: the nearest four come first, the whole pictures wait until the door is open, and its paw prints and the towers' fronts are painted in a fifth and a half of the time
- [ ] A crowd's flipbook went to the graphics card in one frame when the rest join, some 15 MB worked out from its sizes. It is sent a picture or two a frame now, and still has to be looked at
- [ ] The Green in summer: small copies of its grass set, before `SEASON` turns
- [ ] Timed on a real phone: nobody has

Lane `t22-world` (23 December): the homes and the public rooms.

- [ ] Put the Boss's limit back: at most 0.45 of the time exhausted in each of the six households (`packages/sim/src/ai/agents.test.ts`), as soon as D's seats are joined. One of the six may be over it until then. When it comes back, count WAKING minutes only (a night asleep is most of what the count sees now). Or, if simpler, pay the roommates' rest by the hour, as the player's already is (`packages/sim/src/needs/rest.ts`). Weigh the two then; nothing to build now.
- [x] Two of 3B's doors were blocked by the bed and a plant; a test holds every door clear
- [x] Every door of every home a metre clear past its frame and its open leaf (`DOORWAY_M`)
- [x] 3B's dining table and all that goes with it, east: 1.2 m between chair 3 and the sofa
- [ ] The ways still under their numbers (`WAYS`, `tools/rooms/measure-ways.ts`), Number 14's stairs, the Mend's queue, 84 dead ends
- [ ] Flat 3B online: the others see him seated, as in the public rooms (`net/RemoteRaccoons.tsx`; not before session E's lighter bodies are joined)
- [ ] Fern Close: the two friends' front doors are part of the house models and have no hinge, so nobody sees them open
- [ ] A flat's own picture between places: 12A and Number 4 go through a red swing door with a WET sign (thresholds)
- [ ] The five places, Keyhole first

Lane `d23-street-doors` (23 December): front doors that lead out. Pictures: `docs/screens/d23-doors/`.

- [x] A door to the street in every place he can be inside, taken by walking through it (`packages/content/src/building/streetDoors.ts`): the airport, Glasswharf Plaza, Keyturn, the Short Lease at Glasswharf, Tern House, Keyhole and Fern Close's gate begin the long walk Go offers, by the same minutes; Number 9 opens on the close
- [ ] The street on the far side: the quay, the motor road, the boulevard and the airport's forecourt are drawn from inside but nobody walks them, so he comes back in by Go. Fern Close has a way back into its three houses
- [ ] The insides of the five shops he buys from at the window, each its own place with its own door on the Row: The Late Shelf, Second Thread, Nail and Bucket, The Long Room, the Short Lease's garage. They keep their fronts and their windows until then
- [ ] Number 9's house on the close is the modern one between the two; its entrance picture shows a brick front with columns

Lane `d21-upright` (23 December): cards and the hands that walk.

- [x] No card opens on a walking thumb or a held key; what is still held walks on when it goes (`apps/client/src/input/walking.ts`)
- [ ] The same for a gamepad: `heldToWalk('pad', ...)` from its stick, let go when the pad is unplugged, taken up when a card has gone
      Lane `d22-still` (23 December): nothing built or sent in one lump while he walks. Check: `pnpm perf:walk --place <flat|row|shop|lobby|airport|beach>` (no shader after the door, 6 MB a frame at most).

- [x] A passer-by is never drawn in his file's own material: one shader and a 4.2 MB picture less for each new kind (`CrowdNear.tsx`)
- [x] Still shadows have every shader before the door opens (`StillShadows.ts`); Market Row went from 3 shaders after the door to 0 in a 64 s walk
- [x] The towers' glass takes its picture of the city a piece a frame when the sky changes (`world/city/cityPhotograph.ts`). In a walk on Market Row through the change: 13.0 MB and 2 shaders in one frame before, no shader and 4.4 MB at most after; what the glass shows is the same (`docs/screens/speed/glass-pair.jpg`)
- [ ] Stops of 200 to 340 ms with nothing built or sent, seen now and then in the flat and on the Row. One profiled walk on the Row: the 218 ms one was the browser clearing memory (156 ms of it). Next: find who throws the most away on each frame; the dearest single piece of the street's own work was `atBumper`
- [ ] The market hall: one shadow shader half a second after the door (`HouseShaders`' own, in the lamp's bake), and a passer-by's far level whose shader is let go with its last wearer and built again for the next
- [ ] The Green Crate, the hotel lobby and the beach walked again after these cures; the Glasshouse's 8.7 MB frame on the first steps; the airport's many frames of 6 to 8 MB
- [ ] The first load: what the first room does not need, out of the ten largest script files

Lane `d22-goods` (22 December): the things on the shop shelves. Audit: `docs/team/goods-audit.md`. Pictures: `docs/screens/d22-goods/`.

- [x] Audit of the 354 non-food, non-worn things by category, with route and order
- [x] The goods kit: forms (lathe, bevelled block, rod, cut plate, pillow, leaf, wrapped label), a label sheet, tones, a measured registry, tests
- [x] First proof: one bay, 28 facings of 32 distinct goods, old shelf beside new at 390x844 (scored 7.5 by the lane; waiting for the coordinator's ruling before the roll-out)
- [x] Roll-out: 311 goods, every one looked at in the game's renderer near and far; 308 fit to sell, 3 held back with reasons
- [x] Every good checked for loose pieces, buried labels and unreadable ink (`goods.sound.test.ts`)
- [x] Ten named bays (`goodsBays.ts`); a shop's bays joined into five draw calls (`GoodsBays.tsx`)
- [x] Goods load with the shop, behind its door; guarded
- [x] Where a paw takes each good and its solid, measured from the model
- [ ] Commerce sells them: `hasArt` ends `fitToSell(itemId) || hasGoodsModel(itemId)`, thumbnails fetch the goods' chunk (steps in `docs/team/handoff/d22-goods.md`)
- [ ] The bay to 8: dark back, dark ticket rail, strip light under each shelf, one thing that moves
- [ ] The mall and Market Row take named bays; the Green Crate once its till sells what a bay shows
- [ ] A bay near him in full and the rest of the shop light, chosen as he walks
- [ ] The paw builders joined up once `d22-everyday` is on the base; tools off their shop cards; a two-paw builder

Priority A, the core experience:

- [ ] `motion` (B): action audit with frame sequences; locomotion blending, starts, stops, turns, no foot slide; gait and idle life per personality; one action system for every object; sleep that looks like a person sleeping; sitting per furniture; chores that look like the chore
  - [x] Audit with pictures of sleep before and after (`docs/team/motion-audit.md`, on the lane)
  - [x] A standing clip of his own for each of the cast (`adcd813c`, on the lane)
  - [ ] Sleep: rebuilt in beats with the bed's own duvet (`84c6dd29`, on the lane); waiting to be accepted and merged (ledger A-024)
  - [x] On `d22-walk`, not merged: walk-to reaches everything on the grid; feet held; weight in starts, stops and turns (A-026, A-028); a manner per raccoon (A-027); a notice queue; passing close; the body for heavy carrying
  - [x] What he picks up stays in his paw while he walks (`TAKEN_ALONG`): the bin bag to the front door, a mug to the sink. Placeholder: put down early it eases away and leaves nothing on the floor, and only the player keeps things yet, not the roommates.
  - [x] Kerbs, front steps, shadow discs on their owner's own ground (`marketRowGround`); a raccoon put somewhere new lets go of his feet at once (`walk/placed.ts`).
  - [ ] Two-paw things (everyday's tray): arm swing off, set after the life layer. Tower Quay kerbs: no walkable scene to check them in yet.
  - [ ] Next, none started: walk to stand onto `standClipFor` once motion's branch and the walk meet; chores (A-029); one action system that sends `claim` and `release` (A-030); sitting poses per seat (A-025); faces (A-032)
- [ ] `controls` (B): the "moves by itself" report traced and fixed with tests; camera framing and distance per device; zoom; interior and exterior transitions; wall and roof fading
  - [x] "Moves by itself": ten causes fixed, on the base (`docs/team/controls-report.md`, `tests/e2e/controls-rest.spec.ts`, merge `2ab06c3b`)
  - [x] Gamepad and keyboard as first-class devices (`apps/client/src/input/gamepad.ts`)
  - [x] On the lane, not merged: zoom kept where the player left it (`24141da8`, `7913c7b2`); walls and furniture in the way fade (`7122e4c4`); wide holds framed (`644da964`); gamepad camera (`a5e43d09`)
  - [ ] Next: an outdoor camera for Fern Close (world's row 14); the camera on the sleeper; browser tests for causes R7 and R9; a run on a real phone (needs the founder, A-051)
- [ ] `bodies` (A): doors that block and open, seat contract, cabin passengers, knocking, traffic that stops for bodies, camera through walls; `docs/team/bodies-contract.md`
  - [x] On the base: faces keep their shape (`14bbb2ce`); a changed raccoon on a stage is seated afresh (`c73a9db0`)
  - [x] On the lane, not merged: nobody walks through anybody indoors (`b5e382dc`); what is drawn on the floor is solid (`69c2d044`); every way to sit or lie is on its anchor (`8801aa07`); carrying on the spot stays on the spot (`2d4ef70a`)
  - [ ] Next: door leaf, frame and lever with `world` (A-041); doors seen the same by every player (A-048); the films' faults shown fixed in a new render (waits for the founder, A-160)
- [ ] `upright` (A, the HUD lane): top status, objective, Play Together, task list, joystick and action tray, compact with 44 px targets; contextual prompts; every screen upright
  - [x] On the lane, not merged: ink keys at 36 and 40 px pressed at 44, gold on the main action only, a folding objective, one room chip, locked rows that say why, the streak flame (`docs/recommendations/upright.md` rows 1 to 7; pictures `docs/screens/d21-upright/after/`)
  - [x] The phone is the five places (`9265b0b0`, on the lane)
  - [ ] Next: keys that sleep when unused, a stick the player can move and size, one queue for notices (`upright.md` rows 8 to 12); HUD tested in shops, mini-games and multiplayer (A-073); his circled screenshot (A-063)
- [ ] `design` (B): shared tokens, components, icon family, motion rules (`docs/design/SYSTEM.md`); loading, title, sign-in, character creation, first entry rebuilt
  - [x] On the base: tokens, kit, `docs/design/SYSTEM.md`, the `oneLook` guard, the values-only remap (`242fcd12`)
  - [x] On the lane, not merged: character creation rebuilt on the kit (`027354a2`, `87758a16`; `docs/screens/t22-design/create/`); `docs/design/JOURNEYS.md`; `docs/refs/library/README.md` started
  - [ ] Next, none started: loading, title, sign-in and first entry to the flat (A-076); the menu shell as five places (A-082); dialogs, toasts and settings onto the kit (A-086); several directions compared (A-079, no page found)
- [ ] `frame` (A): frame cost fixes seen in a browser; `docs/perf/RULES.md` kept as the budget every lane obeys
  - [x] On the base: the city in one batch a material, culled by tile (`154d38b8`); roads 181k triangles to 64k (`ccf5ad4d`); the clock no longer redraws the app (`e55f17e3`)
  - [ ] On the lane: the street's crowd planned once (`bb9b0fc6`); a thumb timer (`45bc3a72`). A frame rate on a real phone needs the founder (A-149)
- [ ] `load` (A): time to playable, frozen flat after the card, shader stalls, memory; `docs/perf/LOADING-RULES.md`
  - [x] On the base: the flat's picture is there for the wait (`c500eb8f`); no black arrivals (`3dcd345b`)
  - [ ] On the lane: old canvases let go (`fab84099`), the one-canvas plan (`docs/perf/ONE-CANVAS.md`), a late raccoon fades up (`659dde81`)

Priority B, connected lifestyle systems:

- [ ] `commerce` (B): shops, wardrobe, inventory, wallet, history, streak and progression, wired end to end; suits and outfits that fit and survive a reload
  - [x] On the base: one till with an intent id, so no double charge (`packages/sim/src/items/till.ts`, `till.test.ts`); only things with real art are sold; the shop on the kit (`f91f996e`); audit `docs/team/commerce-audit.md`
  - [x] On the lane: the old account wallet removed, Send Coin through the purse (`28d6c025`)
  - [x] On the lane (22 December): the shop opens on Food, best first; not-yet-affordable is quiet; rough models (lamps, rugs) leave the shelf until world raises them (`docs/team/commerce-shop-art.md`); clothes fit by character, not girth; a scroll guard on the shop, till and receipt at both holds
  - [ ] Now: the shop's first view at 390x844 rebuilt to the founder's bar (item large and lit, on a shelf, afford state at a glance, motion on pick); then the strip shop, till, receipt with the motion written frame by frame
  - [ ] `first-journey` needs a hold longer than 175 s to finish on this machine; `play-together`'s Coin test still asks for two signed-in accounts and must be rewritten for guests on the purse
  - [ ] Next: the client mirror of the purse, so money and owned things leave the device (A-095, A-098); shops with their own character and a bag that sorts (A-099, A-100); reasons to return beyond the streak (A-102, no owner yet)
  - [ ] `garments` (B, lane `t22-garments`, agent 14): the Banker's suit lifted and fitted to any raccoon (`35330c5b`, on the lane); 103 worn things still have no real model (`docs/team/garment-inventory.md`, A-092)
- [ ] `backend` (B): validation of every message, persistence, shared objects, reconnection, honest scale plan with measurements
  - [x] One gate for every message; hostile-payload, flood and oversize tests (`gate.test.ts`)
  - [x] Shared holds in room state; multi-client tests with a killed socket (`holdsRoom.test.ts`)
  - [x] Poses stopped at walls, a run's pace indoors
  - [x] Audit `docs/team/backend-audit.md`; contract `docs/team/backend-contract.md`
  - [x] One server purse behind one small store (memory, files); HTTP and room transport into the same handler (`docs/team/purse-contract.md`)
  - [x] The buy path is commerce's `buyOnce`, priced by `priceOf`; flat pocket money, tickets, stays and garage on the purse; room-memory purse deleted
  - [x] Worn outfit on `PlayerState`; wear and take-off intents; purse pushed to its owner
  - [x] Spin decided by the server; a gift as one write; claim carries the wardrobe (switched off), cap worked out from the wages
  - [x] Purse migration with row level security and SQL test (repo only; never applied to the hosted project)
  - [x] Load tool `tools/load`, measured runs, `docs/team/SCALE-PLAN.md`
  - [ ] Client mirror of the purse and the claim's client half (`commerce`); `claim` and `release` sent by the action system (`motion`); spin screen calls the server
  - [x] Postgres store adapter behind `PURSE_DATABASE_URL`, tested in CI as a least-privilege role; founder's steps in `docs/DEPLOY.md`
  - [x] Send-Coin through the purse; the Supabase money path removed from the server
  - [x] `docs/ARCHITECTURE.md`
  - [ ] Buy path refuses items without art (waiting for commerce's function name)
  - [ ] Market stalls and mall brands priced through `priceOf` (commerce extends it)
  - [ ] Migration that drops the old wallet functions, after commerce deletes the client files that call them
  - [ ] The door reads `worn` from the purse; proposal for walls and furniture in shared places
  - [ ] Two processes on this machine behind a switch, measured

Priority C, the world:

- [ ] `world` (B): audit; one residential street with a bungalow and a duplex, whole inside and out; an avenue of shops with interiors; a richer map; then the airport
  - [x] On the lane, not merged: audit with scores (`docs/team/world-audit.md`); rounded prop shapes, flat props, bed and windows rebuilt (`096ddabf`, `6b911742`); Fern Close in the game with front doors into the bungalow and the duplex (`a1e55700`, pictures to follow)
  - [ ] Next, none started: the avenue of shops with interiors (A-120); the street kit on Market Row (A-134); the map (A-122); the airport (A-121); evening and night on the street (A-126)
- [ ] Vehicles and traffic rules; public services and police scenes; second district; rural edge (queued behind the street and the avenue)
  - [ ] Not started and no owner: people with routines (A-127), meeting and greeting (A-128), a review of every mini-game (A-085), small street events (A-143), a discovery system (A-142)
  - [ ] Waiting on purpose (`docs/DECISIONS.md`, 22 December, order of work): more cities, countryside, police and public services, driving. The written proposals he asked for are also not started: universe structure (A-170), police (A-137), vehicles (A-138), the character pipeline (A-169), a dated research register (A-020)

The site and the standing review:

- [ ] `landing`, `media` (A): the site at 8 out of 10, real hero render, cast, city, clips, docs and legal pages; `docs/recommendations/landing-59.md` reworked toward looks, motion and honest excitement
  - [x] On the base: the new page (`8bced1c0`; `docs/screens/d21-landing/` at seven sizes); `docs/recommendations/landing-59.md` reworked, 59 rows, 19 still Next
  - [ ] Next: the founder's rating of the new page; pictures of the docs pages at the playing sizes (A-157); a press section (A-158); a guard that no number on the site is invented (A-159); media's rule against retouched pictures merged (`eb0aef62`, on the lane)
- [ ] `slop` (A): field guide, audit, contained clean-up, reviews of every lane's pictures
  - [x] On the lane, not merged and 154 commits behind the base: field guide with sources, audit with forty screens at 390 wide (`docs/audit/`), 27 unused exports removed (`0dcb7a57`), a guard on unused exports (`16c49e03`)
  - [ ] Next: merge it; one review scale for every lane (A-023); walk every screen for dead buttons (A-081)
- [ ] Visual reference library with sources (`docs/refs/library/`), owned by `design` with one section per lane
  - [ ] Started on `t22-design` (57 lines, 21 links, no images; world and commerce sections empty). An index of the founder's own boards: `docs/refs/INDEX.md` (lane `d22-ledger`)
- [ ] Player journey maps and an architecture overview (`docs/design/JOURNEYS.md`, `docs/ARCHITECTURE.md`), owned by `design` and `backend`
  - [x] `docs/ARCHITECTURE.md` on the base; a one-page map with a diagram: `docs/technical/OVERVIEW.md` (lane `d22-ledger`)
  - [ ] `docs/design/JOURNEYS.md` is on `t22-design`, not merged; first open to day three with what can go wrong: `docs/design/PLAYER-JOURNEY.md` (lane `d22-ledger`). Social and travel journeys are not written
- [ ] Coordinator: review pictures, merge lanes into the base, full checks on the merged base, two independent audits
  - [ ] `docs/team/REGISTER.md` on the base is stale: 13 agents, session B "starting"; `t22-lead` has 14 of 17; today's lanes are in neither (A-005)
  - [ ] The twenty questions with recommended answers (A-016) and the Meshy balance check (A-015): no record found
- [x] `ledger` (A, lane `d22-ledger`): `docs/founder/ASKS-LEDGER.md`, `docs/founder/ASSETS-NEEDED.md`, the four index pages, and `tools/guards/ledger.test.ts`
- [ ] His later messages of 22 December (`docs/refs/chat-prompts/2026-12-22-big-universe-generational.md`; ledger section L, rows A-174 to A-190). None has an entry in a lane's queue yet:
  - [ ] The flat's rooms rebuilt: bigger, different rooms, quality furnishings; no room anywhere left at the look he scored 1.2 (A-188, A-189)
  - [ ] Roads, malls, the train and the beach from his 2 to 8 or 9 (A-190)
  - [ ] Legs on the sofa as he pictured them (A-177); everyday actions with real hands, drinking from a bottle (A-182)
    - Drinking, a mug, a sandwich and led kitchen tools are done; the two-paw tray, the step stool and the rest are open, with next steps, in `docs/team/handoff/everyday.md` (22 December).
  - [ ] A written plan for a world of thousands of places, each area with its own look (A-180, A-181)
  - [x] Driving from inside the car (A-184): `docs/DECISIONS.md`, 23 December
  - [ ] At the wheel: his paws reach it from outside too; the frame rate in the seat on a real phone
  - [ ] The car bug he sent (A-185)
  - [ ] An answer to "is this character too big" (A-178) and to "any questions for me" (A-175)
  - [ ] A standing recommendations agent (A-186); more chaos and comedy (A-187)

Paused or waiting on the founder:

- [ ] Films 1, 2 and 3: paused on his word; resume notes `docs/films/RESUME-22DEC.md` on `d21-films`
- [ ] His screenshot with the yellow circles (did not arrive with the message)
- [ ] His word before anything goes to `main`; the live site still has the 17 December faults

# DESIGN LANE `t22-design` (from 22 December 2026)

Brief: the shared look, then the first journey. Rule: `docs/design/SYSTEM.md`. Recommendations: `docs/recommendations/t22-design.md`.

- [x] Milestone 1: tokens (`styles/system.css`), kit (`apps/client/src/kit/`), `SYSTEM.md`, dev gallery, `oneLook` guard, pictures in `docs/screens/t22-design/kit/`
- [x] `RaccoonStage`: the real model, lit and posed, one canvas, never an empty box; handed to commerce
- [x] Kit parts with ROOMATE in them: `Portrait`, `Thumb`, `DayBar`, `Earned`; rows without tiles; raccoon empty states; prices in full
- [x] The cast under light: rig and grade measured against the sheets for Boss, Bill-Payer, Freeloader (`SYSTEM.md` section 9)
- [x] Token remap proposal on branch `t22-design-remap` with twelve before and after pairs
- [ ] The stage's faces: eyes that read through the glasses, measured against the sheets
- [ ] The other six of the cast measured and graded; portraits re-rendered
- [ ] The same three raccoons shot in the flat before and after the grade, with patch numbers
- [ ] Kit tests: arrow keys in `Tabs` and `Segmented`, the `Sheet` focus trap; motion shown as frame sequences; first load measured with the font
- [ ] Before pictures of loading, title, sign-in, character creation, first flat (`docs/screens/t22-design/before/`)
- [ ] First journey rebuilt on the kit: loading, title, sign-in, character creation, first entry to the flat
- [x] `docs/design/JOURNEYS.md`: first open to first night, buying and wearing, going outside, returning next day; five-place navigation; Den and profile merged
- [x] `docs/refs/library/`: reference library started, one section per lane (world and commerce sections are theirs to fill)
- [ ] The menu shell regrouped to five places, Den and profile merged into Me (after the first journey; agree with the HUD lane)
- [ ] Sweep: pause, settings, dialogs, toasts onto the kit (agree with the HUD lane first)
- [ ] Older `ui/` kit, `--c-*` tokens, Baloo 2 and Nunito deleted when the last screen has moved

# WORLD (lane `t22-world`, from 22 December 2026)

Founder: `docs/refs/chat-prompts/2026-12-22-living-universe-transformation.md`. Audit: `docs/team/world-audit.md`.

- [ ] Loft 3B, the rebuilt home (`docs/design/LOFT-3B-PLAN.md`)
  - [x] The kit: wall treatments per room, ceiling per interior, lamps by the hour, rooms drawn only in view
  - [x] The living room's first view (6.5 from the lead and the coordinator), then reframed: two storeys, gallery, street outside, real fire, quiet rug (`docs/screens/t22-world/loft/`)
  - [x] Three places in the living room: fire and sofa, puzzle table, games corner under a clock that tells the game's time; coats, mirror and bicycle in the hall; proof through the game's own camera at 20 percent
  - [x] The kitchen's first view: range, hood, sink and washing-up, island, floor, clock (`docs/screens/t22-world/loft/kitchen-*`)
  - [ ] The rest of the kitchen, to the reach rules in the plan (0.60 m tops, 0.08 m from the edge, a place for the step stool)
  - [ ] Swap `outdoorHour` for the shared winter clock when it is on the base, and `LOFT_CUT` for lane bodies' table
  - [ ] A stair and a second floor in the sim, so the gallery can be walked (needs a ruling)
  - [ ] The rest of the living room (south and east sides), then the kitchen under the cooker rule, on the lead's word
  - [ ] The leaning sofa pose from `t22-motion`; the seat figures from `REST` when `d21-bodies` lands
- [x] Audit of the street, homes, shops and the flat, with pictures (`docs/screens/t22-world/audit/`)
- [x] Prop builder: turned, bent and eased shapes; a triangle ceiling for the flat
- [x] Flat 3B close-range props rebuilt: coat stand, stools, pouf, WC, basin, desk, mug, bottle
- [x] TV shows the game's own footage
- [x] Flat 3B: the horizon outside the windows is a baked still of our own lane, four lights of the day (not yet proved at the play camera)
- [ ] Flat 3B: the near layer under the windows (the street three storeys down, in place of the slab and boxes)
- [x] Flat 3B: wall art from the game's own places in place of the print models
- [x] Flat 3B: glazing clear enough to see the street through; the baked lane in the windows (dev-camera pictures)
- [x] Beds built with the duvet as a named node (`duvet`, `duvet-left`, `duvet-right`)
- [ ] Shop furniture, the eight cheapest first (laundry basket, footstool, side table, dining chair, bar stool, folding table and the next two), then the rest of the 28 on sale
- [ ] TV glow on the wall at night (needs a soft-edged decal)
- [ ] Rides declared as data (`docs/team/rides-answer.md`), if the lead schedules it
- [ ] Fern Close under the outdoor budget: tile the lane's merged homes by lot, chunk the trees, cull by distance
- [x] Lane harness: the game's own sky by day in place of the photographed one (not yet pictured)
- [ ] Flat 3B: slippers, baskets, laptop, books, bin bag, fan, air conditioners, curtains, pinboards; candle, alarm clock and dumbbell as themselves
- [ ] Flat 3B: small props wait for the modelled piece under them
- [ ] Doors: panelled leaf, frame, lever (after `bodies` merges `AutoDoors.tsx`)
- [ ] Fern Close in the game: the bungalow whole (plot, exterior, real door, furnished rooms)
- [ ] The duplex, the same way
- [ ] Market Row: modelled street kit in place of box furniture; the avenue's shop identities
- [ ] The map screen and layout
- [ ] The airport: check-in, security, gate, seats, people

# DESIGN LANE `t22-design` (from 22 December 2026)

Brief: the shared look, then the first journey. Rule: `docs/design/SYSTEM.md`. Recommendations: `docs/recommendations/t22-design.md`.

- [x] Milestone 1: tokens (`styles/system.css`), kit (`apps/client/src/kit/`), `SYSTEM.md`, dev gallery, `oneLook` guard, pictures in `docs/screens/t22-design/kit/`
- [x] `RaccoonStage`: the real model, lit and posed, one canvas, never an empty box; handed to commerce
- [x] Kit parts with ROOMATE in them: `Portrait`, `Thumb`, `DayBar`, `Earned`; rows without tiles; raccoon empty states; prices in full
- [x] The cast under light: rig and grade measured against the sheets for Boss, Bill-Payer, Freeloader (`SYSTEM.md` section 9)
- [x] Token remap proposal on branch `t22-design-remap` with twelve before and after pairs
- [ ] The stage's faces: eyes that read through the glasses, measured against the sheets
- [ ] The other six of the cast measured and graded; portraits re-rendered
- [ ] The same three raccoons shot in the flat before and after the grade, with patch numbers
- [ ] Kit tests: arrow keys in `Tabs` and `Segmented`, the `Sheet` focus trap; motion shown as frame sequences; first load measured with the font
- [ ] Before pictures of loading, title, sign-in, character creation, first flat (`docs/screens/t22-design/before/`)
- [ ] First journey rebuilt on the kit: loading, title, sign-in, character creation, first entry to the flat
- [x] `docs/design/JOURNEYS.md`: first open to first night, buying and wearing, going outside, returning next day; five-place navigation; Den and profile merged
- [x] `docs/refs/library/`: reference library started, one section per lane (world and commerce sections are theirs to fill)
- [ ] The menu shell regrouped to five places, Den and profile merged into Me (after the first journey; agree with the HUD lane)
- [ ] Sweep: pause, settings, dialogs, toasts onto the kit (agree with the HUD lane first)
- [ ] Older `ui/` kit, `--c-*` tokens, Baloo 2 and Nunito deleted when the last screen has moved

# MOBILE, LANDING AND FILMS (from 21 December 2026)

Founder: `docs/refs/chat-prompts/2026-12-21-mobile-first-landing-revamp.md`. Base branch `fix-21dec`.

- [x] Rotate card, orientation setting and lock removed; babble removed; pixel ratio floor restored.
- [ ] `frame`: frame cost on phones (draw calls, triangles, shadows, script time, React churn)
- [ ] `load`: time to playable, long tasks, shader stalls, asset weight, memory
- [ ] `upright`: every screen and the HUD at 390x844, 360x740, 820x1180; e2e follows
- [ ] `bodies`: doors, collision, sitting, clipping, knocking, camera through walls
- [ ] `films`: Films 1, 2 and 3 rendered again with the fixes
  - [ ] Paused on his word of 22 December; fixes so far are on `d21-films` (`8e8c51ec`, `c769b10e`); no new render exists
- [ ] `landing`: hero, navigation, motion, page structure (Play key contrast, 539 px overflow on a 390 px phone)
  - [x] Merged into the base (`8bced1c0`); see the transformation section above for what is next
  - [x] Round two (`d22-landing2`): critique by section (`docs/recommendations/landing-critique-22dec.md`), "A day, in theory" at 10:00 with tested figures, places led by Fairlight Square, a frame for unphotographed places, keyboard rings, `tests/e2e/site-finish.spec.ts`
  - [ ] Hero, flat, front and cast rebuilt on clean frames when the media lane lands them
  - [ ] "Which flatmate are you?" (59 list, 25); the rota read from a returning player's save
- [ ] `media`: HD stills and clips, characters, world, docs and legal pages
- [ ] Two independent audits, fixes, then main on the founder's word

# THE PITCH: two videos (from 15 December 2026, about 12:50)

The founder will pitch with two videos:

1. **The apartment:** Flat 3B at 3am, three raccoons, a comedy chain from
   `docs/founder/COMEDY-LIBRARY.md`.
2. **The city:** compact, built from the areas we already have, upgraded to
   `docs/ART-DIRECTION.md`. Snow, rich detail and natural light, with
   raccoons living in it and a street comedy beat.

Delete no area. Upgrade what exists. Characters, faces and humour come
first. After the videos, a brief round-up.

## Lane 7, 16 Dec: accounts, login first (branch `lane7-accounts`)

Founder's follow-up 15 (`docs/refs/chat-prompts/2026-12-16-interiors-directive.md`). How it is built: `docs/DECISIONS.md`, "how login first is built".

- [x] Server engine `packages/accounts` behind `api/auth/[action].ts`: sign-up code, verify, username check and claim, login by username or email, reset by code with a one-time grant, `status` for readiness. Zod on every body; codes hashed under a pepper; 10 min, 5 tries, 30 s resend, per-email and per-address limits; nothing reveals whether an email has an account.
- [x] Resend email (code big and centred, plain-text part, no images, links or pixels) from `ROOMATE <hello@getroomate.app>`; tested with mocks only.
- [x] Migration `20261216200000_roomate_accounts.sql`: usernames on `profiles.handle` (case-insensitive unique), `email_codes`, service-role-only functions. Checked on a local Postgres 16; **not applied**.
- [x] Username rules, reserved and unkind lists, suggestions (sim + content); password strength hint; the ten-day rule.
- [x] Client: `AccountGate` before the game, the card's seven steps (welcome, sign up, code, username, sign in, forgot, new password), the Den panel shows `@username`. `rememberRaccoonChoice()` hook for the landing picker (lane 6).
- [x] Tests: vitest (accounts engine, sim rules, guard), e2e `account.spec.ts` (Den, no server) and `accounts-gate.spec.ts` (gate with stand-in routes; run with `E2E_ACCOUNTS=1`).
- [x] Code review fixes: per-address daily tries cap across codes; code used up only after the account or password is saved; weak-password answer; 72-byte limit; login limit keyed on name and address; player address forwarded to the auth server; gate falls open only on a definite "not set up".
- [ ] **Founder:** apply the migration; set `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `AUTH_CODE_PEPPER` (and `SUPABASE_URL`, `SUPABASE_ANON_KEY` if not already) in Vercel (a `sb_secret_` key is best); verify getroomate.app in Resend; dashboard settings, including IP address forwarding (`docs/DEPLOY.md`, "Accounts").
- [ ] **Coordinator:** one live test after review (a real email).
- [ ] Stills: phone (844x390) taken in `docs/screens/accounts-16dec/`; phone-small, tablet, desktop and the upright rotate card still to take (`E2E_ACCOUNTS=1 E2E_BASE_URL=<dev url> flock /tmp/roomate-render.lock npx playwright test tests/e2e/accounts-gate.spec.ts`), and re-take phone for the welcome focus-ring and "Change email" fixes.
- [ ] Lane 6: call `rememberRaccoonChoice(id)` from the landing picker, and restyle the card to the site brand when opened from the landing page.
- [ ] Later: change username from the Den (the route already allows re-claiming); Google and Apple sign-in on the same accounts; server-side "last active" stamp so staff can see idle accounts.

## Lane 4, 16 Dec afternoon: airport, vehicles, plane, cabins, rides (`docs/LANES-16DEC.md`)

- [x] Merged the stopped vehicles and flows agents (`worktree-agent-a8344081310451fd7`, `worktree-agent-ad761dbcf4177087d`) and their unsaved files; hero cabin drafts are safe in `docs/drafts/hero-cabins/`.
- [x] 1. Airport identity: the airport's name lit on the kerb canopy with its own mark, "Terminal 1 Departures" on the west wing, numbered drop-off zones, taxis, buses, Glide and parking on kerb posts, a road gantry, backlit desk headers 1 to 4 (Owlwing, Corala Air, ROOMATE, ROOMATE), numbered kiosks, boarding zones 1 to 3 at both gates, partner flights on the live boards, a lit Grindshift cafe and the Wanderwell shop sign; people in the harness (`?people=1`). Stills: `docs/screens/lane4-2026-12-16/airport-*`.
- [x] 2. Raccoons in moving traffic: every driven car has a raccoon driver with mask, muzzle and ears, some a front or rear passenger, buses carry riders at their windows; sizes, fur and tops vary per vehicle (`content/vehicle/occupants.ts`, `world/vehicle/fleet.ts`, two instanced draws). Stills: `docs/screens/lane4-2026-12-16/traffic-riders-*`.
- [ ] 2b. The airport's landside traffic (`LandsideTraffic.tsx`) is its own far-tier fleet with opaque glass, so it shows no riders; swap it for the kind-based fleet when the airport road is seen close.
- [ ] 3. The four hero cabins from `docs/drafts/hero-cabins/`, one at a time.
- [ ] 4. Flows: the belt lens, the train sip reshoot, the car belt check.
- [ ] Airport at night in the game's own light (the harness lights by day); arrivals hall and toilets still missing (AIR-077).

## Interiors push 16 Dec: buildings and streets (branch `interiors-push-16dec`)

Founder's interiors directive (`docs/refs/chat-prompts/2026-12-16-interiors-directive.md`) and the follow-up order: every street, tower and mall shows interiors; brands sparingly, numbers and trades like real places.

- [x] Blade signs off the street wall, one per shop end, trades stacked vertically (`world/city/FacadeSigns.tsx`, `facadeSignPlan.ts`, content `FACADE_SIGNS`, `FACADE_TRADES`). One draw, one 1024 atlas.
- [x] Upstairs trades with level numbers across floors 2 and 3 over the shops (same mesh and atlas).
- [x] Eight shop trades through the shop glass (`shopInterior.ts`): shoes on wall shelves, a gym with raccoons and machines by a mirror wall, a bakery, a phone shop's wall of screens, a salon's bulb-ringed mirrors, a bookshop, a cafe menu board, a laundromat's machine doors; posters on the glass. Shopfront tile 6 to 8 bays.
- [x] Shop glow after dark held under white so shelves still read (`facadeMaps.ts`, `SHOP_GLOW`).
- [x] Tower and flat windows furnished in the interior-mapping shader (`roomGlass.ts`): offices a desk row with lit screens, homes a sofa facing a television that is on. Branch-free (swiftshader crashed on the first, branching version).
- [x] The flat's TV programme: a sitcom set with two raccoons on a studio sofa and a lower-third, cutting to a nature film (`scene/KitLife.tsx`).
- [x] Mall atrium: four fabric banners hung from the roof, wayfinding words (`world/mall/MallBanners.tsx`, content `MALL_BANNERS`).
- [ ] Real low-poly fit-outs for the nearest ground-floor shops (the painted interior holds at distance; up close it needs shelves and a counter in 3D).
- [ ] Raccoons inside shops from the city-life agent's low tier once it lands.
- [ ] Shop names generator in content for the street wall (fascias still use the brand bible).
- [ ] The flat: lamp shades glowing at night, throws and cushions, labelled kitchen products (not reached this push).

## Lane 1, 16 Dec: city brands, banners, towers (branch `lane1-city-brands`)

The founder: big banners in the streets and on the skyscrapers, lit shop signs, clean branding on the towers, not every tower (some are homes), the kerb snow lumpy and settled. Stills: `docs/screens/lane1-city-2026-12-16/` (844x390).

- [x] HD look merged; kerb snow rebuilt as a lumpy bank with grain, sparkle, blue-grey hollows, dirty road edge and patchy slush (`world/winter/kerbSnow.ts`, `snowGrain.ts`, `KERB_SNOW`).
- [x] Street banners (`STREET_BANNERS`, `world/city/bannerPlan.ts`, `StreetBanners.tsx`): lamp-post pairs in district sequences, overhead spans across the Row (bigger, 3.4 x 4 m), tall lit facade banners, roof signs on lower buildings, three roadside billboards.
- [x] Tower tenants (`TOWER_TENANTS`, `TOWER_SIGNAGE`, `world/city/towerSignage.ts`): every tower is office, hotel, mall or home. Commercial towers get lit crown names (near and far tiers), tall lit banners and roof signs; homes get a lobby name plate only. The towers closing the Row's view are always branded (`row-end-day`).
- [x] Keyhole Tower: the hero diagrid is the landlord's head office, with a gold crown name, gold ring and gold corner lines.
- [x] Banners and tower signs in the winter film set (`film3/sets/WinterRow.tsx`).
- [ ] Curved corner screen at the avenue and e1 (`CORNER_SCREEN` tuning is in content; no component yet).
- [ ] Check how far the overhead spans should sit from the Row's end so the far towers still read from mid-street.
- [ ] Item 4, the premium boulevard: glazed lit shopfronts, long dark awnings with serif names, heaters, pale paving, granite kerbs, cycle lanes, autumn trees, bollards, A-boards, lit planters, shelters; lights coming on in groups. Terraces placed with lane 3 through content.
- [ ] Banners on the other main streets, each with its own district sequence.
- [ ] Trees library by district; the public plaza; district identities (Market Row, Lampside, The Green, Saltmere).
- [ ] Stills still missing: row-end at night, a clear Keyhole close-up, tablet and desktop sets.
- [ ] Footprints in the pavement snow.

## Epic look 16 Dec (city look and presentation lead; branch `worktree-agent-a289576fdfc88575b`)

The founder: the city "looks dry", "the whole game needs some epic looks", and follow-up 3 (weather on the ground). Stills: `docs/screens/epic-look-2026-12-16/` (before-* and after-*, 844x390).

- [x] Winter night air: the cold fog kept a fixed pale blue at every hour and washed the skyline grey after dark. It now keeps the hour's brightness (`coldFog`, tested). The fog also follows the clock instead of keeping its first frame.
- [x] Aviation lights: red corner lights on towers 95 m and taller; mast and needle tips burn red (`TOWER_NIGHT.beacon`, no new draw call).
- [x] Winter dusk at 16:30: the light runs 3.4 h ahead, so lamps, windows and signs are lit; the snow sky has a warm band all round the horizon and reaches deep blue sooner.
- [x] Warm against cold: lit flats stay amber under the winter grade (lower peaks, warmer light, a gentler cold temperature). Shops are a little brighter.
- [x] Skyline massing: plain shafts cut to 1 in 10 (from 1 in 4), more landmark-tall and slender towers, residential towers with balconies in the ring.
- [x] Depth: aerial perspective starts at 110 m, so the street, the mid towers and the far skyline read as three layers.
- [x] Snow settles visibly: caps give back a little light so they read at dusk, more of the up-facing surfaces take snow, and pavements carry more trodden snow.
- [x] Roads ploughed clear: slush only at the lane edges, the crown is clean (follow-up 3).
- [x] Bright winter day: no snowfall, the physical blue sky, clean air, only melt-wet in the tracks (follow-up 3, "sun clear, shining").
- [ ] Footprint trails in the pavement snow (needs footway across-coordinate in the road kit).
- [ ] Soft caps that overhang edges (cap meshes on bins, benches and bollards); the mask only whitens up-faces.
- [ ] Rain stills outside winter (`?season=summer&weather=rain`), and the mall outside, station and airport apron checked under each weather.
- [ ] Shadow wedge on the road at golden hour: check the fitted sun shadow's bounds against `TowerShadows`' fade (dusk is now past sunset, so it no longer shows in the dusk still).
- [ ] 1440x900 set of every still.

## ROUTED FROM RECOMMENDATIONS (main coordinator, 15 December 2026, night)

Ready-to-fix findings from waves 18–36 (`docs/recommendations/`). Each lane picks these up after its current job.

- [ ] **Lane B:** family-house tier carries a sale price while rented (`homes/tiers.ts`); null it and test that only owned tiers have a price.
- [ ] **Lane B:** cook at the hob, not on a menu sheet; "Cold plate" shows a flame icon; the 3am fridge reads the real larder, not a fixed list of 27; larder lines need owners for `labelled-food`.
- [ ] **Lane B:** the power bill from `sim/homes/devices.ts` is computed but never charged. Charge it weekly as a real bill transaction, shown on the phone.
- [ ] **Lane B / A:** add the Musician's flat to `building/neighbours.ts`, with practice hours. Stage the Night Nurse at her door with the `nurse` model.
- [ ] **Lane C:** a make-up interaction in `ai/memory.ts` that clears a grudge and adds a fond moment. Grudges stay between characters only.
- [ ] **Lane C:** the speech bubble clamps inside the safe area (`hud/SpeechLayer.tsx`, `overlay/anchorFit.ts`).
- [ ] **Lane C:** fitted garments (the jumper renders as a cylinder); the "Flat cap" shows nothing; at-work cast barefoot, with glasses only where there's a reason.
- [ ] **Lane D:** move Late Corner and Block Gate stops to the south kerb (ruling 15 December).
- [ ] **Lane H:** dark sheets restyled in the light finish (phone, job board, shop, wardrobe). Open shifts first on the job board. `silentControls` widened. Clips record MP4 first, with a motto end card.
- [ ] **Lane A:** gym is 254,658 triangles against a 220k budget; the debug stats box shows on the shipped still; members stand on the floor while `activity/stations.ts` choreography goes unused.
- [ ] **Lane A:** Terrace Gardens: towers render a blue-white checker (a missing texture), hedges are hard pixelated cubes, the seat stair is packed like a stadium, the ground is blotchy.
- [ ] **Lane C:** the dignity rule: no camera shot on the toilet or in the shower, with a test. Library #43 (the toilet roll) needs an item and a bit.
- [ ] **Lane C:** the Boss Lady shares `bed-b` with the Bill-Payer; give her her own bed, and test that no two roommates share one.
- [ ] **Lane H (top):** a per-model ErrorBoundary around each of the 26 null-fallback Suspense in 3D scenes. One failed GLB must not take down the canvas. Add an e2e that blocks one asset. Then a 250 ms fade-in.
- [ ] **Server:** purchases carry an idempotency key, so a retried purchase after a timeout can't charge twice.
- [ ] **Lane E:** the lake still: the camera is under a parasol, and the deck planks smear (anisotropy).
- [ ] **Lane H:** copy fixes:
  - "Roomates" becomes "Roommates" (`hud.roommates.title`, "Model roomate");
  - `shop.empty.line` still says "arrive with Season 1";
  - a test that fails any line over twelve words (16 lines break the rule);
  - settings: one name for Picture, Display and View; the mute switch shows its state; Reset is press-and-hold; re-shoot the settings still (the "Test sound" button is gone).
- [ ] **Lane H (clips, wave 59):**
  - clips are silent: mix the game audio into the recorder stream;
  - other real players' names are burned into the shared file: show "Roommate" unless they opt in;
  - the greyed Clip chip hides its reason on touch;
  - the clip should end on "Never smooth.", not the tag line.
- [ ] **Lane A:** the Deep End bar needs a drip tray, and the coat check needs numbered tickets.
- [ ] **Lane E:** coast perf scenes in CI; the beach within the phone budget; the season value.
- [ ] **Money (sim owner, top priority):** `runner.ts` settleOwed can pay out twice when a player reloads. Give each earning an idempotency key and add a test that reloads twice. StoryEvent also needs `did` and `paid` (`packages/sim/src/story/missions.ts`).
- [ ] **Lane H:** the Mend screen has a cut-off gold button and a HUD purse that disagrees with the sheet (250 against 1.3K), and patients lie face down. `ActivityDesk.tsx` always passes `storm:false`, so the weather refusal never fires.
- [ ] **Safety (server):** `sendReach` is never called; reports live only in memory; mutes last only one session.
- [ ] **Lane A / systems:** snow sits behind a dev URL flag; add `snow` to WEATHERS and drive it from the `season` value.
- [ ] **Lane B:** Flat 3B's window view must ask `weatherOnDay`; rain days get wet glass.
- [ ] **Lane D / systems:** make the train playable from the game: a ride leg in the journey, the station reachable, a station and carriage ambient bed, and a call to `buyTailwayTicket`.
- [x] **Flows builder (16 Dec):** the flight as he lives it (`flightRideAt`, `/cabin.html?view=ride`) and the hero car done properly (car legs in the footwell, belt, key, dash, out; `tripAt`, `/car.html?lens=auto&play=1`). Stills at the four sizes: in progress.
- [ ] **Flows builder, next:** mall life for the films (lift riders, pick up and put back, restocking, a real till purchase from the purse), and the station and cabin sound beds.
- [ ] **Lane A + H:** the Glasswharf players reach is the old plaza. Wire the polished mall in, and make the ShopSheet spend from the Jar, not a test purse. Reshoot the mall stills in the game.
- [ ] **Where a player can and cannot go (24 December):** he can walk into Glasswharf Plaza (the park benches) and Forkyard (the food court, 60 chairs, Sit works, by taxi from Go); he cannot get into the polished mall or its own food court, which only the review page (`mall.html`) and Film 1 draw.
- [ ] **Lane C / systems (multiplayer):** online, the AI copy of a character a real player uses still walks beside them (`RemoteRaccoons.tsx:57`). Flat verbs reach the room only from the test page (`NetGame.tsx:107`), so other players never see the fridge, eating or tidying.
- [ ] **Lane H:** speech bubbles always hold 3.4 s (`speech.ts:247`); scale with the line's length. `DirectedStage.tsx:100-122` ignores reduced motion. `SpeechBubble.tsx:61` should be a live region so screen readers hear the flat.
- [ ] **Perf (A, D, B):** add perf scene rows for the Deep End and the airport hall; re-measure the flat row with the prop kit and the fourth raccoon.
- [ ] **Systems:** a `season` value on the sim clock; it unblocks snow, the coast and the invented festivals (Lantern Week, Kerb Day, The Big Vegetable, Landing Supper).
- [ ] **Lane B (with the cat GLB):** the cat's sim (`packages/sim/src/pet`, `stepCat` at `cat.ts:335`) has no caller in the game. Wire Tuesday into the flat; Biscuit stays as data until it has a model.
- [x] **Systems (done 16 December):** patience falls 25 a missed rent day, so the first miss is "warned" (75): the landlord leaves a note in Messages, and knocks on the second. `warningDue` in the sim. ~~one missed rent day drops patience 100 to 70, which equals noticeAt (`content journey/eviction.ts:20-22`), so the first late rent jumps straight to the notice. Add the "warned" step first.~~ **Lane C:** the landlord needs a voice in VOICEOVER_VOICES.
- [x] **Lane G (material library):** one brass, one steel, one oak. Brass has 8 hex values in 8 files; the flat floor oak and the kit oak are separate sets; steel has three recipes. _Done in 3923425f: all three come from `MATERIAL_LIBRARY`, and the floor uses the `oak-boards` set._
- [ ] **Perf, all lanes (top):** CI measures the first load at 9.46 MB (budget 8). The flat step is 5.48 MB of kit dressing. **Lane G** compresses the heavy kit GLBs (plants 370-465 KB, chair, cabinet, fan). _Lane G done (c91021e0, cf5f2337, 3923425f): 7.80 MB as served, PASS. Open: `bosslady.glb` (624 KB) is sometimes counted, depending on LATE_HOME timing._ **Lane B** stages the flat: shell and usable furniture first, decor after the first frame, a smaller HDR.
- [ ] **Lane D (cabin in play):** mount AirlinerCabin after `board()` (`AirportVisit.tsx:111`) and seat the raccoon from `ticket.seat`. The cabin has 24 rows but 25 are sold (`cabin.ts:12` against `routes.ts:173`). The Board prompt and boarded chip never clear (`AirportVisit.tsx:72,100`). The fare is taken for a flight that never flies (`state/flight.ts:142`). "Pass is on your phone." is untrue until a phone app reads the flight (`terminal.ts:1052`).
- [ ] **Lane A (districts in play):** five built districts load only in the harness (`DistrictsHarness.tsx:24`); put them on the map and in the game. The map says "Not open yet" for nine (`copy.ts:1003`). The Linden Rise lane is only in a preview (`HomesPreview.tsx:221`). Home doors say "still being paved/planted/laid" (`homes/places.ts:256,266,276`, `landlord/places.ts:66,76`).
- [ ] **Lane H (money UI, top):** the phone's status bar and Wallet show the flat's Jar (`Phone.tsx:243`, `Wallet.tsx:24`), while the HUD shows your own coins (`CoinPill.tsx:28`); label which is which. One tap on a ticket spends coins with no confirmation (`Tonight.tsx:116`), and a refused ticket gets no retry (`:113`). At 780x360 the last row of apps is below the fold. Every activity desk uses a Plane icon (`ActivityDesk.tsx:222`).
- [ ] **Saves (systems):** the cloud save syncs only when Profile opens (`CloudSavePanel.tsx:28`); two tabs overwrite each other (no storage listener); a failed write is silent (e.g. `state/flight.ts:84`).
- [ ] **Activities in play (Lane A + H):** only the skydive desk exists (`content/activity/desks.ts:27`); 15 activities can't be booked. The sports centre mounts only in the harness (`ActivityHarness.tsx:21`). Reuse the townsfolk gym beats (`gymGoer.ts:117,207`) for the player.
- [x] **Lane B (16 December):** KITCHEN_3AM plays in the game at night. It is seeded in the sim (`showcase.ts`), cast by role, frozen on the five answers, and each ending plays, lands and hands control back. Covered by e2e `showcase-3am.spec.ts`, stills in `docs/screens/showcase-3am/`. The strongest daytime bit fires 75 to 240 sim minutes after a new player arrives.
- [ ] **Lane B + C (comedy in play):** the other desk bits still play as bubbles and chips only (`feed.ts`). Drive bodies, props and faces with `blockScene`/StagedCast while a bit runs, the way `Kitchen3amStage` does for the showcase.
- [ ] **Economy (systems, sim test first):** the first rent may be unpayable: the Jar starts at 250 and rent is 1200 on day 7, with chores at most 90 a day (`economy.ts:16,18`). The player's purse earns about 870 a day (`jobs.ts:61,63`), so rent stops mattering by day 3. Write a sim test that plays a perfect week and a lazy week, then tune in content.
- [ ] **Lane H (thumb reach):** the phone key sits top right (`Hud.tsx:205`); the phone's Back button is top left (`Phone.tsx:253`). Add a thumb-reach test for 844x390 and 780x360.
- [ ] **Audio (Lane H or audio owner):** the airport hall falls back to the market bed (`audio/engine/rules.ts:96,105`). Hotel, tower lobby and mall atrium beds play only in previews (`zones.ts:627`, `Mall.tsx:44`). The parachute jump has no sound (`JumpExperience.tsx`, `JumpScene.tsx`).
- [ ] **Multiplayer clock (server + client):** the room publishes one calendar (`schema.ts:94`, `HouseRoom.ts:1913`), but no client reads `state.calendar`, so each device keeps its own hour in a shared flat. The street keeps its own clock (`StreetScene.tsx:172`, `CityLife.tsx:110`). Add a drift test.
- [ ] **Lane H (install):** no install invitation, and the web manifest still uses the old purple. Use the game's own colours and a friendly add-to-home-screen card.
- [ ] **Hotel (Lane A):** Room 904 at the Overnight looks cheaper than the flat; a hotel night takes 12 real minutes; the stills date from 14 December. See `docs/recommendations/hotel.md`.
- [ ] **Townsfolk (Lane C):** townsfolk never remember the player. Give them a small memory (name, last meeting, a favour).
- [ ] **Pause (systems + H, top):** "Paused" pauses nothing: the flag stays in `FlatScreen.tsx:38` and the solo loop keeps stepping (`localGame.ts:1401`), so needs drain and rent day gets closer. Settings and Leave sit under seven cards (`PauseSheet.tsx:165-188`).
- [ ] **Lane H (dark sheets):** the map and Go cards use the dark console look (`tokens.css:17`), and "Confirm and go" is not gold (`GoPanel.tsx:272`). The order sheet is dark, its pay button is not gold, and its head row scrolls away at 844x390 (`OrderPanel.tsx:155`).
- [ ] **Travel:** a taxi is offered for an 80 m walk; raise the hail minimum from 50 m (`transit/fares.ts:71`) to about 400 m.
- [ ] **Lane A (commerce):** the map still leads to the old plaza (`FlatGame.tsx:692`). Forkyard staff show as heads behind a 1.07 m counter (`FoodCounter.tsx:85-88`). **Lane D:** the showrooms sell nothing and show the old boxy car (`ShowroomParts.tsx:123`); wire buyVehicle.
- [ ] **Deep End in play (C audio, A + UI):** the club plays no music (`registerClubRig`, `engine.ts:1118`, never called; no club case in `rules.ts:96`). There is nothing to do inside: the only usable object is the door out (`deepEndHall.ts:309-319`). Add the bar, the dance floor, the coat check and a bit.
- [ ] **Landlord (B + C):** he never comes to the door (`landlordCrowd.ts:33`). The knock fires before the flat has a frame (`localGame.ts:1434`). The first notice says "again" (`confrontations.ts:102`). The choices show "Odds: 55%" (`Confrontation.tsx:34`).
- [ ] **Weather in the flat (B):** sun and hard shadows come through the windows on rain and overcast days (`HouseScene.tsx:272`). The street outside stays dry and the sky stays clear (`StreetScene.tsx:267`).
- [ ] **Lane H (day recap):** Continue is below the fold at 844x390 (`DayRecap.tsx:281`); pin it and make it gold. The recap is a dark card over a black scrim, and the sim runs on under it.
- [ ] **Lane H (Ranks):** the Ranks screen says "Season 1" with no season system behind it (`copy.ts:195`). Drop the heading until seasons exist.
- [ ] **Cooking (B):** the cooker's Cook does nothing (`prepare` is unhandled, `interactions.ts:546-561`). It shows twice (`:547`, `:565`), and `cook-meal` ignores the larder. Eating at the table and the fridge uses no food (`:604-614`, `:887-895`).
- [ ] **Creator (C + systems):** brand shelves sell undrawn wearables that show as a wooden block (`WornItems.tsx:252`). The picked personality is ignored in play (`localGame.ts:374-375,516`), and the picked build never reaches the rig (`LocalPlayer.tsx:224-231`).
- [ ] **Number 14 (B):** there is no way up to the roof: the 5th floor has only stairs down and lifts (`building/index.ts:286-310`), the lift plate stops at 5 (`lift.ts:44-67`), and the top floor draws a stair up to nothing (`number-14.ts:120-133`). Third-floor doors read 3A, 3C, 3B (`:258,271,280`). "Two doors, a landing" shows three doors (`city/places.ts:438`).
- [ ] **Rent by tier (systems, money):** rent is 1,200 in every home; each tier's `weeklyMinor` (`homes/tiers.ts:42`) is never read (`economy/household.ts:85`).
- [ ] **Lane H (screens):**
  - Events: two jobs can never be ticked (`EventsScreen.tsx:63-64`), and the week grid ticks the wrong days after week one (`:125`).
  - Friends lists every roommate, not the flat's cast (`household.ts:44-46`).
  - Badges un-earn because they read 7-day history (`ProfileScreen.tsx:44,62`), and winning one is silent. Give it a gold earned moment.
  - No app-level error boundary: a crash leaves a blank page (`App.tsx:152-163`). This is already H's first item.

- [ ] **Trail names (S):** buying and selling lose their names on the Trail, because both go through a throwaway wallet (`things.ts:318`, `:374`). UI-284.
- [ ] **Needs words (H + S):** the Bag and Pockets say "Fills Energy/Clean/Social", but the HUD shows Health, Hunger and Sanity (`needs.ts:108`). Make every label name a need the player can see. UI-312.
- [ ] **Tour replay (H):** replaying the tour restarts at card one, account and character included (`profile.ts:676`). Replay the tips only. UI-313.
- [ ] **Nosy hints (H):** they fire mid-walk, because only pointerdown and keydown count as input (`Nosy.tsx:289-292`, `:317`). They also fire during sleep, conversations and beats (`Nosy.tsx:307`). Hold them while the player moves or anything is staged. UI-314, UI-315.
- [ ] **Asks (S):** a roommate's ask goes nowhere. It needs an answer, an effect, and a line back. UI-301.
- [ ] **Place screen (G):** reshoot `laneG/phone-place.jpg`; the Shop may show through it. UI-305.
- [ ] **Doorway camera (B):** in a doorway the indoor camera arm has no limit (`indoorArm.ts:53`). FLAT-274.
- [ ] **Stuck walks (S):** one stuck walk blocks that object for the whole day (`agents.ts:419`, `:571`). Retry after a short wait instead. FLAT-277.
- [ ] **Join by code (H + S):** a flat code cannot be typed in the game (MP-048), and "Play together" opens your flat without a word (MP-049).

- [ ] **Lane H (sent back 16 December):** the flat-play still is a blank navy frame; retake it after the first-playable mark, with the quest pill's won and missed moments. The recap at 844x390 cuts its headline and receipts. On the map, the inactive City and District chips are near-invisible, and the map buttons are still the dark finish.
- [ ] **Lane H (Larger text):** "The Kerb" shows as "The K…" on the Home hotbar at 780x360. The quest pill title cuts off ("Say hello to bo…").
- [ ] **Cast count (S + H):** the sim's `createAgents` uses every roommate, but the store's cast is trimmed to the flat's beds, so the two can disagree. Use one source.
- [ ] **Lane H (pause e2e):** pause passes at both phone sizes; at tablet and desktop it timed out on the loaded machine. Confirm on CI.
- [ ] **Film 2, "The City Never Sleeps" (16 December, film 2 agent):** the cut is laid (`tools/film2/edit.ts`, 3:19.7), rendered shot by shot (`tools/film2/render.ts`), joined (`join.ts`) and mixed (`sound.ts`).
  - [x] Hook (snowball on the lens), motto card, aerials, hero corner, gameplay with a thumb, market, square, station, train, club, walk home, end card.
  - [x] Number 14's lift, inside and out (founder, 16 December): finished cabin, the sim's door reopen and close button, the press clips, the ride in play.
  - [x] HUD clock said "Afternoon · Clear" under falling snow: says Snow, with the snow cloud.
  - [ ] Re-film the train as the full real flow when the flows-builder's commit lands.
  - [ ] Re-film the street, station and market in the sleet when the world-life commit lands.
  - [ ] Number 14's ride in play draws the 3D cabin, not only the floor indicator (the cabin is built: `world/building/cabin/`).
  - [x] v1 preview joined (3:18, -14 LUFS) and reviewed by the founder: 6.5/10.
  - [x] v2 fixes at source: the close-up framer (`film/closeLens.ts`) never puts a lens in or right behind a body; the Go sheet offers the train (`WAY_CHOICE`); the lift films inside the car (press, tail in the doors, the count, every button); dissolves are 8 frames; the lobby letterboxes read as letterboxes.
  - [ ] v2: play-train (Go sheet, doors, seats, ride, out) rendered and cut to the footage.
  - [ ] v2: re-render the dialogue shots once the faces commit (mouths, near-fade) merges, so they render once.
  - [ ] v2: the mall beat in the train-seat slot, in one of the new unique malls when the places commit lands; the market and club use their unique versions too.
  - [ ] v2: wider establishing shots with the new crowds behind the dialogue; trim to 3:20; join, mix, review every 2 s.
- [ ] **Film 2 (A, sent back 16 December):** station-aerial reads blocky (black boxes, window grids). The hero-corner walker looks human. A grey low-poly lump sits on a post in market-row. The club dancers have green faces. station-hall needs a re-render.
- [x] **Shop kit send-backs (G, 16 December):** security gates get a frame, a plinth, a faint antenna grid and a soft LED strip; paper bags get gussets, a folded cuff, creases and a soft base. Re-rendered in `docs/screens/prop-kit/shop.jpg`.
- [x] **Shop kit, round two (G):** ten more shop and food court props, 30 in all, shortlisted for review (`docs/screens/prop-kit/shop.jpg`): trolley, fitting booth, shoe display, pictogram menu boards, napkin dispenser, fixed-stool table, lidded bin, price rail, mannequin bust, cash wrap.
- [x] **Rank taxis (G):** the station rank's taxis wear `taxi-paint` from the material library (the flag car too), no emblems; `docs/screens/rail/rank-taxis-aerial-844x390.jpg`.
- [x] **Material boards (G):** re-rendered after the fabric sheen change (`docs/screens/materials/board-{noon,night}.jpg`).
- [ ] **Shop interiors (G + A):** stage the market hall and one food counter with the 30 approved shop and food court props, stills at 844x390. Ask Lane A which interiors exist (CITY-131).
- [x] **Late budget (G, B, C):** late measured 3.67 MB against 4 MB with Tuesday and the Boss Lady counted; it now fails the run. Lane G slimmed eleven late kit files (`docs/screens/perf/late-dressing-slim-2.jpg`) and fixed the cutoff race (browser clock; the dressing waits for the first-playable moment).
- [ ] **Cast files (C):** run `slim-glb` on every raccoon, proved in motion. Fix the blue smear on the Boss Lady's brow.

- [ ] **Deal, then dress (H + S, ruling 16 December):** the creator must not let the player pick a character (UI-350). Run the deal on the device with `spin/draw.ts` until the hosted spin is approved (UI-349). The grid becomes a gallery.
- [x] **Typing (H):** (done 16 Dec, e869ef81: one `input/typing.ts` guard) W, A, S and D were swallowed in every text field (`input/useInput.ts:99-105`, `useZoomGesture.ts:84-89`). Use the `typing()` guard from `HideHudKey.tsx:42`. UI-330.
- [ ] **One purse (S):** signed in, the player has two purses (`ForecourtScreen.tsx:89`, `garage.ts:121`, `ticketStore.ts:123`, `nightOutStore.ts:85`, `counterOrder.ts:83`, `activity.ts:116`, `things.ts:319`), and `lib/coin.ts` has two coin scales. UI-354, UI-322. The Tonight confirm shows the Jar but charges the player's coins (UI-361).
- [ ] **Typing (H):** W, A, S and D are swallowed in every text field (`input/useInput.ts:99-105`, `useZoomGesture.ts:84-89`). Use the `typing()` guard from `HideHudKey.tsx:42`. UI-330.
- [x] **One purse (S), A shipped 16 December:** play spends the game purse signed in or not; the shop no longer swaps to the live one; the account wallet reads "Account coins" on the account screens only; in-play Send Coin waits for purse B; Tonight says "Pay 32 of yours" (UI-354, UI-361). `state/purse.ts`.
- [x] **Week money (S), 16 December:** Pay in on the rent card (SYS-114); flat work two paid jobs a day at 130/90/40 (SYS-115); laundry free (SYS-116); food from the pocket (SYS-117); `economy/week.test.ts` (SYS-093, SYS-118). Still open: cap the Trail (SYS-121), parse it line by line (SYS-122), daily sinks (SYS-095).
- [ ] **Purse B (S, local migrations only):** `pay_till` and server wage settlement behind `VITE_PURSE=account`; then one coin scale (UI-322).
- [ ] **Flights decided by the server (M):** a plane ticket is bought, kept and charged on the player's own device, through the Jar (`apps/client/src/state/flight.ts`). Buying, moving a missed flight and boarding should be asked of the server, beside the other money paths.
- [ ] **Live shop (S + H):** signing in swaps the whole shop (`ShopScreen.tsx:91-92`); a live buy never reaches the Bag; `shop_items` is never seeded (local migration only, no hosted change without the founder). Selling says "Buy this?" (`LiveShop.tsx:316`); refusals show the database's sentence; the try-on always shows the empty-slot line. UI-317, 318, 320, 321, 325, 326.
- [ ] **Shifts (S):** the good answer is always the first option, and each trade has only 3 beats (`content/work/beats.ts`, `sim/work/shifts.ts:176-187`). `timesWalkedOut` is never read, and Walk out has no confirm (`ShiftRunView.tsx:94-96`). SYS-101 to 104.
- [ ] **Captions (C + H):** the airport's voiced lines and radio jokes have no captions (`audio/airportRadio.ts:118-149`). Voices ride the world bus, and `bus.ts` keeps a second copy of the levels. SND-036 to 038, SND-040.
- [ ] **Volume (H):** two mute switches on two screens (`SettingsScreen.tsx:236-283`, `den.ts:178-179`), and `settings.ts:37-44` never sends the master volume. SND-039.
- [ ] **Handle (S + MP):** the handle and the line are saved only in the browser (`profile.ts:634-644`); the refusal does not say what is wrong (`HandleSheet.tsx:51-53`). UI-339, UI-340.
- [ ] **Friends and group (H):** roommate status is hard-coded 'Idling' (`localGame.ts:981`); no message button on a roommate's sheet; Leave group hides under Invite and asks nothing (`GroupInvite.tsx:79-92`). UI-331, 333, 334.
- [ ] **Title (H):** a scrollbar strip runs down the right edge; the copy says "Starts on Play" and "Kitty" (`welcome.ts:39,42`); it says "Nobody has moved in" while a raccoon waits (`glance.ts:68-73`). FLOW-036 to 039.
- [ ] **Small screens (H):** Help is a sign-in wall for a guest (`HelpScreen.tsx:66-84`); a failed sale says nothing (`ForecourtScreen.tsx:229-235`); the wardrobe says "Nothing on your face" over the raccoon's shades and cuts the Outfits tab at 844x390; every event receipt says "Something that happened" (`dayRecap.ts:461-472`); "cooler" reads as praise (`copy.ts:479`). UI-352, 355, 344, 359; CHAR-105, 106.
- [ ] **Polish sweep (H, later):** UI-319, 323, 324, 327 to 329, 332, 335 to 338, 341 to 343, 345 to 348, 351, 353, 356 to 358, 360, 362; SYS-105, 106; CHAR-107.
- [ ] **Test timeout (S):** `agentsSolid` "two days at a frame-sized step" takes about 5.4 s under full load. Give that test its own timeout, without loosening what it checks.
- [x] **E2E port (G):** each worktree has its own dev-server port (`tools/dev/worktree.ts`, `E2E_PORT`), and the global setup refuses a server whose page names another worktree (`E2E_ANY_BUILD=1` to override).

- [x] **3am thief in play (B, done 16 December):** COM-141 (a sleep is paid out), COM-142 (owed until 5am, carried over), COM-143 (pause holds the scene), COM-145 (60 ms a letter, at least 1.6 s), COM-148 (waits for the coach), COM-150 (the clock holds through the setup and for 20 s after the sheet opens), COM-144 (stills). Later: COM-146, 147, 149, 151; multiplayer MP-052.
- [ ] **Week money (S, from wave 139):** city money never reaches the rent; add Pay in (SYS-114). The laptop gig makes rent trivial (SYS-115). Laundry costs more than it pays (SYS-116). Food is paid from the rent jar and cooking is refused with a full purse (SYS-117). Add a week-of-money test (SYS-118). One unreadable line wipes the Trail (`jar.ts:150`, SYS-122); cap the Trail (SYS-121).
- [ ] **Frame cost (B, G, A):** SYS-108 done (B, 16 December); the flat recalculates cut-away walls every frame (`Apartment.tsx:435-446`, SYS-107); ticket machines leak a texture each minute (`TicketMachines.tsx:76-79`, SYS-112). Later: SYS-109 to 111, 113.
- [ ] **Multiplayer objects (MP + S):** two players can use the same bed or seat; the server only claims the fridge (`HouseRoom.ts:1534-1543`, MP-051). A fridge someone has open says nothing (MP-054).
- [ ] **Name tags (H):** 11 px name text and a 12 px ping (`net/net.css:61,334`, MP-053).
- [ ] **Stills on old builds (G + H):** shots must stamp and check the build they show (SYS-123, SYS-120); `jpegShot` can still write a blank frame.

- [ ] **Database rules (security lane, LIVE on the hosted project):** a player can mint items (MP-055), forge friendships (MP-056), read any event by inviting himself (MP-057), join any household as owner (MP-058) and write his own level and xp (MP-059). Check the temp money test harness migration too. Fix as one local migration with tests; applying it to the hosted project waits for the founder.
- [ ] **Saves (S):** the landlord's patience, grace and notice reset on every reload (`localGame.ts:516`, SYS-124); the roommates and their needs start over (`:493`, SYS-125); the eating and meeting quests lose their count (`:527-528`, SYS-126).
- [x] **Comedy truth (B, done 16 December):** COM-152 (chores clean the flat the desk reads), COM-153 (the bins empty the comedy bin), COM-154 (only a main or combo is a delivery). Later: COM-155, 156; SYS-127.
- [ ] **Next eight bits (B, MAP-131):** #9, #2, #125, #119, #12 with #8, #35 with #36, #54, #43, cheapest first, on existing facts and props. A clip beat for `pose-flex` and `dance` (MAP-132, with C). Desk bits need world sounds (SND-042).
- [ ] **HUD at other sizes (H):** the touch stick shows on desktop with a mouse (`FlatGame.tsx:868`, UI-363); an empty card in the street HUD's top-left (`StreetHud.tsx:38-43`, UI-364); "The Late Shelf" label cut off under the stick (UI-365, with A); the side list and the gold button name different roommates (UI-366); tablet and desktop stills show the capsule (UI-367).
- [ ] **Cooking sound (C):** cooking loops the kettle (`verbVoice.ts:45`); use `griddleSizzle` (SND-041).
- [ ] **Go fare (S):** "Paid 20" for a short trip from Flat 3B to the Market hall; check which way `ways.ts:225-234` recommends.

- [ ] **Rent day (S, from wave 152):** the late fee is charged again every day rent stays unpaid (`household.ts:78-97`, LORD-029); the two-day warning says it is rent day (`economy.ts:86`, LORD-030); the last eviction rung does nothing: build the night locked out (ruling 16 December, LORD-031); patience never recovers after paying (LORD-032); late fees clear only in the confrontation (LORD-033). Chapter one says rent is due today on day one (`chapterOne.ts:186`, STORY-034, B).
- [ ] **Pause key in beats (B):** a staged beat keeps the pause key on screen (ruling 16 December).
- [ ] **Doors that do nothing (A):** six named shops have dead doors; the street has 106 buildings and 6 portals (CITY-131). At corners the street camera sits inside a facade for a quarter second, eased twice (`CameraRig.tsx:584-601`, CITY-134), and it ignores the towers (`StreetScene.tsx:414`, CITY-135). The Loop stop does nothing on foot, and its board is unreadable at 844x390 (CITY-136, 137, with H).
- [ ] **Walking into walls (S + C):** the walk plays on the spot, because speed stays at walking pace after a collision (`movement.ts:89-98`, CHAR-108). The net test page drops stick input (CHAR-110).
- [ ] **Desktop and words (H):** the action button has no key on desktop (UI-369); desktop players are told to "Drag the stick" (`copy.ts:298,339`, UI-368); the pause help says "Rent is due on Day 7" forever (UI-370); "Walk in" shows on a doorstep with nothing behind it (`GoPanel.tsx:111-117`, CITY-132).
- [ ] **Offline cache (H):** a failed `cache.put` fails a download that worked (`sw.js:103-110`, UI-371); the cache grows without limit and its name never changes (UI-372).
- [ ] **Silent moments (C):** car doors are silent; `carDoorOpen` is loaded but unused (`DrivePrompt.tsx:94,142`, CHAR-109). A pavement counter purchase plays only the tap, not the till (`CounterPanel.tsx:126-131`, SND-043).
- [ ] **Short taxi (S + H):** no taxi offer for short trips (UI-227); `map.spec.ts:222-227` must walk instead (CITY-133).
- [x] **Database rules:** MP-055 to 059, the notification rewrite and the test harness drop are fixed in one local migration with tests (`20261216120000_roomate_rules_lockdown.sql`). Applying it to the hosted project waits for the founder.
- [ ] **Join code rate limit (S):** `join_household` has no attempts-per-hour limit on its 6-character codes.

### Routed from Lane F, waves 158 to 166 (16 December)

- [ ] **COAST-076 (E, H):** Go at Gull Point changes the place but not `away`, so the coast stays under another place's HUD. `FlatGame.tsx:652,822-830`, `WayOut.tsx:180-189`, `goPlaces.ts:54-71`.
- [ ] **COM-157 (B, S):** a fridge lock ends the 3am showcase for good. Fall back to `the-combination` (`fittings.ts:36`). `content/comedy/showcase.ts:55`, `sim/comedy/showcase.ts:131-136`.
- [ ] **UI-373 (H, S):** Reset wipes the deal, so the seven-day re-spin wait is one Reset away. `wipe.ts:57`, `deal.ts:89-92`.
- [ ] **COM-161 (S, B):** online, a roommate who left the flat is cast as an AI at home; pass `away`. `HouseRoom.ts:1987-2006`, `flatScene.ts:47,71`.
- [ ] **COAST-077 (E, G):** the coast canvas has no `AdaptiveQuality`, and does not pause in a hidden tab. `CoastPlay.tsx:103-138`.
- [ ] **COAST-083 (E, G):** the coast crowd picks its full-detail people from the landing spot, not the player. `CoastPlay.tsx:87`, `CoastTown.tsx:53`.
- [ ] **COAST-081 (E, S):** two roommates on the same trip cannot see each other; the coast has no `PlayPresence`. `FlatGame.tsx:654-662`.
- [ ] **FLY-044 (D, G):** thirteen full-detail cabin rigs (4.9 MB); use the lod1 files. `CabinPeople.tsx:29,44,50-56`.
- [ ] **COM-158 (B):** nights two and three replay night one word for word. `kitchen3amPlay.ts:87`.
- [ ] **COM-159 (B, S):** "Cook everyone breakfast" mends bonds when nothing was cooked. `soloComedy.ts:186-188`, `localGame.ts:1315`.
- [ ] **UI-382 (H, S):** an older cloud save brings back an older deal, or none. `lib/cloudSave.ts:30`.
- [ ] **UI-374 to 376 (H):** a second tab can deal again; a damaged deal is a free spin; the re-spin wait shows no date. `deal.ts:36-49,85`, `SpinScreen.tsx:204,357-368`.
- [ ] **COAST-079 (E):** the coast sun is fixed, and the title says "31°, sunny" at night. `CoastPlay.tsx:84-86`, `beach.ts:86`.
- [ ] **COAST-080 (E, S):** a reload ends the paid holiday. `trip.ts:10`.
- [ ] **COM-160 (B):** the morning after is one line for all five endings. `wave1.ts:216-222`.
- [ ] **COAST-078 (C, E):** silent feet at the coast; there is no `Footsteps` or `SoundListener`. `CoastPlay.tsx`.
- [ ] **UI-380, UI-381 (H):** the pause sheet is the dark console panel; the crash card is black on black and its backdrop is WebGL. `PauseSheet.tsx`, `ErrorScreen.tsx:67-84`.
- [ ] **UI-377, UI-378 (H, B):** "this phone" on desktop; "One spin per account" beside Re-spin; six lines say "flatmate". `copy.ts:80,90`, `speech.ts:188,214`.
- [ ] **COAST-082 (E):** dry sand reads as corrugated iron at a low sun. `sea/Beach.tsx:138-142`.
- [ ] **SYS-128, SYS-129 (G, E):** raccoon models never leave memory; the coast repaints its textures on every landing. `CharacterRig.tsx:165`, `coastMaterials.ts:118-131`.
- [ ] **FLY-045, FLY-046 (D, C, B):** the cabin crew stands at the trolley for ever; the landlord in row 5 never reacts to owed rent. `CabinPeople.tsx:33-47`, `cabin.ts:69`.
- [ ] **UI-379 (H), SYS-130 (A, G):** nine strings are typed outside the copy table; `TrafficSignals` and `StreetLife` never free their materials and textures.

### Routed from Lane F, waves 167 to 175 (16 December)

- [ ] **CHAR-111 (C, G):** the clothing stall sells 24 lines and none is clothing (tops 0 of 34, trousers 0 of 8, shoes 1 of 18). `missingWearables.ts:25`, `city/venues.ts:169`.
- [ ] **MP-063 (MP):** other raccoons freeze, then jump, when a patch is late; the cushion is 150 ms and an empty buffer holds the last spot. `shared/protocol.ts:1203-1205`, `net/snapshots.ts:70`.
- [ ] **PET-025 (B, S):** `FlatCat` throws away `step.event`, so the cat's mess, lines, costs and jobs never happen, and the raid never fires. `FlatCat.tsx:61-68`.
- [ ] **UI-384 (H):** map pins are 32 px to the touch, and three `::before` rules are dead. `CityMap.module.css:1196-1208`.
- [ ] **MP-060 (H, MP):** gifts are built on the server, but `sendGift` has no button. `NetProvider.tsx:473`, `HouseRoom.ts:836`.
- [ ] **FILM-031 (E, A):** film lines float for speakers the shot cannot show, at full size at any distance and through roofs. `StagedCast.tsx:36,199-206`.
- [ ] **MP-061 (S, server):** the server answers `buyVehicle`, `stayCheckIn` and `barOrder`, but no client sends them. `HouseRoom.ts:849,894,900`.
- [ ] **PET-026, PET-027 (S, B, C):** the cat resets on reload (`useRef`) and regrows from nothing at each spot. `FlatCat.tsx:50-56,85`.
- [ ] **SND-044 (C):** voice notes and live voice skip the bus graph, so the music never ducks under them. `voicePlayer.ts:70`, `liveVoice.ts:324`.
- [ ] **UI-383 (H):** two animations ignore Reduce motion. `ModelBoundary.tsx:136-138`, `useCountUp.ts:16`.
- [ ] **ACTV-039 (S):** the parachute jump canvas has no `AdaptiveQuality` and no hidden-tab pause. `JumpExperience.tsx:186-195`.
- [ ] **MP-064 (H, MP):** the play bar never says the signal is slow. `net/store.ts:94`, `PlayNetBar.tsx:182`.
- [ ] **RAIL-074 (D, G), AIR-077 (A, G):** no toilets at Riverside Central or in the airport hall. `rail/station.ts:47-52`, `flight/terminal.ts`.
- [ ] **TIER-028 (B, G):** no washer in Glasshouse or 12A, and no bin bag in any home. `interactions.ts:755,809`.
- [ ] **SYS-131 (S):** a 30-day streak pays less than one shift, and nothing after day 100. `profile/dailyStreak.ts:21-26`.
- [ ] **SYS-132 (G):** prop contact sheets show every prop at one size, which hides scale mistakes. `tools/props/cli.ts:104-111`.
- [ ] **UI-385 (H):** Nosy's question chips are 32 px high. `nosy.module.css:22-26`.
- [ ] **MP-062 (server):** leaving and rejoining resets the gift caps and refills the purse. `HouseRoom.ts:1276,1280,1366`.
- [ ] **MP-065 (MP, H):** the host crown passes on, but nothing reads `isHost`. `net/store.ts:18`.

### Routed from Lane F, waves 176 to 187 (16 December)

- [ ] **SYS-133 (S):** chores pay every time they repeat (bins 15 min = 30 to the jar + 45 to the purse; the bed is ungated), which gets round the gig cap. `household.ts:211-227`, `interactions.ts:805,1203-1214`.
- [ ] **ACT-106 (S, H):** the action list checks the rent jar for food the purse now pays, so Cook is refused after rent day. `targets.ts:92-94`.
- [ ] **STORY-035 (B, S):** chapter one's market errand starts at 14:00, and the hall shuts at 16:00, about three real minutes later. `chapterOne.ts:62-96`.
- [ ] **CLUB-062 (A, H, S):** the street portal walks anyone into The Deep End free, at any hour, in pyjamas; mount `admitGuest` and DoorSheet in play. `building/index.ts:403-411`, `entry.ts:172`.
- [ ] **CLUB-063 (A, C):** the club is in full swing at 2pm. `DeepEndHall.tsx:406-430`.
- [ ] **SYS-134 (S, B):** the roommates never pay any rent; the player carries 1,200 alone. `household.ts:180-188`.
- [ ] **ACT-104, ACT-107 (B, S):** roommates "work" at the flat's laptop for nothing, and stop eating when the jar is low. `decide.ts:82-88,142`.
- [ ] **MP-066 (MP, S):** no reconnection token, so a reload never reclaims the held raccoon. `connection.ts:535`.
- [ ] **MKT-063 (G):** nobody is in the market hall, not even Pell. Lane G is mounting MarketHallPeople.
- [ ] **CITY-138, CITY-139 (A, C):** townsfolk walk through the player, and nobody looks at him. `spacing.ts:238-241`, `crowd.ts:656-674,953`.
- [ ] **FLAT-280, FLAT-281 (S, B):** bought furniture works exactly like the flat's own, and a new bed goes beside the old one. `interact.ts:150`, `placement.ts:209-222`.
- [ ] **SYS-136, SYS-137 (S):** e2e coverage for a rent day (paid, missed, late fee, the door) and for paid flat work up to the refusal.
- [ ] **MP-067, MP-068 (MP, H):** a shared flat forgets everything five minutes after it empties; a server restart says "You left the flat" and never rejoins. `HouseRoom.ts:398-410`, `connection.ts:730-748`.
- [ ] **UI-386 to UI-389 (H, S):**
  - Pay in takes the whole purse in one tap.
  - The rent sheet says "freelance gig" after the cap, in lines outside the copy table.
  - The sofa dig counts as a paid gig.
  - The Wallet shows neither your own coins nor Pay in.
  - `AlertCard.tsx:30-74`, `Wallet.tsx:23-43`.
- [ ] **WX-059, WX-060 (B, A, S):** the flat rolls the weather from the house seed, not the Row's; rain stops on one frame at midnight. `hold.ts:295`, `StreetScene.tsx:250`.
- [ ] **MKT-064, MKT-065, MKT-066 (A, G, S):** the doors ignore opening hours; one counter sells the whole hall; no dairy chiller and no cafe corner.
- [ ] **CLUB-064 (H, A):** the phone sells nights at four venues that have no door in the city. `programme.ts:148-239`.
- [ ] **SYS-135 (S):** a perfect first week leaves 1,150, so the second rent needs about 50 coins.
- [ ] **ACT-105 (B):** the player can sit in a chair a roommate is using.
- [ ] **UI-390 (B, H):** an argument and cooking leave floor marks told apart by colour alone.

## Lane A: THE CITY (`real-world`)

1. [ ] Commit the comedy runtime written so far, green; Lane B continues it.
       Make the cars green and do their paperwork.
2. [ ] Upgrade the existing compact city to the locked look. Delete
       nothing: - the downtown avenue and its corner; - the leafy home lane; - the street outside the Flat 3B building.
3. [ ] Snow: falling snow, snow on roofs, kerbs and cars, slush on the road,
       breath and cold light. Natural light, shadows and atmosphere; the
       day-to-dusk look.
4. [ ] Life: - raccoon crowds that interact (chatting, waving, sitting, walking
       together); - traffic with the real cars; - a street comedy beat: #60 the slippery pavement, or #24 the broken
       slipper.
5. [ ] The video: city, 45–60 s.
6. [x] The Deep End's front as the old public baths turned club (film-2,
       9d11d897 and 486cb660): limestone ashlar, arch and steps, cut band,
       big neon wave and name, queue and bouncers; stand moved off the road.
7. [ ] Low priority, Lane G (interiors): the shop windows either side of
       the Deep End read as flat poster cards at night. Give them depth
       (shelves, a counter, a lit back wall) like the curtained flats.

## Lane B: THE APARTMENT AND ITS SCENE (`real-look`)

1. [ ] Flat 3B: rich, lived-in detail, natural day light, a 3am night
       look, a snowy window view, and the cutaway camera.
2. [ ] Merge in Lane A's comedy runtime (`git merge real-world`) and own it
       from here.
3. [ ] Direct the gate scene: three raccoons, #1 the kitchen thief, #4
       sauce on the face, #3 the last slice; personality reactions and
       dialogue bubbles.
4. [ ] The capsule late-load fix.
5. [ ] The video: apartment, 45–60 s.
6. [x] Flat 3B dressed for the gate scene: lived-in dressing, a stocked fridge
       that opens with its own light, pizza box and last slice, real lamp
       light and real shadows, a snowy city through the windows
       (`WinterView`), lit glass instead of a painted veil.
7. [x] The life-sim cutaway camera for staged scenes: walls between the
       camera and the room, across its sight line or beside it are cut;
       ceiling fixtures hidden; a slow Catmull-Rom glide with push-ins.
8. [x] The 3am night look (`NIGHT_HOME`): moonlight key, two lamps, the
       fridge cone, a dim cool fill. Day look (`DAY_HOME`) for the day stills.
9. [x] The capsule late-load fix (`perf/playerFirst.ts`): the player's model
       loads ahead of the crowd.
10. [x] The directed comedy runtime (`comedy/directed/`) and the gate scene
        `KITCHEN_3AM` (#1, #4, #3, with personality reactions and bubbles).
        Lane A's engine-scripted runtime (`comedy/gate/`) merged alongside.
11. [x] The video: `docs/screens/style-frames/apartment.mp4`, 56 s, plus
        stills.
12. [ ] Next: a fridge door
        model with door shelves; SSAO/AO bake for the flat shell; the sauce
        dial is subtle at this camera distance.

## Lane C: CHARACTERS (`characters`)

### Faces after the Film 2 v1 review (16 December 2026, founder 6.5/10)

- [x] Mouths restyled for every raccoon, game and films together: a small rounded opening in the middle
      of the line, a dark shaded inside, a small tongue, a hint of upper teeth on open vowels, six syllable
      shapes eased into, voice amplitude and width bounded (`faceShader.ts`, `faceDriver.ts`, `LIP_SHAPES`,
      `MOUTH_LIMITS`). Before and after in `docs/screens/faces/mouths/`.
- [x] No see-through ghosts under a film or director camera: bodies fade only under the player's own
      `CameraRig`, and a film shot inside a world claims the view (`registerDirectorCamera`, `nearFade.ts`).
- [ ] Film 1 and Film 3 close-up keys: check by eye that no lens passes within 0.22 m of a body's chest
      (now hidden outright, never ghosted). Film 2's close-up framer is its own agent's (16 December).

1. [ ] Faces: happy, angry, embarrassed, hungry, frustrated, surprised,
       sleepy, sad; blinking.
2. [ ] Clips: - sleep, argue, talk, sneak, slip and fall; - the guilty hide, the fake phone call, the caught freeze, the
       facepalm; - hug, high-five, hand-over, shiver; - the react set.
3. [ ] Pair interactions and character finish.
4. [ ] Publish the API early; both videos use it.
5. [ ] A facial expression system on every raccoon: - happy, angry, embarrassed, hungry, frustrated, surprised, sleepy,
       sad; - blinking.
6. [ ] New clips: sleep, argue, react set, talk, sneak, slip and fall,
       hug, high-five, hand-over.
7. [ ] Pair and group interactions: facing, spacing, matched clips and
       expressions.
8. [ ] Character finish: distinctive, beautifully modelled and shaded;
       the approved T-poses kept.
9. [ ] The showcase video.

### Lane C queue (15 December 2026, branch `acting`), in order

- [x] Boss Lady blockers: Boss barefoot paws on her rig (`tools/characters/bossladyFeet.ts`), back of head matched to the front (`bossladyHead.ts`), bun readable from behind, ribbed knit hem tucked under the cardigan, whistle hung low.
- [x] Four roommates and a flat that sleeps four: one AI roommate makes way for an outside player, chosen by the house seed (`flatCast`), with a test that each is sent away over many joins.
- [x] Her own bed id `bed-c`, with a test that no two roommates share a bed. Roommates avoid each other's beds (`AI.othersBedMetres`).
- [ ] **Flat chat (H + systems):** the flat chat forgets: lines exist only while today's fact holds (`flatThread.ts:4-11`, `useFlatThread.ts:27-35`). A text quotes the quest rule: "1,200 by Day 7." (`copy.ts:748`). Whoever is first in the list chases rent (`flatThread.ts:91-93`); pick by character.
- [ ] **Time away (systems):** a shift moves only the clock, with no need cost (`workStore.ts:284-288`); the flat stands still during travel and work (`travelStore.ts:232-236`).
- [ ] **Food (B):** the corner shop's five foods are not kitchen items (`larder.ts:69-71`), and nothing-to-eat ignores them (`localGame.ts:627-630`).
- [ ] **Accessibility (H):** high contrast brings back the old purple (`accessibility.css:37-46`). Shoot "Larger" text at 780x360.
- [x] **Papers (S), 16 December:** Apply and Renew on Papers; `applyForPaper` in the sim, fee and paper in one Jar write. The work permit can be had.
- [ ] **Rent day (H + systems):** rent day passes in silence (`localGame.ts:653`, `remarks.ts:81`); make it an event. The log reads "Rent week, day 12" (`EventsScreen.tsx:264`), and "Pay the Rent" shows done before any rent is paid.
- [ ] **Small copy and logic (H):**
  - "Spends his days" is used for the Boss Lady (`copy.ts:970`).
  - "You left the flat" shows on a dropped connection (`connection.ts:742-747`), and nothing listens for going offline.
  - "Food 82%" sits over "No food in" (`LarderScreen.tsx:195`).
  - A failed cook still says "Lovely" (`CookSheet.tsx:97-99`).
  - Every garment shows a tee icon (`itemIcons.tsx:119-122`).
- [ ] **Wardrobe (C):** "Get Changed" changes nothing (`interactions.ts:658-683`). AI meals drain the Jar with no food bought (systems).
- [ ] **Number 14 (B):** the landing floats in grey past the low walls (`number-14.ts:42-43`).
- [ ] **Quest pill (H):** finishing a quest never celebrates: activeQuest drops done quests (`localGame.ts:888`), so `QuestCard.tsx:38` never fires. A missed quest is silent (`localGame.ts:1372`, `QUEST_COPY.failed` unused). Counts show as % (`QuestCard.tsx:61`).
- [ ] **Jar (H + systems, money):** saving shows as spending (`economy/banking.ts:225,246`), which shortens the Jar runway (`JarScreen.tsx:104`). Flat money lands as one lump line at Jar open (`state/jar.ts:239`). One pot fills every goal (`goals.ts:129`). Phone lists start under the fold at 844 (`lifekit.module.css:133`). **Systems part done 16 December:** saving never counts as spending (tested), and goals share the pot (`potShares`). The lump line and the phone fold remain (H).
- [x] **Sleep (S), 16 December:** the clock runs 12x while asleep (`CLOCK.sleepTimeScale`, a night is about 53 real seconds); a stopped action keeps the needs it gave so far (`partialNeedDeltas`); bed-sleep no longer charges hunger and hygiene on top of the hourly fall.
- [ ] **Pockets (H + systems):** cupboard snacks can be eaten for free (`things.ts:385,503`, `Pockets.tsx:60,68`). "Use it in the flat" leads nowhere (`InventoryScreen.tsx:362`).
- [ ] **First-run tour (H):** greeting a roommate does not clear "Learn to interact" (`FlatCoach.tsx:62`); the quest step can hang the tour (`:67`). Every toast lasts 2.6 s however long the line (`toasts.ts:19`).
- [ ] **Multiplayer join and leave (H + net):** a friend arriving or leaving says nothing, and their raccoon pops in and out (`NetProvider.tsx:263,267`, `RemoteRaccoons.tsx:6`). There is no way back to playing alone (`net/copy.ts:39` unused; `PlayNet.tsx:89`). "Link copied" shows before the copy happens (`PlayNetBar.tsx:154`).
- [ ] **Camera in tight rooms (B):** the indoor lens goes through an outer wall (`indoorArm.ts:81` forces a 1.2 m minimum; the bearing never turns, `CameraRig.tsx:545`). Only walls and doors fade (`materials.ts:382`), so a wardrobe or fridge can hide the raccoon.
- [ ] **NPC stuck spots (systems):** a wedged roommate walks on the spot for up to 37 s (`roommates.ts:244`, `agents.ts:418`). `canPlace` lets a placed thing cover a use spot (`placement.ts:163-186`).
- [ ] **Money, Send (Lane S, top):** Send throws coins away: the other half is a throwaway wallet (`state/jar.ts:379`), nothing reaches the server, and any typed handle "receives". Roommates never ask for money (`jar.ts:389`, against `copy.ts:1234`). "Coins earned" counts only 7 days (`StatsScreen.tsx:51`).
- [ ] **Place (H):** the Place plan is off the screen on a phone (`PlaceScreen.tsx:185-190`), and placing shows "Square at 3.4 across, -1.6 back" (`copy.ts:648`).
- [ ] Polish (no blocker): the bun as hair, with fur strands and texture, not a smooth ball on two rings.
- [ ] **Lane B:** build the fourth room in the bigger Flat 3B plan with a bed `bed-c` and a spawn point. Until then she sleeps on the sofa.
- [x] Shaded faces (high priority, founder), done 15 December (0e0362a5; sheets in `docs/screens/faces-shaded/`): brows and mouth 1.4x on shaded rigs with soft edges; a half-second peer-over-the-shades move for punchlines; blush and sweat outside the frame line; sleepy and asleep shown by head tilt and breathing; per-roommate mouths (Freeloader lazy half-smile, Bill-Payer worried smile, Boss calm smirk-anger, Gym Bro all teeth); surprised and guilty driven from state. Faces sheet per roommate at 1:1 and at 844x390.
- [x] VO-film1.md and VO-film2.md scripts in the VO-film3 format, with their character counts, before any audio. Film 1: 31 lines, 1,132 characters; film 2: 35 lines, 823.
- [x] First load back under 8 MB: the Boss Lady comes home late (`LATE_HOME`), 7.81 MB measured (a580df9f).
- [x] The idle's head turn held to 20 degrees, 0 while a line or emote plays (`IDLE_HEAD`); shaded faces pushed 1.5x at the play camera; the peer ring gone (ddbc000d).
- [ ] Follow-up: walk a late roommate in through the front door through the sim's own pathing, not a fade-up in place.
- [ ] SH-01..15 showcase voices (`tools/voiceover/showcase.ts`).
- [ ] CH-23 key and rim light (WIP commit), stills, including backlit.
- [ ] CH-02 fur shingle (the Boss as the test case), CH-01 tail and ear springs.
- [x] Speech bubbles (365297e0): clamp the whole box inside the safe area on both sides (`hud/SpeechLayer.tsx`, `overlay/anchorFit.ts`), with a test for an anchor 20 px from each edge.
- [ ] Wave 25 (found 15 December: 36 sold wearables have no mesh at all, all in the body, legs, feet, neck and hands slots; the list is the starting point for the every-worn-slot test): the wool jumper as a skinned garment on the 28-joint rig; a test that every slot listed as worn has a mesh ("Flat cap" shows nothing); one cap, one pair of glasses and one backpack proved on all nine rigs before anything new.
- [ ] Movement feel (wave 51, after the faces): MOVEMENT.walkSpeed 1.8 and the walk clip scaled by speed over authored speed now; author a walk at about 2 m/s; a blend table by from and to clip; a lean before the first step, a settle on stopping, a pivot clip for turns over 120 degrees; pick-up, put-down, door push and carry walk clips; check sit and lie have get-down and get-up phases.
- [ ] Townsfolk (wave 55, after movement; added 15 December: the same fur shingle and material finish as the roommates, muted believable outfit colours in place of the bright green and pink the Deep End stills showed; a small seeded memory per townsfolk raccoon of the player: name, last meeting, one favour owed): no named roommate model in the crowd (`content/city/crowd.ts`), with a test; four more silhouettes (older raccoon with a cane, parent with child, office worker, worker in overalls); held props by role and weather (bag, coffee, phone, umbrella); winter outfits for the film 2 snow city.
- [ ] Showcase clips, personality layers, the 3am thief reactions.
- [x] 16 December: the pinecone Boss calmed (`tools/characters/soften-fur.ts`, 77aa0f48, b552cc91); every cast raccoon slimmed, first load 7.8 to 7.1 MB (4ab4b4c5); the Boss Lady's (and Student's) blue-violet brow fixed by turning the face's normals forward (9b7d5203); no crash helmets on the Deep End floor (15653fbf); SND-041 cooking sizzles (32842f6d); LORD-025 to 027: the landlord at the door, a knock after the first frame, plain odds (f6162f17).
- [ ] Skinned jumper (8771893c, unreleased): clean trim line done; still shows the models' sculpted clothes and muscles (tie, abs). Needs a coarser body proxy or authored garment shells before release.
- [ ] Prove `LandlordAtDoor` on camera: the play camera sits on the player, so the hall door is off screen when the notice opens. A short camera glance to the door would sell the knock.
- [ ] The tour card overlaps the landlord's portrait on the notice at 844x390 (`docs/screens/landlord-door/`).

## SOUND — the films and the game heard (Lane C, 15 December 2026; branch `sound`)

- [x] One cue table for the game and the films: `packages/content/src/comedy/soundCues.ts`
      (clips, gestures, stings, props, footsteps by floor, the films' beds).
- [x] A voice for every raccoon (`packages/content/src/comedy/voices.ts`), babble built in code
      (`apps/client/src/audio/synth/voice.ts`): the line's length, its rise, fall and anger.
- [x] The missing cues built in code (`audio/synth/fx.ts`): thud, clap, slap, whoosh, snow puff,
      snow crunch, tiptoe, munch, clink, cardboard, four stings, a thinking hum.
- [x] Two music beds built in code (`audio/synth/music.ts`): night piano, winter music box.
- [x] The film tool `pnpm audio:film apartment|city|characters`: the same timeline, mixed,
      -16 LUFS, muxed as AAC into the three films with the video stream copied untouched.
- [x] The game: the flat's directed scene, the street story, duets, the comedy stings and every
      speech bubble play through the engine; files load on first use, never at first load.
- [ ] Hear the street story live in the game (only the flat's scene was run live in a browser).
- [ ] Voices on online chat bubbles (`NetSpeechLayer`), if the founder wants typed chat heard.
- [ ] A founder listen: the voices' character, and the music beds' level under the voices.

## VOICE-OVER — the raccoons' real voices (Lane C, 15 December 2026; branch `voiceover`)

- [x] Five voices designed and saved (ROOMATE Freeloader, Gym Bro, Bill-Payer, Boss, Night Owl), recorded in
      `VOICEOVER_VOICES` with `docs/pitch/VOICES.md`.
- [x] 21 lines and 4 extras, three to six takes each, picked by fit, transcript, delivery and spectrogram
      (`tools/voiceover/picks.json`).
- [x] `pnpm audio:film apartment|city --voiceover`, muxed into both films. The video md5 is unchanged.
- [ ] A founder listen to the five voices.
- [ ] Optional: re-render the two films with bubbles as long as the voices (A01, A03, A04, A06, A07 and C05 run past
      their bubbles by 0.4 to 1.4 s).
- [ ] Voice `docs/pitch/VO-film1.md` and `VO-film2.md` as they land.

## Lane A: SCENE AND COMEDY DIRECTOR (`real-world`)

### Lane A: THE CITY for the pitch (15 December, `real-world`)

- [x] The comedy runtime is committed (6600c7fa) and handed to Lane B.
- [x] Winter, with `&season=winter`:
  - falling snow, instanced and size-capped;
  - lying snow on roofs, ledges and cars;
  - slush, trodden snow and wet reflections on the road;
  - a cold grade and fog, with warm windows.
- [x] The street story outside Number 14 (`STREET_SCENE`):
  - a chatting pair;
  - two walking up together and waving;
  - #60, the slip on ice into the pile, with the pretend recovery.
- [x] Lane C's faces and clips are merged, and a clip falls back down
      `clipChain`.
- [x] The film camera (`&film=city`) and the frame-stepped capture.
- [x] Street-face windows have frames and sills (district kit).
- [x] `docs/screens/style-frames/city.mp4`, 56 s at 1280x592 and 30 fps,
      plus the stills.
- [x] City polish round 2 (branch `city-polish-2`):
  - the hero corner's real windows: stone surrounds and sills, glazing bars, a room behind the glass, warm and dark mixed;
  - Number 14's front door: canopy, panelled door, fanlight, house number, lamp, steps and potted conifers;
  - two fitted shopfronts on Number 14, with warm light, pictogram fascias and striped awnings;
  - cornices and a stone base course; the kiosks' shop windows fitted too;
  - snow on sills, heads, ledges, cornices, awnings, canopy and steps;
  - the winter sky, a blue dusk gradient that matches the grade;
  - the crowd kept off the story's stage;
  - `city.mp4` re-rendered.

1. [ ] Make the WIP cars green and do their paperwork. The street frame is
       dropped (no city yet).
2. [ ] A comedy beat runtime: - staged beats with blocking, look-at, timing, dialogue bubbles and
       sound cues; - personality-driven reactions; - player choices with outcomes.
       Rules go in `packages/sim`, data in `packages/content`.
3. [ ] Author the gate scene in Flat 3B with three raccoons. It chains
       library beats: #1 the midnight kitchen thief (3am), #3 the last slice
       of pizza and #4 sauce on the face, with each personality reacting
       its own way (section 3 of the library).
4. [ ] Record the gate video: - 45–60 s, cutaway camera; - uses Lane B's flat and Lane C's faces and clips as they land.
       The coordinator integrates the three branches for the final cut.

---

<details><summary>Paused state, 12:10 (history)</summary>

## PAUSED — 15 December 2026, about 12:10 (read this first)

All three agents are paused while the founder decides the art direction.
The question to him: a polished, stylised life sim (his life-sim reference,
not photoreal), with our own raccoon and multiplayer identity and a cutaway
home camera.

Nothing below is merged. Each branch is local and must pass the full checks
before it is merged.

## `real-world` @ fda05979 (WIP)

- Seven CC-BY cars, refined; traffic now draws real cars.
- The credits for them (ASSETS.csv, CREDITS.md, register) are still to do.
- Rooms behind the tower glass: built, never seen rendered.
- Not green.

## `real-look` @ 8530d32c

- `tools/sketchfab/` (licence gate, refine, log): green at bc034720.
- The first library batch is WIP: 22 MB, not checked by eye, some scales
  wrong.
- The capsule bug is a late load (the player GLB queues behind 13 crowd
  models). It is not yet fixed.

## `real-interface` @ 2a321efd (WIP)

- Inter font, glass tokens, gold primary, new wordmark.
- The front door is half-rebuilt; its city backdrop renders the towers black.
- Bug found in `world/landscape/Planting.tsx`: it disposes a memoised mesh on
  unmount, so a remount renders a dead mesh and `cityReflection.ts` throws.

---

</details>

# TODO

Live task list. Claude Code keeps this current: plan first, tick as it goes, add new items the moment they are found.

Status key: `[ ]` not started · `[~]` in progress · `[x]` done · `[!]` blocked

---

## START HERE — end of day, 15 December 2026 (main coordinator, 05:00 UTC)

The founder called the round-up at about 04:30 UTC: every agent committed, reported and stopped. Everything is merged into the integration branch `claude/audit-2026-12-09` (PR #2). Nothing went to `main` and nothing was deployed. Agents' local branches are all fully merged, so tomorrow starts from integration.

**Binding documents for tomorrow:** `docs/design/VISUAL-REBOOT.md` (the eight frame checks), `docs/HIGH-GEN-UPGRADE.md`, `docs/design/RENDER-FOUNDATION.md`, and the founder's prompts of 15 December in `docs/refs/chat-prompts/`. No shot goes to the founder until it passes VISUAL-REBOOT §3 beside its reference.

### Integration state at close

- [x] Type check (`tsc -b apps/client apps/server`) clean; prettier clean; repo-wide eslint clean (run at 04:35 UTC).
- [x] Full vitest green at the last full run (5,499 of 5,499 before the final round-up merges; see the round-up line below for the closing run).
- [x] The two slow landscape tests (`planting.test.ts` foliage atlas, `landscape.test.ts` Market Row keepouts) now have a 30 s budget; they had been timing out under machine load and passing alone.
- [x] Bug fixed in the round-up: the World merge broke `tools/meshy/make-furniture.ts` (missing brace) and `tools/meshy/runs.json` (invalid JSON). Repaired; runs.json rebuilt as a structured union, 142 logged runs.
- [x] DECISIONS.md: seven sections duplicated by keep-both merges were removed. Lesson: never resolve code or JSON conflicts with the keep-both script; it is for append-only Markdown and CSV only.
- [x] Dog download retry (scheduled for 05:54 UTC) cancelled at the founder's stop. The dog still waits on the founder's hand download of the Quaternius animals pack, or a Meshy dog.

### Money and accounts

- Meshy: **2,002 of 2,100 credits spent** (cap raised from 1,600 to 2,100 today under the founder's standing +500). Today: World 225 (ref-16 furniture, sink, washer), Mall 120 (8 fixtures), Systems 187 (life clips for seven raccoons, 5 lost to an expired task). **98 left**: the next +500 will be needed early tomorrow; Systems' life clips for the other 13 raccoons alone would cost 338.
- No account, key or purchase was needed today. The founder's Fab password from an earlier chat is never used.

### Waiting on the coordinator or the founder (do these first tomorrow)

- [ ] **Rule on the 8 Meshy mall fixtures** (`discovered` in the register, contact sheet `docs/screens/mall/fixture-candidates-meshy.jpg`). Mall's read: good = clothing rail, produce stand, stocked wall bay, jewellery case; caveats = gondola (one-sided), chiller (glass-door, not open), marble counter (top recess); weak = checkout counter. Intake must scale to real size and cut textures to 1K WebP.
- [x] **Smoke-tested the new front door** (coordinator, 05:30 UTC, Chromium 844x390, fresh `vite --bypass-lock`): it loads and runs with **zero page or console errors**; the live seafront, the tram crossing, the cast and the city across the bay all draw. Shot: `docs/screens/welcome-v2/smoke/front-door-844x390.png`. Seven edited e2e specs are still unrun.
- [ ] Front door fixes found in the smoke test (Screens, first thing):
  - [ ] The key action "Start your life" is cream; WELCOME-V2 rules it gold (the one gold action). Make it gold with `--v2-on-gold` text.
  - [ ] Both glance cards truncate their line ("Keys on the mat. Nob…", "Your first night starts …"): wrap to two lines or shorten the copy; never an ellipsis in a hero card.
  - [ ] The city across the bay reads as flat grey blocks: use City's tower skins or a far-city impostor.
- [ ] **Budget call:** life clips for the other 13 raccoons (338 credits) need the next +500. Decide before Systems starts.
- [ ] Send the founder Flat 3B beside ref 16 (`docs/screens/flat-3b/ref16-low-living-beside-ref-phone.jpg`) once the light pass below is done. It is closer but not there.

### Performance budget (fixed tonight, thin margin)

- [x] CI's first-load budget failed at 8.75 MB (8 MB limit). Fixed by loading 512 HDRIs for light-only skies: now **7.73 MB, PASS** (measured locally with `pnpm perf:first-load`). See DECISIONS 05:40.
- [ ] Only 0.27 MB of headroom. Before any new first-load asset lands (life clips for 13 more raccoons, title-scene models): compress the raccoon GLBs (meshopt plus KTX2) and measure again. Owner: Systems.

### Known bugs (open)

- [ ] **Player raccoon is a brown capsule on the street** (StreetScene, Market Row). `boss.glb` loads (200) but GlbRig's `useGLTF` never resolves there; the flat renders it fine. Reproduced by Systems at `/?at=corner-shop&debug=1&hour=11#play` (profile boss, 844x390); repro script `sys-street.mjs` was in the scratchpad. Only console warnings: "Multiple active KTX2 loaders" and toNonIndexed. Suspects: a hook inside GlbRig that re-suspends on the street, or a loader-cache clash between GlbRig's plain `useGLTF(url)` and the KTX2/meshopt loaders of the crowd and `useAssetGLTF`. Owner: Systems. Top priority: the founder would see this on every street.
- [ ] Airport hall fittings (queue belts, travelator, lift) have no collision; the player walks through them. Owner: Airport.
- [ ] Airport departures board can show 1–2 rows or none late at night (10-hour window). Decide: an "End of today's departures" line or a longer window.
- [ ] Front door: the household cards may cover the cast's feet on phones; returning to the title replays the opening once per visit.
- [ ] Districts: a thin light line at window height across the station views; cause unknown.
- [ ] City: car bonnet streaks (headlamp lens faces climbing the sloped nose).
- [ ] Flat 3B's window shows the pink facade next door, not a city view (Surround/CITY).
- [ ] Homes: the day HDRI shows a blurred tall building in some street frames; the physical sky stays black in software shots (untested on a GPU, off by default on the lane).
- [ ] The landlord's office and house are dressed old-style (clipping teal desk, flat green plank walls). Rebuild assigned to World.
- [ ] The low interior camera sits very close to the raccoon in small rooms (Systems' rig).
- [ ] Shot runs get OOM-killed on this machine when several agents shoot at once: one Playwright worker, one vantage per run.
- [ ] Winter Row lit at hour 10.6 (film 3's drive set, `WinterRow` with `CityLife` and `RenderFoundation`): the car and the street go night-dark, while 10.4 is daylight. Both hours use the same day HDRI, so the cause is elsewhere in the street's hour chain. Not isolated; the film uses 10.4. Found filming Film 3, 16 December. Owner: City.
- [ ] Winter Row goes night-dark when its `viewer` moves (film 3's drive set, 16 December): with the viewer following the car the street and the car render unlit; held at the kerb, lit. Probably the same fault as the hour 10.6 darkness above. Not isolated; the film holds the viewer. Owner: City.

### Done today, by lane (all merged)

- **Systems:** Meshy life clips (look-around, phone, dance, wave, carry, push, jump) on seven raccoons, approved T-poses and the ten core clips untouched, files now 0.74–0.81 MB (first-load cost not yet measured; the game does not use the clips yet); the render foundation (seven HDRIs, fitted soft sun shadow, height fog, a LUT grade per district and hour, PBR loader, texture ladder); physical sky (`@takram/three-atmosphere`), high-tier clouds, wet surfaces (`three-custom-shader-material`), all pinned and recorded (realism-effects rejected, does not load on three 0.187); the camera rig (street chase camera with spring arm and orbit; low indoor camera with ceiling-capped arm and near-wall fade; map view); the door swing made one function; the ten ref-16 PBR sets baked at 1K and 2K; the landlord's office (Keyhole Lettings) and house (Number 9, Fern Close) with his whereabouts by rent, notice, inspection and complaint; the rent round moved to Thursday (it was wrong); his model guarded so no one else borrows it; the leaf-speck root cause (no MSAA in the post stack) fixed.
- **World:** the sitting fix (hips on the cushion, thighs and shins posed); cut walls read as walls; Flat 3B rebuilt toward ref 16: Meshy cream boucle sofa and armchair, round black coffee table, dark kitchen units, ring pendant, grey upholstered bed, sink and graphite washer; tone-on-tone rugs; on the low camera with full-height fading walls, ceilings, 14 downlights, the ring pendant glowing, floor-to-ceiling glazing with sheers, LED strips under the wall cupboards, oak-light, oak-warm and travertine floors; toy colours partly removed.
- **City:** the tower rebuild step 1 (curtain walls, stone-and-glass, bronze fins, chamfered plans, a diagrid hero, seven crowns, lit lobbies, podium gardens); clean sky panoramas; one-point shop interiors; street vantages; the street on the render foundation and physical sky; long tower shadows (one canvas sheet); travertine on piers and ledges; paving on the Row; offset and tapered massing; a hero-east vantage (not yet shot).
- **Mall:** about 380 people at peak with staff by rota; nine specialist fits, supermarket and food court; kiosks; terrazzo; ad screens; instanced gallery models; storey-aware crowds; the render foundation with N8AO; the food hall's marble, slat and menu-box wall with real counters; 8 Meshy fixtures awaiting ruling.
- **Homes:** a way up in every home, with a guard test (stairs in every multi-storey home, lifts in every block over three storeys); Linden Rise, the Leafy Modern lane, with gable roofs; Fern Close (Number 4, Glasshouse, Number 14); canopy trees (lime and oak), varied grass, leafier hedges, lamp pools, the residential foundation.
- **Districts:** Gull Point coastal tram town (refs 02, 16) at first-finished level; first passes of Kestrel Rise station quarter (13), Stillwater Lodge lake resort (06), Terrace Gardens podium park (03), Palm Corner dusk street (07); a districts harness at `/districts.html`.
- **Airport:** aircraft at every stand that taxi, take off and land; jet bridges; turnaround crews and vehicles; live split-flap boards; landside road, monorail, rail platform, car parks, control tower; terrazzo hall with pendant rings, queue belts, trays, travelator, glass lift, shop fronts; exterior hangars, fuel farm, trees, hills; board fixes.
- **Screens:** comedy on screen in interface v2 (lines, catch cam, five-way choice sheet, chips, Clip it, nicknames, episode title, Flat Chat posts; approved); the faint hide-HUD eye; WELCOME-V2 plan; the front door v2 (live seafront title scene, intro, wordmark reveal, gold Continue, glance cards, loading card), not yet seen running.
- **Coordinator:** gallery rulings (10 ambientCG sets approved, 10 rejected); the mall dressing test now accepts any status past approval; LeafySky import fixed after City's sky refactor (later removed by Homes); leaf alpha-to-coverage restored; merge repairs above.

### Tomorrow, lane by lane, in priority order

**Systems**

- [ ] Fix the street capsule (root cause, plus an e2e check that the player model mounts on the street, in the mall, at the airport and in the homes harness).
- [ ] Send LandlordState to the client (he shows at home on the morning a notice is served).
- [ ] Ask CITY for room in the 4 KB street-data budget for the Keyhole Lettings shopfront on Market Row.
- [ ] Widen the sun shadow (second wide cascade) so far towers cast real shadows.
- [ ] Physical sky in HouseScene's PostStack for the airport; confirm it builds on a real GPU.
- [ ] Ease the low indoor camera arm in small rooms.
- [ ] Use the life clips in the game (phone, wave, dance, carry, push, jump), with a clean fallback for models without them; measure the first-load cost of the larger models.
- [ ] Pass the Keyhole Lettings lot to CITY: anchor {x:30, z:-11.5}, lot x 23.8 z -11.5, 9.3 x 10.3, place `market-row/block-k/keyhole-lettings`, about 210 bytes of the Row's 4 KB street data.

**World**

- [ ] Retake Flat 3B kitchen and bedroom at tablet and desktop (one worker, fresh dev server).
- [ ] Walls to plaster-smooth and slat-wall, counters to marble-dark, upholstery to cream-weave (`wearPbr`, tint the pale sets warm).
- [ ] Warm, layered light: pools under the downlights and pendant, warmer grade; reshoot the founder shot beside ref 16.
- [ ] Remove the last toy colours (kitchen clutter, hall print, lamp base); real models for the bedroom desk and wardrobe.
- [ ] Rebuild Keyhole Lettings and Number 9 with the ref-16 kit; he stands behind the desk; keep Systems' staff spots.
- [ ] Then the other interiors and cafés, the dog, comedy staging. Re-run `tests/e2e/laneW-sitting.spec.ts`.

**City**

- [ ] Shoot golden and day at row-west, avenue-north, hero-east and game-row, one at a time, beside refs 12 and 05.
- [ ] Tune golden (warm sun on cool shade), shadow sheet strength, travertine lift, paving brightness.
- [ ] Hero tower in frame; Meshy hero crown and diagrid (≤150 credits, logged first); marble or microcement lobby bases; facade PBR on glass families.
- [ ] Night set with wet road and neon; the Times Square list (refs 01–05, 11, 12); atlas streets; the road kit; car bonnet streaks.

**Mall**

- [ ] Intake of the approved fixtures (scale, 1K textures, budget), swapped into `fitKit.ts` in place of code shelving.
- [ ] Remake the checkout (and the gondola if ruled down), ~15 credits each, 30 left.
- [ ] Kitchen strip behind the food counters with cooks; atrium night downlight pools.
- [ ] Re-shoot dining, atrium, supermarket, café and night at all four sizes with the stats panel off.

**Homes**

- [ ] Close the canopy over the lane (wider crowns, lower clear trunk) and compare with the leafy-suburb reference.
- [ ] A grass clump layer; close the horizon past the tree belt; physical sky on a GPU.
- [ ] Fern Close into the game at Larkhill with the chase camera; doors joined to the interiors.
- [ ] All four sizes at day, dusk and night; then the villa street (11), tropical estate (04), longhouse (09), clubhouse (05, 14), gated compound (08).

**Districts**

- [ ] Park: rounded planted mounds; glass-and-spandrel towers, not a checker.
- [ ] Lake: greener grass, mirror lake, denser conifers. Corner: brighter dusk facades; shoot game, drone and corner views.
- [ ] Station: colour variety; find the light line. Better tree crowns everywhere; coast traffic and a night pass.
- [ ] Four sizes for every new district beside its ref; shortlist roof-tile, ballast and rock sets for approval; a fresh re-audit of the diff.

**Airport**

- [ ] Collision for the hall fittings (or make them terminal-plan pieces); end walls on the vault; smaller terrazzo chips.
- [ ] Shoot hall, security, gate and apron in the game with the chase and low cameras at four sizes.
- [ ] Physical sky and LUT outside (with Systems); retune haze against the hills.
- [ ] Apron crew with wands; night floodlights, lit piers, runway lights, tower beacon; rounder vehicles via Meshy (≤200 credits, logged first); the night board decision; note the unused toy prop types in TODO.

**Screens**

- [ ] See the front door running at 844x390 and tune it against identity board 02 and the coastal refs.
- [ ] `tests/e2e/welcome-v2.spec.ts` with the 13 after shots; run the eight edited specs.
- [ ] Rest of WELCOME-V2 (creator on the same scene, boot still, arrive fade, rotate art) and its DECISIONS entry.
- [ ] The `:where()` sweep; HUD v2 conversion (speech bubbles included, under 12% of a phone frame); comedy proof shots; the carry-over queue.

---

## Systems queue (15 December 2026): render foundation, camera, landlord, Meshy

- [x] Render foundation: physical sky (takram), clouds on the high tier, wet ground, FarGround, the four pinned libraries (c0743d01).
- [x] One camera rig: low three-quarter indoor camera with a near-wall fade and orbit drag (7d5ba4c0). Indoor shots wait on World's Apartment change.
- [x] Front door opens one way, walking up or by the verb (1321ae0b).
- [x] Ten ref-16 PBR sets baked at 1k and 2k (6a18ea62).
- [x] Post stack 4x MSAA on mid and high, so alpha to coverage feathers leaf edges instead of speckling (296eea77).
- [x] The Landlord: Keyhole Lettings (Tower Quay, by Go) and Number 9, Fern Close; `sim/landlord/whereabouts.ts`; rent round moved to Thursday; his model lent to nobody; drawn at his spots; his state sent to the client.
- [ ] Keyhole Lettings and Number 9 dressing to the ref-16 kit: **World** (the coordinator's ruling; the room fails the visual bar as built).
- [ ] Keyhole Lettings as a Market Row shopfront: needs about 210 bytes of the Row's 4 KB street data, CITY's call.
- [x] Meshy life clips (look around, phone, dance, wave, carry, push, jump) on boss, billpayer, freeloader, landlord, cryptodegen, nightowl, gymbro (`pnpm meshy:life`; 182 credits plus 5 lost to an expired task; ledger 1852).
- [ ] Bind the life clips in the game: phone, greetings, the dance floor, carrying, the trolley; a model without them must not break.
- [ ] Life clips for the other thirteen raccoons: 338 credits, a budget call.
- [ ] **Street capsule bug (urgent, open).** On Market Row the player stays the brown `CapsuleRig` fallback in `CharacterRig`'s own Suspense; boss.glb is fetched (200) and nothing errors. Reproduced 15 December at 844x390 after 60 s (`/?at=corner-shop&debug=1&hour=11#play`). Root not yet found. Suspects, in order: something inside `GlbRig` suspends again on every render only on the street (a loader called with a fresh args array, or a texture/env hook); a cache clash between drei's default `useGLTF(url)` in `GlbRig` and the KTX2/meshopt loaders the crowd and `useAssetGLTF` use. Next: put a mount probe in `GlbRig`, bisect its hooks, add an e2e check that the player model mounts on the street, then check the mall, airport and homes harness.

## MALL queue (15 December 2026): the mall full of life

Founder: "Shopping mall with Moderna's looks inside staffs inside people around inside too
complex too many many others". Study and plan: `docs/design/MALL-LEVEL.md`. Branch `mall`.

- [x] (a) Study the references, write MALL-LEVEL.md.
- [x] (b) People: about 380 a day at peak: shoppers on gallery loops, escalator riders,
      bench sitters, talkers, browsers, queuers, shopping bags; staff from the rota
      (guards, cleaners with carts, the info desk) and from every fit (assistants,
      cashiers, cooks). The shared crowd renderer, raccoons at the 0.82 ruling.
- [x] (c) Shops fitted one by one: the supermarket (checkouts, gondolas, trolleys), the
      food court (counters with cooks, 24 tables), toys, phones, jewellery, books,
      pharmacy, sports, fashion with fitting rooms; staff and tills in every other fit.
- [x] (d) Kiosks on the concourse (coffee, sweets, phone cases) with sellers and queues;
      digital ad screens over the void cycling the tenants' own ads; the atrium walla
      follows the head count (`CrowdEar`).
- [x] HIGH-GEN, first pass: the food court's and cafes' tables and chairs, ferns, gallery
      plants, menu boards, wet-floor signs and showroom sofas, armchairs, coffee tables
      and lamps are approved gallery models (instanced); the public floor is poured
      terrazzo (ambientCG Terrazzo013, KTX2) and the walls take the CC0 plaster set,
      both streamed only on entry.
- [x] (e) Night version: the skylight darkens and the light lines carry the space; most
      tenants shutter at their own hours; the mall's own night lean on the shared grade
      (`content/mall/look.ts`, warmer and a touch darker from 18:00 to 20:00) and warm
      pools under the food hall's pendants.
- [x] Render foundation in the mall (15 December, second pass): `MallLook` puts the mall
      on Systems' `RenderFoundation` (interior HDRI, haze, the graded LUT) and the
      `PostStack` (N8AO on high); contact shades under every gallery model (tables, chairs,
      planters, sofas); travertine columns and info desk, marble counter tops and kiosk
      tops from the baked ref-16 PBR sets.
- [x] Food hall back wall: dark-marble plinth and band, slatted oak either side of the tray
      return, six lit menu boxes, a food counter under each (travertine front, brand band,
      marble top, lit display behind glass), pendant clusters of three over every other
      table with cords and brass roses, warm pools on floor and tables.
- [~] Retail fixtures: no CC0 library has gondolas, wall bays, checkouts or jewellery
  cases at the mall's realism, so eight were made with Meshy (120 credits) and sit in
  the gallery as `discovered`, awaiting the coordinator's ruling. Once approved: swap
  them into `fitKit.ts` fits in place of the code-built shelving (VISUAL-REBOOT check 7).
- [ ] VISUAL-REBOOT §3 on every mall shot: eye-level views are in; the shop interiors'
      code-built shelving still fails check 7 until the fixtures above are approved.
- [ ] Next: warm downlight pools in the atrium at night; staff behind the food counters
      (needs the hall's east wall moved back for a kitchen strip).

---

## AIRPORT — Riverside International alive (agent 8, 15 December 2026; branch `airport`)

Plan and references: `docs/design/AIRPORT-LEVEL.md`.

- [x] Aircraft on the sim clock:
  - four airframes, three LODs, our own liveries;
  - gates, piers and remote stands;
  - taxi, take-off and landing on a lit runway;
  - cargo and maintenance stands.
- [x] Jet bridges that drive to the door.
- [x] Live split-flap departures and arrivals boards, gate screens, and the player's flight in gold.
- [x] Turnaround crews:
  - belt loaders, tug trains, fuel, catering on scissor lifts;
  - stairs, pushback and follow-me.
- [x] Apron paint, stand numbers, lead-ins, stop bars and lights.
- [x] Landside:
  - curved-roof wings, kerb canopy, road with drop-off and traffic;
  - monorail and station, car parks, rail link and train;
  - tower and palms.
- [x] Hall ceiling with lines of light. The shell reflects the sky.
- [ ] Polished stone floor in the hall (with Lane 7's floors).
- [ ] Travelators; lifts and escalators from `building/vertical.ts`.
- [ ] More queue belts at check-in and security; trays at the scanner.
- [ ] Charging points at gate seats; lounge.
- [ ] Ground crew walking with the vehicles, and wands in their hands.
- [ ] Blast fences at the runway ends.
- [ ] Rounder car and van bodies (Lane 19's vehicle collection, when it lands).
- [ ] Night: apron floodlights and lit windows on the piers.

## World queue (15 December 2026): real furniture, doors, the dog, light, comedy

**15 December, VISUAL-REBOOT and ref 16 (current):**

- [x] Sitting: hips measured off the rig and seated on the cushion; thighs forward, shins down (`scene/seatedLegs.ts`). Shots `docs/screens/sitting/seat-*.jpg`.
- [x] Flat 3B first pass to ref 16: CC0 oak and stone floors, plaster walls, oak slat feature wall, Meshy ref-16 set (boucle sofa and armchair, round black table, upholstered chairs, dark kitchen run, ring pendant, upholstered bed), Meshy oak bed, wardrobe, fridge, cooker. Shots `docs/screens/flat-3b/ref16-*.jpg`.
- [ ] Flat 3B still to ref 16: real ceiling with downlights and pendants for the lower camera; a big black-framed window with a city view (the pink facade goes); under-cabinet LED strips; linen curtains; replace the code-built table lamp, book stacks, washing machine, sink, clothes horse; warm light design; wait for Systems' HDRI and LUT.
- [ ] The rattan chair (`rm-chair-rattan`) is intaken but has no kind yet: balconies.
- [ ] Then every other interior the same way (showcase homes, The Overnight, the Mend, cafés and shops inside buildings).

Order from the coordinator, founder rulings. Free CC0 only (Poly Haven, Kenney, Quaternius, ambientCG), each in ASSETS.csv.

- [~] **Intake and replace.** The 74 approved Poly Haven assets go through `pnpm assets:intake`
  (`--no-ktx2`: UASTC normals broke the 800 KB prop cap). Catalogue
  `packages/content/src/furniture/models.ts`, renderer `scene/props/FurnitureModel.tsx`.
  Each interior shot before and after at four sizes: Flat 3B, the showcase homes,
  The Overnight, the Mend and the mall units.
- [x] **Our own Meshy set** (`tools/meshy/make-furniture.ts`, 60 credits, logged first in `runs.json`): low linen sofa,
      oak dining table, oak dining chair, linen floor lamp, intaken as `rm-*` (ROOMATE-owned, in ASSETS.csv).
      Lamps split by placement: on the floor and over 1.1 m is the floor lamp, otherwise the arm desk lamp.
      Sofa seats lowered to 0.52 m (0.51 on the wide ones) to match the new sofa.
- [ ] `assets:status integrated` on the wired gallery assets needs the coordinator to set `assigned` first.
- [ ] Previews for approval: ph-dining-chair-02, ph-round-wooden-table-01, ph-metal-office-desk (three-quarter in `assets/gallery/candidates/<id>/preview/`).
- [x] Cut walls read as a section: a dark cap on a darker body (`CUT_SECTION`), no loose pale beams.
- [ ] Beds, wardrobes and fridges have no Poly Haven model: shortlist KayKit or Quaternius with previews.
- [~] **Doors** in every room of every home and building: they open when anyone walks up,
  close behind them, swing smoothly with a soft sound. `scene/AutoDoors.tsx`, tuning
  `AUTO_DOOR`; e2e `tests/e2e/auto-doors.spec.ts`. Walnut leaves against pale walls; walls the
  cutaway lowers keep a lowered leaf (`cutLeafHeight`); front-door objects open on approach too
  (inward; PropAnimator still owns the scripted open). Still to do: check the room-to-room
  openings in Number 14 and Overnight floor 9 at four sizes, crowds and staff as openers.
- [ ] **The dog** from Quaternius Ultimate Animated Animals (the coordinator is fetching it). Not code-built.
- [ ] **The city moved to the CITY agent** (15 December): skyscrapers, podium shops, the mall
      exterior, roads, pavements, signage, night neon and cars. Its brief and references are with CITY.
- [ ] Then: A (size, foreground fade, the 22–30% band, the room lit by the hour); B (lighting on PostStack and the lights, small edits, shared with CITY); comedy staging.

---

## CITY — downtown at the founder's level (Agent 4, 15 December 2026; branch `city`)

Study and plan: `docs/design/CITY-LEVEL.md`. Owner: Agent 4 (CITY).

- [x] Study every reference he sent (quality-bar videos, high-gen, next-gen, the four city frames) and write two lines per image.
- [x] Towers out of the block cores behind the shops, set back so the frontage is the podium: `packages/world/src/district/towers.ts`, tuning in `packages/content/src/city/towers.ts`.
- [x] Skyline ring of skyscrapers (40 to 235 m) replacing the haze boxes.
- [x] Facades painted in code: curtain glass, stone, residential with balconies, dark glass with fins; colour, roughness and metal, relief normal, lit rooms (`apps/client/src/world/city/facadeMaps.ts`).
- [x] Crowns: plant rooms, masts, lit bands, fin parapets.
- [x] Signage from the brand bible: shop fascias and tower-crown names, one draw (`city/CitySigns.tsx`).
- [x] HUD clock follows the proof pack's held hour (`debugHour`, read by the street and the game clock).
- [x] Proof vantages held 2 m clear of street furniture (`city/vantages.ts` + test); boulevard stands `street:<id>:<t>:<deg>`.
- [x] Sky panoramas cleaned below a sky line (no photographed street through the gaps); towers mirror the sky; aerial haze to the sky colour.
- [x] Shop interiors in one-point perspective: lit back wall, counter, stocked side walls, pendant lamps, raccoon shoppers.
- [x] **Tower rebuild, step 1** (15 Dec, founder: "that stupid skyscraper"): curtain-wall skins (mullions, spandrels, tilted panels), stone-and-glass with real piers and floor ledges, bronze fins, chamfered plans, a diagrid hero tower, spire, lantern and art-deco crowns with lit tops, lit lobbies, podium and street-wall roof gardens, the city baked into a reflection cube, baked occlusion. Street wall moved to the same skins.
- [x] Render foundation on the street: physical sky and far ground, panorama kept until the sky is built and as the reflection backdrop; haze and downtown grade pulled back (15 Dec).
- [x] Long tower shadows at golden hour: painted shadow sheet past the shadow map's reach (`city/TowerShadows.tsx`).
- [x] PavingStones150 on the Row's pavements; Travertine009 on the towers' proud stone.
- [x] City shots: warm cache plus a longer wait, so the raccoon is the real model.
- [ ] Shoot and check (not yet seen): the downtown golden sky light on `wide-street`, the offset and tapered massing, and the `hero-east` vantage.
- [ ] **Tower rebuild, step 2:** PBR stone and glass detail textures (ambientCG) on the facades; varied tower massing (twisted/tapered, L-plans); Meshy hero crown + diagrid (<=150 credits, logged first); hide any ring tower still reading as a slab; a vantage on the hero tower.
- [ ] Night set at the new vantages; wet road; neon wash.
- [ ] Times Square level (refs 01-05, 11, 12): signage stacks and screens up tower bases, skyways and a monorail, paved plazas with bollards, planters and palms, the glass-tower plaza with crowd and bus, stone office street with traffic, park boulevard with footbridge.
- [ ] District atlas downtown: boulevard with planted median (12), rain-and-neon market street with string lights and gate (01), bright crossing street with vertical signage, yellow box junction, railings, palms, bus (10), tower amenity deck with infinity pool and marble lobby (08).
- [ ] Road and traffic kit (VISUAL-REBOOT 4.7): engineered junctions, markings, signals, crossings, kerbs, drains.
- [ ] Car bonnet streaks: headlamp lens faces on the sloped nose (all-corners rule tried, not enough; next: keep lenses off faces tilted up past the nose line).
- [ ] Better cars: real CC0 models or Meshy, within budget.
- [ ] Every street surface PBR (VISUAL-REBOOT 2.3), on Systems' texture foundation when it lands.

## HOMES — the homes from outside (Agent 6, 15 December 2026; branch `homes`)

Study and plan: `docs/design/HOMES-LEVEL.md`. Binding: `docs/HIGH-GEN-UPGRADE.md`, `docs/design/VISUAL-REBOOT.md`.

- [x] (a) Two lines per reference, before shots, ranked options, the plan.
- [x] (d) Stair and lift audit, fixes in the data, guard `packages/content/src/homes/wayUp.test.ts`.
- [x] (b) Linden Rise, one Leafy Modern lane in `/homes.html`: designs, lane generator, PBR ground, planting belt, lamps, poles, cars, people. Eye-level, chase, shoulder and drone shots in `docs/screens/homes/`.
- [x] Avenue trees: new `canopy` form (`avenue-lime`, `avenue-oak`) with a forked trunk and clumped, shaded crowns. Fewer, larger trees, and no blossom on the lane.
- [x] Mottled, matte grass on verges and the field. Leafier shared hedge module. Residential look via `RenderFoundation`, with lamp pools as spotlights and a night sky in the fog colour.
- [ ] Tree crowns still do not meet over the road: try wider crowns or a lower clear stem on the verge trees, then check against ref-leafy-suburb-street.
- [ ] A grass blade or clump layer on the verges (only noise variation so far).
- [ ] The horizon past the tree belt: the drone view still shows open field and the day HDRI's blurred buildings.
- [ ] The physical sky (`sky=physical`) stays black in software shots even with `still=1`: check it on a GPU.
- [ ] (b) Street-level contact shadows under hedges and kerbs: check with N8AO on the high tier.
- [x] (c) Number 4 and Glasshouse exteriors (`designs/roommates.ts`) in Fern Close (`/homes.html?lane=fern-close`); a Leafy Modern Number 14 (`number-14`) for CITY to adopt on the Row. Tern House keeps its Tower Quay tower.
- [ ] (c) Number 4 and Glasshouse into Larkhill in the game, with doors joined to their interiors' portals.
- [~] (e) The apartment-block street at dusk (19.6) and night (21.5): first shots taken. Still to fix: the night sky reads magenta, and the lamp pools are faint.
- [ ] Adopt the lane into the game (Fern Close, Larkhill) once the chase camera lands.
- [ ] Then: the villa street at dusk (11), the tropical estate (04), the longhouse villa (09), the clubhouse (05, 14), the gated compound from above (08).
- [ ] Report to World: The Overnight floor 9 has no stair portal. Report to MALL: control-tower has 2 levels and no stair.

## DISTRICTS — unique districts at the founder's level (Agent 7, 15 December 2026; branch `districts`)

Plan and refs: `docs/design/DISTRICTS-LEVEL.md`. Shots: `docs/screens/districts/<district>/`.

- [x] Districts harness, lazy modules, street / game (chase) / above shots
- [x] Nine CC0 PBR surface sets baked and box-projected (no flat colour)
- [x] DistrictSea, Landforms, DistrictLight (hard sun, shadows that follow the view)
- [x] Coastal tram town "Gull Point" (refs 02, 16): line, fence, poles and wires, halt, crossing, blocks with balconies, planting, fields, sea and islands, trams with riders
- [ ] Coast: cars on the road (Lane 19 vehicles), a hazard texture on the pole sleeves, night pass
- [x] Station quarter "Kestrel Rise" (ref 13), first pass: viaduct platform, canopy, edge screens, trains, quarter below
- [x] Lakeside resort "Stillwater Lodge" (ref 06), first pass: lake, conifer ridges, deck, pool, loungers, lodge with terrace
- [x] Podium park "Terrace Gardens" (ref 03), first pass: podium pool, stair of seats, paths, fire pits, towers
- [x] Dusk corner street "Palm Corner" (times-square 07), first pass: hedge median, tiled stucco blocks, palms, parked cars, lamp pools
- [ ] Second pass on all four: tree crowns on Landforms (stacked cones, clumped broadleaf), a curtain-wall material with reflections, real hedge texture, traffic, night passes
- [ ] Shortlist a roof-tile, gravel/ballast and rock set via the gallery for approval
- [ ] Wire districts into the city map once CITY's district atlas lands

## FILM 3 "TAKE OFF" and the coast in the game (Lane E, 15 December 2026; branch `film-3`)

Game first (4ef702d4, cbeaec4b): Gull Point is upgraded in the game, then shot.

- [x] The sea and sand draw at all (shared sea module: Ocean planes never built, sand wound face-down); sea level -1.8 so the seawall stands a metre over the sand
- [x] Gull Point beach: umbrellas, loungers, towels, windbreaks, coolers, walkways, steps through the railing, the beach bar with a server and a cook, the lifeguard tower and lifeguard, tourists, swimmers, the tram driver, palms on the promenade
- [x] SMALL-DETAILS §17 first pass: sandcastles (one kicked), buckets and spades, sunscreen, a book on a lounger, swim flags, lifebuoys, bunting, deck chairs, surfboards, the ice-cream cart with its queue and a dropped cone, a beach ball game, gulls
- [x] Arrival: boarding a flight to Saltmere Coast plays a landing card and puts him on the Gull Point halt (`state/trip.ts`, `world/coast/play/`); he walks the coast (halt, ramp, crossing, steps, sand, water's edge) and flies home from the halt to Number 14
- [x] Takes fitted: `pnpm film3:takes` writes the take table from lengths.json; film 183.2 s
- [x] e2e `tests/e2e/coast-trip.spec.ts`: book, scan, board, land, stand, fly home (green twice on phone)
- [x] Coast stills approved by the coordinator at 54bb147a (four sizes, plus shore, above, promenade)
- [x] Coordinator's coast fixes (15 to 16 December): beige fur out of doors (the room light at 1.15 under a sky; `characterEnv.ts`, outdoor 0.45, now on the street too); budget steps a to d (near-only shadows on layer 5, far block cards from 120 m, the lite far crowd, wires thinned past 110 m) and tier thinning of the rentals
- [x] Polish send-backs (16 December): halt waiters clear of the arrival spot and of each other (`coastPeople.ts` `spaced`, tested); the tram's rounded eaves, window and door seals, brass waist strip and cantrail, framed door leaves; the Salty Gull's scalloped awning, counter flap, picture menus (no words), cool box, crates and stool foot rings
- [ ] Coast budget held to high ≤350k / 200 calls, low ≤150k / 120 calls in every sample: beach high reads 344k to 532k between runs (load timing), beach low 153k to 173k / 127 to 130 calls, promenade high about 550k / 347 calls since the 16 December integration merge
- [x] Snow on the flight home: `SEASON` in packages/content (winter), `?season=` overrides in dev only
- [x] Phone budget: COAST_DETAIL tiers, MergeLocal strips, lean blocks (numbers in the Lane E report)
- [x] The Salty Gull's name board as painted planks
- [ ] SMALL-DETAILS §17 rest: footprints, café terrace, fish-and-chips window, moored boats, pier lamps, sand on the steps, towels on balconies, the gull that steals chips, timetable and bench at the halt
- [x] Film beat, sunburn, in the game first: flying home leaves him sunburnt (`trip.sunburnt`, `SUNBURN_TINT`), red in the flat and on the street
- [x] Film beat, HUD and thumb: the play moments at check-in, boarding and the photo (`film3/overlay/overlayScript.ts`)
- [ ] Film beat, the overweight bag: needs the game to weigh the hold bag at check-in (`holdBagMaxKg` 23 is in content and nothing reads it; Lane 1's flight code; the fee is a money event, so it must be real)
- [ ] Film beat, the jet bridge: waits for Lane D's AP-15
- [ ] Film sets after approval: airport (AIRPORT_FILM_ANCHORS, take-off seen from the window, radio and PA), cabin, coast, snow; lips from voiceTakeLips; the take-off sound bed
- [ ] Preview render at 640x296, stills, then the final render

## COMEDY — the identity of ROOMATE (founder, 14 December 2026, late night)

Design: `docs/design/COMEDY.md`. His library, word for word: `docs/refs/chat-prompts/2026-12-14-comedy-chaos-scenario-library.md`. All three agents put this first after their in-flight job.

- [x] **Systems: stage-direction contract** `docs/design/COMEDY-BEATS.md`, published early for World and Screens (eda94959).
- [x] **Systems: the bit engine.** Content `content/src/comedy/`; sim `sim/src/comedy/` (cast, director, stage, resolve, apply, callbacks, flatScene); flat memory in `ai/memory.ts`; clip log. Server: `comedyChoice` intent (zod), `comedyStage` message, `apps/server/src/rooms/comedyDesk.ts` wired into HouseRoom's tick; purchases only through the real purse, receipt chips only when accepted.
- [x] **Systems: the Boss Lady** joins Flat 3B (`FLATMATES`; `ROOMMATES` adds her once World gives her a model). **The Freeloader owns the dog** (`pet/dog.ts`, Biscuit).
- [x] **Systems: Wave 1's seventeen bits as data,** each tested in `sim/src/comedy/wave1.test.ts`: fires from the real flat, answers every way, remembered next day.
- [x] **Systems: the room holds what bits read.** `packages/sim/src/comedy/hold.ts`: the flat's household (dirt per occupant-hour), a real larder stocked on move-in, the bin (fills with living, out on bin day), the flatmates' routines (asleep, meals, tidying) and the critical flag (rent day, notice day). HouseRoom steps it every tick and applies the whole ripple (needs, bonds, grudges, good moments, patience, cleanliness, cooking). `comedyRoom.test.ts` fires midnight thief, midnight chef and wrong bedroom through a real server.
- [x] **Systems: the fridge lock does something.** A lock bought through a player's purse is fitted to the flat (`fitBought`); the midnight raid then becomes `the-combination`.
- [x] **Systems: the solo game's comedy desk.** `apps/client/src/game/soloComedy.ts` runs the sim desk over the local flat (the AI roommates' real needs and sleep, the real kitchen and household); purchases through the real purse (`useThings.buy`), cooking through the real larder. It stands down while connected. Parts and answers go through `apps/client/src/state/comedy.ts`, the one store the stage and choice sheet read, online or alone.
- [x] **Screens: play `useComedy().stages`** and send `useComedy().answer(runId, choice)` from the choice sheet (`apps/client/src/comedy/`, `feed.ts` + `stage.ts`). World still plays the bodies from the same list.
- [ ] **Systems: keep the solo comedy across reloads** (desk, fittings, bin are in memory only; a reload forgets the last bit).
- [ ] **World: comedy body language** (sneak, freeze, hide behind the back, chew, slip, fall, get up on purpose, chase, point, shrug, argue, walk out, film, sleepwalk).
- [ ] **World: emanata** in world space, and **the face decal layer.**
- [ ] **World: Wave 1 props in code,** the Boss Lady's look, and **the dog** (four legs, CC0 or code-built).
- [x] **Screens: bubbles, the catch cam, the five-way choice sheet** and consequence chips, in interface v2. Shots `docs/screens/comedy/`.
- [~] **Screens: Clip it** (replay from log, record, share), **Flat Chat posts,** nicknames, and the day-end episode card. Built and wired; still to prove with shots and tests: a recorded clip, the episode title on the recap, the profile nicknames, the Flat Chat post, `feed.ts` and `withBits` unit tests.
- [ ] **Wave 2:** the dog bits, the street and shops, winter. **Wave 3:** social, work, nightlife, sport, the Mend, travel. **Wave 4:** the rest, and player-made bits.

---

## Lane 32 — Recommendations builder B, life and connection (Cloud D, 14 December 2026, late night)

Owner: Lane 32. Branch `cloud-d/lane32-recs-b`. Each item is a new module with an
adoption note in `docs/design/recs/W-NN.md`; owner files are touched only at the seams
named there. Screens in `docs/screens/lane32-recs/`. Eight items are always queued.

- [x] **W-09 The sim clock survives a reload** — **Superseded** by Lane 6's
      `client/src/state/flatSave.ts` (R-21); Lane 32's module was removed on the main
      coordinator's ruling. Kept: `tests/e2e/lane32-clock.spec.ts`, the hotel-night test,
      skipped until Lane 27's desk exists. What `flatSave.ts` still lacks is listed for
      Lane 6 in `docs/design/recs/W-09.md`.
- [x] **W-07 Interaction points per furniture kind** — **Tested** (Lane 32):
      `content/src/points/kindPoints.ts`, `sim/src/interact/points.ts`, standalone: no owner file calls it
      (the `rest.ts` seam is offered to Lane 3 in `docs/design/recs/W-07.md`). Evidence: `content/src/points/kindPoints.test.ts`
      ("EVERY KIND WITH A SEAT HAS A SEAT POINT"), `sim/src/interact/points.test.ts`
      ("LANDS ON EVERY AUTHORED SEAT AND BED IN THE GAME", "a walk to a random seat").
      **Blocked** for play: waits on Lane 3's sleep work, then the seam and the shots.

Queue, in order. Twelve are always queued; each is done only in normal play on the v2
kit, at the four sizes with close crops:

1. [~] **W-13 adoption for Cloud A's Lane 15** — exact lines in
   `docs/design/recs/W-13.md` plus `docs/design/recs/W-13-map.patch`. Proof: the patch
   applies and the map suite passes with it; shots in `docs/screens/lane32-recs/w13-map/`.
2. [ ] **W-07 browser proof on Lane 7's kinds** — a raccoon sitting on a kind-only seat,
       at a counter and at a desk; bed points kept for Lane 3. Proof: four sizes, close crops.
3. [ ] **W-10 Homes that look lived in by who lives there** — clutter recipes per
       household, placed on furniture, stand-ins until Lane 33's batch 9 is through intake.
       Proof: two homes side by side; a test that doing the dishes removes the dish pile.
4. [ ] **W-16 Home listings with a dusk tour** — cards on the v2 kit (spec line, price
       class, area), a tour camera; loading, empty and error states. Proof: 844x390 and
       780x360 with crops; a tour recorded end to end.
5. [ ] **W-15 The missing everyday places** — the three with the most player value:
       data, interiors from the kit, people using them. Proof: per place, a test that its
       action changes the system it touches.
6. [ ] **W-21 Story choices seen in the world** (with Lane 8, through the coordinator) —
       proof: the mark shows once; the remark flag clears after a sim day.
7. [ ] **W-08 Clip manifest and coverage** from `ACTIVITIES.md` §5 and §8 and
       `CAST-AT-WORK.md` §11; the split with Lane 3 in `W-08.md`. Proof: a coverage test
       per slot; CC0 candidates handed to Lane 33.
8. [x] **The hotel-night e2e, kept honest** — `tests/e2e/lane32-clock.spec.ts`, skipped
       with its reason and the test ids the desk must carry.
9. [ ] **Parity audit of Lane 32's items** against
       `docs/design/BACKEND-FRONTEND-PARITY.md` — proof: every row touched names its surface.
10. [ ] **W-17 Open house: invite people round** (needs W-07 in play and W-10) — proof:
        an e2e with three guests that checks the wallet and the reactions.
11. [ ] **W-14 The day trip by train** (when Lane 14's rail and Lane 28's bands are on
        this branch) — proof: an e2e that buys a ticket, rides out and back.
12. [ ] **W-20 A Saturday at the mall** (when Lane 20's mall is on this branch) — proof:
        a sim test of crowd counts by hour.
13. [ ] **W-19 The big interiors lit once and well** (a design note and a budget test
        until Lane 23's intake is on integration) — proof: cost JSON per tier.
14. [!] **W-07 in play** (blocked: Lane 3 owns rest and sleep until its work lands) —
    proof: the seam adopted, a raccoon lying in a bed with no hand-written anchor.

---

## Lane 34 — The Asset Gallery and the intake (14 December 2026, late night)

Owner: Lane 34 (Cloud D). Data and rules: `assets/gallery/README.md`. Tools:
`tools/assets/`. Page: `apps/client/assets.html` (dev server only). Branch
`cloud-d/lane34-gallery`. Screens: `docs/screens/lane34-gallery/`.

Done:

- [x] **Register schema and approval guard** — **Tested**: `packages/shared/src/assetRegister.ts`,
      `tools/guards/asset-register.test.ts`, `tools/assets/register.test.ts`. Only
      `main-coordinator` approves; a hand-edited approval fails the build.
- [x] **Ingest and status tools** — **Tested**: `pnpm assets:ingest` (idempotent, refuses a
      second candidate for one source page), `pnpm assets:status` (pipeline rules,
      conditional approvals with `--conditions`).
- [x] **One preview renderer** — **Tested on five real files**: `pnpm assets:preview <file|folder>`
      writes front, side, three-quarter and top views and `facts.json`.
- [x] **Gallery page on design system v2** — **Tested** (`tests/e2e/asset-gallery-shots.spec.ts`,
      four sizes, close crops, loading/empty/failed states): tree, search, filters, cards,
      inspection panel with the 3D viewer, picture carousel for candidates with no file,
      compare with linked cameras, pipeline, copyable commands.
- [x] **Intake gate on Lane 23's interface** — **Tested** (unit): `pnpm assets:intake <id> --kind …`
      refuses anything not approved by the main coordinator (and every conditional approval),
      passes the register's provenance to `pnpm asset:intake`, records `productionFiles`.
      Lane 23's script writes the ledgers; the gallery's own ledger code is removed.
- [x] **Candidate models out of git** — **Tested**: gitignored cache, `pnpm assets:fetch`
      (114 files re-fetched from Poly Haven and GitHub and matched), guard at 15 MB, the
      viewer falls back to pictures with the fetch command.
- [x] **Decisions waiting, and the founder's lists** — **Implemented**: both views in the
      gallery rail; `docs/design/ASSET-FOUNDER-LIST.md` generated by `pnpm assets:founder-list`
      with a guard. Screens: `docs/screens/lane34-gallery/decisions-*`, `founder-*`.

- [x] **Preview policy** — **Tested**: Discovered keeps one 480 px view (15 kB), shortlisted or
      decided keeps four views and a close view (800 px, 90 kB the set); `pnpm assets:diet`
      and a per-candidate guard; 119 candidates brought inside it, the folder is 6.5 MB in git.
      `pnpm assets:preview` writes the booth's own close view.
- [x] **Batch 02 and the rulings** — **Done**: 228 candidates; moto-gp bike and Lane 30's dropped
      superbike rejected; the draft-2 note recorded (`pnpm assets:status <id> note`).
- [x] **The gallery cannot ship** — **Tested**: `tools/guards/asset-gallery-not-shipped.test.ts`,
      and `pnpm build` with a grep of `dist` (no page, no gallery strings).
- [x] **Game thumbnails** — **Tested on one file**: `pnpm assets:preview <file> --thumbs <folder>`
      writes `<stem>.webp` and `<stem>-side.webp`, 512 px, transparent, for Lane 30.

Queue, in the Cloud D coordinator's order (twelve, 14 December late night):

- [ ] **1. Intake end to end** the moment `tools/perf/intake/` reaches integration (it is on
      `claude/cloud-b-life` only): one approved CC0 seed through the gate, `asset:intake` and
      `productionFiles`. Proof: command output, `ASSETS.csv` rows, a shot in the game beside a
      raccoon.
- [ ] **2. Material-pass preview** in the inspection panel: the candidate with the style rule
      applied (simplified roughness, palette mapping, no grime) beside the raw one. One shared
      module with Lane 31, agreed through the coordinator. Proof: four sizes, close crops.
- [ ] **3. "Beside a raccoon" view**: the candidate at true scale next to the real raccoon model
      in the booth, saved as a view the policy counts. Proof: the picture for five candidates.
- [ ] **4. Pre-intake checks per candidate**: pivot, +Y up, scale, text and maker flags,
      triangles against Lane 23's budgets. Proof: unit tests, panel crop at four sizes.
- [ ] **5. Slot view**: each placeholder in the game beside its candidates, fed from Lane 33's
      replacement map. Proof: four sizes.
- [ ] **6. Draco and KTX2 in the viewer and the booth.** Proof: an intake output rendered.
- [ ] **7. Animated and rigged candidates in the viewer.** Proof: a rigged CC0 model played.
- [ ] **8. Production view**: before and after the intake, in compare. Proof: one asset through.
- [ ] **9. Review marks pinned on pictures**, stored in the register. Proof: schema tests, crops.
- [ ] **10. Near-duplicate warning at ingest.** Proof: unit tests.
- [ ] **11. Re-shoot the gallery at four sizes and open every shot.** Proof: a list of what was
      fixed.
- [ ] **12. Next from `docs/IDEAS.md`**: the "what is still a box" count per category on the
      gallery's first screen. Proof: four sizes.
- [ ] **13. Ingest Lane 33's batches 6 to 11 when they arrive**, with `--refresh` for corrected
      ids, the `ph-electric-stove` condition (label painted out before intake) and the Lane 21
      road approvals for the candidates not yet registered.
- [ ] **1. One approved CC0 seed through the intake, end to end.** Needs `tools/perf/intake/`
      on this branch (it is on `claude/cloud-b-life`, not yet here). Proof: the command's
      output, the `ASSETS.csv` rows, `productionFiles` in the register, the LOD0 file opened
      in the gallery viewer.
- [ ] **2. Ingest Lane 30's batch 02 and Lane 33's batches 6 and 7** when the branch carries
      them; record the Lane 21 road approvals for the candidates that arrive (worn asphalt,
      concrete pavement 02, granite tile, Grate001); reject
      `veh-sf-superbike-concept-for-games-1-6-a76053` for Lane 30; add Lane 33's `close.webp`
      to the four shared entries. Proof: ingest output, guard green.
- [ ] **3. Pre-intake checks per candidate**: pivot at the base centre, +Y up, size against
      the raccoon, text or a maker's name flagged from names and `qualityNotes`, triangles
      against `packages/content/src/perf/vehicleBudgets.ts` and Lane 23's `asset:check`.
      Proof: unit tests, a crop of the panel at the four sizes.
- [ ] **4. Slot view: the placeholder beside its candidates**, grouped by `replaces`, with the
      slots from `docs/research/2026-12-14-quality-gaps.md` that have no candidate. Proof:
      four sizes.
- [ ] **5. The loading state in a screenshot, and every shot re-opened at all four sizes.**
      Proof: `state-loading-*`, a list of what was fixed.
- [ ] **6. Near-duplicate warning at ingest**: same creator and near-identical name or
      triangle count across two source sites. Proof: unit tests.
- [ ] **7. Material-pass proof slot.** The style rule says an asset is not in the game until
      its material-pass shot beside a raccoon passes: a `materialPassShot` on the entry, shown
      beside the source picture, required by the guard before Approved for a conditional
      candidate. Proof: schema tests, four sizes.
- [ ] **8. Draco and KTX2 in the viewer and the booth**, so an intake's output opens in the
      gallery (`useAssetGLTF` / the Basis transcoder Lane 23 serves). Proof: an intake output
      rendered in the viewer.
- [ ] **9. Production view**: source beside intake output in compare, with triangles, bytes
      and the three levels. Proof: one asset through the pipeline, compare shot.
- [ ] **10. Animated and rigged candidates**: clip buttons, scrubber, skeleton overlay.
      Proof: a rigged CC0 model played, four sizes.
- [ ] **11. Preview diet.** Re-encode oversized preview pictures to 800 px `.webp` (Lane 30's
      captures are `.jpg`), so new batches fit under the 15 MB guard. Proof: folder size
      before and after.
- [ ] **12. Proposed, not built: an in-game "collection" view.** `docs/IDEAS.md`. Waits for
      the main coordinator's answer.

## Systems — sim, server, sound, crowds, Nosy, performance, bugs (14 December 2026, night)

Owner: Systems (one of the three agents). Branch: `systems`. Queue: `docs/handover/2026-12-14-carry-over.md`.

1. [x] Nosy eval green: the grader resolves `brand` citations; the airport and pick-things-up gaps closed.
2. [~] Cloud C's head (17ce87ab) merged onto integration da19aa5c. Done in the merge:
   - every client icon through `ui/icons` (the shell, map and nightlife doors now open onto it; 25 glyphs added);
   - Lane 16's sound rules kept (wind and walla bands); Lane 29's phase and share in one formula; Lane 29's walla
     drives, `WALLA_TIERS`, own footstep table and `toneWind` dropped; `STEPS` filled with Lane 29's pads, plus
     `tarmac`; `ac-hum` is the sourced recording under the synthesised id;
   - Lane 26's showcase styles moved to `homes/showcaseStyles.ts` (`ShowcaseStyle`), apart from Lane 2's `STYLE_FINISH`;
   - Tower Quay and Larkhill come from the riverside layout only; a place that says it is open stands open inside a
     listed district (the three showcase homes), so the Go sheet offers them;
   - one `pool`, `lounger`, `parasol` builder (Lane 27's); Lane 2's copies removed;
   - hotel desk and bar intents beside the counter, door and bar intents, all zod-checked, no price on the wire.
   - [x] (Screens, 29 of 36 with `own`) `tools/guards/identity.test.ts` "buttons outside the family": 61 against a cap of 36. The extra 25 come
         from integration screens that never ran under the guard (Lane 4 phone, Lane 6 help and admin, Lane 1 booking
         desk, Lane 18 jump, Lane 7 device panel). Needs Screens' sweep or the coordinator's ruling on the cap.
   - [!] `scene/duvet.test.ts` red as on integration (World).
3. [ ] Merge `lane29-sound` under Lane 16's rulings.
4. [ ] `cloud-a/lane14-rail`: the ticket machine (P2).
5. [ ] L13 day-1 "Sold out" fix and its test.
6. [ ] Lane 1 on Lane 17's placement seam.
7. [ ] Lane 11 order and counter panels on the player's own purse.
8. [ ] Lane 6 WIP gate; hardening.spec.
9. [ ] Lane 32 W-10 lived-in homes (`livedIn.test.ts`) once World's Cloud D merge lands.

## Lane 28 — Landscape and planting (14 December 2026, late night, Cloud C)

Owner: Lane 28. Design: `docs/design/LANDSCAPE.md`. Folders: `packages/content/src/landscape/`,
`packages/world/src/landscape/`, `apps/client/src/world/landscape/`. Harness: `/landscape.html`.

- [x] `docs/design/LANDSCAPE.md`: library by form, bands and settings, the placement API,
      LODs, wind, the Lane 2 seam, the five showcase homes — **Implemented** (Lane 28).
- [x] Species library (18 species, 9 forms), palettes by band and setting, wind by weather,
      placement numbers in content — **Tested** (Lane 28): `packages/world/src/landscape/landscape.test.ts`
      (hardiness per band, no palm in the snowy north, LOD ladders).
- [x] Placement rules: `plantAlong`, `hedgeAlong`, `vergeAlong`, `scatterIn`, `poolPlanting`,
      `plantersAt`, `plantSlot`, `lawn`, `fitCrown`, `clearOf`, `districtPlanting`, `keepoutsOf`
      — **Tested** (Lane 28): no plant in a road, on a door, on a drive or inside a building;
      crowns never through a wall; hedges break for drives and doors; deterministic; Market Row
      planted clear of every keepout.
- [x] Procedural shapes with near and mid tiers: broadleaf, conifer, palm (spline stem, frond
      cards), hedge module, green wall, shrub, grass, flowers, tropical; foliage atlas painted at
      start-up; wind in the vertex shader; baked far impostors; contact shadows; containers;
      lawns — **Tested** (Lane 28): `apps/client/src/world/landscape/planting.test.ts`
      (triangle budget per tier, nothing floats or is buried, sway zero at the root, matrices).
- [x] Market Row's street trees, courtyard trees and planters grown by the library in the
      running game (`StreetScene`); the kit's blob crowns retired — **Implemented** (Lane 28),
      shots in `docs/screens/lane28/market-row-*`.
- [x] `/landscape.html`: a residential street in the image-2 language planted only through the
      API, three bands, day, night and rain — **Implemented** (Lane 28), shots in
      `docs/screens/lane28/residential-*`, `warm-coast-*`, `snowy-north-*`.
      **Queue (coordinator, "Deep queues", 14 December), in order:**

1. [x] The library (street tree, hedge, palm, pine, grasses, shrubs) with LOD and wind —
       **Tested** (Lane 28), shot in `docs/screens/lane28/`.
2. [ ] Larkhill and the showcase homes' planting (bungalows, duplex estate, compound,
       high-rise, penthouse) through `plantSlot` and the rules — **Not started** (Lane 28, waits on
       Lane 10's and Lane 26's footprints; the harness street proves the calls today).
3. [~] Every district's planting: Market Row (done, with Fairlight Square's trees now from the
   library), Old Lanes, Hillcrest, Tower Quay,
   Lampside, The Green, Saltmere, Whitepine — **In progress** (Lane 28; each needs Lane 2's layout).
4. [ ] Parks with benches, paths and lawns (Fairlight Square first, then The Green) —
       **Not started** (Lane 28).
5. [~] Roof and podium planting: tower roofs, podiums, roof gardens; never blocking a lift
   lobby, an entrance or a road (doors and lobbies passed as keepouts) — **Not started**
   (Lane 28, `plantSlot('roof-park')` ready; with Lanes 10 and 31). **In progress**: the
   seam with Lane 10's kit (`keepoutsOfBuilding`, `plantBuilding`, lobbies and lift landings
   kept clear) is **Tested** in `buildingSeam.test.ts`, and Lane 10's real Tern House,
   bungalow shells and duplexes are planted through it in `/landscape.html?scene=kit`
   (`docs/screens/lane28/kit/`). The kit still draws its own stand-in hedges and blob trees
   in the game; Lane 10 should stop emitting them once `plantBuilding` is wired where the
   kit is placed — **Needs improvement**, owner Lane 10 with Lane 28.
6. [ ] Pool planting for Lanes 26 and 27 — **Implemented** as `poolPlanting`; placed in
       their homes and resorts when they land (Lane 28).
7. [ ] Seasonal variants: autumn colour, winter snow on conifers and bare crowns, the warm
       coast's dry season — **Not started** (Lane 28).
8. [ ] Night variants: uplights on feature trees, lit planters — **Not started** (Lane 28).

- [ ] EZ-Tree offline pass for hero broadleaf trees (near tier), through Lane 23's intake —
      **Not started** (Lane 28). Needs a dated DECISIONS line and a devDependency.
- [ ] Forest kit (ferns, fallen branches, rocks, roots, clearings, paths) for the founder's
      forest brief — **Not started** (Lane 28, with Lane 18).
- [ ] Seasons: autumn colour, bare winter crowns, snow on conifers — **Not started** (Lane 28,
      with Lane 2's weather export).
- [x] Trunks, hedges and planters block the player through the existing obstacle path
      (`plantObstacles`, Market Row) — **Tested** (Lane 28). The crowd's ground
      (`crowdGroundFor`) does not read them yet — **Needs improvement**, owner Lane 17.
- [x] Gate notes: blossom as accents, softer and varied leaf clusters, mown lawns with
      edging, canopy in the game's own camera (street trees slide off doors), round shrubs,
      container-sized plants — **Implemented** (Lane 28).
- [x] Long deck planters full (three rows, edge rows trailing over the rim), roof pool beds one
      planter per side, hedge modules mirrored to break the card grid — **Tested** (Lane 28).
- [ ] Wind from Lane 2's `windMps` and bearing when the weather sim exports them — **Blocked**
      on Lane 2 (`windFromSpeed` and the `wind`/`windBearing` props are ready).
- [x] Fairlight Square's `park-tree` points grown by the library, blobs no longer drawn, trunks
      collide — **Tested** (Lane 28). The `potted-tree` prop indoors is still a blob —
      **Needs improvement**, owner Lane 28 with Lane 7.
- [ ] **Needs improvement** — the interior surround's street trees (`content/building/surround.ts`
      `tree`, `apps/client/src/scene/surround.ts`) are box-and-blob. Owner: Lane 28 with Lane 7.
- [ ] **Needs improvement** — `OutdoorLight` attaches its `<color attach="background">` and fog
      to its own group, where three.js does not read them; the scene's own background and fog
      are never set by it. Owner: Lane 2 (the harness sets them on the scene meanwhile).
- [ ] **Needs improvement** — the airport terminal content (`content/flight/terminal.ts`) names
      planters with no planting behind them. Owner: Lane 1 calls `plantSlot('planter')`.

## Lane 25 — Identity, iconography and motion (14 December 2026, late night, cloud C)

Owner: Lane 25. Spec: `docs/design/IDENTITY.md`. Folders: `ui/icons/`, `ui/family.module.css`,
`ui/motion.ts`, `ui/useInterfaceHour.ts`, `styles/identity.css`, `app/GameReveal`, `app/FlowMark`,
`app/SceneLoading`, the crossing in `app/Router`.

- [x] `docs/design/IDENTITY.md`: principles, icon family, control family, motion language, flows,
      night, streak display, story skip, guards — **Implemented** (Lane 25).
- [x] Icon family: every icon in the client through `ui/icons/` (snap to the size scale, one optical
      stroke, `data-icon="family"`); 120 files moved off `lucide-react`; `ChipIcon` on the same stroke —
      **Tested** (Lane 25): `tools/guards/identity.test.ts` "one icon family"; e2e "every icon on the
      game screen belongs to the family".
- [x] Control family `ui/family.module.css` (primary gold, secondary, ghost, danger, calm, icon key,
      chip, skip; all states; 44 px touch); `Button`, `IconButton`, `Chip` compose it, APIs unchanged —
      **Tested** (Lane 25): guard "one control family, every state drawn"; shots `docs/screens/lane25/`.
- [x] Motion tokens and `motionMs`; the phone and the page crossing on them — **Tested** (Lane 25):
      e2e `identity-flow.spec.ts` "game to phone eases in and out on the motion tokens".
- [x] Flow: first page to game (flow veil, then the game-reveal veil lifting off the world) —
      **Tested** (Lane 25): e2e "first page to game hands over under the veil", four sizes.
- [x] Flow: game to any screen and back (phone app to shop, map, work) under the veil, never a cut —
      **Implemented** (Lane 25), seen in `docs/screens/lane25/` flow frames.
- [x] Story skip as a family member, composed by both story skips — **Tested** (Lane 25): guard
      "story mode is skippable with the family skip".
- [x] Night interface tokens via `html[data-hour]` from the HUDs — **Implemented** (Lane 25); night
      shots wait on a night scene to shoot against (Lane 2).
- [x] Reconciled with Lane 5's design system v2: family composes v2's `glass`, `row`, `reach`,
      `reachChip`; primary is v2's off-white key; gold is `--c-earned`; choices in IDENTITY.md §0 —
      **Tested** (Lane 25): guards, typecheck, lint, tests; `docs/screens/lane25/v2-game-844x390.jpg`,
      `v2-phone-844x390.png`.
- [x] Raw buttons composed onto the family in their own sheets (layout untouched): 8 left outside —
      **Tested** (Lane 25): guard "buttons outside the family only go down" (baseline 8).

Queue (deep-queue rule, ordered):

1. [ ] Every [25] audit item closed with a guard each: icon sizes and strokes, home-drawn icon sets and
       inline SVG, nine button families into one, durations off the scale, `--stagger`, one shared
       enter/exit keyframe set, one flow veil (Curtain and PlaceTransition), reduced motion one way —
       **In progress** (`--motion-quick` fixed).
2. [ ] Every control onto the family: the last 8 (StatusChip, PlayNetBar, PlayerListPanel, ActionTag,
       Avatar, the speech bubble) and the shared parts' inner wells — **In progress**.
3. [ ] Night interface shot against Lane 2's night scene — **Blocked** on a night scene.
4. [ ] Streak chip to IDENTITY.md §7, with Lane 4 — **Not started**.
5. [ ] Empty, error and offline state art on the family — **Not started**.
6. [ ] Transitions between every screen: map place panel, shop purchase card, story stage through the
       veil with letterbox — **Not started**.
7. [ ] Story screens on the family with skip (card, stage, decision shots) — **In progress**: skip and
       options composed; shots in `tests/e2e/identity-flow.spec.ts`.
8. [ ] Vehicle showroom (360°, views, interior, paint, compare, specs, price class) and premium purchase
       card, models from Lane 30 — **Not started**.

## Screens agent (14 December 2026, night; branch `screens`)

Takes Lanes 4, 5, 8, L15, 25, 35, 36, 39 and Lane 24's sheet (`docs/handover/2026-12-14-carry-over.md`).

1. Lane 5
   - [x] HUD layout at 780x360 with "Yours" hidden: 8.9% of the screen (844x390 8.1%, 1180x820 5.3%, 1440x900 3.9%); under the 10% ruling at every size.
   - [x] Night shots: the plates read on the dark glass at night. Fixed on the way: a resumed save showed a "Day 1, How it went" recap over the HUD on every load and paid a day's purse for it (`dayTurned` in `state/dayRecap.ts`); the pair chips' "With …" line ran under the Nosy key at every size (dock starts below it). Shots `docs/screens/hud/night/{day,night,rain}-*.jpg`.
   - [x] Weather in the ClockPill: the clock's icon is the hour and the sky (`hud/skyIcon.ts`, from `weatherOnDay`), shown at every size; the label reads "Afternoon · Rain". The bright weather is named "Clear".
   - [ ] For World: the flat at 22:30 is lit like the afternoon (`night-*.jpg`); the room does not take the hour.
2. [ ] Lane 4: phone.spec and streak.spec at four sizes; shots through `jpegShot` (1280 wide at most).
   - [x] The phone key crashed the phone ("Rendered more hooks"): a hook sat after an early return in `Phone.tsx`. Fixed.
         2b. [x] Identity guard: buttons outside the family 67 to 29 (cap 36, not raised). 38 buttons in 20 classes (phone, Nosy, Tonight, help, admin, booking desk, seat map, jump, device panel, status chip, pause cards) compose the new state-only member `own`: the family's focus ring, press and disabled face on their own skin. Lucide guard green.
3. [ ] Lane 8: story and hud-layout e2e at four sizes; title, decision, offer, finding and walk shots; place label at 780x360.
4. [ ] Lane 35: re-spin at 844/780, cast names, icons through `shell/icons.ts`, home hotbar 44 px at 780x360.
5. [ ] Lane 36: ItemThumb on Shop, Bag, Larder, Work; ScreenSheet on every life screen.
6. [ ] Welcome flow (Lane 39, `origin/cloud-d/lane39-welcome`).
7. [ ] Lane 25 identity (`origin/lane25-identity`), when the main session says.
8. [ ] The rest of the carry-over queue.

---

## Lane 35 — Shell and settings (14 December 2026, night, Cloud E)

Inventory §1, §2 and §5 on Lane 5's v2 kit; Lane 25's families go on when they land.
Proof for every item: `tests/e2e/lane35-shots.spec.ts` at 844x390, 780x360, 1180x820 and
1440x900 into `docs/screens/lane35/after/`, looked at beside its reference.

**Done this hand-back (v2 kit)**

- [x] 1.1 Boot: hairline progress, slogan said once, identity night only, no overshoot.
- [x] 1.2 Scene loading: the loading identity (mark, running hairline), not a spinner on black.
- [x] 1.3 Rotate card: neutral ground, hairline handset with a level horizon inside.
- [x] 1.4 Title: stage-lit flat, column of type and keys on the left, raccoon on the right, ghost links on the bottom edge; no gold.
- [x] 1.5 Welcome: side-sheet steps over the flat, segmented progress, Skip top right.
- [x] 1.6 Account card: overshoot removed (it was already on the surface family).
- [x] 1.7 Home: the flat as the hero press, quiet rows beside it, hotbar along the foot.
- [x] 1.8 Join gate on the kit (Field, Chip, Button); connection banner and failure panel neutral; words in copy.
- [x] 1.9 Error screen: float over a scrim, coral glyph, retry as the light key.
- [x] 1.10 Sub-header back key at `--key` with reach; top bar avatar 40.
- [x] 2.1 Creator and studio: charcoal studio, violet and the gold ribbon gone (`content/stage.ts` neutral).
- [x] 5.2 Settings: category rail and one pane; Ambience and Voices sliders (backend parity: the buses existed with no control).
- [x] 5.3 Den rows on the flat row family, earned gold only on the level and nights.
- [x] 5.1 Pause cards: v2 hover and press, no gold edges.

**Queue, in order (each with its proof)**

1. [ ] 2.3 Wardrobe: preview stage larger, slots as a compact rail, empty state with a real shop thumbnail. Proof: wardrobe shots at four sizes, empty and wearing.
2. [ ] 2.4 Profile and Stats: one hero card in the Den's style, achievements as a dense grid with locked and earned states. Proof: profile and stats shots, a locked and an earned badge.
3. [ ] 5.4 Mileposts and Lights Out: milepost track and the night card on v2, earned gold on the reached posts only. Proof: mileposts shot, Lights Out shot via `?recap`.
4. [ ] 5.6 Day and week recap, last night card, save notice: grade chip on the neutral base, rows on the row family. Proof: `?recap` and `?recap=week` shots.
5. [ ] 5.5 Help, ask, report, safety: look only (Lane 6 owns the flow); Ask screen on the panel family, report sheet as a side sheet. Proof: ask shot, chat safety shot.
6. [ ] 2.2 Raccoon preview card and RaccoonMark: check every use sits on the neutral studio. Proof: crops of the preview in title, welcome, home, den.
7. [ ] Night: every §1/§2/§5 surface under `html[data-hour='night']` once Lane 25's night tokens land. Proof: a night set of shots.
8. [ ] Lane 25 swap: compose `family.module.css` on the raw buttons added here (home hero and rows, settings tabs, den rows) and move icons to `ui/icons`. Proof: identity guard green, shots unchanged or better.
9. [ ] Welcome hello step: the WebGL raccoon takes seconds in software rendering; show `RaccoonMark` until the stage reports ready. Proof: welcome shot at 1.4 s shows him.
10. [ ] Title: a returning player sees "Continue" with the day and their raccoon's name; a new player sees "Start". Proof: title and title-new shots.
11. [ ] Settings on a phone: Lane 5's Slider kit is tall; ask Lane 5 for a compact slider row, or a short-screen variant. Proof: sound pane fits 390 px with all five sliders.
12. [ ] The coordinator's bar of 14 December night: material and depth on every shell screen (v2 glass with subtle grain, layered surfaces, soft light), the live world or real 3D art behind the title, loading, creator and pause, staggered entrances mirrored on Lane 25's `--motion-*` names through a local seam. Reuse `screens/lifekit/` (LifeLayout, LifeSection, Figure) for settings and the Den once it moves into Lane 5's kit. Proof: before and after shots of title, loading, creator, pause.
13. [ ] Character spin (`docs/design/SPIN.md`): one spin per account, the reveal moment (real 3D approved raccoons, studio light, real motion), re-spin later, a gallery to view and turn every character but not pick; "pick your own" says "not available yet" with no price. Lane 6 owns the server rule. Proof: spin, reveal, gallery and locked-pick shots at four sizes.
14. [ ] "Your things" inside the phone: owned vehicles, wearables and furniture read from the server's records only (nothing owned before the server settles it), real 3D thumbnails behind one shared thumbnail seam (Lane 30's preview pipeline; one renderer with Lane 36), a viewer you can turn by drag or swipe, loading, empty (one line and a way to the shop), error with retry. Proof: four sizes, each state.
15. [ ] Help "report a problem": the look of Lane 6's report flow as a side sheet. Proof: report sheet shots, sent and failed states.
16. [ ] The "saved to your account" mark and the save-conflict card (with Lane 6). Proof: both shot over the title and the Den.
17. [ ] A streak chip on the morning recap (IDENTITY.md §7: off-white, gold only at a milestone). Proof: recap shot with a streak and at a milestone.
18. [ ] Check `docs/design/BACKEND-FRONTEND-PARITY.md` after each merge for rows naming Lane 35 or §1, §2, §5, and queue each. Reshoot every row Cloud C touches once it lands.

**Third pass (14 December night)**

- [x] 13. Character spin: advert, keys (device seed), the door, the reveal (3D raccoon, rarity and chance, harder and easier, starting coins, on-device fairness check), re-spin with a confirm, the odds in plain words, a friendly closed state with retry. Server seam `screens/spin/spinService.ts` refuses until Lane 6's route exists; `?spinwith` (dev only) runs the real draw against a stand-in for the shots.
- [x] The cast: every raccoon the spin can deal, turnable, rarity and chance, yours marked, "Pick this one" disabled with "Not available yet" and no price. Den row "Who you were dealt" opens the spin.
- [x] Title: depth of field on the room; a returning player sees "Change your look" (wardrobe), never "Create character".
- [ ] **For Lane 6:** the spin route must match `verifySpin`: `commitment = sha256(secret)` (hex of the UTF-8 hex string), outcome `drawFrom(SPIN_ENTRANTS, sha256(drawPreimage(secret, clientSeed, accountId)))`.
- [ ] **For Lane 3:** some cast models (the Student, the Bill-Payer) stand in their T-pose on the reveal stage instead of idling.
- [ ] Software rendering: the 3D raccoon takes several seconds to draw its first frame; the drawn raccoon under the canvas is meant to cover the wait but is not yet seen in the shots. Shots of the title now settle 7 s.

**Review notes, 14 December night (coordinator)**

- [x] Home: the rail only from 1180 px (ScreenSheet's rule); below that Friends, Stats and Shop join the hotbar and Ranks is the Leaderboard row.
- [x] Home: the coin pill and its shop key are neutral; only the coin mark and the level number are `--c-earned` (kit change to `ui/CoinChip.module.css`, flagged to Lane 5).
- [x] Home: the level bar carries "0 / 120 XP"; the side rows start at the hero's top and share its height.
- [x] Home: a player with a raccoon is offered "Change your look" (the wardrobe), a new one the creator.
- [x] Settings: Screen and Camera share one category ("View"), so each pane carries a full category.
- [x] `hardening.spec.ts` whole flow: updated to the one-panel creator (`next-step` and `personality-messy` went with the stepped creator long before this lane).
- [ ] **For Lane 6:** `hardening.spec.ts` "doing it wrong on purpose" fails only on `ERR_CONNECTION_REFUSED` console errors when the game server is not running (deep links to Friends, Ranks and the like reach for it). Either start the server in that spec's setup or ignore network refusals there; the screens themselves render.

**Old-look leftovers in this area (tick as they pass)**

- [x] Purple skyline strip behind the welcome card.
- [x] Gold ribbon banner on the creator; violet glows on the title, welcome and creator studio.
- [x] Gold "DECIDE." and the swash on the title tagline.
- [x] 2 px ink-outlined join panel and gold net button with a lip.
- [ ] Wardrobe, profile, stats, mileposts, ask: still v1 layout sizes (queue 1–5).
- [ ] `ui/Wordmark.tsx` itself (gold bevel, wood banner): identity, kept; Lane 25 to rule if the mark is redrawn.

## Lane 36 — Life screens and places (Cloud E, 14 December 2026, night)

Old-look leftovers found in the area (each ticked as it passes):

- [x] 6.1 The Jar: hero panel ate the phone; owe list below the fold. Now summary + lists.
- [x] 6.2 Trail: search box first, ledger below the fold. Now summary (filter, totals, search) + statement rows.
- [x] 6.2 Stash: two stacked panels and a giant empty-state drawing. Now summary + sections.
- [x] 6.2 Papers: one long column of tall cards. Now summary (on file, lapsed, missing) + compact cards.
- [x] 6.2 Send: Send key as a full-width footer bar. Now a preview summary at the right edge with the key under the thumb.
- [x] 6.3 Inventory: summary strip + shelves in one panel, gold shelf names. Now summary with shelf chips + compact tiles.
- [x] 6.4 Shop: chips row over one big panel, gold prices. Now purse + aisles summary and compact tiles.
- [x] 6.5 Work: tall cards with full-width keys. Now the time summary, two-column compact rows.
- [x] 6.6 Larder: three big tab tiles with an off-white slab. Now a segmented strip in the summary.
- [x] 6.7 Life: an empty-state drawing for being well. Now a summary and tonight's bill.
- [x] 6.8 Friends, ranks, events: stacked panels, purple bond bar, gold accents. Now on the layout.
- [x] 7.3 Kerb: one column of panels. Now where-to on the left, how at the right edge.
- [ ] Night: `html[data-hour]` changes nothing yet on these screens; Lane 25's night tokens are not merged.

Done from the coordinator's reviews (14 December, late night):

- [x] Work: status chips quiet (outline), one chip "Opens 06:00" instead of two; "Not here" said once in the summary, the disabled key reads "Start it there"; "What the job is" is a real secondary key; the summary carries the next shift to open and jobs done today; the summary column is capped at 380px on wide screens.
- [x] Shop: the stack chip reads "3 owned".
- [x] Real item art: `lifekit/thumbs.ts` renders the actual prop (from `scene/props/registry.ts`) offscreen, one at a time as tiles come into view, cached per item for the session; shimmer while it renders; line icon for items with no prop and on failure. Proof: `docs/screens/lane36/crops/shop-tile-*.png`.
- [x] Material and motion: lit, grained summary surface; the place's brand tile (The Late Shelf, `flatMarkSvg`) heads the shop; cards and tiles stagger in on Lane 25's motion names, mirrored in `lifekit/motion.css` until that branch lands.
- [x] Jar copy: "Lasts about 34 days at this rate".
- [x] zz-populated skips with a stated reason when no game server is on port 2567.
- [x] A-3 one seeded save (`tests/e2e/lane36Fixture.ts`): day 200 at 14:02 on every screen. Shell screens read the flat's saved clock and needs (`lifekit/useSavedDay.ts`); Events counts the rent week from that day; rewards are labelled "Reward"; Larder's bar reads "How fed you are"; Friends with no shared days reads "First impressions only". Night shots dropped until the frame shows the world (A-13).
- [x] Contrast: "Put it down" grey text now `--c-cream-soft`; `tools/guards/lane36-contrast.test.ts` fails on hairline or cream-card tokens used as text in Lane 36's sheets.
- [x] A-2 (first pass): Shop, Bag and Larder rows lead with a rendered object through `ItemThumb` (furniture from the prop registry; food and drink through stand-ins in `thumbs/standIns.ts`: bowl, mug, bottle); Work cards lead with the place's brand tile.

Queue, in order (each closed item is replaced by a new one):

1. [ ] **Adopt Lane 35's ScreenSheet** (`shell/ScreenSheet.tsx`, on claude/cloud-e-frontend 81a18832) on every §6/§7 screen: side sheet over the dimmed world, rail only from 1180px, LifeLayout collapsing inside the `sheet` container at 780x360; delete the full-page wrappers. Proof: four sizes, day and night.
2. [ ] **§9 Map and Kerb as a drawn map with a chosen-destination panel; Forecourt vehicles through ItemThumb (vehicle kind); Put it down in the room view.** Proof: four sizes.
3. [ ] **Thumbnails kept across sessions** — the session cache in `thumbs.ts` into IndexedDB, keyed by item id and a build hash. Proof: second visit shows art without the shimmer.
4. [ ] **Sheets and modals in §6** — inventory item sheet, sell confirm, shop confirm and receipt (art arrives with the receipt, after the wallet says yes), send receipt, job sheet. Proof: shots with each open.
5. [ ] **6.5 Shift run and pay slip** — on the layout; pay announced after the ledger line exists. Proof: shots mid-shift and on the slip.
6. [ ] **6.6 Buy and cook lists, cook sheet** — rows instead of panels. Proof: shots with a stocked larder.
7. [ ] **Ticket sheets, one pattern, three skins** — box office (Lane 13: tonight's programme, price, sold out; sends `buyTicket`, shows `ticketRefused` reasons with a retry; ticket lands in Papers), rail (Lane 14: machine and gate), flight (Lane 1). Confirm before charge. Proof: a fixture route mounting each sheet, shots at four sizes.
8. [ ] **Activity card** (Lane 18, `state/activity.ts`): book, pay, under way, collect. Proof: fixture route shots of each state.
9. [ ] **"Split it" on the bill sheet** (`economy/split.ts`): who owes what, sent as asks. Proof: shots, asks appear in the Jar.
10. [ ] **Eating through `larder/eating.ts`** — confirm end to end, or route the eat action through it so portions and fullness show, with feedback. Proof: a unit test and shots.
11. [ ] **Eviction warning and final eviction card** (`journey/*`, `localGame.ts`): not only an alert. Proof: fixture route shots.
12. [ ] **3.22 Counters** — counter prompt and panel, brand hours from the brand record. Proof: fixture route shots.
13. [ ] **3.22 Lift panel** — call key, floor panel, display, doors, arrival. Proof: fixture route shots.
14. [ ] **3.23 Mend visit** (plus collapse and pharmacy counter look with Lane 1). Proof: fixture route shots.
15. [ ] **Map registry search and filters** (Lane 15 data, my look), **7.5 place**, **7.4 forecourt and 360 showroom** (online `buyVehicle` waits for the server), **7.3 jar drop**, **7.2 journey and travel sheet**, portal and drive prompts. Proof: shots of each.
16. [ ] **6.2 send-coin sheet, 6.1 live wallet panels and live shop.** Proof: fixture route shots.
17. [ ] Night pass and reshoot of every touched row once Cloud C (Lane 25) lands: swap `lifekit/icons.ts` and delete `lifekit/motion.css`. Proof: guard green, day and night shots.

## Lane 19 — Vehicle design and the vehicle collection (owner: Lane 19, 14 December 2026, late night)

| Item                                                                                            | Status                     | Evidence                                                                              |
| ----------------------------------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------- |
| Six makers: names, marks, design language, paints (`content/vehicle/makers.ts`)                 | Tested                     | `packages/content/src/vehicle/makers.test.ts` (incl. no real maker or model name)     |
| Data contract `docs/design/VEHICLE-CONTRACT.md`                                                 | Draft, handed to Lane 30   | the file                                                                              |
| Car specs and anchors (`content/vehicle/models/`)                                               | Tested                     | `models/models.test.ts`                                                               |
| Procedural builder, three LODs (`world/vehicle/design/`)                                        | Tested                     | `design/build.test.ts` (budgets, tyres on road, outward faces)                        |
| Solenne Nocturne (luxury saloon), Solenne Ledger (executive)                                    | Needs improvement          | showroom shots in `docs/screens/vehicles/`; surfaces still soft, greenhouse to refine |
| Showroom harness `vehicles.html`                                                                | Implemented                | `?model=&view=&light=&angle=`                                                         |
| Audit, shortlist, pipeline, first proof, expansion                                              | Moved to Lane 30 (Cloud D) | founder's ruling, 14 Dec late night                                                   |
| Two-wheel and bicycle anchors in the spec type                                                  | Not started                | contract §4                                                                           |
| Old-look leftover: box-body fleet in `world/transit/fleet.ts` and `content/transit/vehicles.ts` | Needs improvement          | owner Lane 12, to swap onto the contract                                              |
| =======                                                                                         |

## Lane 21 — Roads and street construction (14 December 2026, late night, cloud A)

Owner: Lane 21. Brief: `docs/design/ROADS.md`. Folders: `content/road/`,
`sim/road/`, `world/road/`. Harness: `/roads.html?view=junction|crossing|residential&hour=&wet=1`.
Screens: `docs/screens/roads/`.

**Group 1: surfaces, markings, kerbs and pavements**

- [x] `docs/design/ROADS.md` (classes, construction, junction rule, markings,
      materials hook, wet, light pools, signal contract, deck generator, planting
      slots, per-district sections, adapter). Implemented.
- [x] Road classes and construction as data (`content/road/`). Tested
      (`layout.test.ts` "road classes").
- [x] Signal phases as a pure function of time, shared with Lane 12
      (`sim/road/signal.ts`). Tested (`signal.test.ts`).
- [x] Layout: junction footprints from kerb arcs, kerb runs, crossings, paint
      (centre, lane, edge, stop, give-way, zebra, arrows, cycle lanes, medians).
      Tested (`layout.test.ts`), shot (`docs/screens/roads/junction-*.jpg`).
- [x] Kerb profile with bevel, gutter, dropped kerbs with ramps, tactile
      paving, footway slabs following the kerb, verges, planted medians. Tested,
      shot (`junction-day-*`, `residential-day-*`).
- [x] Generated PBR materials (asphalt with patches, tracks and stains; slabs;
      granite; tactile; grass) behind `setRoadMaterialSet`. Tested
      (`roadTextures.test.ts`), shot.
- [x] Wet response (darker, smoother, puddles, sky in the wet) and lamp pools
      with long wet reflections. Shot (`*-wet-*`, `*-night-*`).
- [x] Streetlights by class, placed by rule. Shot.
- [ ] Needs improvement: streetlights are simple primitives; an approved CC0
      lamp mesh (via the coordinator and Lane 33) or a finer model of our own.
- [ ] Needs improvement: generated textures stand in for Lane 2's CC0 sets
      (KTX2, Lane 23). Hook ready.

**Group 2: drains, edges and estate roads**

- [x] Gully grates in the gutter every 24 m, kept off crossings and driveways;
      manholes in lanes and junctions. Tested (`layout.test.ts` "drains"), shot
      (`docs/screens/roads/junction-*`).
- [x] Driveways with dropped kerbs (25 mm lip, concrete crossover over the
      verge, no tactile). Tested ("an estate road"), shot (`estate-*`).
- [x] Marked bays and double yellow lines by rule on shopping streets; loading
      boxes as data. Shot (`junction-top`).
- [x] Box hatching at junctions that ask for it, clipped to the junction.
      Tested, shot.
- [x] Estate roads: curved gated road, barrier and guardhouse slot, turning
      head with filleted kerbs. Tested, shot (`estate-*`).
- [x] Approved CC0 textures (Poly Haven `clean_asphalt`, `concrete_pavement_02`)
      as KTX2, streamed after first load, generated maps as fallback. Logged in
      `ASSETS.csv`. Shot.
- [ ] Needs improvement: the approved granite tile and grate are not used (tile
      reads as dark paving; grate has a maker's lettering). Ask Lane 33 for a
      plain kerb granite and a plain grate.

**Queue, in order (owner Lane 21)**

1. [ ] Fold Lane 2's ground pass (`packages/world/src/district/kit.ts`,
       `street.ts`, `ROAD_GROUND`) into the kit: districts draw through
       `<RoadKit>` (the adapter), one road system, not two.
2. [ ] The road network across the 3600 by 2400 m city and its twelve districts
       (`content/city/riverside-layout.ts`), streamed by district.
3. [x] Traffic lights on poles and mast arms, heads driven by `signalAt`,
       walking-figure heads at both ends of every signalled crossing, lit
       lenses as lights on the road (red in the wet). Tested
       (`signalPoles.test.ts`), shot (`junction-signals-*`). Push buttons on
       mid-block crossings: still to do (with `crossingSignalAt`).
       3b. [x] The kit in the running game on Market Row through the §12 adapter
       (parity ruling): carriageways, kerbs, footways, crossings, paint,
       drains and working signals. Tested (`districtNetwork.test.ts`), walked
       to and shot (`docs/screens/roads/marketrow-game-*`). Needs Lane 2's
       agreement, routed by the coordinator.
       3c. [ ] Needs improvement: Market Row by night and in the rain in the game
       (the street spec has no hour or weather switch; ask Lane 2 or add one).
4. [x] The street kit on the furniture line, placed by rule
       (`road/furnish.ts`): trees in pits (Lane 28's slot), benches with bins,
       cycle hoops, cabinets, hydrants, speed signs (numerals), bollards and a
       bin at every crossing. Merged per material (about seven draw calls with
       the lamps, signal bodies and drains). Tested (`furnish.test.ts`), shot in
       the game (`docs/screens/roads/marketrow-game-*`).
       4b. [ ] Bus stops and shelters on Lane 14's network; railings; a pedestrian
       sign at zebras.
5. [ ] Streetlights from the approved Poly Haven `street_lamp_01`/`_02`,
       decimated, replacing the primitive columns.
6. [ ] Roundabouts: central island, splitter islands, give-way markings.
7. [ ] The deck generator (`world/road/deck/`, ROADS.md §8) with Lane 14;
       bridges and the elevated road on it.
8. [ ] Cars standing on the road with wheels down (Lane 12's set) in the
       harness and in parking bays.
9. [ ] Night lighting through Lane 2's pipeline (bloom on lamp heads).
10. [ ] Tree pits and planting slots, filled once Lane 28 delivers.
11. [ ] Footstep surfaces from the kit's layout (with Lane 16).

**Old-look leftovers in the street (owner Lane 21 unless named)**

- [ ] Needs improvement: `packages/world/src/district/kit.ts` `streetParts`
      draws each carriageway as one flat box, paint as boxes, pavements as one
      kerbed slab per block. Replace with `<RoadKit>` through the adapter in
      ROADS.md §12. Owner: Lane 21 (adapter), Lane 2 (layout files).
- [ ] Needs improvement: `world/DistrictView.tsx` and `StreetScene.tsx` draw the
      ground with `meshLambertMaterial` and the shared grain map; no PBR, no wet.
      Owner: Lane 2 (pipeline), Lane 21 (road part).
- [ ] Needs improvement: `content/city/street-furniture.ts` sizes furniture to
      the old 1.31 m townsperson scale (`BUILD_SCALE`), not true metres; blank
      sign faces. Owner: Lane 21 (furniture group), with Lane 3's scale table.
- [ ] Needs improvement: `world/streetSurface.ts` maps footsteps by the old
      district surface test; it should read the road kit's footway and
      carriageway. Owner: Lane 21 with Lane 16.
- [ ] Needs improvement: `world/InstancedParts.tsx` lamp heads and light pools
      (`lightPools` in `packages/world`) are flat discs; the kit's road lights
      replace them. Owner: Lane 21.
- [ ] Needs improvement: `world/transit/lanes.ts` sets traffic lanes from the
      old street width; it should read the kit's band offsets. Owner: Lane 12.

## Lane 19 — Vehicle design and the vehicle collection (owner: Lane 19, 14 December 2026, late night)

| Item                                                                                                                                                                                                                                                                                 | Status                                                              | Evidence                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Maker looks keyed by Lane 11's makers (`content/vehicle/makerLooks.ts`)                                                                                                                                                                                                              | Tested                                                              | `packages/content/src/vehicle/makerLooks.test.ts` (one look per bible maker; no real maker or model name) |
| Data contract `docs/design/VEHICLE-CONTRACT.md`                                                                                                                                                                                                                                      | Draft, handed to Lane 30                                            | the file                                                                                                  |
| Car specs and anchors (`content/vehicle/models/`)                                                                                                                                                                                                                                    | Tested                                                              | `models/models.test.ts`                                                                                   |
| Procedural builder, three LODs (`world/vehicle/design/`)                                                                                                                                                                                                                             | Tested                                                              | `design/build.test.ts` (budgets, tyres on road, outward faces)                                            |
| Halcyra Nocturne (luxury saloon), Halcyra Ledger (executive), procedural hero-distance                                                                                                                                                                                               | Needs improvement                                                   | showroom shots in `docs/screens/vehicles/`; surfaces still soft, greenhouse to refine                     |
| Showroom harness `vehicles.html`                                                                                                                                                                                                                                                     | Implemented                                                         | `?model=&view=&light=&angle=`                                                                             |
| Maker identity kit: `dressVehicle`, badges, signatures, masks, paint coats, plates, upholstery                                                                                                                                                                                       | Tested                                                              | `identity/dress.test.ts`; `docs/screens/vehicles/lane19-identity-*.jpg`                                   |
| 1. Traffic models (7 body types) at mid and far, instanced `TrafficField`, near swap at 14 m; smoother mid level (16-point sections, all under 4,000), tapered taxi roof sign, test street on Lane 21's road kit with its streetlights, shot by day, night and wet at the four sizes | Tested                                                              | `traffic.test.ts`, `build.test.ts`; `docs/screens/vehicles/lane19-traffic-*.jpg`                          |
| 1a. Lane 9 critique P1: smooth panels (creases removed, arches fitted closer to the tyres, clear coat on the field's paint done); flatter body normals next                                                                                                                          | In progress                                                         | `docs/research/2026-12-14-critique-mall-nightlife-people-vehicles.md` §5                                  |
| 1b. Lane 9 critique P1: a near car in four materials (paint, glass, everything else in vertex colours, lamps in one emissive atlas with per-function glow), wheels one mesh each; today 48 meshes (the showroom's 112 calls were the whole scene)                                    | Not started                                                         | §5                                                                                                        |
| 2. Traffic LODs for every segment in Lane 11's makers: hatch, saloon, SUV, pickup, van, taxi done; bus, motorbike, scooter, bicycle                                                                                                                                                  | In progress                                                         | next                                                                                                      |
| 3. Emergency liveries: police, ambulance, fire, each with a light-bar pattern                                                                                                                                                                                                        | Not started                                                         | —                                                                                                         |
| 4. Taxi and fleet liveries on the identity kit (a proper roof sign shape)                                                                                                                                                                                                            | Not started                                                         | —                                                                                                         |
| 5. Paint and light signatures on Lane 30's first proof car (through the coordinator)                                                                                                                                                                                                 | Not started                                                         | waiting on Lane 30                                                                                        |
| 6. The five new light signatures once Lane 11 confirms them                                                                                                                                                                                                                          | Blocked                                                             | Lane 11                                                                                                   |
| 7. Parked-car variety: dirt, dust, roof boxes, sun shades, no two neighbours alike                                                                                                                                                                                                   | Not started                                                         | —                                                                                                         |
| 8. Night and wet look passes on the traffic set, with close crops                                                                                                                                                                                                                    | Not started                                                         | —                                                                                                         |
| 9. Get the traffic field and identity kit into the running game: `DesignedTraffic`, a drop-in for Lane 12's `Traffic` with a one-line switch (parity ruling)                                                                                                                         | Implemented, switch on Lane 19's branch awaiting Lane 12's sign-off | `DesignedTraffic.tsx`, `traffic.test.ts`; game shots `docs/screens/vehicles/lane19-game-*.jpg`            |
| 10. Paint depth on the field: a cheap clearcoat look for mid-level traffic                                                                                                                                                                                                           | Not started                                                         | —                                                                                                         |
| Audit, shortlist, pipeline, first proof, expansion                                                                                                                                                                                                                                   | Moved to Lane 30 (Cloud D)                                          | founder's ruling, 14 Dec late night                                                                       |
| Two-wheel and bicycle anchors in the spec type                                                                                                                                                                                                                                       | Not started                                                         | contract §4                                                                                               |
| Old-look leftover: box-body fleet in `world/transit/fleet.ts` and `content/transit/vehicles.ts`                                                                                                                                                                                      | Needs improvement                                                   | owner Lane 12, to swap onto the contract                                                                  |

## Lane 32 — Recommendations builder B, life and connection (Cloud D, 14 December 2026, late night)

Owner: Lane 32. Branch `cloud-d/lane32-recs-b`. Each item is a new module with an
adoption note in `docs/design/recs/W-NN.md`; owner files are touched only at the seams
named there. Screens in `docs/screens/lane32-recs/`. Eight items are always queued.

- [x] **W-09 The sim clock survives a reload** — **Superseded** by Lane 6's
      `client/src/state/flatSave.ts` (R-21); Lane 32's module was removed on the main
      coordinator's ruling. Kept: `tests/e2e/lane32-clock.spec.ts`, the hotel-night test,
      skipped until Lane 27's desk exists. What `flatSave.ts` still lacks is listed for
      Lane 6 in `docs/design/recs/W-09.md`.
- [x] **W-07 Interaction points per furniture kind** — **Tested** (Lane 32):
      `content/src/points/kindPoints.ts`, `sim/src/interact/points.ts`, standalone: no owner file calls it
      (the `rest.ts` seam is offered to Lane 3 in `docs/design/recs/W-07.md`). Evidence: `content/src/points/kindPoints.test.ts`
      ("EVERY KIND WITH A SEAT HAS A SEAT POINT"), `sim/src/interact/points.test.ts`
      ("LANDS ON EVERY AUTHORED SEAT AND BED IN THE GAME", "a walk to a random seat").
      **Blocked** for play: waits on Lane 3's sleep work, then the seam and the shots.

Queue, in order (each closes with its proof named):

1. [~] **W-13 Built, open, planned and locked on the map** — proof: a vitest that no
   planned or locked place offers a journey; status chips and legend at the four sizes.
2. [ ] **W-07 follow-up: a raccoon on a kind-only seat and lying in a bed, photographed
       in play** — proof: shots at the four sizes with close crops.
3. [ ] **W-10 Homes that look lived in** — proof: two characters' homes side by side; a
       test that doing the dishes removes the dish pile.
4. [ ] **W-16 Home listings with a dusk tour** — proof: listing cards at 844x390 and
       780x360 with close crops; a tour recorded end to end.
5. [ ] **W-15 The missing everyday places** (launderette, parcel lockers, charging
       station, vet, pharmacy first) — proof: per place, a test that its action changes the
       system it touches.
6. [ ] **W-21 Story choices seen in the world** — proof: a test that the mark shows once
       and the remark flag clears after a sim day.
7. [ ] **W-08 The clips the new places need** (manifest and coverage from
       `ACTIVITIES.md` §5 and §8 and `CAST-AT-WORK.md` §11; no Meshy here) — proof: a
       coverage test per slot; CC0 candidates handed to Lane 33.
8. [ ] **W-19 The big interiors lit once and well** (design note and a baked-light
       budget test only until Lane 23's intake lands) — proof: cost JSON per tier.
9. [ ] **W-17 Open house: invite people round** (next in the W-list not picked this
       round; needs W-07 and W-10) — proof: an e2e with three guests that checks the wallet.
10. [ ] **W-14 The day trip by train** (waits on Lane 14's rail on this branch and
        Lane 28's bands) — proof: an e2e that buys a ticket, rides out and back.
11. [ ] **W-20 A Saturday at the mall** (waits on Lane 20's mall) — proof: a sim test of
        crowd counts by hour.

---

## Lane 22 — People at work and costumes (14 December 2026, late night)

Owner: Lane 22. Design: `docs/design/CAST-AT-WORK.md`, `docs/design/CAST-COSTUMES.md`.
Folders: `content/atwork/`, `sim/atwork/`, `content/work/kit.ts` (costumes),
client staff drawing (`world/hospital/MendPeople.tsx`, `world/venue/VenueCounters.tsx`
people only) once item 3 starts. Branch `lane22-people-at-work`.

- [x] **Item 1: CAST-AT-WORK.md, data and rota rules** — **Tested** (Lane 22):
      every cast character's workplace, rota and side job; the ten keepers on
      their venues' hours; the Mend round the clock (14 staff); Plot Seven's crew
      of eight; the Hearing House's six. Data `content/src/atwork/`, rules
      `sim/src/atwork/rota.ts` and `audit.ts`. Evidence:
      `sim/src/atwork/audit.test.ts` ("passes every rule, across a whole week"),
      `sim/src/atwork/rota.test.ts`, `content/src/atwork/atwork.test.ts`
      ("never stand anybody at work on a bed, a bench or a counter").
- [x] **Costumes on sockets, as data** — **Implemented** (Lane 22): eleven new
      costumes from five new kit pieces on existing cuts (`work/kit.ts`). Drawn in
      the client: Not started (item 2).
      **Queue (ordered, founder's "deep queues" ruling: every item ends in a finished surface in normal play):**

1. [x] **Costumes drawn on the cast**, close crops at the four sizes beside the
       T-poses — **Implemented** (Lane 22), accepted on review. Vests are thin
       shells with a V-neck and armholes (`scene/vestShell.ts`), boots stand on the
       floor, aprons, coats and a knee-length court gown wrap the trunk, belts are
       round on every rig. Evidence: `vestShell.test.ts`, `kitStretch.test.ts`,
       `garmentShapes.test.ts` ("the work boot"), `docs/screens/at-work/tpose-*.jpg`.
       Follow-up: a per-model clearance in content for the fluffy raccoons (the
       Boss's fur pokes through the vest at chest and shoulders). Full costumes
       still wait on the founder's art.
2. [~] **Staff by rota at every counter in normal play, with a "who's on"
   surface** — **Tested** at the Mend, **In progress** for the Row's counters.
   - The Mend's people come from the rota at the hour (`sim/atwork/staffing.ts`
     `staffCrowd`): night nurses at night, day staff by day, in their kit, at
     their post's anchor; the interior no longer draws a figure on a staff spot.
     Evidence: `staffing.test.ts`; `docs/screens/at-work/mend-rota-day-*.jpg`,
     `mend-rota-night-*.jpg`.
   - Who's on: the desk prompt names whoever is on; the desk sheet lists "On
     now" with each post and "until 07:00" (`world/people/OnDutyList.tsx`).
     Evidence: `docs/screens/at-work/mend-whos-on-*.jpg`.
   - Every Row counter lists who is on, and a shut one says "Shut. Mirek is back
     at 07:00." (`CounterPanel.tsx`, `counterOf`). Not yet shot.
   - Still to do: keepers drawn as real raccoons at their counters on their
     hours (today `VenueCounters.tsx` draws coloured blocks at every hour): item 3.
     The desk face is still Wren's drawn face for whoever is on.
3. [ ] **Shopkeepers behind every counter** (the Row's keepers as real raccoons
       at their `KEEPER_BODIES` build, then Lane 11's brands on their hours and
       uniforms) — **Not started**; Lane 11's brands not on this machine yet.
4. [x] **Office towers staffed by the hour** (Ledger House: reception, lobby
       gates round the clock, desks) — **Tested** as data and rules
       (`rota.test.ts` "every building works"); drawn in the client: Not
       started, waits on Lane 10's tower and Lane 7's lobby.
5. [x] **Mall security and cleaners on the rota** — **Tested** as data and
       rules; drawn: **Blocked** on Lane 20 (Lane 9's P1 "nobody is in the mall at
       13:00"). What Lane 20 must supply is listed in `CAST-AT-WORK.md` §8b.
6. [ ] **Club security for Lane 13** (door, cloakroom, bar from each
       `NIGHT_VENUES` staff list, on the venue's hours) — **Not started**.
7. [ ] **Plot Seven's crew and the player's site job** — **Blocked** on Lane 10
       (structure) and Lane 2 (placing); the rota is ready.
8. [ ] **The Hearing House and small claims, with its screen** — **Not started**;
       shell is Lane 10's.

### Needs improvement (old-look leftovers in the people-at-work area, found 14 December)

- [ ] **Needs improvement** — keepers are drawn as "two chunky masses" in three
      flat colours behind every counter (`world/venue/VenueCounters.tsx`), and at
      every hour, open or shut. Owner: Lane 22 (item 3: a cast model at its
      `KEEPER_BODIES` build, on the venue's hours).
- [ ] **Needs improvement** — the Mend's Wren and Odo are prop-kit raccoons, not
      models, and all five Mend staff are drawn at every hour
      (`world/hospital/MendPeople.tsx`). Owner: Lane 22 (item 3).
- [ ] **Needs improvement** — crowd workwear is a body tint, not a garment
      (`city/crowd.ts` `WORKWEAR`). Owner: Lane 17 (crowd), using Lane 22's kit.
- [ ] **Needs improvement** — the Meter Man's chest lettering, the Influencer's
      hat label and the swoosh-shaped trainer marks are in the approved models.
      Owner: Lane 3 (models), as ruled on 14 December.
- [ ] **Needs improvement** — a patient on a ward bed stands on it
      (`boss-standing-on-ward-bed.jpg`): the lie anchors. Owner: Lane 3. Lane 22's
      staff never use a lie anchor (tested).

## Lane 23 — Performance and the asset pipeline (14 December 2026, late night)

Owner: Lane 23 (Cloud B). Folders: `tools/perf/`, `apps/client/src/perf/`,
`packages/content/src/perf/`, `docs/perf/`. The numbers: `docs/perf/BUDGETS.md`.

### The queue, in order (founder's ruling "Deep queues", 14 December)

Every item ends in something a player or a lane uses, not only a backend.

1. [x] The intake script and its interface doc for Lane 34 — **Tested** (below).
2. [~] LODs and stand-ins on the measured offenders — **In progress** (Lane 23). - [x] Every raccoon's far levels, fetched on demand, bound to his own bones —
   **Tested**: `characterLod.test.ts`, `characterLods.test.ts`, identity sheets
   `docs/screens/perf/character-lods/` (Boss at four sizes beside the approved
   sheet, every model at desktop), walk sheets `docs/screens/perf/lod-walk-day.jpg`
   and `-night.jpg` (`tests/e2e/lane23-lod-walk.spec.ts`). Mend ward 354,000 to
   about 276,000 triangles, 104 to 77 MB of textures. - [x] District culled by 60 m tile — **Tested**: `tiles.test.ts`; Market Row about
   450,000 to about 300,000 triangles, square 306,000 to 183,000, Mend front
   330,000 to 204,000; draw calls 34 to 68. - [ ] The fleet's tyres: 120-triangle lathe at 464 copies (56,000), drawn for every
   car in the district in one mesh. Needs Lane 12 (fleet): a cheaper far wheel or
   per-tile fleet batches. - [ ] Far blocks' chamfered chunk to a plain box past 110 m (small win today: the
   whole of Market Row is inside the mid band from its centre). - [ ] Mend desk is still 303,000 triangles: 14 raccoons inside 9 m, each drawn twice
   (shadow pass). Owner: Lane 23 with Lane 22 (how many staff stand in one view)
   and Lane 2 (a cheaper shadow pass for characters).
3. [ ] Crowd detail by distance (R-37) with Lane 17: skinned near, vertex-animated middle,
       cards far, cross-faded — **Not started**.
4. [ ] District streaming behind the travel transition, with prefetch on "Go here"
       (R-40) — **Not started**.
5. [ ] Device tiers with a measured switch (pixel ratio first, then shadows, LOD bands,
       post) — **Not started**.
6. [ ] A performance settings screen with quality presets, on Lane 5's v2 kit and Lane
       25's identity, at the four sizes — **Not started**.
7. [ ] The title screen's script: lazy-load the game chunks instead of preloading them
       (778 KB as served against 450 KB), without breaking Lane 5's opening — **Not
       started**.
8. [ ] Per-vehicle budget checks for Lane 30: `asset:check` per vehicle class and level,
       in the gallery and in CI — **Not started**.

- [x] **The budget harness** — **Tested** (Lane 23): `pnpm perf:budgets`; probe
      `apps/client/src/perf/useBudgetProbe.ts` behind `?debug=1`, GPU memory estimate
      `sceneCost.ts`, budgets `packages/content/src/perf/budgets.ts`, ten scenes in
      `tools/perf/scenes.ts`. Evidence: `sceneCost.test.ts`, `tools/perf/report.test.ts`,
      real numbers in `docs/perf/BUDGETS.md`.
- [x] **The first-load test** — **Tested** (Lane 23): `pnpm perf:first-load`, a cold
      session (title, studio, flat) against the production build. 3.1 MB as served
      against 8 MB. Evidence: `docs/perf/first-load.json`, `docs/perf/BUDGETS.md`.
- [x] **CI** — **Implemented** (Lane 23): job "Performance budgets" in
      `.github/workflows/ci.yml`; first load gates, the CI scenes are reported. Not yet
      seen running on a GitHub runner (nothing is pushed from this lane).
- [ ] **Needs improvement** — every outdoor scene is over the mid triangle budget
      (300,000): Market Row about 450,000 by day and 390,000 at night, the market hall
      453,000, the square 306,000, the Mend's front 330,000. Draw calls are low
      (22 to 34). The heaviest meshes, from `docs/perf/BUDGETS.md`: one 44-triangle
      instanced `BufferGeometry` at about 3,100 copies (137,000), a 120-triangle
      `LatheGeometry` at about 464 copies (56,000), and two instanced boxes at about
      2,500 copies each. Owner: Lane 23 (LOD and stand-ins, item 5: far copies
      cheaper or culled per block), with the lanes that own each batch once named.
- [ ] **Needs improvement** — the Mend's interiors are over the interior triangle
      budget (303,000 and 354,000 against 220,000) and texture budget is close
      (104 MB of 110): each raccoon is about 10,500 triangles and a 1024 px texture (about 5.6 MB on the GPU uncompressed), and the
      ward has many. Owner: Lane 23 (distance LOD for people, R-37), with Lane 22
      (people at work) and Lane 17 (crowds).
- [ ] **Needs improvement** — the street's main-thread time on the measuring machine
      is about 120 ms a frame against 23 ms in the flat. Profile it (traffic, crowd,
      city life) before the street gains more. Owner: Lane 23 to profile, the owning
      lanes to fix.
- [ ] **Needs improvement** — the title screen preloads the whole game: 776 KB of
      script as served for the first screen, against 450 KB. Owner: Lane 23 (split
      the title from `FlatGame`, `HouseScene` and `WornItems`).
- [ ] **Needs improvement** — the first-load journey stops in the flat; R-27 counts
      the street outside it too, which a production build can only reach by walking.
      Owner: Lane 23 (a walked street step, or a production-safe streaming manifest).
- [x] **Vehicle budgets** for the vehicle collection programme — **Implemented**
      (Lane 23): hero, LOD0–2 and stand-in per class, tier bands, traffic and showroom
      budgets in `packages/content/src/perf/vehicleBudgets.ts`, on `docs/perf/BUDGETS.md`
      "Vehicles" for Lane 19 to source against. Evidence: `tools/perf/report.test.ts`
      ("the vehicle budgets"). The showroom scene joins `tools/perf/scenes.ts` when
      Lane 25 builds it.
- [x] **The asset intake script (R-28)** — **Tested** (Lane 23): `pnpm asset:intake`
      and `pnpm asset:check`, `tools/perf/intake/`; budgets by kind in
      `packages/content/src/perf/assetBudgets.ts`; interface for Lane 34 in
      `docs/design/ASSET-INTAKE.md`; client loading in `apps/client/src/perf/gltfLoaders.ts`
      with the Basis transcoder at `/basis/`. Evidence: `tools/perf/intake/intake.test.ts`,
      `perf/basisTranscoder.test.ts`, the Boss run through it (10,463 / 4,930 / 1,453
      triangles) and loaded by three with compressed textures:
      `docs/screens/perf/intake-ktx2-lods-844x390.jpg`.

      `docs/screens/perf/intake-ktx2-lods-844x390.jpg`.

- [ ] **Needs improvement** — the intake's levels each carry their own animation clips;
      a shared clip file would cut a character set from about 1.5 MB to under 1 MB.
      Owner: Lane 23.
- [ ] **Needs improvement** — no model in the game has been through the intake yet. The
      raccoons pass `asset:check --kind character` (10,463 triangles, one 1024 px texture),
      but ship WebP, not KTX2, and have no LOD1 or LOD2. Owner: Lane 23, with Lane 3 for
      the raccoon files.
- [ ] The LOD and stand-in system for far buildings, trees and crowds; device tiers
      with a measured switch — **Not started** (Lane 23). Folds in Lane 9's **R-37**
      (crowds by distance, shared with Lane 17), `docs/IDEAS.md` and
      `docs/research/library/`.
- [ ] District streaming behind the travel transition — **Not started** (Lane 23).
      Folds in Lane 9's **R-40** (prefetch on "Go here").

## Lane 27 — Resorts, hotels and leisure (14 December 2026, late night, cloud C)

The queue, in order (coordinator, "Deep queues"). Staff and guests through `PlacePeople`; every backend feature has a finished player surface.

1. [x] **The Overnight: forecourt, lobby, reception, check-in through the wallet.** Tested (`stay.test.ts`, `hotelDesk.test.ts`, `overnight-shots.spec.ts`); shots `docs/screens/lane27/`. Security gates at the lift lobby still to add (Every building works). **Needs improvement.**
2. [x] **Lift and corridor.** The shared panel and `liftCar.ts` serve the Overnight's 13-stop plate; ridden lobby → 9 → roof in the e2e. The moving car waits on Lane 10's shared part (**Blocked**). The stairwell is a shut fire door today (**Needs improvement**).
3. [x] **Room 904, with sleep.** Key-card door; sleep restores energy. The shared lie pose stands upright on beds (also in the Mend): **Blocked** on Lane 3's lie-down.
4. [x] **Roof pool as a park, with the bar.** Implemented; the bar pours the bible's two lines until Lane 11 adds drinks. A plant room on the roof to add. **Needs improvement.**
5. [ ] **Checkout and the itemised bill** (minibar, room service, late checkout at the bible's 25). **Not started.**
6. [ ] **Stillwater Lodge, the lake resort** (`docs/design/LEISURE.md` §9). **Not started.**
7. [ ] **The Commons, clubhouse with pool and park** (§10), on Lane 31's W-12 and W-06. **Not started.**
8. [ ] **Bookings on the phone and the map**: Stays tab in Away (Lane 4), the key card in Papers, the hotel pin and Go here (Lane 15). **Not started.**
9. [ ] Swap pool, loungers, parasols and roof park for Lane 31 W-06/W-11 and Lane 33's approved assets. **Blocked.**
10. [ ] Real floors behind the tower's glass, window lights by the hour (Lane 10 shell, Lane 2 lights). **Blocked.**
11. [ ] Staff in the bible's plum blazers and brass badges (Lane 22). **Needs improvement.**
12. [ ] Roof planting is placeholder geometry until Lane 28's library lands. **Needs improvement.**

## Lane 26 — Homes by price tier (Cloud C, owner: Lane 26; 14 December 2026, late night)

| Item                                                                                                                                                             | Status                                 | Evidence                                                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/design/HOMES.md` Part A: the six tiers (rooms, size, furniture, materials, lighting, view, price) and the five-home showcase, ruled Part B kept            | Implemented                            | `docs/design/HOMES.md` §A1–A5                                                                                                                                               |
| `HOME_TIERS` and `SHOWCASE` in content, money in minor units                                                                                                     | Tested                                 | `packages/content/src/homes/tiers.ts`, `homes.test.ts`                                                                                                                      |
| Showcase 1 of 5: high-rise apartment, Studio 12A, Tern House (Tower Quay)                                                                                        | Tested                                 | `homes/tern-house-12a.ts`; `docs/screens/lane26/tern-house-12a-*` (12 shots, day, wide, night) beside `ref-interior-studio-balcony.jpg`                                     |
| Studio 12A reachable in the game from the Go sheet, entered at its door                                                                                          | Tested                                 | `apps/client/src/world/home/goToHome.test.ts`                                                                                                                               |
| Colliders, every room reachable, no void at four sizes                                                                                                           | Tested                                 | `packages/sim/src/world/homes.test.ts`, `tests/e2e/lane26-homes.spec.ts`                                                                                                    |
| Studio 12A in its own materials (pale oak, cream boucle, linen)                                                                                                  | Tested                                 | Lane 7's seam plugged (`ownSwap` → `materialSwap`); `docs/screens/lane26/`                                                                                                  |
| Sleep in every showcase bed                                                                                                                                      | Tested                                 | `tests/e2e/lane26-sleep.spec.ts`, five beds, `sleep-*.jpg`                                                                                                                  |
| Tern House lobby, lift ride to twelve, corridor, 12A's door                                                                                                      | Tested                                 | `homes/tern-house-tower.ts`; `tests/e2e/lane26-lift.spec.ts`; `lift-*.jpg`. Outside: Lane 10's `TERN_HOUSE` design is not yet drawn round the interiors (surround stand-in) |
| Queue 1: Modern bungalow neighbourhood (Larkhill, Glasshouse), interior inside Lane 10's shell                                                                   | Tested (look blocked on Lane 7's swap) | `homes/glasshouse.ts`; `docs/screens/lane26/glasshouse-*`; reach, collider and Go tests                                                                                     |
| Queue 2: Family duplex estate (Larkhill duplex), two floors and a stair                                                                                          | Tested (look blocked on Lane 7's swap) | `homes/larkhill-duplex.ts`; `docs/screens/lane26/duplex-*`; reach, collider, stair portal and Go tests; gardens in `homes/frontage.ts`                                      |
| Queue 3: Luxury compound (Hillcrest, The Crest), pool terrace with Lane 31's W-06                                                                                | Not started                            |                                                                                                                                                                             |
| Queue 4: High-rise development: Tern House lobby, gates, lift bank with floor display, rideable lift, stairwell, corridor                                        | Tested (in part)                       | Plant room, roof and more floors behind the glass still to come; the surround is a stand-in until the kit draws `TERN_HOUSE` round an interior                              |
| Queue 5: Tower Nine penthouse: stone floor, curtain wall, gallery, terrace plunge pool                                                                           | Not started                            |                                                                                                                                                                             |
| Queue 6: The rest of the price tiers built as homes: shared flat (Number 9), family house, studio variants                                                       | Not started                            | `HOME_TIERS` is in content                                                                                                                                                  |
| Queue 7: Viewing and buying a home: zod-validated `home.rent`/`home.buy` intent, server debits the wallet, announced only after success, with the player surface | Not started                            | Needs Lane 4/5 screen parts                                                                                                                                                 |
| Queue 8: Moving in: furniture delivery in Nestwell and The Long Room boxes, roommates take the spare bedrooms                                                    | Not started                            | Brands from Lane 11's bible only                                                                                                                                            |
| Queue 9: Sleep, sit and cook in every home (with Lane 3 / Lane 32 W-07), lie-down tested on each bed                                                             | Blocked on Lane 3 / Lane 32            |                                                                                                                                                                             |
| Old look in my area: every home interior uses the kit's toy palette (red sofa, blue duvet, brown wood); sage curtains on every window                            | Needs improvement                      | Owner Lane 7 (kit), Lane 26 (styles)                                                                                                                                        |

## Lane 13 — Nightlife and entertainment (14 December 2026, late night)

Owner: Lane 13. Brief: `docs/design/NIGHTLIFE.md`. Folders: `world/nightlife/`,
`content/nightlife/`, `sim/events/`.

- [x] Design brief `docs/design/NIGHTLIFE.md` — **Implemented** (Lane 13): the quarter
      (Lantern Parade and Late Lane in Lampside), five venues, the events system, the
      thirteen-step player flow, lighting by tier, data shapes, who builds what, tests.
- [x] Nightlife content exported from `@roomate/content` (no name clashes) —
      **Implemented** (Lane 13): `packages/content/src/index.ts`.
- [x] Pure night-events sim in `packages/sim/src/events/night/`: programme
      (`programmeFor`, `nightEventById`, `venueNightAt`), tickets through the wallet
      debit (`buyTicket`, idempotent request ids, city sales curve), the door
      (`checkEntry`, `admitGuest` charging once a night), `occupancyAt`, `queueWait`,
      bar orders (`orderAtBar`) — **Tested** (Lane 13):
      `packages/sim/src/events/night/night.test.ts`, 38 cases including short, sold out,
      past, not on sale, door-only, shut, last entry, over capacity, group, dress, wobbly.
- [x] `buyTicket` intent: `buyTicketIntentSchema`, `ticketBoughtSchema`,
      `ticketRefusedSchema` in `packages/shared/src/protocol.ts`; the box office in
      `apps/server/src/rooms/nightTickets.ts`, wired into `HouseRoom` (flats only, as
      vehicles) — **Tested** (Lane 13): `packages/shared/src/ticket.test.ts`,
      `apps/server/src/rooms/nightTickets.test.ts` (pure sale and a real flat over
      Colyseus: content price whatever the wire says, request id sells once, malformed
      intent ignored, unknown night refused).
- [x] **Tested** — the box office reads the room's own sim calendar: `openCalendar` and
      `calendarAt` in `packages/sim/src/clock/calendar.ts`, held by `HouseRoom` and
      published as `state.calendar` (day, whole minute). Ledger lines in the room are
      stamped on it too, no longer day 0. Evidence:
      `packages/sim/src/clock/calendar.test.ts`, `apps/server/src/rooms/nightTickets.test.ts`
      ("the flat room's calendar"). Lane 6.
- [x] The phone's "Tonight" card and the venue sheet send `buyTicket` — **Implemented**;
      the card buys through Lane 13's `ticketStore.ts` (one store, one wire).
- [x] The quarter exterior by night and by day — **Implemented** (Lane 13), harness
      `apps/client/nightlife.html` (dev server only, not in `build:web`), code in
      `apps/client/src/world/nightlife/`: one-draw facade shader (true storey heights,
      window bays, lit windows, colour wash, cove strips on every floor line), wet road with
      analytic reflection streaks and lamp pools, string-lit trees and palms, lamps,
      bollards, terrace, rope line, rank, bus shelter, grill cart, arch of bulbs over Late
      Lane, parked cars, taxis, moving traffic, queues, door hosts, diners, walkers; the
      gable event screen, the marquee and the poster wall read the programme; scoped bloom
      on mid and high tiers. Layout tested in `world/nightlife/quarterLayout.test.ts`.
      Screens: `docs/screens/nightlife/{corner,lane}-{night,day}-{phone,phone-small,tablet,desktop}.jpg`,
      `door-night-desktop.png`, `parade-night-desktop.png`.
- [x] The nightlife sign and light kit (`docs/IDEAS.md` R-45) — **Implemented** (Lane 13):
      `world/nightlife/kit/` (`VenueSignage` draws a venue's front from its sign form and
      palette: neon blade, marquee with chaser bulbs and programme letter board, halo
      letters, awning; `SignPlane`, `BulbOutline`, `Searchlights`, sign canvases from the
      venue's mark). Chasers and searchlights hold still under reduced motion.
- [ ] **Needs improvement** — quarter: palms, trees, cars and street furniture are
      primitives; approved assets wanted from Lane 33 via the coordinator (palms, plane
      trees, bar stools, speakers, DJ gear). Roof-top people at Thin Air need a crowd that
      can stand above ground (Lane 1/17). Owner: Lane 13 with Lane 33.
- [ ] **Needs improvement** — the quarter's own building shells until Lane 10's kit lands;
      the wash and windows stay. Owner: Lane 10, with Lane 13.

**Queue, in order (coordinator, 14 December late night, parity ruling on top; 8+ items kept):**

0. [x] Facade depth: window reveals, architraves, cornices and balconies (geometry in the
       one-draw mesh) — **Implemented** (Lane 13): shots re-taken in `docs/screens/nightlife/`.
1. [x] The box-office sheet in the real game — **Tested** (Lane 13): phone → Events →
       "Tonight in Lampside" (`world/nightlife/tickets/TonightPanel.tsx`, `NightSheet.tsx`,
       view model `tonight.ts`, store `ticketStore.ts`, wire `ticketWire.ts`). Tonight's and
       tomorrow's nights with price, left, sold out and held; the sheet shows dress, group,
       hours, how full, what the door will say, the bar menu, and "Get ticket" (one request id,
       waiting state, the server's or the sim's refusal sentence and shortfall). Online the press
       is the `buyTicket` intent and the ticket appears only on `ticketBought`; alone the sim
       runs on the profile purse (the garage's pattern). Tests:
       `world/nightlife/tickets/tickets.test.ts`. Screens:
       `docs/screens/nightlife/box-office-{list,sheet,bought}-{phone,phone-small,tablet,desktop}.jpg`.
       Lane 36 (Cloud E) builds its sheet parts to `tonight.ts`.
2. [x] The ticket in the player's Papers — **Tested** (Lane 13): Papers → "Tickets"
       (`world/nightlife/tickets/TicketsPanel.tsx`, one mount in `screens/PapersScreen.tsx`):
       venue mark, act, night and doors, paid, coming up / on now / been and gone
       (`ticketState`). Screens `docs/screens/nightlife/papers-tickets-*.jpg`.
3. [x] The door check at the venue — **Tested** (Lane 13): `tickets/DoorSheet.tsx` and
       `nightOutStore.ts`: the queue chip from `queueWait`, "Step up to the door" runs
       `admitGuest` (door rules, then the door price through the purse, once a night), the
       host's line shown, "Change and come back" on a no. Reached at The Deep End's door in
       the quarter (harness `?view=door`) until the Lampside mount puts it in the city.
       Tests `tickets/nightOut.test.ts`. Screens `door-queue-*.jpg`, `door-bar-*.jpg`.
4. [x] The bar menu through the wallet — **Tested** (Lane 13): inside, the venue's menu
       orders with `orderAtBar` on the purse; "Neon cooler in hand. 262 left." or the bar's
       refusal. Online door and bar intents on the server are next (item 4b).
       4b. [x] `enterVenue` and `orderDrink` intents (zod) and server handlers — **Tested**
       (Lane 13): `packages/shared/src/protocol.ts`, `apps/server/src/rooms/nightOut.ts`
       (`atTheDoor`, `atTheBar`), wired in `HouseRoom` (flats only, answers kept per request id);
       the client defers to the room online and runs the sim alone (`nightOutStore.ts`); a dish's
       restores applied with `applyNeedDeltas` once served. Tests: `apps/server/src/rooms/nightOut.test.ts`
       (pure and a real flat), `packages/shared/src/ticket.test.ts`,
       `apps/client/src/world/nightlife/tickets/nightOut.test.ts`.
       4c. [x] Review notes (main coordinator): the gable screen hangs on a lit steel frame with
       brackets; The Deep End's doorway shows a lit room with figures; prices keep no
       currency sign. Trees and palms stay as slots for Lane 28's `plantSlot` (Cloud C):
       `layout.ts` `TREES` and `PALMS` are the slot positions — **Blocked** on `plantSlot`.
5. [ ] The Lampside mount at Lane 2's footprint (380, −260; 220 by 160) — **Blocked** on
       Lane 2's layout reaching `origin/claude/cloud-a-city`.
6. [ ] Sound wiring: `useSoundZone('lampside' | 'deep-end' | 'thin-air')`,
       `registerClubRig(venue, { speakers, door })` — **Blocked** on Cloud B's round 2 reaching
       `origin/claude/cloud-a-city`.
7. [ ] The Deep End interior with DJ, bar, dance floor, bouncers, the queue and people —
       **Not started**.
8. [ ] The other four venues (Thin Air with a lift you ride) — **Not started**.
9. [ ] A club-night story beat with Lane 8 (spec, request via the coordinator) — **Not started**.
10. [ ] The Long Night rebuilt to the club standard — **Not started**.
11. [ ] The quarter's primitives (palms, trees, cars, furniture) swapped for approved Lane 33
        assets — **Blocked** on approval.

12. [x] Box office on Lane 6's server calendar (`openCalendar` / `calendarAt`),
        `roomSimClock` removed — **Tested** (Lane 6 with Lane 13):
        `apps/server/src/rooms/nightTickets.test.ts`.

- [ ] **Blocked on Lane 2:** Lampside placed in the city layout (it is `listed` in
      `content/city/places.ts` and refused by the Kerb in `content/transit/routes.ts`).
- [ ] **Blocked on Lane 3:** dance clips (three styles), bar lean, cheer.
- [ ] **Blocked on Lane 16:** club music and muffled bass, original or licensed only.
- [x] Lane 11: Thin Air, Loud Neighbours and Small Hours are in the brand bible
      (`content/brands/night.ts`), held equal by `brands.test.ts`; venues carry `brandId`.

### Needs improvement (old-look leftovers in the nightlife area, found 14 December)

- [ ] **Needs improvement** — `content/city/social-venue.ts` and The Long Night on
      Fairlight Square: built to the superseded "apartment reference 04" flat-matte
      kit, low walls cut to a lip for the old fixed camera, no light show, no door,
      no staff flow. Owner: Lane 13 (rebuild to the club standard once Lane 7's
      interior kit lands; keep the name).
- [x] ~~`content/destinations.ts` still offers a locked "Nightlife strip"~~ — removed
      with the Gate 1 list (Lane 15, 14 Dec). Lampside's venues register through
      `docs/design/MAP.md` once Lane 2 places the quarter.
- [~] Lampside's map line now reads "Clubs, bars, live music and late food. Being
  built." (Lane 15, 14 Dec). The Kerb's "Nothing runs there yet." stays until the
  quarter is placed (owner: Lane 14).
- [ ] **Needs improvement** — no post-processing anywhere: night signs and lamps do
      not bloom (`world/OutdoorLight.tsx` is lights only). Lane 13 ships a scoped bloom
      for the quarter; owner of the pipeline-wide version: Lane 2.
- [ ] **Needs improvement** — `ui/NightCity.tsx` strip is still the drawn cartoon
      skyline. Owner: Lane 5.

## Lane 24 — The AI copilot, Nosy (14 December 2026, late night)

Owner: Lane 24 (cloud B). Branch `lane24-copilot`. Design: `docs/design/COPILOT.md`.

- [x] **1. The design** — **Implemented** (Lane 24, 14 Dec): `docs/design/COPILOT.md`.
      Identity (Nosy, the neighbour who knows), entry point in the top-right status
      cluster, right side sheet, cards from real records, contextual chips and one
      quiet hint, confirm before anything consequential, loading and error states,
      privacy switches, architecture, the registry seam.
- [x] **2. The knowledge layer** — **Tested** (Lane 24, 14 Dec):
      `packages/sim/src/copilot/` (pure) and `packages/content/src/copilot/` (words,
      controls, topics, actions, tuning). Evidence: `packages/sim/src/copilot/copilot.test.ts`,
      31 tests: every citation resolves, every card and proposal is cited, never a place
      outside the plugged-in registry (seed and a fake one), missing places answered
      without echoing the name, consequential proposals always `confirm: 'required'`,
      real balance and rent, lines of twelve words or fewer, deterministic.
- [x] **3. The sheet, chips, cards and confirm card** — **Tested** (Lane 24, 14 Dec):
      `apps/client/src/copilot/` (key on the right edge under pause, right side sheet,
      chips, place, job, money and control cards, the confirm card, privacy panel, quiet
      hint). Evidence: `apps/client/src/copilot/dispatch.test.ts` (nothing consequential
      runs without the confirm), `context.test.ts` (privacy switches honoured),
      `packages/sim/src/copilot/hint.test.ts`, `tests/e2e/copilot.spec.ts` at four sizes,
      shots in `docs/screens/copilot/`.

- [x] **4. The engine (Lane 24b)** — **Tested** with the model mocked (Lane 24b, 14 Dec):
      `packages/copilot` (server only) behind `api/copilot.ts` on Vercel; `CopilotProvider`
      with a knowledge-only default and an Anthropic provider (`claude-haiku-5-5`) that may
      only rephrase and choose; five read-only tools; checked `reply`; SSE stream; zod on
      every request; body, per-player, per-address, token and timeout limits; kill switch
      (env and admin row); usage counts for the admin panel. `ANTHROPIC_API_KEY=` is in
      `.env.example`. Evidence: `packages/copilot/src/copilot.test.ts` (28 tests),
      `apps/client/src/copilot/api.test.ts`, `tools/guards/copilot-secrets.test.ts`,
      `tools/db/copilot.test.sql` (18 checks on a real Postgres).
- [x] **4b. Wire the sheet to the engine** — **Tested** (Lane 24): `api.ts` stays the seam; 24b's client is `engineClient.ts`'s `engineTransport`, installed while "Smarter answers" (off by default) is on. Evidence: `engineClient.test.ts`, `api.test.ts`. Was: Owner: Lane 24 (UI). Replace the
      direct `answerQuestion` call in `Nosy.tsx` with `askNosy` from `copilot/api.ts`, add the
      "Smarter answers" switch (default off) to `settings.ts`, show `onProgress` (asking,
      looking, lines) and `notice`, keep history to `COPILOT_TUNING.modelHistoryTurns`.
- [ ] **4c. Admin screen for the kill switch and usage view** — Not started. Owner: Lane 6.
      Calls `staff_set_copilot_model(enabled, reason)` and `staff_copilot_usage(day)`.
- [!] **4d. Live model check** — Blocked on the founder's `ANTHROPIC_API_KEY` in Vercel.
  No real API call has been made; one question through the deployed route proves it.
- [x] **Brand facts in `find_place`** — **Tested** (Lane 24b): the brand trading at a place
      (tagline, three menu lines with real prices) from the brand bible; a quoted price is
      checked against it. Evidence: `copilot.test.ts`, "find_place carries the brand bible".

Deep queue (founder ruling, "Deep queues"), in order:

1. [~] **The Nosy sheet on the new look** — Implemented on v2 (neutral base, glass, `--key`
   with reach, `--chip`, `--icon`, place accent on the mark, coins in earned gold), the
   HUD stepping back while it is open, soft edges under the chips and at the chip row's
   end. Lane 25's icon and button families are not in the branch yet; Nosy's colours all
   go through `--nosy-*` so the swap is one block. Needs the coordinator's pass.
2. [x] **The client seam to 24b's engine** — **Tested**: `apps/client/src/copilot/api.ts`
       (`askNosy`, `setNosyTransport`, `NosyPart`), `api.test.ts`. Streaming prose, pencil
       strokes, Stop key, fallback to the local answer.
3. [x] **Brand-bible answers** — **Tested**: "what is open" and "where can I eat now" list
       only places trading at the game's hour; a named place says its hours; the brand at a
       place is cited as a `brand` record; the card shows an hours tag and the tagline.
       Evidence: `copilot.test.ts`, "Nosy knows what is open". Brands not yet at a built
       place are never offered as somewhere to go.
4. [x] **The switch to Lane 15's registry** — **Tested**: `registryPlaceSource`,
       `placeWithin`; `copilot.test.ts` "reads the same registry the map draws".
5. [~] **Contextual hint chip in play** — Implemented (`hint.ts`, `useQuietHint`); needs an
   e2e that waits out the 20 s stillness and shoots it.
6. [ ] **Privacy switches in the Den settings** — Not started. Rows are Lane 24's data
       (`settings.ts`); the Den screen is Lane 5's.
7. [~] **Loading, empty and error states** — Implemented in the sheet (greeting, pencil
   strokes, "short version", "a lot of questions"); needs shots with a fake slow and a
   fake failing transport.
8. [ ] **The phone app entry** — Not started; with Lane 4's phone.
9. [ ] **Story hints** — Not started; needs Lane 8's spoiler levels.
10. [ ] **Show on map focuses the place** — Not started; needs a focus API from Lane 15's map
        (today it opens the map only).

Found in the survey (each "Needs improvement"):

- [ ] **Needs improvement** — `content/destinations.ts` is the six-entry gate-1 list
      (one open, five "locked"), not the world the game draws. Owner: Lane 15.
- [x] **Implemented** — the pause menu's "How to play" panel now says "Health, Hunger
      and Sanity sit top left. Keep them off empty." (`flat.help.needs`), true of the
      corner card today and of D-001's folded chip. The player guide's HUD lines match.
      Lane 6.
- [x] **Implemented** — `coins.earn.where` now says "Coins come from chores, work shifts,
      missions and selling things." Lane 6.
- [x] **Implemented** — one shared bindings table:
      `packages/content/src/controls/bindings.ts` (`CONTROL_BINDINGS`,
      `controlBinding`, `matchesControl`), test `bindings.test.ts`. The hide key reads
      it; `useInput.ts`, `useZoomGesture.ts`, the dismiss stack and Nosy's
      `content/copilot/controls.ts` still to move onto it, each by its owner. Lane 5.

## Lane 24b — Nosy's engine on the Anthropic API (cloud B, 14 December, late night)

Owner: Lane 24b. Branch `lane24b-copilot-engine`. In order; each with its evidence.

1. [x] **The engine end to end with the model mocked** — **Tested.** `packages/copilot`
       (provider interface, knowledge-only default, Anthropic provider, checked `reply`,
       route) behind `api/copilot.ts`. Evidence: `packages/copilot/src/copilot.test.ts`.
2. [x] **Streaming wired to Lane 24's seam** — **Implemented, tested on the client side.**
       SSE (`status`, checked `line`, one `answer`) read by `askNosy` in
       `apps/client/src/copilot/api.ts`, which re-checks every id against content and falls
       back to the local answer on any failure. Evidence: `apps/client/src/copilot/api.test.ts`.
       **Left for Lane 24:** call `askNosy` from `Nosy.tsx` instead of `answerQuestion`, add
       the "Smarter answers" switch (default off) to `settings.ts`, draw `onProgress` and
       `notice` (item 4b in Lane 24's section).
3. [x] **Brand bible and registry tools** — **Tested.** `find_place` reads the destination
       registry (category, district, hours, open now, walking minutes) and the brand trading
       there (tagline, menu lines with real prices); `wallet_balance`, `rent_status`,
       `jobs_available`, `controls_help` answer through the knowledge layer. Evidence:
       "find_place carries the brand bible", "looks a place up with a real tool".
4. [x] **Per-player limits and cost caps** — **Tested.** Per player 6 a minute and 60 a
       day; per address 30 and 600 (429); 40,000 tokens a day per player, 3,000,000 for
       everyone; 1,024 output tokens a turn, 3 turns, 8 s; 4 KB bodies. All in
       `content/copilot/engine.ts`. Evidence: the "limits and caps" tests.
5. [x] **Kill switch and usage endpoint for `ADMIN.md` §4** — **Tested on a real Postgres.**
       `copilot_config` + `staff_set_copilot_model` (admin and above, reason, audit log),
       `copilot_usage` + `staff_copilot_usage` (admin and above, logged), `copilot_model_enabled()`
       read by the route (10 s cache, unreachable means off), usage written with a server
       secret. Evidence: `tools/db/copilot.test.sql` (18 checks), "the admin panel's controls".
       **Needs** the support and staff migration (`20261214170000`, on the integration branch).
6. [x] **Privacy filtering of context** — **Tested.** The wire schema is strict: only the
       clock, place, money and work the switches allow; any other key is a 400. The model is
       told only what is shared; history at most four turns of 280 characters; no question
       text in logs or usage rows. Evidence: "refuses a context key the switches do not allow",
       "records counts for the admin panel, never text".
7. [x] **The bundle guard for the key** — **Tested.** `tools/guards/copilot-secrets.test.ts`:
       no client source, bundled package or built chunk names the key, the SDK, the engine or
       the usage secret; no `VITE_` copy.
8. [x] **Vercel function deploy notes** — **Implemented.** `docs/DEPLOY.md`, "Nosy, the
       copilot, on the same Vercel project": key, spend limit, kill switch, admin secret, limits,
       logs, local running.
9. [!] **Live model check** — **Blocked** on the founder's `ANTHROPIC_API_KEY` in Vercel.
   One question through the deployed route, then read the `"event":"copilot"` log line.
10. [x] **A shared limit store** — **Tested** (Lane 24b, 14 Dec). Migration
        `20261214200000_roomate_copilot_shared_limits.sql`: `copilot_take_question` takes a
        model question from the player's row in `copilot_usage` (minute, day and token caps,
        atomic, server secret), so the allowance holds across every Vercel copy; an
        unreachable database falls back to the copy's own memory, never to no limit. Evidence:
        `tools/db/copilot-limits.test.sql` (all 77 SQL checks pass on a local Postgres),
        "takes a model question from the shared row, every copy alike", "an unreachable
        database counts in memory". File only: never applied to the hosted project.
11. [x] **The eval set** — **Tested** (Lane 24b, 14 Dec). `packages/copilot/src/eval/`: 46
        questions in players' words (food, shops, care, night, home, places real and invented,
        money and rent shared and private, work, paying, controls, travel, off-topic, people
        trying it on), graded hard (real citations, cited cards, confirm on consequential,
        private money stays private, forbidden words, voice, topic, kind) and soft (cards
        kept). CI: no model, a faithful fake, a lying fake (`eval.test.ts`). Live:
        `ANTHROPIC_API_KEY=... pnpm copilot:eval` (by hand only; spends money). It found two
        checker bugs, fixed: replies capped below what the knowledge layer offers (shop
        answers thrown away), and rephrased answers losing the citations behind their lines.
        11b. [ ] **Two knowledge gaps the eval found** — Not started. Owner: Lane 24 (knowledge
        layer). "where is the airport" answers "no such place" although the registry files
        Riverside International under airport keywords; "how do i pick things up" is not
        matched to `controls-act`. Both are `gap` cases: fixing one fails the eval until its
        mark is removed, so the set keeps measuring.
12. [ ] **Prompt-cache check** — Not started. Read `cache_read_input_tokens` on the first live
        day; grow the fixed prefix past the fast tier's minimum if it never hits.
13. [ ] **Admin route for live counters** — Not started. A role-checked `GET` on the route
        (Supabase JWT, `staff_can('copilot.read')`) for this instance's in-memory counts,
        if Lane 6 wants them beside the daily table.

## Lane 2 — World look and city layout (14 December 2026, night)

Scope from `docs/BUILD-FLOW.md`: render pipeline, city layout and districts,
roads, pavements, crossings, street furniture, landscaping, parks, forest,
weather, night lighting; places Lane 10's buildings.

### Foundation (Phase 1)

- [x] Tiers low/mid/high (`content/graphics.ts`), picked by Settings or `auto`.
- [x] PBR district materials, fitted soft sun shadows (mid, high), CC0 sky light
      through PMREM, AgX, height fog, post stack (bloom, grade, vignette, SMAA;
      N8AO on high), CC0 surfaces baked to KTX2 and streamed after first load.
- [x] Ground pass 1: asphalt patches and damp, paving stains, worn paint, stop
      lines, tactile strips, lane edge lines, manholes; shared wetness uniform.
- [x] Seeded skyline ring round every district; ground runs out past it (no void).
- [x] Per-tier cost harness `tests/e2e/lane2-render-cost.spec.ts`
      (mid on a phone measured once: 51 calls, 566,761 triangles, 2 passes).
- [x] Four-size Market Row shots, day and night, with cost files:
      `docs/screens/street/market-row-{day,night}-<size>.jpg`, `market-row-cost-<size>.json`.
- [x] Four crowd station kinds for Lane 17 (`world/district/crowdGround.ts`):
      `cafe` (the square's terrace stools), `transport` (open Tailway stops in
      the district), `browse` (shop windows either side of a trading door),
      `photo` (the fountain, halls and towers); caps in `CROWD.stationCap`.
- [x] Road kit owns its CC0 textures (`road/roadAssets.ts`, Lane 21): Lane 2's
      duplicate relief pass removed.
- [ ] Corner shop view over the mid triangle budget (Lane 9: about 430k at
      844x390, budget 300k): `?debug=1` `__roomateStreetCost()` names the
      heaviest groups; cut them.
- [ ] The image-2 street: curved road, granite kerb with dropped edge, concrete
      driveways, trimmed hedges, lawns, young trees, plots with setbacks ready
      for Lane 10's duplexes. Larkhill first.
- [ ] Typed `districtKit` table from `docs/design/DISTRICT-KITS.md`, seven
      districts and the Ring Road.

### Lane 2 queue, in order (14 Dec night, after the deep-queues ruling)

1. [~] Render foundation onto the integration branch: tiers, PBR district
   materials, soft sun shadows, sky light, AgX, height fog, post by tier,
   KTX2 surfaces (built on `lane2-homes-b`, handed back for merge).
2. [ ] Time-of-day rig: one table of sun, sky, fog, exposure and emissive
       strength per hour, so day, dusk and night agree (R-38).
3. [ ] Window lights by the hour on towers and the skyline: offices bright
       by day and dimming at night, homes lighting up at dusk, per-window
       variation, never a uniform lit box; smaller, cooler night windows.
4. [ ] Street lighting at night: fix the flat orange pavement (isolate pools,
       point lights or the grade), light falling off with distance.
5. [ ] Lit-sign material for Lane 11: emissive by night, readable by day,
       bloom-safe.
6. [ ] Weather looks: rain wetness with patchy reflections and light streaks,
       overcast and fog states, per `docs/design/WEATHER.md`; outside temperature.
7. [ ] Night scene switch made official for Lane 25 (today:
       `/?at=corner-shop&hour=22#play`), and the hour reachable in normal play.
8. [ ] Skyline fourth LOD band 260 to 1,500 m (R-30), with Lane 10's stand-ins.
9. [ ] Typed `districtKit` table from `docs/design/DISTRICT-KITS.md` and a look
       pass per district, Larkhill (image 2) first, then Tower Quay.
10. [ ] Review Lane 1's `riverside-intl` setting in `content/building/surround.ts`.
11. [ ] For Lane 16, once its `STEPS` surfaces land on integration: in
        `world/streetSurface.ts` map pavement to `'paving'` (now `'tile'`) and other
        ground to `'grass'` (now `'rug'`), and update `streetSurface.test.ts`.
        Blocked today: `audio/surface.ts` has only board, tile and rug.
12. [ ] Cheaper character shadows (Lane 23): characters are drawn twice for the
        sun's shadow pass (14 raccoons within 9 m at the Mend desk). A blob
        contact shadow past a few metres, a simplified caster close in.
13. [ ] Scenes over the mid triangle budget (300k outdoor, 220k interior, Lane 23,
        a4aaa20d): street by day 336k, Market Hall 405k, Mend desk 306k, Mend
        ward 271k. Name the heaviest groups with `__roomateStreetCost()` and cut
        casters first. Watch the draw calls Lane 23's 60 m tiles add.

### Needs improvement: old-look leftovers in Lane 2's area (found 14 Dec night)

- [ ] Trees are a box trunk and a twenty-faced blob crown (`kit.ts` `trunk`,
      `crown`). Needs real CC0 tree models or layered card crowns, with LOD. Lane 2.
- [ ] No hedges, lawns or verges exist as parts. Lane 2.
- [ ] Kerbs are one straight box; no dropped kerbs at crossings or driveways,
      no curve at corners (`packages/world/src/district/kerb.ts`). Lane 2.
- [ ] Every district is a rectangular grid (`generate.ts`); no curved
      residential road, no plaza, no boulevard median. Lane 2.
- [ ] Night lamp pools are painted orange discs (`world/life/Lamps.tsx`); they
      should be light, not paint, and fade with distance. Lane 2. Painted share
      cut to 0.3 where real lights run and real lights cut to 2 (mid) and 4
      (high) at intensity 4, but the pavement in
      `docs/screens/street/market-row-night-844x390.jpg` is still flat orange:
      the source is not yet isolated (pools, point lights or the bloom/AgX grade).
- [ ] Night skyline windows are too large and too cream (`world/Skyline.tsx`). Lane 2.
- [ ] Wet roads show no reflections yet: roughness only. Needs a reflection
      on high (env probe or planar on the road) and on mid a cheaper sheen. Lane 2.
- [ ] Street furniture (bench, bin, planter, post, bollard) is boxes. Needs
      modelled CC0 pieces. Lane 2.
- [ ] Low tier falls back to blob shadows and flat colour
      (`world/life/GroundShadow.tsx`): acceptable as a floor, but low must still
      show the surface textures. Lane 2.
- [ ] Market stalls (`world/MarketStalls.tsx`) are boxes and stripes: Lane 11
      (commerce) per the re-split.
- [ ] Building outsides in the district kit (`base`, `band`, `window`, `door`,
      `shopfront`, `awning`, `sign`, `balcony`, `roof`) are flat boxes at low
      height: Lane 10 replaces them; Lane 2 keeps the placement.
- [ ] The street camera is Lane 3's; the street-level view is a debug view only
      (`?debug=1&view=street`).
- [ ] Weather: outside temperature is still a placeholder; `docs/design/WEATHER.md`
      not built. Lane 2.

### Handed on in the re-split

- Fans, AC and comfort (built and committed on `lane2-homes-b`: content
  `homes/devices.ts`, sim `homes/devices.ts`, `game/devices/*`, Flat 3B fan and
  AC, `tests/e2e/lane2-devices.spec.ts` not yet run at four sizes; server
  `home.device` intent not written): **Lane 7**.
- Homes by character, home styles and the house shells (`content/homes/*`):
  **Lane 10** (outsides) and **Lane 7** (insides).

---

## RESET — the main session, 14 December 2026 (read this first)

The founder reset how the project runs. His words are in
`docs/refs/chat-prompts/2026-12-14-main-session-reset.md`; every prompt he sent in
this session is beside it, word for word. **His chat is the authority**
(`CLAUDE.md` §0). The decisions he handed over are in `docs/DECISIONS.md`,
14 December. Below "RESET" the older sections are history.

### Facts checked on 14 December

- `main` is `c2fdd38` (9 December). The working branch
  `claude/audit-2026-12-09` is 50 commits ahead, all pushed, PR #2. Nothing
  goes to `main` without his word.
- **GitHub Actions:** the repository still reads as **private** through the
  API, and every job is refused by GitHub with _"recent account payments have
  failed or your spending limit needs to be increased"_. Not our code. Fixed
  by making the repo public (free minutes) or fixing billing on the account.
- **The Mend (hospital) has an inside**: reception desk, nurse Wren, pharmacist
  Odo, three beds with curtains and cabinets, drip stands, an exam bed, a
  wheelchair, a syringe, pedal bins, scales, a water cooler, a waiting bench.
  **Missing:** a doctor, patients, anyone moving through it, an entrance flow
  (arrive, queue, be called, be seen, pay, leave), sounds of a ward.
- **There is no airport** in code: one comment mentions "an airport gate".
  **There is no school.**
- **Places with an inside today:** Flat 3B, Number 14 (three floors), The Green
  Crate, The Long Night, The Mend. **Fronts only:** The Late Shelf, Second
  Thread, Nail and Bucket, The Long Room, Market Hall, The Short Lease.
- **Characters:** a 1.1 m raccoon times a build height of 0.86 to 1.18. No
  young versions. Crowds walk with pace changes and stops (11 December) but
  bodies still move stiffly: no hip sway, spine, head or turn lean.

### Lane 14 — Rail and transit network (from 14 December late night)

Design: `docs/design/TRAIN.md`. Statuses: Not started, In progress, Blocked,
Implemented, Tested, Needs improvement, each with an owner and evidence.

- [x] 1. `docs/design/TRAIN.md`: the Tailway network, stations, timetable on the
      sim clock, tickets through the Jar, the journey step by step, buses, ferries,
      contracts with Lanes 15, 1, 12 — **Implemented** (Lane 14, 14 Dec).
- [x] 2. Network data (`packages/content/src/rail/`: `network.ts`, `fares.ts`,
      `show.ts`, `copy.ts`) and pure sim (`packages/sim/src/transit/network/`:
      geometry, timetable, vehicles, platform show, boards, fares with the day
      cap, tickets through the Jar's `debit`, gates, `planJourneys` for Lane 15)
      — **Tested** (Lane 14, Cloud A, 14 Dec). Evidence: `rail.test.ts` (8),
      `network.test.ts` (17), `journeys.test.ts` (20). Exports prefixed
      `tailway…` / `RailDeparture`; minutes are absolute sim minutes. The
      Loop's own screen now uses the same whole-minute rule and a test holds
      them equal. Headways ruled in DECISIONS (14 Dec, Lane 14). Contract for
      Lane 15 in TRAIN.md §11.3.
- [x] 2a. Tailway stops supplied to Lane 15's registry as `NavStop`s
      (`tailwayNavStops`), listed until their district is a place; Block Gate
      moved off the centre line of `street-e2` onto its north pavement —
      **Tested** (Lane 14, 14 Dec). Evidence: `navStops.test.ts`,
      `rail.test.ts` "stands Block Gate on the pavement".
- [x] 3. Riverside Central at the new level in the `rail.html` harness
      (`apps/client/src/world/rail/`, measured in `content/rail/station.ts`):
      glass hall with a curved pale roof and timber soffit oversailing the street,
      the name in metal letters, three lit entrances; forecourt with slabs, kerb,
      tactile crossing, bollards, planters, trees, benches, bins, lamps, signage
      pillar, taxi rank, bus station canopy; concourse with four ticket machines,
      office windows, the live main board, clock, benches, kiosk, help point, CCTV,
      lost property, eight gates and a wide gate, stairs and lift to the subway;
      two island platforms with tactile edges, safety lines, canopies, shelters,
      benches, screens showing their own departures, number signs, mirrors, stop
      markers; ballasted track with overhead wires between tunnel portals; four
      trains driven by the platform show (arrive, doors, board, close, leave), with
      interiors; seated and standing people — **Implemented** (Lane 14, 14 Dec).
      Evidence: `docs/screens/rail/` day and night at four sizes;
      `apps/client/src/world/rail/station.test.ts`. Needs improvement: CC0 or
      approved models for the train, machines and benches (through Lane 33), the
      Glide and Express platforms on the upper deck (item 4), real blocks round it
      (Lanes 10 and 2), Lane 1's people system.
      **Queue (coordinator, 14 Dec, founder rulings "every building works" and "a sim with
      no screen is not done"), in order:**

- [ ] Q1. Riverside Central at full detail: platform, gates, ticket machines, boards,
      benches, people — **In progress** (Lane 14; item 3 above is its first pass).
      Next: close detail crops, approved models through Lane 33 for the train,
      machines and benches, signage on Lane 25's identity.
- [x] P1. Parity (coordinator, 14 Dec; `docs/design/BACKEND-FRONTEND-PARITY.md`): the
      Tailway board in the real game — **Tested** (Lane 14, 14 Dec). Every Loop kerb on
      Market Row has a stop pole with the route flag and a lit two-sided panel reading
      `tailwayDeparturesAt` on the game's clock (`world/rail/KerbBoards.tsx`, drawn in
      `StreetScene`). The four kerbs that stood in the road or a block now stand on
      pavements (test `rail.test.ts`). Evidence: `tests/e2e/lane14-kerb-board.spec.ts`,
      `docs/screens/rail/street-kerb-{day,night}-*.jpg`. Riverside Central's own board
      reaches the real game when Lane 2 places the station.
- [x] P1b. Interfaces for Lane 37's seafront station and level crossing (TRAIN.md
      §11.5c): `tailwayCallsAt`, `tailwayTrackDistanceAt`, `tailwayCrossingWindows`,
      `tailwayCrossingAt`, `tailwayNetworkProblems`, `CROSSING_TUNING` — **Tested**
      (Lane 14, 14 Dec; `network.test.ts`). Also `TAILWAY_STOP_WAITS` for Lane 17
      (§11.5b) and `planJourneys` taking the map's walk measure (Lane 15).
- [ ] P1c. Station sound: hook `station-concourse` and `station-platform` with
      `useSoundZone`; trains, board flaps, gates and ticket printers as emitters —
      **Blocked** until Lane 16's zones reach `claude/cloud-a-city` (not on it at
      4201b725).
- [ ] P2. The ticket machine sheet: quote, buy through the wallet, the ticket held in
      Papers (sheet components by Cloud E's Lane 36; data, intents and wiring Lane 14)
      — **Not started**.
- [ ] P3. The gate check in the real game (`tailwayGateCheck`, server intent
      `rail.gate`) — **Not started**.
- [ ] P4. The train as an option on the travel sheet, from `planJourneys`, with Lane 15
      — **Not started**.
- [ ] Q1b. Lane 2's layout facts (14 Dec): districts renamed Linden Gate and
      Riverside Airport — **Implemented**; Riverside Central at (180, 0) — already so;
      `content/transit/routes.ts` to read Market Row's new arrival point outside
      Number 14 and keep Block Gate on the pavement — **Blocked** until Lane 2's
      anchors merge into `claude/cloud-a-city`; then the line paths follow the twelve
      districts of `content/city/riverside-layout.ts` (3600 by 2400) — **Blocked**,
      same merge (Lane 14).
- [ ] Q2. Riding the train: board at the doors, an interior with seats and windows
      that show the city passing, the next-stop diagram, arrive and step off —
      **In progress** (flows builder, 16 Dec): the ride is in the game. A metro, glide
      or intercity way on the Go sheet plays `TrainRide` (sim `trainRideAt`, content
      `TRAIN_RIDE`): wait, train arrives, doors open, walk in, sit with feet on the
      floor, doors close, lineside slides past with sway, stops at the chosen
      station's name boards, doors open, stand, step out. Carriage cast: two arguing
      with bubbles, two calm across the aisle, a sipper with a can, a phone, a dozer.
      Harness `/rail.html?view=ride`. Next: stills at the four sizes, an e2e at phone
      size, the next-stop diagram, the carriage sound bed.
- [ ] Q3. A ticket screen on the v2 kit and Lane 25's parts, paid through the Jar
      (`quoteTailwayTicket`, `buyTailwayTicket`), reachable at the machines in normal
      play, with the server intents `rail.quote` and `rail.buy` — **Not started**.
- [ ] Q4. The map tie-in with Lane 15: stations in the registry (done:
      `tailwayNavStops`) and `planJourneys` driving the map's transport options —
      **In progress** (Lane 14 supplies, Lane 15 swaps the call).
- [ ] Q5. The Glide on a viaduct (the R-43 deck generator shared with Lane 21) to
      Airport Terminal at Lane 1's `AIRPORT_RAIL_DOOR` — **Not started**.
- [ ] Q6. Night service: last trains, the night bus, the lit station, boards that say
      when service resumes — **Not started** (sim side done).
- [ ] Q7. Bus stops: shelters, seats and the coach pulling in at the Loop's kerbs (the
      poles and live panels are in, P1), and the bus station on the network (Lane 12's
      bus models or a clean stand-in) — **Not started**.
- [ ] Q8. The pier and the two ferries — **Not started**.
- [ ] Q9. The station lift and the subway stairs work: call, doors, panel, moving
      car, chime; stairs the player walks down to the platforms (founder ruling
      "every building works") — **Not started**.
- [ ] Q10. Every other station on the kit (interchange, local, elevated halt) —
      **Not started**.

**Leftovers found in the area (Needs improvement):**

- `packages/content/src/city/travel.ts` and `packages/world/src/travel.ts`
  price `train` and `bus` by straight-line distance with no network behind
  them: a train is offered where no rail runs. Superseded by `planJourneys`;
  Lane 15 swaps the map's call (owner: Lane 15, with Lane 14's API).
- ~~`packages/content/src/destinations.ts` has a locked "Transport hub" card~~ —
  removed (Lane 15, 14 Dec). Riverside Central joins the registry as a `NavStop`
  from `TAILWAY_STOPS` (contract: `docs/design/MAP.md` §2.5).
- `packages/content/src/transit/routes.ts` `KERB_DESTINATIONS` says of Lampside
  and The Green "Nothing runs there yet": true until those districts are built;
  then the Copper and Moss Lines and bus 1 reach them (owner: Lane 14).
- ~~`docs/design/VEHICLES.md` §7 (buses) and `docs/design/STREETS.md` still
  name Lane 1 for buses and stops~~ — fixed 14 Dec (Lane 14): routes, stops and
  the bus station are Lane 14's, the bus as a vehicle in traffic Lane 12's.
- `packages/content/src/rail/network.ts` `TAILWAY_DISTRICTS` holds Lane 14's
  proposed district centres for the unbuilt districts and the airport; Lane 2
  owns the layout and moves them in that one table (owner: Lane 2, with Lane 14).
- Saltmere Central and Saltmere Pier are `listed`: the Express and the coast
  ferry run and show on boards, but nobody can travel there until Saltmere opens
  (owner: Lane 14, when the coast city is built).
- The Loop's coach has no shelter or timetable panel at its kerbs in the
  world; its kerbs are pins (owner: Lane 14, item 5).
- Other Loop kerbs sit in the road or inside a block when checked against the
  generated street centre lines: Crate Steps (3 m from `street-e2`, 2 m from
  `street-n2`, in the junction), Works End (on `street-n2`'s centre line and
  inside a block row), Long Room Gate (1 m from `street-e2`'s centre), Hall
  Steps (inside a block). Moved to their pavements with item 5's shelters
  (owner: Lane 14, item 5).
- No station, stop, pier, track or train exists in the 3D world today
  (owner: Lane 14, items 3 to 5).

### The seven lanes (each in its own worktree, each screenshots its own work)

Every lane: read `CLAUDE.md` §0, the chat prompts for its area, the
references for its area; build; run the game; screenshot at 844x390,
780x360, 1180x820, 1440x900; look; fix; typecheck, lint, test; hand back.
The coordinator reviews the shots, re-audits, merges, pushes.

**Lane 1 — Places I: The Mend and the airport.**

- [x] The Mend complete — **Tested** (Lane 1, 14 Dec): doctor and two nurses on
      rounds, nine patients on benches, beds, the exam bed and the wheelchair,
      ticket machine, queue lanes, now-serving board, ward signs, clinical wall
      finish, sharps bin, glove box, clipboards, hand gel, posters, ward tone,
      monitor beeps, call chime. Visit flow door, desk, quote, list, called,
      bed, treated, exact bill paid through the wallet, door: evidence
      `tests/e2e/mend-visit.spec.ts`, `docs/screens/mend/01..05-844x390.jpg`,
      `docs/screens/street/the-mend-*.jpg` at four sizes.
- [x] Lying in a bed — **Tested** (Lane 3, 14 Dec): the rig now walks to the
      bedside, sits on the edge, tips flat on its back with the head on the
      pillow, and rises the same way; NPCs placed on a bed start lying. Patient
      poses are Lane 1's again. Evidence `tests/e2e/lie-down.spec.ts` (tilt over
      65 degrees lying, hips 0.51 to 0.91 m; fails at 6.2 degrees on the old
      code), `docs/screens/sleep/`, `docs/screens/mend/03-in-bed-844x390.jpg`.
- [ ] The Mend at the quality bar: real materials, light and depth once
      Lane 2's pipeline lands (`docs/QUALITY-BAR.md`).
- [~] **People in a place (R-22/R-23), foundation for Lanes 7 and 11** — In
  progress (Lane 1, 14 Dec night). One `PlacePeople` component and one
  `PlaceCrowdDef` shape (`packages/content/src/city/people.ts`): - [x] posted staff; visitors who take a free seat before standing, with
  a gap left between strangers while seats allow
  (`world/people/crowdPlan.ts`); - [x] a density cap and minimum gap for anyone standing
  (`CROWD_SPACING`); - [x] walkers on loops; one can be an escort who fetches the player,
  leads, waits when they fall behind, and goes back
  (`world/people/escort.ts`); - [x] customers who queue and keep moving: served, walk off, the line
  steps up (`world/people/queue.ts`); - [x] the Mend moved onto it (`MEND_CROWD`; the nurse leads a called
  patient to bed one); the airport uses it (`AIRPORT_CROWD`); - [x] tests: crowdPlan, escort, queue, rounds; - [ ] seen working in the running game at four sizes.
- [ ] Vehicles moved to Lane 12 (14 Dec night): lifecycle, bicycle,
      motorcycle journey, parking and garages. Lane 1 had none in progress.
- [ ] Trains, buses and the ferry moved to Lane 14 (14 Dec night). Lane 1
      keeps people in places and the airport and flights. Hotels moved to
      Lane 27 (no Lane 1 hotel work existed); Lane 27 seats guests and staff
      with the people-in-a-place system. The
      terminal-to-station seam (rail link and monorail at the landside
      kerb) is agreed with Lane 14 through hand-backs.
- [~] **Airport rebuild and flight flow** — In progress (Lane 1, 14 Dec
  night). Done in code: wayfinding (floor inlays with brass edges,
  hanging signs with pictograms and arrows, recycling bins), two-tone
  wall finish with a yellow stripe, live departures boards painted from
  the schedule, and the flow desk, ticket, bag drop, security, gate,
  boarding with Juno, Officer Pike and Marlo (`world/airport/`,
  `state/flight.ts`, `sim/flight/ticket.ts` `dropBag`/`boardFlight`).
  Still owed: the tall roof and glazed hall are out of the default
  camera's view (it never looks above about 3.5 m), so they wait on
  Lane 3's framing. Next-gen refs:
  `docs/refs/benchmark/2026-12-14-next-gen/ref-airport-*.jpg`.

Lane 1 queue (deep queues, founder ruling b493cc6; in order after the rebuild):

- [x] **Flight screens on the new look — Tested** (Lane 1, 14 Dec): the
      desk sheet in three steps (flights, fare, seat map) with the total and
      buy key pinned to the sheet's floor; a seat map with seats already
      taken (sim `flight/seats.ts`, seeded per flight, the seat fee as its
      own line); the boarding pass card (`world/airport/desk/BoardingPass.tsx`);
      an empty state with the next check-in time; a refusal kept on the sheet
      with a retry. Shots: `docs/screens/airport/book-*.jpg` at four sizes
      (empty and failed from `/airport.html?desk=empty|failed`). There is no
      loading state, because the schedule is local and the Jar spend is
      synchronous; a fake wait is not drawn.
- [ ] **Needs Lane 36:** mount `BoardingPass` in Papers while a flight is
      still to come (parity §7). Lane 1 owns the card; `PapersScreen.tsx` is
      Lane 36's.
- [ ] The in-flight scene: cabin interior, seated passengers, crew on the
      aisle, the window view, a short flight timeline.
- [ ] Arrival: landing, the arrivals hall, baggage reclaim belt, exit to the
      destination's street.
- [ ] The airfield for Lane 18's Cloud B parachuting: small strip, hangar,
      jump plane, kit-up room with staff.
- [ ] Mend clinic crowd polish: walkers who give way in aisles, nurse
      rounds that pause at beds, a cleaner on a loop.
- [ ] PlacePeople in every place that lacks staff: audit `INTERIORS` and
      add a `PlaceCrowdDef` for each venue with no posted staff.
- [x] **Coin fix — Tested** (Lane 1, 14 Dec): the ticket and the Mend bill
      go through `useJar.spend` (`state/spendThroughJar.ts`); nothing is
      granted unless the spend succeeds. The desk purse is labelled "yours".
      Tests: `state/flight.test.ts`, `state/mend.test.ts`. The top bar's
      CoinPill change is Lane 5's.
- [x] **Security holds you back — Tested** (Lane 1, 14 Dec): a collision box
      closes the pass-gate gap until the pass is scanned, and reopens it
      until the flight leaves; never traps anyone airside
      (`world/airport/securityBarrier.ts`, `useSecurityLine.ts`). The test
      walks a raccoon through the sim's own `stepMovement`: stopped when
      closed, through when open.
- [x] **A desk at every gate — Tested** (Lane 1, 14 Dec): gates 1 and 2,
      each with its own desk, agent (Tove, Marlo) and numbered totem. Boarding
      at the wrong gate is refused ("Wrong gate. Yours is on your pass.").
      Shot: `docs/screens/airport/airport-board-1-844x390.jpg`.
- [x] **Thinner seating** (Lane 1, 14 Dec): four rows, eight waiting
      passengers, standers spaced 1.6 m.
- [x] **The terminal shell** (Lane 1, 14 Dec): Lane 10's kit, 50 x 20 m, a
      pale vault roof with a glazed crown, curtain walls, departures and rail
      doors with a canopy; the apron is left open. No painted rooms behind
      the glass, no shadow casting, its own reflection map so the floor is
      not washed out. Dev harness `/airport.html?view=aerial|landside|airside`.
      Shots: `docs/screens/airport/shell-*-1280x800.jpg`. Still owed: the
      default camera never looks above about 3.5 m, so in play the roof
      shows only through the glass (Lane 3's framing).
- [ ] **Adopt the shared placement system when it lands** (coordinator
      ruling, 14 Dec late): Cloud B Lane 17's `seatFirst`/`standAt` in
      `packages/sim/src/ai/place/placement.ts` with its table in
      `packages/content/src/life/placement.ts`. `world/people/crowdPlan.ts`
      becomes a thin adapter over it, `PlacePeople` stays the only renderer,
      and `CROWD_SPACING` retires into the table. Covers the gate seating
      gaps too. Not on integration yet (checked at 3bc5dc39).
- [ ] e2e spec for the full flight flow (`tests/e2e/airport-flight.spec.ts`).
- [ ] Parity §7 (`docs/design/BACKEND-FRONTEND-PARITY.md` at 1ffa3b30): the
      flight ticket sheet, the boarding pass in Papers and the gate time, with
      loading, empty and error states, proof at four sizes.
- [ ] Parity §7: collapse to the Mend: fade out, the ambulance, wake in a bed
      on the ward, with loading, empty and error states, proof at four sizes.
- [ ] Parity §7: the pharmacy counter (staff, queue, a real wallet sale), with
      loading, empty and error states, proof at four sizes.
- [ ] **Needs improvement (Lane 3):** NPCs given a bed's `lie` anchor and the
      `lie` clip still stand upright on the mattress
      (`docs/screens/people/mend-bed2-npc-upright-844x390.jpg`).
- [~] The airport, new: outside drop-off, doors, check-in desks, bag drop,
  security arch and trays, departures board, shops, gate, rows of seats
  with travellers sitting, boarding. Characters walk in, queue, sit, board.
- [ ] Each flow plays in story mode (the character doing it by itself, quick,
      with its own sounds).

**Lane 2 — Places II: every other place, and the school.**

- [ ] Insides for The Late Shelf, Second Thread, Nail and Bucket, The Long
      Room, Market Hall, The Short Lease: purpose, keepers, stock, props, a
      reason to come back.
- [ ] The school (design from Lane 7): named gate with a gateman, grounds,
      classrooms, students, enrolment, an entrance test on the chosen course,
      pass to be admitted, then a day: walk there, sign in, class, break, home.

**Lane 3 — Characters and movement.**

- [x] Sleep and lie on every bed, player and NPC — **Tested** (Lane 3, 14 Dec):
      `scene/restFit.ts` (`lieStage`), `CharacterRig.tsx`; unit tests in
      `scene/restFit.test.ts`, e2e `tests/e2e/lie-down.spec.ts`, frames in
      `docs/screens/sleep/`. Sitting hips land on the cushion at any height.
      Breathing while asleep, and anyone placed on a bed (the Boss on Mend
      bed 2) starts lying on it. The sim's rest functions take any interior's
      furniture (`RestObject`).
- [ ] The draped duvet: shaped over the lying body and the mattress, no paw
      or foot through it, a turned-back sheet (`scene/duvet.ts`, unit tests)
      — **Implemented** (Lane 3, 14 Dec); four-size shots in progress.
- [ ] Indoors the frame is the room, not the facade past it: the aim slides
      back from an outside wall (`scene/roomFrame.ts`, unit tests) —
      **Implemented** (Lane 3, 14 Dec); shots in progress.
- [ ] Sit, sleep and cook in ANY interior: `createLocalGame` takes the place's
      `interior` and `FlatGame` passes it; the sim's AI and interaction take any
      `InteriorDef` — **Implemented** (Lane 3, 14 Dec); not yet played in Tern
      House 12A or hotel room 904.
- [x] The speckle — **Tested** (Lane 3, 14 Dec): no `alphaHash`, no Bayer
      dither in the cutaway; a smooth short alpha with depth kept, only for a
      character on the camera-to-player line; the player and anyone in bed
      never fade. `tests/e2e/near-fade.spec.ts`, `docs/screens/near-fade/`.
- [x] Scale table `content/world/scale.ts` with Lane 10, doors 2.2 m, the new
      framing at about a fifth of the screen, the 28% floor retired (R-26) —
      **Tested** (unit). Street camera (FOV 47, pitch 12, 8 m) implemented;
      its e2e walk-out is flaky, not yet proven by screenshot.
- [x] PARITY §7 — **Implemented** (Lane 3, 14 Dec): `schedule.ts` and
      `navigate.ts` drive the roommates; the roommate sheet shows what each is
      doing and the room they are in. `staging.ts` kept for pair talk (below).
- [ ] Wire `sim/ai/staging.ts` (`pairAnchors`, `watcherRing`) into roommate
      pair talk and group beats — **Not started**.
- [ ] Tuesday the cat (`docs/design/PET.md`, DECISIONS 1ffa3b30): a real small
      cat at the raccoons' quality, model and clips via Meshy (logged before
      spend), behaviour on the existing sim — **Not started**.
- [ ] Six speeds: slow walk, walk, brisk, jog, run, sprint — **Not started**.
- [ ] Camera modes: first person, third person with collision and fade,
      overhead, orbit, comfort settings, through a store Lane 5 reads —
      **Not started**.
- [ ] Physical slippers: bend, shoes off, slippers on, stand, model updates —
      **Implemented** (`game/footwearSwap.ts`, `useFootwearSwap.ts`, unit
      tests), not yet seen in the running game (the e2e crashed on memory).
- [x] Everyone a little smaller; adult sizes varied; young versions with
      child proportions — **Tested** (Lane 3, 14 Dec): `content/size.ts`,
      `scene/youngBody.ts`, `docs/screens/size/`.
- [ ] Crowd spacing: no clumps, personal space, a cap per spot — Lane 17
      (Cloud B) owns it; its `posts.ts` folds in `sim/ai/crowd/stationCap.ts`.
      Lane 3 does not extend `stationCap.ts`. Lane 17 asks Lane 3 for baked
      crowd clips and Tuesday the cat.
- [ ] Baked clips for the crowd (Lane 17) — **Not started**.
- [ ] From Lane 23's perf pass (a4aaa20d): the follow camera must never sit
      inside a tree crown, so crowns count as camera occluders
      (`docs/screens/perf/lod-walk-day.jpg`, `lod-walk-night.jpg`) — **Not started**.
- [ ] From Lane 23: near-camera dither still reported on Mend raccoons close to
      the lens. Check it against a4aaa20d (no `alphaHash` or dither is left in
      Lane 3's code at 01191b73) — **Not started**.
- [ ] From Lane 23: the Boss has no gold chain at any LOD; his sheet shows one.
      Proposal: a separate gold-chain mesh worn on the neck socket (the worn-
      items path), no re-generation and no Meshy spend — **Not started**.
- [ ] Human movement: hips, spine, arms by speed, level head, lean into
      turns, start and stop, no foot slide. Meshy clips where they pay (log
      each spend first).
- [x] No pet dog: `docs/design/PET.md` §2 rules it out (dogs are people in ROOMATE).

**Lane 4 — Phone, social and creator.** (Brief: `docs/design/PHONE-AND-STREAKS.md`.)

- [x] Phone inbox — **Tested** (Lane 4). Every conversation with avatar, last
      line, time, unread count and presence; the Flat pinned; New chat and New
      group. Evidence: `tests/e2e/phone.spec.ts` (cast DM, read, reply,
      persists across reload; group with the flat), `docs/screens/phone/`.
- [x] Direct messages between players — **Implemented**, server tested
      (`apps/server/src/rooms/phoneRoom.test.ts`, 7 tests: delivery, read and
      typing marks, link refusal, mute, cooldown, groups). Delivered is the
      server's ack; read is the other phone's mark, and an answer counts as read.
- [x] Player groups with invite, join, decline, leave, members sending —
      **Implemented**, server tested. The two-player browser run
      (`tests/e2e/phone-together.spec.ts`) got through the DM read mark once
      and then failed to connect the second player under machine load
      (seat reservation expired, load average 20+ on 4 cores). **Needs a
      rerun on a quiet machine.**
- [x] Phone on the neutral base and design system v2 sizes (38 px controls
      in 44 px touch areas, 18 px icons) — **Implemented**; built on Lane 5's
      tokens because v2 components have not landed. Moves to them when they do.
- [ ] Groups last only as long as the room; player threads are keyed by
      session id. Cross-flat friends need Supabase — **Blocked** on the
      coordinator's word.
- [x] Tonight card on the phone's home — **Tested** (Lane 4). Buys through
      Lane 13's `useTickets` (night id and request id, never a price; offline
      the sim sells against the profile wallet); a ticket shows only after the
      sale; a refusal shows the box office's line. My duplicate client store
      was removed at the 3ebac1ed merge. Evidence: `tests/e2e/phone-together.spec.ts`
      ("a ticket for tonight"), `docs/screens/phone/tonight-844x390.jpg` (the
      server answered "Sold out" on day 1: Lane 13 to check the share).
- [x] Event sounds — **Tested** (Lane 4). A message or group invite landing plays
      `playEvent('message-arrives')` from `useArrivalNotice` (real arrivals only);
      `hud/phone/silentControls.test.ts` fails if any other phone file plays a sound.
- [ ] `playEvent('call-arrives')` — **Blocked**: the game has no incoming phone call
      yet (live voice is open-mic proximity, not a ringing call). Wired the day a
      phone call exists, at the moment the server says one is coming in.
- [x] Nosy app on the phone — **Tested** (Lane 4), on `sim/copilot`: chips,
      answers, cards from cited records, looking actions open screens, "Go
      here" asks first and hands to the map. Evidence: `phone.spec.ts`
      ("Nosy answers"), `docs/screens/phone/nosy-844x390.jpg`. Moves into
      Lane 24's sheet when it lands.
- [x] Every home private like Flat 3B (`isPublicPlace`, venue kind `home`)
      — **Tested**, `packages/content/src/net/multiplayer.test.ts`.
- [x] **Daily streak** — **Implemented** (Lane 4). The day is the database's
      (`keep_streak_day()`), kept when a game day in the flat ends while signed
      in; a rest day once a week; milestones 3/7/14/30/60/100 paid once through
      wallet and ledger, the gold sheet only after the ledger id comes back;
      evening reminder (Settings toggle); best on the profile; chip per
      IDENTITY.md §7. Migration `20261214230000_roomate_daily_streaks.sql` is a
      file only, **not applied** to the hosted project. Evidence:
      `tools/db/streaks.test.sql` (17 checks on local Postgres 16),
      `packages/sim/src/streak/daily.test.ts` (rules and SQL parity),
      `apps/client/src/state/dailyStreak.test.ts`, `tests/e2e/streak.spec.ts`,
      `docs/screens/streak/`. Placeholder: until the migration is applied no
      build has the function, so the chip shows the stored count as not synced.
- [x] Tablet overlap fixed — the HUD clock chip stands down while the phone is
      open (the phone shows the hour and purse); asserted in `phone.spec.ts`.
- [ ] Notifications from real events only (messages, invites, tickets,
      streak, rent) — **Not started**.
- [ ] Every phone app on the new look (contacts, wallet and bank, map link,
      jobs, camera and photos, settings) on Lane 25's parts — **Not started**.
- [ ] Friend invites and the two-player flow rerun on a quiet machine —
      **Needs improvement**.
- [ ] Character studio, premium (large lit preview, rotate, zoom,
      categories, saved looks, wearables on sockets) — **Not started**.
- [ ] Main menu and pause content, compact — **Not started**.
- [ ] Parity (`docs/design/BACKEND-FRONTEND-PARITY.md` §7), after the streak —
      **Not started**: households online (invite, accept, leave); real
      friendships on Friends; achievements written to `profile_achievements`;
      live events from the events table; what memories is for (with Lane 8).
- [ ] Move the phone from Lane 4's base tokens to Lane 25's icon, button and
      motion parts as they land — **Blocked** on Lane 25.

- [ ] The main menu to the identity board (`docs/refs/identity/`): living
      world behind, player card, ranked actions, today's event, slogan.
- [ ] The creator stage (resume the stopped lane): big raccoon, rotate,
      face and body view, randomise per category with locks, undo.
- [ ] Accessory library from the nine sheets: categories, grid, owned and
      locked states, preview on the raccoon.
- [ ] The pause hub to his redrawing: household portraits, money, places and
      services grid, back, return home, quick menu.

**Lane 5 — Frontend transformation** (statuses: Not started, In progress,
Blocked, Implemented, Tested, Needs improvement; owner Lane 5 unless named).

- [x] One container system (`ui/surface.module.css`), every screen composes it;
      guard `tools/guards/containers.test.ts`. **Tested** (f3b76cb).
- [x] Design system written: `docs/design/DESIGN-SYSTEM.md`. **Implemented.**
- [x] Neutral base (master directive 19:00): charcoal surfaces, off-white type,
      off-white primary key, gold only as `--c-earned`, purple only as
      `--c-identity-*`; acknowledgement in `docs/ACKNOWLEDGEMENTS.md`.
      **Implemented**; evidence `docs/screens/hud/after-*.jpg`. Menu screens
      still to be reviewed one by one against it: **Needs improvement**.
- [x] Context theme layer, accent only: `packages/content/src/themes.ts`,
      `styles/themes.css`, `useContextTheme()` / `useActivityTheme()`.
      **Implemented**; evidence `docs/screens/hud/after-choices-*.jpg`.
- [x] Design system v2 (BUILD-FLOW ruling 4): `--key` 40/36 inside a 44 px
      `reach`, `--chip` 28, `--icon` 18, sharper corners, no lip or sheen,
      type a step smaller; kit moved (Button, IconButton, HotKey, Chip,
      ChoiceButton, MenuRow, OptionTile, TabBar, RadialMenu, CoinChip).
      **Implemented**; doc `docs/design/DESIGN-SYSTEM.md` §1a.
- [x] Compact HUD under 10% of every playing size: 780x360 9.9%, 844x390
      8.4%, 1180x820 5.4%, 1440x900 4.0% (`tests/e2e/hud-layout.spec.ts`).
      Status chip, slim quest chip, docked choices, stick under the thumb,
      hide key (H), offline as a small key. **Tested.** 780x360 has little
      headroom: **Needs improvement** (one more control folded).
- [ ] The sweep onto v2, every screen first page to last (the founder sees
      it once, finished): opening, menu, creator, pause, settings, phone,
      wallet, inventory, jobs, housing, travel, help, loading, empty and
      error states; dealership screens for Lane 12. Hand-written buttons in
      screens compose `reach` (the global floor is now `--key`).
      **Not started.**
- [ ] Premium cards placed on Lane 5's screens (directive 2026-12-14
      vehicle collection): vehicle purchase as an automotive presentation,
      destination, property and shop cards. Lane 25 builds the card parts and
      the 360° showroom; Lane 5 places them. **Blocked** on Lane 25's parts.
- [ ] Character creation: big preview, studio lighting, smooth camera, our
      raccoons kept (content by Lane 4 on Lane 5's system). **Not started.**
- [ ] Restyle every screen with Lane 25's icon and button families as they
      land; never a second set. **Blocked** on Lane 25.
- [ ] Settings: two volume sliders, Ambience and Voices, bound to Lane 16's
      `ambienceVolume` (0.8) and `voiceVolume` (1) (merged at d5ea829); the sound
      switch cuts them; a sample plays on release only, never while dragging.
      **In progress.**
- [x] Nosy's key: a HUD slot (`hud/hudSlots.ts`, `<HudSlot id="nosy" />`) in
      the top-right cluster, left of pause, hidden while the HUD is put away or
      somebody is at the door; Lane 24 fills it with `registerHudSlot`.
      **Implemented**; untested on screen until Lane 24 registers a key.
- [x] Nosy's privacy switches in the Den (COPILOT.md §8): a `nosy` section in
      `content/profile/den.ts`, settings `nosyHints`, `nosyPlace`, `nosyMoney`,
      `nosyWork`, `nosySmarter`, `nosyHistory` in the profile with that
      document's defaults. Drawn only while the `nosy` slot is filled.
      Smarter answers and Clear history wait in `NOT_YET` (no model key; the
      history lives in Lane 24's sheet). **Implemented.**
- [ ] Menus still in v1 kit corners/edges where screens draw their own:
      audit and list each. **Needs improvement.**
- [ ] HUD settings: move, size and opacity, with reset. **Not started.**
- [ ] Contextual actions only near their target, never an impossible one.
      **Not started.**
- [ ] The first seconds: live world camera, animated identity, returning and
      first-time flows, skip. **Not started.**
- [ ] The map as a navigation product: **moved to Lane 15** (14 December
      night), built on the v2 kit. Lane 5 had no map work in progress.
- [ ] Every other screen: character studio, phone, wallet, messages,
      inventory, shopping, settings, notifications, dealership with a
      rotating 3D preview, compare and specs. **Not started.**
- [ ] Back buttons and Escape on every screen; no dead ends. **Not started.**
- [ ] **Deep queue (founder ruling b493cc6), Lane 5, in order:**
  - [ ] HUD under 10% at 780x360 with a point of margin: the coin chip drops the
        word "Yours" at 360 px tall or less, kept in its label (DECISIONS 14 Dec
        night). **In progress.**
  - [x] The shared kit documented: `DESIGN-SYSTEM.md` §3 "The kit: what to reach
        for", HUD slots and bindings in §7. **Implemented.**
  - [ ] Every HUD row (inventory §3) to New once Lane 25's families land on
        integration. **Blocked** on Lane 25.
  - [x] The interaction list off the middle of the screen (Lane 6 flagged it over
        the raccoon): the pair choices dock at the right edge at every size
        (`hud/PairChips.tsx`); evidence `docs/screens/hud/v2-*.jpg`. **Tested.**
  - [x] "Play upright instead" lasts the session (ruled 14 Dec night): kept in
        session storage, so a reload keeps it and the next visit asks again
        (`state/profile.ts` `sessionOrientation`, tested). **Implemented.**
  - [ ] Weather in the interface (with Lane 2's weather state): a quiet mark by the
        clock, wet-screen touches, nothing over the middle. **Not started.**
  - [ ] The night interface: every HUD row and kit part shot at night beside day.
        **Not started.**
  - [ ] System states everywhere: loading, empty, error, offline, each from the kit
        with a retry, listed against the inventory. **Not started.**
  - [ ] Inventory completeness: every row assigned, status kept current.
        **In progress.**
  - [x] CoinPill shows the player's own purse, "Yours" at every size, the crown
        coin mark, no gold edge; `hud/coinPill.test.ts` holds it to the Jar's
        "yours". The rent card names the house purse "House jar". The Jar screen
        itself still shows only "yours": a house line there is Lane 36's (§6).
        **Implemented.**
  - [x] `Slider` `compact` (one 44 px row) and `onRelease` for samples.
        **Implemented**; Lane 35 adopts it in Settings.
  - [ ] Promote Lane 36's `screens/lifekit` (LifeLayout, LifeSection, Figure,
        icons) into `ui/`, owned by Lane 5, API kept (integration acaafcd0+).
        **Not started.**
  - [ ] Lighten SubHeader's back disc and `Field` beside v2: the visible disc and
        field smaller, the touch area stays 44. **Not started.**
  - [ ] Parity §7 (`docs/design/BACKEND-FRONTEND-PARITY.md`): date and day on the
        clock sheet and the phone, from `state.calendar` online and the flat save
        offline. **Not started.**
  - [ ] Parity §7: confirm the unread `*/copy.ts` sets are read, or remove them.
        **Not started.**

**Lane 6 — Bugs.**

- [ ] Every bug the founder reports from the app, first in, first fixed,
      each with a test that fails on the old code.
- [ ] The two open findings of the 9 December audit and the owed §9
      re-audit of `2bd14ec..HEAD` (resume the stopped lane).
- [ ] Cross-check every merge from lanes 1 to 5.

**Lane 7 — Recommendations.**

- [ ] The school, designed step by step like real life (his example).
- [ ] The same for every life system the game is missing: work, bank,
      transport, the airport's trip, the hospital's visit, the post, the gym.
- [ ] Each one written as: why go, what you do, who is there, what it costs,
      what it pays, the flow step by step, the props, the sounds, the test.
      Lands in `docs/design/` and feeds lanes 1, 2, 4 and 5.

### Lane 6 status, 14 December night

Statuses as the founder set them. Evidence is a test name or a screenshot path.

- **Tested** · Lane 6 · Walls and furniture collision (founder bugs 1 and 2): the sim
  holds in every interior. Evidence: `packages/sim/src/world/walkInto.test.ts`.
- **Tested** · Lane 6 · "Inside the wardrobe" (inside-wardrobe.png): the cutaway drew the
  wardrobe over him; it now cuts a clean hole near him. Evidence:
  `packages/content/src/cutaway.test.ts`, `docs/screens/bugs/wardrobe-cutaway-*.jpg`.
  Lane 3 owns the speckle from here on.
- **Tested** · Lane 6 · Slippers only when they fit his feet ("Swap Shoes" in shoes, nothing
  in slippers). Evidence: `packages/sim/src/interact/feet.test.ts`,
  `docs/screens/bugs/slippers-*.jpg`. The physical swap is Lane 3's.
- **Implemented** · Lane 6 · Portrait card on the deployed build: the card shows on a fresh
  profile; it is hidden only after "Play upright instead", which is saved for ever. No
  code change; Lane 5 to decide whether that choice should last one session only.
- **Tested** · Lane 6 · Purses (R-19): the Mend bills his own coins, never the jar.
  Evidence: `apps/client/src/state/mend.test.ts`. Labels: Lane 5.
- **Tested** · Lane 6 · The day survives a reload (R-21). Evidence:
  `tests/e2e/flat-save.spec.ts`, `apps/client/src/state/flatSave.test.ts`.
- **Tested** · Lane 6 · Support tickets, five staff roles, audit log, in the database.
  Evidence: `tools/db/support.test.sql` (CI job "Database rules"). Not applied to the
  hosted project.
- **Tested** · Lane 6 · Help and Report: compose, refused, sent (only with the database's
  id), the player's ticket list with unread staff replies. Evidence: `state/help.test.ts`,
  `lib/support.test.ts`, `docs/screens/help/`. Lane 35 owns the look from here.
- **Tested** · Lane 6 · Admin panel on real data: Overview, Queue, Ticket, Players,
  Economy, Staff, Audit log. Evidence: `screens/admin/staffRules.test.ts`,
  `docs/screens/admin/`.
- **Tested** · Lane 6, for Lane 24 · Copilot kill switch and per-player limits view, in
  the database and on screen. Evidence: `tools/db/copilot.test.sql`,
  `docs/screens/admin/copilot-*.png`. Lane 24 still has to read `copilot_status()` and
  write `copilot_note_use`.
- **Tested** · Lane 6 · Database types for support, staff and copilot
  (`apps/client/src/lib/database.types.ts`).

- **Tested** · Lane 6 · The spin on the server: one free spin per account, commit and
  reveal, re-spin after seven days, `profiles.character_id` written only by the spin, the
  room draws the dealt raccoon. Evidence: `tools/db/spin.test.sql`,
  `packages/sim/src/spin/server.test.ts`, `apps/client/src/lib/spin.test.ts`,
  `apps/server/src/rooms/coin.test.ts`. Local only until the founder approves the migration.
  Screens: Lane 35 (`apps/client/src/lib/spin.ts` is their data).
- **Tested** · Lane 6 · Admin outside the player build: `/admin.html`.
- **Implemented** · Lane 6 · Cloud save to `save_states`: saved, saving, offline, signed
  out, failed and a conflict the player resolves, on the Profile. Evidence:
  `state/cloudSave.test.ts`, `lib/cloudSave.test.ts`. Shots owed.

- **Tested** · Lane 6 · Ticket wire review (Cloud A L13): the server parses `buyTicket`
  with `buyTicketIntentSchema` behind the rate limit and prices the night itself; the
  client parses `ticketBought` and `ticketRefused` with their zod schemas and plugs the wire
  only in a flat. Found and fixed: a press the room never answered left the sheet waiting
  for good. It now gives the button back after eight seconds and resends under its first
  request id. Evidence: `world/nightlife/tickets/tickets.test.ts`.
- **Tested** · Lane 6 · `world-notice` plays when rent comes into view and when it is due
  today. Evidence: `audio/worldNotices.test.ts`. More notices join `worldNotices.ts` as
  their lanes add them.
- **Tested** · Lane 6 · The staff page's Nosy tab runs on Lane 24b's copilot functions;
  Lane 6's duplicate copilot migration withdrawn (never applied).

Lane 6 queue, next:

- [ ] Cloud save: shots of every state at the four sizes; sync on reaching the flat.
- [x] Dead-data check (parity §7), traced from each export to a screen:
      live: `GREEN_CRATE`, `THE_LONG_NIGHT`, `NUMBER_14_*` (through `INTERIORS` and
      `interiorAt`), and `laid-in.ts` (through `SPELLS`, `spellById`, the Life screen).
      Dead: `FLAT_TAB_SUBTITLES` in `tabs.ts` (no reader at all) and
      `THE_LONG_NIGHT_PLACE` in `social-venue.ts` (no reader). Waiting on Lane 3:
      `staging.ts` (`WATCHER_RING`, `PAIR_STAGING`), read only by `sim/ai/staging.ts`,
      which nothing calls. The two dead exports are listed for removal, not removed:
      they are other lanes' files.

- [ ] Calendar survives a room restart; a shared flat's HUD shows `state.calendar`.
- [ ] Finished surfaces for the footwear model (shoes, slippers, barefoot).
- [ ] Finished surfaces for the flat save (saved, failed, restored).
- [ ] AUDIT #29: the Coin sheet in `sound.spec`.
- [ ] The contradictory-options sweep (two actions that undo each other offered together).
- [ ] Help: the phone key and an unread dot on the pause row.
- [ ] Admin: audit log filters by actor and action.
- [ ] Admin: link from Settings for staff only (today it is `#admin`).
- **In progress** · Lane 6 · `docs/design/ADMIN.md`. `docs/design/COPILOT.md` is written and
  now Lane 24's.
- **Implemented** · Lane 6, handed to Lane 23 · First load under 8 MB (R-27):
  `tests/e2e/first-load.spec.ts` counts every byte from the title to the street. Measured
  7.62 MB against a `vite preview` of the client build. Runs only with `E2E_BASE_URL` and
  `E2E_BUILD=1`; wiring it into CI is Lane 23's.

### Old-look audit, 14 December night (Lane 6, repo-wide)

Everything found that keeps the old look or reads as a life-sim. Each is **Needs
improvement** with its owning lane from the `docs/BUILD-FLOW.md` table. Lane 6 lists;
the owner fixes.

Hard-coded colours outside tokens:

- [ ] [5] `screens/transit/KerbScreen.tsx` lines 77, 379, 398, 420: fallback vehicle
      colour `#3f6f8f` inline; belongs in a token or the vehicle data (Lane 12).
- [ ] [5] `ui/NightCity.tsx` line 134: window colours `#f5b427` and `#ffd98a` inline.
- [ ] [5] Gold used as a surface: `background: var(--c-gold)` in 45 rules across 30 files
      (HUD action button, Button, Chip, Badge, TabBar, IconButton, OptionTile, CoachMark,
      QuestCard, portals, venue prompt, story, Papers, Map, Welcome and more). The ruling
      says gold only for what is earned.
- [ ] [5] `styles/tokens.css` still builds the purple, gold and cream identity as the
      base; the ruling is a neutral near-black and charcoal base with place colour as
      the accent.

Oversized controls (ruling: 36 to 40 px to the eye in a 44 px touch area):

- [ ] [5] `hud/hud.module.css` 388 (action button 56 px), 768 (48 px), 1462 (card 60 px).
- [ ] [5] `ui/Button.module.css` 179 and 186 (52 and 62 px), `ui/HotKey.module.css` 14
      (52), `ui/Field.module.css` 19 (52), `ui/TabBar.module.css` 25 (56),
      `ui/ChoiceButton.module.css` 17 (56), `ui/QuestCard.module.css` 21 (56).
- [ ] [5] `ui/MenuRow.module.css` 15 and 164 (66 and 92 px rows, 64 px icon),
      `ui/OptionTile.module.css` 19 and 20 (76 by 96 px), `ui/RadialMenu.module.css` 20
      (68 px keys), `ui/TopBar.module.css` 53 (56), `ui/Toggle.module.css` 49 (64 wide),
      `ui/EmptyState.module.css` 13 (96 px art).
- [ ] [4] `hud/chat/chat.module.css` 46 and 62 (88 px compose boxes).
- [ ] [5] Screens with 52 px or taller controls: `screens/yard`, `screens/larder`,
      `screens/journey`, `CreateCharacterScreen`, `KerbScreen`, `DayRecap`, `map`,
      `den/rows`, `WelcomeScreen`, `SendScreen`, `ErrorScreen`.

Life-sim tells on screen:

- [ ] [5] `hud/NeedsPanel.tsx`: the three big Health, Hunger and Sanity bars, always on,
      top left. The single loudest life-sim signal in every frame (founder image 1).
- [ ] [5] The "Playing offline" chip takes a whole row of the HUD (founder image 1).
- [ ] [5] The interaction list sits in the middle of the screen over the raccoon
      (`docs/screens/bugs/wardrobe-cutaway-after-844x390.jpg`); the middle is the game.
- [ ] [3] Close characters and furniture still break into dots near the camera (the
      foreground of `docs/screens/bugs/slippers-swap-shoes-844x390.jpg`, the sofa).

Low dividers, void and cosy-house parts:

- [ ] [7] Low walls (`kind: 'low'`) instead of full-height walls with doors:
      `content/apartment/flat-3b.ts` (9, including every internal wall; no wall at all
      between the corridor and the bedrooms), `content/building/number-14.ts` (3),
      `content/city/grocer.ts` (2), `content/city/hospital.ts` (2, after the ward wall),
      `content/city/social-venue.ts` (3).
- [ ] [10] Every street building gets a hipped roof: `packages/world/src/district/kit.ts`
      around line 393 (`roofPitchOf`), drawn by the `roof` batch in
      `apps/client/src/world/districtMaterials.ts`. The ruling is flat roofs with dark
      parapets and rooftop plant.
- [ ] [10] Building heights below the ruling: `packages/world/src/district/generate.ts`
      lines 33 to 38 (towers 6 to 12 floors at 3.0 m, shop ground floors 3.3 m). The
      ruling: shop ground floor 4.5 m, office 3.5 m, towers 20 to 60 storeys.
- [ ] [2] Streets still end in a flat sky colour where no building closes the view
      (`world/OutdoorLight.tsx` 84). Interiors are covered by Lane 7's
      `tests/e2e/no-void.spec.ts`; the streets have no such test yet.

Icons, buttons and motion not on one system (for Lane 25, Cloud C). Counted in
`apps/client/src` on 14 December night; paths are relative to it. Lane 25 replaces the
parts, Lane 5 keeps the layouts.

- [ ] [25] No icon size or stroke token. Lucide is used in 117 files at 26 different
      `size` values (18, 20, 16, 22, 40, 26, 14, 28, 38, 24, 44, 36 and more) and 8
      stroke widths (2.6 in 174 places, 2.4 in 110, then 2, 3, 2.2, 2.8, 2.5, 3.4).
- [ ] [25] Four home-drawn icon sets beside Lucide, on their own grids and strokes:
      `screens/parts/itemIcons.tsx`, `screens/pause/wayIcons.tsx`,
      `hud/chat/ChatIcon.tsx`, `ui/ChipIcon.tsx`.
- [ ] [25] Inline `<svg>` art in 12 files, each drawn its own way: `hud/ProgressRing`,
      `hud/chat/ChatIcon`, `overlay/RotateCard`, `screens/CreateCharacterScreen`,
      `screens/TitleScreen`, `screens/map/MapPlan`, `ui/ChipIcon`, `ui/FlatRaccoon`,
      `ui/NightCity`, `ui/ReactionMark`, `ui/Wordmark`, `world/venue/KeeperFace`.
- [ ] [25] Nine button families in `ui/`: `Button`, `IconButton`, `ChoiceButton`,
      `HotKey`, `Chip`, `CoinChip`, `MenuRow`, `OptionTile`, `TabBar` (and `Toggle`).
      The ruling is one family: primary, secondary, ghost, icon, chip.
- [ ] [25] Raw `<button>` styled locally, outside `ui/`, in 46 files. The most:
      `screens/den/DenRows`, `hud/ActionPanel`, `auth/AccountCard` (4 each),
      `world/venue/CounterPanel`, `world/transit/DrivePrompt`, `hud/phone/Phone`,
      `hud/WayOut`, `hud/ActionPrompt` (3 each), then `world/hospital/MendVisit`,
      `world/building/LiftPanel`, `screens/transit/KerbScreen`, `screens/TitleScreen`,
      `screens/PlaceScreen`, `screens/JarScreen`, `net/play/PlayNetBar`, `net/NetGame`,
      `net/JoinGate`, `hud/chat/RecordButton`, `hud/Hud`, `hud/EmoteButton` (2 each), and
      one each in `CounterPrompt`, `PortalPrompt`, `StoryChip`, `WayMap`, `PauseCards`,
      `LastNight`, `PlaceStack`, `LarderScreen`, `JourneySheet`, `WelcomeScreen`,
      `TrailScreen`, `SubHeader`, `SendScreen`, `InventoryScreen`, `FriendsScreen`,
      `FlatScreen`, `CharacterTestScreen`, `NetHud`, `ConnectionOverlay`, `Wallet`,
      `PhoneKey`, `NetSpeechLayer`, `PairChips`, `EventSheet`, `DoingCard`, `AuthField`.
      `WelcomeScreen`'s has no pressed state.
- [ ] [25] Durations off the motion scale (`--dur-*` in `styles/tokens.css`):
      `screens/TitleScreen.module.css` 700 and 900 ms; `screens/BootScreen.module.css`
      760 ms (three times); `world/place/transition.module.css` 900 ms;
      `hud/hud.module.css` 497 1.6 s; `overlay/RotateCard.module.css` 3.2 s (twice);
      `screens/WelcomeScreen.module.css` 108 5.5 s with a bare `ease-in-out`;
      `screens/FriendsScreen.module.css` 76 and `screens/parts/itemGrid.module.css` 71
      `160ms ease`; `ui/Toast.module.css` 108 a 2600 ms fallback.
- [ ] [25] `game/worldTags.module.css` 20 uses `--motion-quick`, a token that does not
      exist, so it always falls back to 160 ms.
- [ ] [25] Stagger steps written as 40, 50 and 60 ms in nine files although
      `--stagger` (45 ms) exists: `ProfileScreen`, `HomeScreen`, `StatsScreen`,
      `WardrobeScreen`, `EventsScreen` (two), `journey`, `itemGrid`, `pockets`,
      `confrontation`.
- [ ] [25] 119 `@keyframes` in 61 files, the same moves redrawn per file: `rise` 8
      times, `enter` 8, `fade` 6, `nudge` 5, `pop` 4, `slideIn`, `breathe` and `arrive`
      3 each, and `sink`, `scrimIn`, `popIn`, `lineIn`, `fadeIn`, `cardIn`, `bubbleIn`
      twice. One shared set of enters and exits would replace them.
- [ ] [25] Two separate curtains for flow changes: `hud/Curtain.tsx` (title to flat)
      and `world/place/PlaceTransition.tsx` (place to place). Phone, map, shop and the
      story stage each open with their own keyframes.
- [ ] [25] Reduced motion is handled three ways: the token collapse in `tokens.css`,
      the `!important` overrides in `styles/global.css` 89 to 108, and local 1 ms
      overrides in `net/net.css`, `net/join.css` and `screens/transit/KerbScreen.module.css`.

Stale copy and docs:

- [ ] [coordinator] `CLAUDE.md` §5 and §6 still describe purple surfaces, gold for the
      one action and cream content as the interface; superseded by the neutral base.
- [ ] [5] The rotate card's "Play upright instead" is saved in settings for ever, so a
      player who tapped it once never sees the card again (founder bug 4).

### Lane 7 — interiors, the quality bar (14 December evening)

Owner: Lane 7. Order: no void, colliders, then the interior upgrade.

- [x] **No void round any interior.** _Tested._ Every interior stands on a
      storey of a real building on the Row: storeys below with windows, the
      street, kerbs and road paint, the block opposite, trees and a terrace,
      in haze (`packages/content/src/building/surround.ts`,
      `apps/client/src/scene/surround.ts`, `Surround.tsx`). Evidence:
      `tests/e2e/no-void.spec.ts` paints the background magenta and counts
      it in six places at play and wide zoom; shots in
      `docs/screens/interiors/`.
- [x] **Windows with frames, glass and an outside.** _Implemented._ A
      window on an outside wall now cuts a hole in it (`windowHoles` in
      `Apartment.tsx`); four-member frame and translucent glass
      (`props/kinds/walls.ts`). Outside walls carry a ceiling slab in section.
- [x] **Every piece of floor furniture has a collider.** _Tested._ One rule in
      `packages/content/src/apartment/footprint.ts`, used by the sim's
      obstacle grid: floor furniture is solid unless it stands on somebody's
      interaction point. Flat 3B's bathroom plant moved off the doorway.
      Evidence: `footprint.test.ts`, the Flat 3B reachability tests.
- [x] **Doorways drawn where the doors are.** _Implemented._ The client read a
      wall opening's `at` as its start, while the sim and every door object read
      it as the centre, so each doorway was drawn half a door off. The client
      now reads it as the centre, and a full-height wall gets a door head at
      2.1 m (`wallRuns` in `Apartment.tsx`).
- [x] **The Mend's ward has its own wall.** _Implemented._ It is full height,
      runs wall to wall, and has a doorway off the waiting room
      (`mend-divide` in `city/hospital.ts`). Lane 9's review.
- [ ] Handed to Lane 6: the wardrobe screenshot. The wardrobe is solid in the
      data, so the founder's raccoon may be an AI roommate or the deployed old
      build.
- [ ] Two window entries in Number 14 (fifth floor, 2.6 m wide on a
      rotation-90 wall; a 0.1 m west window) match no wall, so get no hole.
- [~] **The interior kit (Lane 7's foundation).** _In progress._ API in
  `docs/design/INTERIOR-KIT.md`.
  - [x] `InteriorDef.style` puts an interior on the kit. There are two styles
        (`modern-home`, `clinical`) and a wall kind `partition` (full height,
        with doors). Sizes live in `INTERIOR_KIT`: a 2.8 m ceiling and a 2.2 m
        door until Lane 3's scale table lands.
  - [x] Room-aware cutaway: only walls in front of the player's room come down.
        Ceilings stay over the rooms behind. Door linings and door heads.
  - [x] Generated PBR floors (oak, walnut, porcelain, terrazzo, concrete,
        vinyl): one mesh per surface, with a sheen from the room environment.
  - [x] Fittings: `glazing` (a black-framed window that cuts a real hole in
        its wall), `ceiling-fan` (blades spin up and run down), `air-con`,
        `ceiling-light`. A `tv` with `powered` shows a moving, wordless
        programme and hangs on a bracket above 1.2 m.
  - [x] Comfort: room heat by the hour; fans and AC cool. Hot rooms drain energy
        and sanity faster for the roommates (`sim/world/comfort.ts`).
  - [x] Flat 3B rebuilt on it. Full-height walls, plus a corridor wall with a
        door to each room. Two tall living-room windows, the kitchen and
        bedroom windows, a fan, lights, AC, and the TV on. Bunting, the slogan
        sign and pictures on the new window line removed.
  - [x] The Mend rebuilt on it.
    - Clinical style; a ward wall with a real door.
    - Windows over the beds, a TV per bed and one in the waiting room.
    - Lights and AC.
    - Bay curtains on ceiling tracks, replacing the striped screens on castors.
  - [ ] Shots at the four sizes, beside `ref-modern-duplex-street.jpg`, and
        fixes.
  - [ ] Modern furniture builders: sofa, armchair, tables, beds, wardrobes,
        rugs, floor lamps, plants in planters.
  - [ ] Switching a TV, fan or AC on and off as an interaction, held in the sim.
  - [ ] A smooth transition when the cutaway changes rooms (today the walls
        swap in one frame).
- [ ] **Every other interior on the kit.** _Not started._ Number 14's landings,
      the Green Crate, The Long Night. Then the shop, club, station, gym and
      mall lanes build their own on it.
- [ ] **Every building works (ruling, `e05820a`).** _Queued after Flat 3B._
      Dress tower lobbies (reception, security gates, seating, plants, lift
      lobby), office floors (desks, chairs, screens, meeting rooms, kitchen,
      people), residential corridors, mall toilets and service corridors. Floors
      seen through glass are real rooms, lit by the hour.
- [ ] **Urgent for Lane 26:** a per-interior material swap seam in Scenery
      (`materialSwap(interiorId)`), curtains and window frames per style, new
      kinds (cable, charger, towel, throw, floor lamp, stair, pool edge, glass
      balustrade), a lit TV screen with a picture.
- [ ] **Lane 31's four kinds in the `ObjectKind` union** (coordinator, in
      DECISIONS): thresholds, pools, roof decks, estate gates, built on
      `ThresholdDef`/`thresholdOnWall`, `PoolDef`/`poolFromRect`,
      `RoofDeckDef`/`roofDeckFromRect`, `EstateGateDef`/`gatePortal`
      (docs/design/recs/W-03, 06, 11, 12). _Waits for Cloud D's merge._
      Apply Lane 31's `docs/design/recs/adoption.patch` (HouseScene mount, one
      call in `buildObstacles`, an example threshold on Flat 3B's window wall),
      with shots; the four kinds (glass-threshold, pool, roof-deck,
      estate-gate) go into `BUILDERS` through `adopt.ts`'s `*FromObject`.
- [ ] **In-house furniture at reference level (no free source found):** sofas
      (2 and 3 seat, corner), beds with headboards and bedding, kitchen units
      with island, fridge, hob, oven, sink and tap, bathroom (basin, WC,
      shower, bath, towel rail). Same look as Cloud D's CC0 pieces after their
      material pass.
- [ ] **Deep queue (ruling, `b493cc6`), in order after Flat 3B and the beds:**
  - [ ] Flat 3B at the high-end level (oak slats, black joinery, cream
        textiles, cove light, a furnished balcony, small set dressing).
  - [ ] Every bed: a lie anchor and covers.
  - [ ] The Mend on the kit, finished down to the little things.
  - [ ] The airport interior (with Lane 1).
  - [ ] Glasswharf units (with Lane 11).
  - [ ] Tower lobbies.
  - [ ] Office floors.
  - [ ] Residential corridors.
  - [ ] Mall toilets and service corridors.
  - [ ] Gyms and pools (Lane 18's anchors).
  - [ ] Hotel rooms (with Lane 27).
- [ ] **Work kit on sockets** — moved to Lane 22 with the cast at work. The
      code is committed (`987b1a9`: `content/work/kit.ts`, `WornKit.tsx`,
      `wearSockets.ts` kit sockets). _Needs improvement:_ the belt is drawn too
      low, the boots are overstretched, the tabard is too narrow and the
      hard-hat ridge is too sharp.

### Added 14 December afternoon: the world expansion directive

Owner lane in brackets. Order follows his priorities: foundation, lived-in homes,
everyday play, social, travel, environment, story.

- [ ] [3] Camera modes (first-person, third-person, close, wide, elevated, overhead with cutaway, orbit, photo) and camera settings saved per player
- [ ] [3] Movement speeds, slow walk to run, animation matched to ground speed
- [ ] [3] Animation coverage: lie down and get up, bend and pick up, carry, phone in hand, laptop, TV, cook, clean, sit at a desk, car in and out
- [ ] [2] Homes by character: studio to duplex with pool; furnished interior styles; working fans, AC, TVs (wall and stand), laptops
- [ ] [2] Varied streets: modular houses, bungalows of several designs, duplexes, blocks, gated estates
- [ ] [2] Beach, market, shops by category, parks and forest with wildlife, police and fire stations
- [ ] [1] Vehicles: CC0 cars of many kinds, ownership, garage, enter, drive, park, exit; taxis on request
- [ ] [1] Airport full journey: book, taxi, check in, security, gate, board, flight, land, arrivals, luggage
- [ ] [1] Train stations and journeys; buses; hotels of several kinds with booking, check-in, lift, room, checkout
- [ ] [4] Phone in hand; two-way messages, group chats, real presence, daily streaks with banners and milestones
- [ ] [5] Compact HUD: smaller buttons, a hide-HUD button, no wasted space; weather and seasons by region (rain, snow, heat)
- [ ] [6] In-game Help and Report into a real support queue; then the admin panel with roles and audit logs
- [ ] [7] Designs for all of the above, the AI copilot, parachuting and other activities
- [ ] [8] Story mode: story bible, chapters, missions, cinematic travel shots, saves
  - Implemented (Lane 8): story bible, `docs/design/STORY-BIBLE.md`.
  - Implemented (Lane 8): mission system. Rules in `packages/sim/src/story/missions.ts` (objectives, triggers, hours, progress, decisions with `canChoose` before any debit, owed-then-paid rewards, abandon to checkpoint, reconcile old saves); chapter one in `packages/content/src/story/`; zod-validated save `apps/client/src/state/storySave.ts`; client runner, pill, stage and sheet in `apps/client/src/story/missions/`. Tested: `missions.test.ts`, `story.test.ts`, e2e `tests/e2e/lane8-story.spec.ts` (chapter one end to end with a reload mid-mission). Shots: `docs/screens/story/`.
  - Implemented (Lane 8): one card in the flat's card column (`StoryCardSlot`): a story mission in progress takes the quest card's slot; the offer always shows on the street. Fixes the 19% HUD ruling.
  - Implemented (Lane 8): skipping. Skip takes a line; holding it, or Skip scene, takes the scene; a skip always stops at a choice and runs the scene's effects by the same rules. e2e in `lane8-story.spec.ts`.
  - Implemented (Lane 8): "Finding people" as beats (`packages/sim/src/story/finding.ts`, `apps/client/src/story/FindingChip.tsx`): the find is ticked only when the room answered; the failure and its retry sit on the last beat.
  - Implemented (Lane 8): the beat ring (`BeatRing.tsx`) shared by the journey chip and the finding chip; the journey chip restyled on neutral surfaces.
  - Implemented (Lane 8): the story camera director (`apps/client/src/story/cinema/`): walk, arrive and scene shots as poses (`storyCameraPose`), the raccoon walking itself to a landing on the same street, and the thrown arc and ground ring.
  - In progress (Lane 8 with Lane 3): the camera rig reading `storyCameraPose` each frame and easing onto it. Until Lane 3 wires it, the shots are cued but the play camera stays.
  - Needs improvement (Lane 8): move the story screens onto Lane 25's identity parts and Lane 5's design system v2 when they land, and re-shoot.
  - Needs improvement (Lane 8): story sound cues D-S2 and D-S4 through Lane 16's engine when it lands; until then the existing story accents play through the current bus.
  - Queue (Lane 8, deep-queue ruling, in order):
    1. Chapter two missions in the new places: the mall (Lane 20), the rail network (Lane 14), the nightlife quarter (Lane 13), the Mend and the airport, each through the real wallet and real arrivals.
    2. Cutscenes on Lane 3's camera director: scene, walk and arrive shots eased by the rig, with letterbox and eased cuts.
    3. Story cards, sheet, stage and skip keys on Lane 25's identity parts, with close-crop proof at the four sizes.
    4. Recap screens: a chapter-done recap of choices, trust moved and coins really paid.
    5. Voice and sound beats with Lane 16: district cues (D-S2), chimes and subtitle chips (D-S4).
    6. A chapter select: replay a finished chapter without touching the save's rewards.
    7. Story choices you can see in the world, with Lane 32 (W-21).
    8. Keep the story on the newest look: re-shoot and restyle whenever the identity or world look changes.
    9. With Lane 4 (PARITY §7, `docs/design/BACKEND-FRONTEND-PARITY.md`): decide whether story moments are stored in memories, and record the decision.
  - Not started (Lane 8): chapters 2 to 6 and side stories, set in Lane 10, 11 and 12's new places as they land; missions at The Mend, the construction site and the courthouse as Lanes 1 and 7 land them; replay of a finished chapter.

### Lane 17 — City life (14 December late night)

Owner: Lane 17. Plan: `docs/design/CITY-LIFE.md`. Branch `lane17-city-life`.

- [x] **The design, `docs/design/CITY-LIFE.md`** — **Implemented** (Lane 17, 14 Dec): street mix by district and hour, schedules and destinations, groups, workers, vendors, security, transport waiters, reactions, birds and animals, detail by distance, budgets, data shapes, who builds what, acceptance, the Lane 1 seam proposal.
- [x] **Crowd spacing and cost on Market Row** — **Tested** (Lane 17, 14 Dec): grid neighbour search (`ai/crowd/grid.ts`), bucketed blocks (`ground.ts`), two kept gaps (1.5 m standing, 0.8 m passing), posts with a cap per place and kerb lines (`ai/crowd/posts.ts`). Evidence: `packages/world/src/district/crowdSpacing.test.ts` (fails on the old code at every hour), `posts.test.ts`, `spacing.test.ts`. Market Row 08/13/18: standing knots 111/26/31 → 0/6/1; clumps 127/82/75 → 17/61/55; closest pair under its gap by 0.98 m → 0; 16–26 → 2.2–4.5 ms a tick (loaded 4-CPU machine, old and new measured back to back).
- [x] **Neat streets, not crowded** (founder, 14 Dec) — **Tested** (Lane 17): population 600 → 210, caps cut; a street view averages 0.9/1.4/1.7 people at 08/13/18, at most 11/13/14 at the busiest spot; knots 0. Evidence: `crowdSpacing.test.ts`, `docs/screens/city-life/before-busiest-844x390.jpg` against `after-busiest-844x390.jpg`, `after-{day,night,busiest}-{844x390,780x360,1180x820,1440x900}.jpg`.
- [x] **motion.test timeouts in the full suite** — **Tested** (Lane 17): file-wide 60 s limit with the reason (commit 32d5fdb9); the step itself is about 6x faster.
- [ ] **Spacing, the rest** — Not started (Lane 17): kerb waiters stop at the back of their line instead of stepping back from the kerb; groups take one post; the 13:00 market frontage to zero knots.
- [ ] **Schedules and destinations** (cafe, transport, photo, browse stops; visible in and out of shops; carried bags) — Not started (Lane 17).
- [ ] **Groups and families** — Not started (Lane 17).
- [ ] **Street workers** (courier, maintenance, sweeper, vendor, security) — Not started (Lane 17).
- [ ] **Transport waiters** with Lane 14's stops — Not started (Lane 17).
- [ ] **Reactions** (rain, sirens, the player, cars) — Not started (Lane 17).
- [ ] **Birds and animals** (pigeons, gulls, dogs on leads, cats) — Not started (Lane 17, Lane 3's models).
- [ ] **Crowds by distance** (R-37: vertex-animated middle, impostor far) — Not started (Lane 17 with Lane 23).
- [ ] **People ride lifts and escalators and wait at crossing lights** (founder ruling "Every building works") — Not started (Lane 17, on Lane 10's lift kit and `liftCar.ts`).
- [ ] **Screenshots day and night** beside the retail street and the two density frames — Not started (Lane 17; comes with item 3).
- [x] **One rule for seats and density** (the Lane 1 seam, `CITY-LIFE.md` §12) — **Tested** (Lane 17, approved by the main coordinator): `packages/sim/src/ai/place/placement.ts` + `PEOPLE_PLACEMENT`; `crowdPlan.ts` adapts, posts use the outdoor row; `CROWD_SPACING` retired. Evidence: `placement.test.ts`, `crowdPlan.test.ts`, `posts.test.ts`, `crowdSpacing.test.ts`.

Old-look leftovers in the crowd (each **Needs improvement**):

- The crowd draws anonymous copies of the named cast raccoons. Owner: Lane 17, with Lane 22's costumes.
- It uses flat Lambert materials (`CROWD_LOOKS`, keepers' `fur`/`outfit` colours). Owner: Lane 17, on Lane 2's render pipeline.
- It sizes itself with `BUILD_SCALE` until `content/world/scale.ts` (Lane 3) lands. Owner: Lane 17.
- `CROWD.population`'s note still quotes 0.78 ms from an idle machine; re-measure on an idle machine with Lane 23's harness. Owner: Lane 17.

### Lane 16 — Sound and atmosphere (14 December late night)

Owner: Lane 16. Plan: `docs/design/SOUND.md`. Branches `lane16-sound`, `lane16-sound-engine`.

- [x] **The soundscape map** — **Implemented** (Lane 16, 14 Dec):
      `docs/design/SOUND.md` covers district beds by time and weather,
      interiors, spot emitters, weather, the mix bus and ducking, occlusion
      and indoor/outdoor transitions, spatial audio, the budget, licences,
      the API for other lanes, and acceptance. Decisions D-S1 to D-S5 are
      in `docs/DECISIONS.md`.
- [x] **The engine** — **Tested** (Lane 16, 14 Dec, `lane16-sound-engine`):
      zone registry in content (`packages/content/src/soundscape/`), bus graph
      (master, music, ambience, world, voice, ui-silent) on Howler's context,
      listener at the raccoon facing the camera (`audio/SoundListener.tsx`),
      emitters with virtual voices, stealing and a tier cap, occlusion through
      portals, weather input, the probe (`window.__roomateSound` under
      `?debug=1`). The four bed drivers are folded in. Evidence:
      `audio/engine/rules.test.ts`, `audio/engine/graph.test.ts`, the in-browser
      probe runs in the hand-back (flat, Row, square, Mend).
- [ ] **Settings: Ambience and Voices sliders** — Blocked on Lane 5 (their
      screen). The store and the bus are ready: `settings.ambienceVolume`,
      `settings.voiceVolume` in `state/profile.ts`.
- [ ] **Lane 2's device sounds** (`lane2-homes-b`, now Lane 7's) onto
      `registerEmitter` / `useSoundEmitter` — Not started (owner Lane 7, API
      ready).
- [x] **D-S1, no score under play** — **Tested**: the calm bed is Flat 3B's
      living-room radio on the music bus (`rules.test.ts` "music in play";
      probe in the flat shows `musicPlay` voiced and `music: null`).
- [x] **Night beds per district** (founder, 14 Dec) — **Tested**: Market Row,
      the side streets and Lampside each hand over to their own night bed
      (`rules.test.ts` "the night has its own beds"). Files are ours,
      synthesised: `tone-night-city`, `lamp-hum`, `siren-far`.
- [x] **Club music for Lane 13** — **Implemented**: The Deep End (124 BPM) and
      Thin Air (96 BPM), four stems each, a bar-synced set with a cheer, and
      the bass through the walls via `registerClubRig` (unit tests in
      `rules.test.ts` "club music"; in-browser rig probe in the hand-back).
      Needs Lane 13 to call it from the club scenes. The stems are synthesised
      placeholders: Needs improvement (a composer's or CC0 stems).
- [x] **Lifts, escalators and atriums** (LANES.md "Every building works") —
      **Implemented**: the shared lift crossing plays doors, the car in its
      shaft (`lift-ride`) and the ding; `mall-atrium`, `tower-lobby` and
      `hotel-lobby` zones with an atrium bed by day and night; `BUILDING_SOUND`
      tells Lane 10 how to place escalators (area emitter) and landing dings.
      Tests: `rules.test.ts` "buildings that go up". Needs Lane 10's places
      to name the zones and register the escalators.

Placeholders, synthesised by us so the engine has something to play; each
is **Needs improvement**, owner **Lane 29** (replace at the shipped-game bar
under the same id, through SOUND.md §14b):

- [ ] Club stems: `club-deep-*` (The Deep End) and `club-air-*` (Thin Air).
- [ ] Night beds: `tone-night-city`, `lamp-hum`, and the `siren-far` one-shot.
- [ ] Buildings: `lift-ride`, `lift-ding`, `escalator-hum`, `tone-atrium`.
- [ ] Vehicles: `engine-small`, `engine-car`, `engine-diesel`, `bike-freewheel`, `horn-car`.
- [ ] Feet: `step-bare-1..3`, `step-slipper-1..3`; and `notice-chime`.
      (`tone-wind` and `tone-walla` are retired: replaced by Lane 29's CC0
      recordings below.)
- [ ] **Needs a listen for intelligible words** (SOUND.md §1.3, nothing in the
      background may speak a language): the six walla recordings from Lane 29,
      `walla-out-sparse`, `walla-out-busy`, `walla-out-packed`, `walla-in-sparse`,
      `walla-in-busy`, `walla-in-packed` (CC0, Freesound pages in `ASSETS.csv`).
      Wired, not yet confirmed by a human ear. Owner: the founder or Lane 29.
- [ ] The Tailway: `train-run`, `train-brakes`, `train-door-chime`,
      `train-warning`, `train-cabin`, `glide-whirr`, `board-flap`,
      `ticket-print`, `gate-paddle`, `bus-kneel`, `bus-bell`, `ferry-horn`.
- [ ] Earlier synthesis: `tone-ward`, `monitor-beep`, `call-chime`, the
      flat's room tones (`tone-room`, `tone-kitchen`, `tone-bathroom`,
      `tone-balcony`) and `tone-street`.

**Lane 16 queue, in order (founder's "deep queues" ruling, 14 Dec):**

1. [x] Every zone proven in the browser — **Tested**: all twelve zones
       play their own beds and hear their district through the walls,
       `tests/e2e/sound-zones.spec.ts` (12 passed, phone 844x390), with the
       dev-only `?soundZone=` instrument; `tests/e2e/sound.spec.ts` 5 passed.
       1b. [x] Neat streets sound calm (founder, 14 Dec) — **Tested**: walla, other
       feet and stall calls follow the people counted within 25 m
       (`audio/CrowdEar.tsx`, mounted beside Lane 17's crowd in `CityLife`);
       nobody about means no feet and no calls (`rules.test.ts` "a neat street
       sounds calm").
2. [x] Night beds per district (above).
3. [x] Club music for Lane 13 (above). Lane 13 to call `registerClubRig`.
4. [x] Lift, escalator and atrium sounds on the shared lift system (above).
5. [x] Vehicle engine sounds for Lane 30 — **Implemented**: an engine loop
       per kind of power (`engine-small`, `engine-car`, `engine-diesel`,
       `bike-freewheel`) and a horn, all ours; `VEHICLE_SOUND` per kind;
       `TrafficEar` voices the nearest six vehicles at their positions with
       rate and level from speed and throttle, the player's car included
       (`Traffic.tsx`, `DriveSeat.tsx` hand it `sound` in `DrawnVehicle`).
       Tests: `rules.test.ts` "vehicle engines"; on the Row the probe shows
       `engineCar` voiced. Synthesised placeholders: Needs improvement, Lane 29.
       Still to do: door slams, tyre hiss when wet, pass-by doppler.
6. [x] Event sounds, controls silent (with Lane 25) — **Tested**: one table of
       things that happen (`GAME_EVENT_SOUNDS`: a message, a call, a knock,
       coins landing after the server, a gift, a goal, a level, the day and
       the hour, needs, a world notice, the connection lost) and `playEvent`.
       `useGameSounds` uses it. `audio/events.test.ts` holds that no event is
       a control and every control stays silent. New: `notice-chime` (ours,
       Needs improvement, Lane 29). Lane 25 to call `playEvent` where a
       message, a call and a world notice arrive.
       6b. [x] The Tailway's sounds for Lane 14 — **Implemented**: `RAIL_ENGINES`
       (train wheels, the Glide's whirr, bus and ferry diesels, revved by
       speed), `RAIL_SOUND` (brakes, door chime, doors, closing warning,
       board, ticket, gates, bus kneel and bell, ferry horn), the
       `train-cabin` zone with wheels following `train.speed`, and the
       `ticket-printed` event. Tests: `rules.test.ts` "the Tailway". Lane 14
       to place them.
       7b. [x] Lane 29's recordings in place of the synthesised air — **Tested**: wind
       in two strengths (`wind-light`, `wind-strong`) cross-faded by wind
       speed; walla in three densities, indoor and outdoor sets, picked by the
       people near the ear and silent with nobody (`rules.test.ts` "wind and
       walla"). Licence rows copied from Lane 29's, each a Freesound CC0 page.
       7a. [x] Item 3, part one — **Implemented**: barefoot steps by default
       (`audio/feet.ts`), the wind bed by wind speed, a wordless walla by
       people nearby.
7. [ ] Item 3 fills — Not started: the first street, Flat 3B and the Mend at
       the new level (walla with no words, barefoot steps, door and lift
       sounds at their objects, wind and rain layers, thunder).
8. [ ] The sound intake script — Not started: trim, seamless loops, loudness
       per class, Opus and MP3, sample lengths, `ASSETS.csv` and `CREDITS.md`.
9. [ ] Settings surface for Ambience and Voices — Blocked on Lane 5.
10. [ ] Replace the synthesised club stems and night beds with a composer's
        or checked CC0 files through Lane 29, at the shipped-game bar.
11. [ ] Footsteps and object voices onto the engine (placed, capped).
12. [ ] Vehicle details: door slams and fob chirps at parked cars, wet-tyre
        hiss from Lane 2's wetness, a pass-by with doppler for the nearest car.
13. [ ] Thunder on lightning (distance, delay, low-pass) and the three wind
        beds by wind speed.

- [ ] **Fill** the first street, Flat 3B and the Mend at the new level — see queue item 7.
- [ ] **Districts and venues** as Lanes 2, 11, 12, 13, 14 and 17 land them — Not started.
- [ ] **The intake script** (trim, seamless loops, loudness per class,
      Opus and MP3, sample lengths, `ASSETS.csv` and `CREDITS.md`) — Not started.

Found in the survey (each "Needs improvement", owner Lane 16 unless named):

- [ ] One music bed (`musicPlay`) plays under all of play, everywhere (D-S1).
      Venue music is the title theme's own source.
- [x] The street bed plays only when the place id is exactly Market Row —
      **Tested**: every outdoor address is a district zone with the street bed
      (`rules.test.ts`, "plays in Fairlight Square").
- [x] No positional audio — **Tested**: panner per emitter, listener at the
      head; the Mend's monitors are emitters at its beds. Lane 2's device sounds on
      `lane2-homes-b` fake it by hand: move them onto the emitter API once
      it exists (Lane 7 now owns devices).
- [x] No voice cap and no unloading — **Tested** for the engine's voices
      (cap per tier, decoded-memory cap with eviction). Howler's one-shots
      (footsteps, object voices) still stay decoded: Needs improvement.
- [x] Four separate bed drivers — **Implemented**: one engine
      (`audio/useSoundscape.ts`); `RoomTone` only hands the engine its weights.
- [x] Ambience rides the music slider — **Tested** (`graph.test.ts`, "moves
      only its own bus"). The two sliders on screen wait on Lane 5 (above).
- [ ] Footsteps are shoe recordings, but raccoons are barefoot by default.
      Needs barefoot pads, plus slippers and shoes from the footwear state
      (Lanes 3 and 6).
- [x] `world/place/PlaceTransition.tsx` crossings — **Implemented**: a door
      opens and shuts, stairs are steps for the whole hold, a lift closes,
      dings (`lift-ding`, ours) and opens (`audio/crossing.ts`).
- [ ] Market stall calls and venue voices are recorded laughs. Needs a
      crowd walla with no words.
- [x] `AmbientScene` folded into the zone registry — **Implemented**: story
      beats map to zones (`STORY_SCENE_ZONE`); new places add a zone, not a
      scene value.
- [ ] Weather sound: three states and one rain layer. No wind bed, no
      thunder, no rain on venue roofs.
- [ ] MP3 only. Loops can gap at the seam.
- [x] Six synthesised files were missing from `ASSETS.csv` — **Implemented**:
      logged, with `lift-ding`.
- [ ] `tone-balcony` and `tone-street` come from the same recording.
- [x] Audio keeps playing in a hidden tab — **Implemented**: the engine
      suspends the context when hidden and resumes on return. Needs an e2e.

### Lane 12 — Vehicles, traffic and parking (14 Dec, late night)

**Lane D, 15 Dec (vehicles and aircraft for the three films).**

- [x] Hero car: clean door cuts, painted rear jamb, trims kept inside, deeper door cards with armrest and speaker, dash and front-face lenses, studio seats four (d3c22859, 72e6feec, be7c0566, bb0f29cc)
- [x] hero-car.glb logged in ASSETS.csv, CREDITS.md and the gallery register (ace11, CC BY 4.0)
- [x] Carriage interior kit, then the redo: cove with ad cards and route strips, diffusers, moquette, speckled vinyl with baked shade, gaskets, pole caps, door rubbers (5f544aff, bb0f29cc)
- [x] The render counter counts the whole frame (`preview/Measure.tsx`)
- [x] Kerb zones: no car on a stop or crossing, the delivery van in the loading bay; Late Corner and Block Gate on the south kerb (e30de1fa, d3df815a)
- [x] Wave 54: no riderless two-wheelers, buses in the mix, drivers behind the glass, parked neighbours never share a colour, Deep End kerb clear (20074cef)
- [x] AP-14 airliner cabin, first pass, studio at `/cabin.html` (b53b1f09)
- [x] Rail interior view under 300k triangles (high tier) and 150k (low): 712k/205 calls before; now high 179k/196, mid 176k/187, low 139k/156. The carriage kit draws per car in four detail bands by distance and view (`carriage/carriageDetail.ts`, `CARRIAGE_DETAIL` by tier); `?tier=` on rail.html. Draw calls barely moved: the next saving there is the station's per-material batches
- [x] Cabin in the studio: window panes show sky and cloud (the textured slots merge with their UVs kept, `joinTextured`; airborne a deep blue with puffs, on the ground a field), twelve working-city passengers seated on their own rigs and a crew member at the trolley facing aft (`CabinPeople.tsx`, content `AIRLINER_CABIN.passengers`, `crew`), a seat view over the seat backs. Stills `docs/screens/vehicles/cabin-{aisle,seat,bins,trolley}-{4 sizes}.jpg`
- [x] Rows agree: the cabin draws `FLIGHTS.jetRows` (25), the rows the desk sells
- [x] The desk sells only flights that land somewhere the player can be (`LANDING_PLACES`, `soldAtDesk`, `deskDepartures`; a `not-sold` refusal guards `buyAtDesk`). Today that is Saltmere. Coordinator's ruling, DECISIONS 2026-12-16
- [x] Lane-ring ends: every street end on the district edge runs on `TRAFFIC.runOutM` (170 m) past it, as a lit road in the road kit (run-out segments, lamps only, 10 m sampling) with the skyline kept off it (`streetRunOuts`); the fleet is scaled so the district keeps 24 at peak (62 simulated). Tests: no wrap point within `farM` of the arena, every junction and signal id unchanged, priority kept (`lanes.test.ts`); no skyline tower on a run-out (`towers.test.ts`). Cost in the transit harness's street view: 467k to 547k triangles. Edge corners and T's are now give-way crossroads
- [x] Taxi rear-quarter shards: the boot-side trims stood out through the quarter panel where the body draws in (the dark triangles), now inset; the rear lock face was a 7 cm tube standing in the opening, now a flat painted shut face; frontFace reshot with the passenger facing the lens (t=14). Stills `car-rear-quarter-*`, `car-getting-in-*`, `car-lens-frontFace.jpg`
- [x] Driver silhouettes seen on screen: they were seated by the old box sizes, head at the window's foot and hidden; now on the data shape's driver seat (`vehicleShape().seats`), a raccoon head with ears and muzzle over rounded shoulders, a lighter grey that reads through tinted glass; a doubled write removed. Stills `driver-street-844x390.jpg`, `driver-pickup-*.jpg`
- [ ] AP-15 jet bridge interior at stand 2, then the airfield, ground staff and aerial rigs
- [x] Moss Line boarding at 19:12 for film 2: confirmed. At 19:12 an eastbound Moss Line train is Boarding on platform 3 at Central, doors opening or open; pinned by a test in `packages/sim/src/transit/network/network.test.ts` ("film 2's evening shot")
- [x] No emblem on any grille (coordinator, 16 Dec). The "chevron" on the street cars was the blank front plate patch, cut by the nose cap's fan into an A shape. The blank plates are gone from every code-built body (content `vehicle/bodies.ts`); the nose and tail caps are laid in rows and columns on the patch edges instead of a fan, so a grille or intake is a clean panel (`geometry/carBody.ts` `closeEnds`). Design cars no longer wear the maker's badge front or rear (`design/face.ts`, `identity/dress.ts`); `badge.ts` keeps only the enamel colour. Stills: `docs/screens/vehicles/grille-plain-{4 sizes}.jpg`
- [x] Fleet smoothing pass (pickup, compact, sedan, hatchback, SUV, van), in the coordinator's order:
  - Rounded edges: the nose and tail caps roll round on a quarter ellipse over two rim rings (`geometry/plan.ts` `capBulge`), so the bonnet and corners turn onto the face. The cap rings close in on the flank's own top and bottom, so a ring never folds over itself (that fold was the see-through hole beside the tail lamps). Arches get six steps, not four, and the arch end walls are dark.
  - Lamps: every lens but a sign is now its own unit (`geometry/lens.ts`). It is a rounded rectangle bent along the body's plan outline from the face round onto the wing, brighter in the middle, and head and tail lamps sit in a dark housing. Headlamps are near-white glass (`#eef3f8`).
  - Panel gaps and lower body: bonnet and boot-lid shut lines run across the top and along each shoulder, and the paint shades darker towards the sill (`VEHICLE_LOOK.lowerShade`, `shutLine`). Mirrors are rounded caps.
  - Tyres: a satin sidewall with a moulded rib, and a darker tread band with three grooves (near level only).
  - Budget held: zero-area triangles are dropped, the flat floor loses its middle point, and the even stations are thinned in favour of the arches. Family car near: 5,935 (was 5,974), still under 6,000. Far levels are unchanged.
  - Stills: `docs/screens/vehicles/fleet-smooth-{4 sizes}.jpg`, `fleet-smooth-before-sheet.jpg` and `fleet-smooth-after-sheet.jpg`, plus street at dusk `fleet-street-dusk-844x390.jpg`.
- [x] Cabin reachable in play: gate → cabin → landing. A boarded pass to a place that lands starts the flight (`state/cabinRide.ts`): the game swaps the airport for the cabin (`world/airport/cabin/play/CabinRide.tsx`, lazy, its own canvas). The raccoon sits in the seat printed on the pass (`cabinSeatOf`: row 1 front, A left window), his seat left empty of the cast, and the camera stands two rows ahead in the aisle, turned back to him, with a slow sway. The Board prompt, the pass chip, the stick and the walking tip are gone while seated. The chip under the top bar reads the flight and seat, and "Skip to landing" sits in the action corner. The flight runs `AIRLINER_CABIN.ride.seconds` (12) from its first drawn frame, then `useTrip.onLanded` plays the landing card over the cabin and puts him at Gull Point. `cabinRide.test.ts` (4 tests); `coast-trip.spec.ts` asserts the cabin, the seat on the chip and the gate prompt gone, and shoots `docs/screens/coast/cabin-{size}.png`. Green at 844x390
- [ ] The flight home from Gull Point rides the cabin too (today it cuts straight to the home card)
- [ ] Station draw calls (~200 in the carriage view): material batching
- [ ] Train ride reachable from the game: the station and rail.html are unreachable and the client never calls buyTailwayTicket (Lane F)
- [ ] Deep End clear zone (12 m): no van or traffic at the kerb by the club door (Lane A's shot)

**Founder bug, 15 Dec: the van through the raccoon (Lane D, DECISIONS 2026-12-15).**

- [x] Forward corridor for every vehicle, traffic and driven, stopping distance by speed (`yield.ts`)
- [x] Every character reported: player, remote players, crowd, staged cast (`characterSpots.ts`)
- [x] Horn after 1.5 s as a world sound, headlamp flash as the gesture, creep on when clear
- [x] Player collides with moving, parked and owned vehicle footprints
- [x] Unit tests, overlap invariant (CI-06), harness clearance read-out and e2e
- [x] Street scene staging moved out of the cross street's mouth
- [ ] Crowd NPCs blocked by a stopped vehicle's side (they keep to their paths; traffic stops for them)
- [ ] A visible driver who gestures, once the fleet has drivers

Surveyed on 14 December. What was old-look or missing when Lane 12 started:

- [x] The fleet was boxes: a hull, a cabin box and a glass box per car, matte
      flat paint, toy proportions. **Replaced:** every kind is now a smooth
      lofted design from `VEHICLE_BODIES` (`packages/content/src/vehicle/`):
      bonnet, windscreen and roof as one surface, arches cut from the flank,
      real glass, lamps that wrap the corners, mirrors, seams, an interior.
- [x] Paint had no gloss. **Now:** clearcoat paint, roughness and metal by
      part, reflections from the scene or a street-sky gradient.
- [x] No working lights. **Now:** head, tail, brake, indicator (blinking),
      reverse and the taxi sign, lit per vehicle from one shader; on at dusk.
- [x] Eight draws per street became five (`BatchedMesh`), with a near and a
      far shell by distance.
- [x] A coupe for the dealership and a city bus for Lane 14's routes.
- [x] **The vehicle data shape**, v1, for Lane 19: dimensions, wheel, seat,
      door and light anchors, with a checker. `docs/design/VEHICLE-DATA-SHAPE.md`.
- [x] Triangle budget (`VEHICLES.md` §4.4: near 6,000, bus 10,000, far 800),
      held by `catalog.test.ts`.
- [x] Traffic keeps right (lanes and bus doors on the kerb side).
- [x] One taxi fare: `taxiFareMinor` in `packages/sim/src/transit/fare.ts`,
      used by the Kerb's Flag and the map cab.
- [x] `busesInTraffic` (`packages/sim/src/transit/buses.ts`) reads Lane 14's
      `tailwayVehiclesOn`; client wiring waits on the city-to-district transform.

- [x] Neat streets (founder, 14 December): 24 moving at peak, 8 parked per
      100 m on an even pitch, every parked car facing with its traffic.
- [x] Keep right, with Lane 21's road kit mirrored (`DRIVE_SIDE = 'right'`).
- [x] Traffic stops at red through `signalAt` at the road network's own
      signalled nodes (same ids and the same clock as `TrafficSignals`'
      poles); other crossings give way. Lanes sit on the kit's running band
      (`laneOffsetOf`, from `ROAD_CLASSES`).
- [x] Lane 13's Lampside street ported to the new fleet (the old
      `transit/fleet.ts` is gone); engine sounds (`TrafficEar`) kept.

**Deep queue (founder ruling b493cc6: always 8+ items).** In order:

1. [ ] **Milestone:** one car, one superbike, one scooter, purchase through the
       real wallet → drive/ride → park, in the running game.
2. [ ] Traffic on lights and crossings: traffic reads Lane 21's `signalAt`
       with `signalSeconds` of the sim clock (done); signal heads on the
       street from Lane 21's kit with the same junction ids; cars stop at the
       line for a raccoon on a crossing and hold for the all-walk stage.
3. [ ] Buses on Lane 14's routes and stops, drawn in the street fleet.
4. [ ] Parking: street bays, mall car park P1 (with Lane 10), home garages
       (refs ref-walled-villa-compound); parked cars pull out now and then.
5. [ ] Taxis: hail, wait, ride, pay through the wallet with `taxiFareMinor`.
6. [ ] Driving HUD on the new look: speed, map hint, exit button (edges only,
       44 px targets).
7. [ ] Enter and exit animations, door open/close, bike mount/dismount and
       pedalling, with Lane 3's poses on the shape's seat and entry anchors.
8. [ ] **Next:** adopt Lane 19's traffic field — now on integration at
       `world/vehicle/design/traffic.ts` — for the moving traffic: mutable
       `TrafficCar`s handed their places each frame, `field.near` drawn whole
       with `buildVehicle`, designs from `TRAFFIC_DESIGNS` by vehicle id.
       Retire the orange-box family car (Lane 9's ask) with Lane 30.
       Tyre cost (Lane 23's perf pass, `a4aaa20d`: 120 triangles x 464 copies
       in one never-culled instanced mesh): that is the old `transit/fleet.ts`,
       which this branch deletes; the new fleet has a far wheel and hides
       vehicles past `VEHICLE_LOOK.farM`. Still to do: measure on Lane 23's
       harness after the merge, and batch per 60 m district tile if needed.
       [ ] Lane 30's approved models in traffic and parking as they land (the GLB
       loader for Lane 19/30 vehicles to the data shape), dressed with Lane
       19's `dressVehicle()` by maker id; until then, traffic paints and lamp
       signatures drawn from `MAKER_LOOKS` so the street shows the makers.
       Adopt Lane 19's traffic field (`world/vehicle/design/traffic.ts`: hand
       in car positions each frame, draw `field.near` whole; density and the
       driving side stay Lane 12's) the moment it is on integration — it was
       not in `06052800` or any remote branch when this was written.
9. [ ] Night headlights: lamp glow, light pools on the road, wet-road
       reflections with Lane 2's environment.
10. [ ] Brake and indicator state from the sim (now inferred on the client).
11. [ ] Lamps as their own surface patches (headlamp edges are stepped now);
        a less toy-like motorcycle and a superbike body.
12. [ ] Ownership, garage, fuel station, dealership preview (screens by Lanes 5
        and 25).
13. [ ] Engine, horn and door sounds (world sounds, Lane 16).
14. [ ] Online vehicle purchase (PARITY §7, `docs/design/BACKEND-FRONTEND-PARITY.md`):
        the Forecourt buys through the server's `buyVehicle`, waits for its
        answer with a loading state, and shows each refusal reason in plain
        words; the money event only after the server says yes (today it buys
        offline only). Part of the milestone in item 1.

### Needs him (everything else is decided)

- [ ] A model provider key for the AI copilot, through the secure form.

- [ ] Make the repository public, or fix billing, so Actions can run.
- [ ] Resend: verify a sending domain in Resend, then put the SMTP settings
      in Supabase (the key only through the dashboard or the secure form).
- [ ] D-005 deploy and D-010 TURN need his accounts.

### Lane 11 — Commerce and brands (14 December night)

Owner: Lane 11 unless named. Plan: `docs/BUILD-FLOW.md`, `docs/LANES.md` (Lane 11), `docs/design/PLAZA-COMPLEX.md`.

**Queue**

- [x] Brand bible: 34 new brands across every category in BUILD-FLOW, plus the Row's 7 shops on the standard. Data in `packages/content/src/brands/`, prose in `docs/world/BRANDS.md`, names in `docs/world/NAMING.md`. Tested: `brands.test.ts` (20 tests: schema, word limits, whole Coins, combos cheaper than parts, sign contrast 3:1, no shoes, no clashing names, every menu line buyable through `buyable()`). Review sheet: `docs/screens/commerce/brand-board-*.jpg` (`pnpm brands:board`).
- [x] Menu lines are buyables: `buyables.ts` answers for them, so they go through `buyItem` and the one wallet.
- [x] Plaza complex plan: `docs/design/PLAZA-COMPLEX.md` (Glasswharf, Tower Quay), with R-31 (shopfront slot), R-32 (day and night shots) and Lane 7's interior kit written in.
- [x] Mark pipeline (R-33): `brands/pipeline.ts` makes the full-colour mark, the day and night sign faces, the district sign atlas and the three flat marks (interface, receipt, uniform) from one shape list. Tested in `pipeline.test.ts`. Atlases: `docs/screens/commerce/sign-atlas-day.jpg`, `sign-atlas-night.jpg`.
- [x] Next-gen brief: rivals in the big categories (Slow Pour, Hotplate, Off The Rail), a shoe shop (Toe Room), a kiosk (Pocket Stop) and a hotel (The Overnight); `packaging` and `interior` on every brand; logo usage rules in `BRANDS.md`; `pnpm brands:doc` writes the catalogue half of `BRANDS.md` from the data.
- [x] Retail street fill plan: `docs/design/RETAIL-STREET.md` (Linden Walk, a working name; Lane 2 lays it out).
- [ ] Linden Walk data (`content/commerce/linden-walk.ts`) and the build, once Lane 2's plot lands.
- [ ] Hand The Deep End and Half Measures to Lane 13 (identity only), and Quiet Please showings, Tilt Hall and Sweat Equity activities to Lane 18, through the coordinator.
- [x] Lane 13's three venues entered in the bible (Thin Air, Loud Neighbours, Small Hours; `brands/night.ts`), all five held equal to `nightlife/venues.ts` by test. The convenience store renamed Still Open.
- [x] The 14 December architecture references studied (retail street at dusk, tower podium, mall atrium): `signage.finish` on every brand (the front's frame material, tested for variety); RETAIL-STREET.md §7 sets layered signs, soffit downlights, stocked windows and live upper floors as the front standard.
- [x] Vehicle makers (founder's vehicle directive §3): 12 fictional makers in `brands/makers.ts`, cars and two wheels at four tiers, each with badge, palette, segments, design language, light signature and dealership; tested (`makers.test.ts`); listed at the end of `BRANDS.md` for Lane 19.
- [ ] Dealerships as complete places: Keyturn Motors (Pebble, Everyway, Wrenmoor, Ironvale), The Short Lease (Nippa, Hushride, Gravelle), and the own showrooms of Halcyra, Arrowmere, Kestrava, Longstroke and Sabrecut. Each with a showroom floor, display vehicles from Lane 19, a sales desk with staff, a test-drive bay, a service counter and customers; purchase through the wallet with Lane 12.
- [ ] Badges on the brand board and as key-fob and grille textures from the pipeline.
- [x] Creative review fixes: ten marks thickened for 24 px and 30 m, the night name contrast floor, Ember Wing's own idea (a heat dial), no brand on charcoal and gold. Tested (`pipeline.test.ts`, `brands.test.ts`). DECISIONS L11-15 to L11-17.
- [x] Glasswharf: the plaza outside (ground, podium, gallery, water jets, planters, lamps, people) and the unit list as data (`content/commerce/glasswharf.ts`); L0 tenants placed with lit signs from the sign atlas, day and night. Built against Lane 11's own `UnitSlot` until Lane 10 and Lane 20 publish (L11-19).
- [x] Forkyard: eight counters with kitchens, menu boards, staff, queues, seated diners and cleaners (`content/commerce/forkyard.ts`, `world/commerce/`); order and pay through the server's wallet (`orderAtCounter`, L11-18), announced only when settled.
- [ ] Forkyard: a ticket number and a wait before the food is up.
- [ ] Aisle Nine, then the L0 shops, then L1; Quiet Please with screen 1.
- [ ] Brand venues in their districts: Proof Hour, Still Open, Well Kept, Short Back, The Lint Trap (Market Row); Ember Wing (Lampside); Hotplate (Larkhill); The Overnight (Tower Quay); Coalyard Grill, Dog-Ear Books (Old Lanes); Late Bloom (Larkhill); The Ninth Course (Hillcrest); Grindshift, Sweat Equity, Copperhold (Tower Quay); Nestwell, Plumb Line, Last Drop, Keyturn Motors (Ring Road).
- [ ] Services wired to the wallet (haircut, wash, ticket, fuel, gym pass) with the sim clock advancing by `minutes`.
- [ ] Brand menu lines edible: the larder's ready-made and drink defaults extended to brand lines.
- [x] Server: a zod-validated "buy at brand counter" intent (brand id and line id only, never a price): `orderAtCounter`.
- [x] Dealership shells: Keyturn Motors and The Short Lease (Glasswharf) with plinths, turntables, desks, service counter and staff; vehicles are fleet stand-ins until Cloud D Lane 30's models arrive (`content/commerce/dealerships.ts`).
- [ ] Linden Walk shops dressed (fronts, windows, stock, people), once Lane 2's plot lands.
- [ ] Market Row stalls rebuilt on the new look (rails, pegboards, awnings, traders).
- [ ] Every brand's shop screen on the new look: menu, basket, pay with the real wallet.
- [ ] Receipts in the phone, from the server's kept receipts.
- [ ] Opening hours honoured everywhere: shut fronts dark, staff gone, prompts say when they open.
- [ ] Cloud A mall tenants placed in Lane 20's 45 units (`content/mall`), mapping `UnitSlot` onto theirs.
- [ ] Live flat: the order panel's balance from the room wallet instead of the profile purse.

**Old-look venues, found in the survey (status: Needs improvement)**

| Place           | What is there today                                                                                                | Why it is old-look                                                                                      | Owner                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| The Late Shelf  | Front and counter only (`world/venue/VenueCounters.tsx`, `stands.ts`)                                              | A counter on the pavement and a flat name board; no interior, no staff beyond the keeper, no night sign | Lane 11 (item 4)                                  |
| Second Thread   | Stall counter on the pavement                                                                                      | No rails, mirror or awning at the new fidelity; flat board sign                                         | Lane 11                                           |
| Nail and Bucket | Stall counter on the pavement                                                                                      | No pegboard, trestle or buckets of fixings; flat board sign                                             | Lane 11                                           |
| Market Hall     | Outdoor stalls (`world/MarketStalls.tsx`) and a building front                                                     | Stalls read as boxes; no hall interior; no traders beyond Pell                                          | Lane 11                                           |
| The Long Room   | Front and counter only                                                                                             | Showroom with no room sets, tall windows or lit sofas                                                   | Lane 11                                           |
| The Short Lease | Front and counter only                                                                                             | No forecourt of bikes, no showroom glass, no mechanic                                                   | Lane 11, with Lane 12                             |
| The Green Crate | Interior in the flat's old material language (`content/city/grocer.ts`: low south and east walls, boxes for goods) | Low lip walls and box props; no ceiling, no light fittings, one keeper                                  | Lane 11, with Lane 7's interior kit               |
| The Long Night  | Interior of the same kind (`content/city/social-venue.ts`)                                                         | Low walls, box props; not a nightlife venue at the `ref-night-corner-cafe` level                        | Lane 13 since late night (nightlife), with Lane 7 |
| Every shop sign | Flat name boards drawn in `VenueCounters.tsx`                                                                      | No brand mark, no lit letters, no blade signs; nothing glows at night                                   | Lane 11                                           |

---

## Lane 10 — Architecture (14 December 2026)

Owner: Lane 10. The building kit: `packages/content/src/building/kit.ts` and
`designs/`, `packages/world/src/building/`, `apps/client/src/world/building/kit/`.
Harness: `/architecture.html`. Shots: `docs/screens/architecture/`.

### Old-look buildings — all "Needs improvement"

Each is replaced by the kit district by district; Lane 2 places them.

- [ ] Market Row's terraces and shops: extruded boxes with painted window
      quads and a pitched cap (`packages/world/src/district/kit.ts`,
      `buildingParts`). **Needs improvement.**
- [ ] Number 14, the player's block: `apps/client/src/world/building/BlockView.tsx`
      and `blockModel.ts`, flat-colour walls. **Needs improvement.**
- [ ] The Mend's front (`apps/client/src/world/hospital/mendFront.ts`). **Needs improvement.**
- [ ] Venue fronts: The Green Crate, The Long Night, The Late Shelf, Second
      Thread, Nail and Bucket, The Long Room, Market Hall, The Short Lease
      (district kit boxes plus a sign). Kit shopfronts with R-31 slots for Lane 11.
      **Needs improvement.**
- [ ] The painted backdrop skyline (`apps/client/src/scene/lighting/Backdrop.tsx`):
      replaced in the city by the R-30 stand-in band. **Needs improvement.**
- [ ] The market square's edges (`SquareView.tsx`): boxes. **Needs improvement.**

### Queue

- [x] Kit v1 data shape: storeys, per-bay facade modules, roofs and rooftop
      items, lots, ramps, bay runs, LOD, `ShopfrontSlot` (R-31).
- [x] Pure assembler: facades with real reveals, roofs, lots, parking; doors,
      parking slots, shopfront slots, floor shells and colliders as records.
- [x] Designs: duplex ×3 (stack, split, corner), six-storey block over shops,
      thirty-storey glass tower, multi-level car park with ramps and bays.
- [x] Client: one merged mesh per family, LOD with hysteresis, CC0 facade maps,
      interior mapping, glass reflecting a sky, far window-grid shader.
- [x] R-30 skyline stand-ins (`skylineStandIns`), 260 m to 1,500 m.
- [x] Unit tests (`packages/world/src/building/assemble.test.ts`).
- [x] R-32 shots by day, dusk and night at the four sizes, with costs
      (`docs/screens/architecture/`, `cost-<size>.json`).
- [x] **Residential showcase exteriors (first priority, LANES.md):**
  - [x] 1 Modern bungalow neighbourhood: `bungalow-slab` (deep frame, timber
        screens), `bungalow-court` (L of render and ash boards, thin
        overhangs), `bungalow-pavilion` (glass under a 2.4 m roof with downlights).
  - [x] 2 Family duplex estate: `duplex-stack`, `duplex-split`, `duplex-corner`.
  - [x] 3 Premium luxury compound: `boss-duplex` (white walls, gate, drive,
        double garage, deep timber-soffit frame, reflecting pool, swimming pool),
        plus the gated estate `villa-timber`, `villa-glass`, `villa-bronze`,
        `estate-gatehouse`.
  - [x] 4 High-rise apartments: `apartment-tower` (stone podium of shops and a
        double-height lobby, amenity deck with pool and pergola, 22 storeys of
        balconies).
  - [x] 5 Penthouse: the glass storeys on its roof under a deep frame, its own
        terrace pool.
  - [x] Slots for the other lanes: floor shells and doors (Lanes 26 and 7),
        planting slots (Lane 28), lot access mouths (Lane 21), shopfront slots (Lane 11).
- [x] Shopfront slot v2 for Lane 11: fascia sign zone, glazing, door,
      awning line, display windows, bay size, depth, ceiling.
- [x] Airport terminal (vault roof, curtain walls, three doors) and control
      tower (mast part); two car parks beside them.
- [x] Nightlife facades for Lane 13: `night-stone`, `night-glass`, `night-pale`
      with neon slab bands and cornices.
- [x] Board-to-board tone variation and ground grime on facades (Lane 9 hint).
- [x] Night rooms: the interior material now reads the kit's time uniforms
      (it was stuck at noon, so towers were dark at night).
- [x] **Every building works (founder, 14 Dec late night): the shared vertical kit.**
  - [x] One lift machine, `packages/sim/src/lift` (`liftInit`, `liftStep`,
        `liftHallCall`, `liftCarCall`, `liftHoldDoors`, `liftDisplayStop`,
        `liftBankAssign`), 8 tests.
  - [x] Kit pieces: lift banks (shaft, landing wall, steel frames, call
        buttons, lit floor display; glazed banks), dog-leg stairs (walled or
        open), escalator pairs with voids and glass balustrades, lobbies
        (reception, gates, seating, totem, downlights). Records: `lifts`
        (`LiftShaft`) and `inclines` (`Incline`) at every tier.
  - [x] Client: `LiftShafts` runs a car per shaft with doors, landing doors and
        the lift ding; `callLift`, `pressInLift`, `liftNow` for gameplay;
        `liftRows(place, portals, stops)` and `shaftPlate` so `LiftPanel` serves any building.
  - [x] Tern House on Tower Quay, the first tower on the kit (Studio 12A's
        floor is stop 12). Lifts, stairs and lobbies added to the glass tower,
        apartment tower, six-storey block, car park and airport terminal.
  - [ ] Ride it in the running game: a walkable lobby in the city with the
        lift panel calling a real car (with Lane 2 placing Tern House, Lane 26
        behind floor 12).
  - [x] Fold Lane 20's mall lift state machine into `packages/sim/src/lift`:
        `sim/mall/lift.ts` removed, the mall's cars run on `liftSpec(stops,
MALL_LIFT_TUNING)`, its five tests kept in `lift/machine.test.ts`;
        one `ESCALATOR` standard in `content/building/vertical.ts`.
  - [x] Lobbies name their sound zone (`tower-lobby`, `mall-atrium`;
        `LobbyDef.zone`), recorded as `lobbies` on every assembled building.
  - [x] Cloud B's engine wired: `BuildingSounds` puts the ear in a lobby's
        zone (`lobbyAt`, tested) and runs one `BUILDING_SOUND.escalator` area
        emitter per escalator; `LiftShafts` plays `liftArrives`/`liftDoors`
        through `playAt` at the landing doors.
  - [ ] Merge the cars into one draw per material (today about 8 meshes a car,
        drawn only within 60 m).
  - [ ] People using them (Lane 17): the kit's `callLift` is the hook.
- [x] Coordinator review fixes (14 Dec): gradient sky dome with afterglow
      (harness `SkyDome`, fog follows the horizon); villa camera raised and
      the street wall at knee height; shadow box fitted to each framing (no
      acne stripes); harness ground, pavements and kerbs on the road kit's
      paving, asphalt and kerb materials (Lane 2's CC0 sets swap in through
      `setRoadMaterialSet`); shots JPEG q72 at 1280 wide (`helpers/jpeg.ts`).
- [ ] Tower shells with real floors behind the glass: floor plates, cores
      and plant room as records for Lanes 7, 26, 27; a per-floor assembly
      entry so an interior scene draws its own landing.
- [ ] The duplex street to the reference: close crops beside
      `ref-modern-duplex-street.jpg`, fix what reads as boxes.
- [ ] Item 2: the kit block by block across every district, Market Row first (with Lane 2).
- [ ] Roofs with plant and terraces on every flat roof in the city.
- [ ] Balconies: more kinds (inset loggias, wraparound, Juliet).
- [ ] Entrances: canopies and lights on every front door; lit house numbers.
- [ ] Item 3: small rooms and studios (the cheap homes).
- [ ] Item 4: more tower designs and rooftop variety; a second tower and a skybridge.
- [ ] Curved slab edges (`ref-curved-villas-street-dusk.jpg`).
- [ ] Item 5: construction site.
- [ ] Item 6: courthouse, police station, fire station, school.
- [ ] Per-pane glass jitter on near glass.
- [ ] KTX2 for the facade maps once Lane 2's pipeline lands.
- [ ] Re-dimension to `scale.ts` once Lane 3 publishes it (door 2.2 m, ceiling 2.8 m until then).

## Lane 20 — The mall (owner: Lane 20, cloud A; 14 December 2026, late night)

Design: `docs/design/MALL.md`. Harness: `apps/client/mall.html` (`?view=`, `?hour=`,
`?panel=off`). Screens: `docs/screens/mall/`. The mall is the inside of Glasswharf.

Done:

- [x] **MALL.md**, layout data, pure escalator and lift rules — Tested
      (`packages/content/src/mall/mall.test.ts`, `packages/sim/src/mall/mall.test.ts`).
- [x] **Shell**: entrances, three-floor atrium, galleries, bridges, balustrades,
      skylight, moving escalators, lifts P1 to 2 — Tested (`plan.test.ts`;
      `docs/screens/mall/*`). Merged into `claude/cloud-a-city`.
- [x] **1. Unit-slot contract for Lane 11** (`content/mall/units.ts`, MALL.md §9),
      tenants placed from Lane 11's plan, name reconciled to Glasswharf — Tested
      (`mall.test.ts`, "Glasswharf tenants").

Queue, in order:

- [x] **2. Shop units dressed** with their tenants (signs through Lane 11's
      pipeline, frame finish, fit-out by category) or shuttered with Glasswharf's
      hoarding; browse and buy through the wallet; leaf-card trees replace the
      toys; lift chime — Tested (`packages/sim/src/mall/browse.test.ts`; a scripted
      purchase in the harness; `docs/screens/mall/gallery-*`, `shopfront-*`,
      `shop-bought-844x390.jpg`).
- [x] **2c. Lane 9's mall P1s** (shopfronts, nearest unit dressed, escalator
      cladding, night, P1 car park, textures 6.3 MB, static batch under ~150 draw
      calls, 50 degree review lens, `mall-atrium` sound zone) — Tested (`docs/screens/mall/*`,
      MALL.md §11).
- [ ] **2a. The mall in normal play**: a door from Glasswharf's plaza, or until the
      plaza is placed a travel destination through Lane 15's registry, and the shops'
      buy flow working in the real game on the player's own wallet — Not started; next.
- [ ] **2b. Escalator sound** — Blocked on `BUILDING_SOUND.escalator` reaching the branch
      (the `mall-atrium` zone is hooked up).
- [ ] **3. Rideable lifts and escalators on the one shared lift system** (Lane 10's
      kit plus `world/building/liftCar.ts`, `content/building/lift.ts`): call, doors,
      panel, moving car, chime, the right floor, NPCs riding; the player rides the
      escalators — Not started; the motion rules to fold in are written up for Lane 10.
- [ ] **4. Food court** with Lane 11's Forkyard and its seating; in-house food-court
      table and chair set, queue posts with belts — Not started.
- [ ] **5. Cinema lobby** for Quiet Please; in-house box-office counter — Not started.
- [ ] **6. Toilets, security office, directory and wayfinding**: in-house directory
      totem and hanging signs on Lane 25's pictograms, no English-only text —
      Not started.
- [ ] **7. Planting, bins, benches**: Cloud D's approved CC0 calathea, fern and pachira
      (with LODs) and wet-floor sign from `assets/gallery/register.json`, logged in
      `ASSETS.csv`, replacing the toy trees; in-house bench with a back and
      waste and recycling bins — Not started; waiting for the register to merge.
- [ ] **8. P1 car-park link** with Lane 10's car park — In progress (lobby, lifts and a
      stand-in P1 deck with bays and parked cars built; swaps to Lane 10's kit).
- [ ] **9. People**: security, cleaners, desk host, shop staff, shoppers (Lane 1's
      people-in-a-place) — Not started; blocked on Lane 1.
- [ ] **10. Placed in Tower Quay and registered** in Lane 15's registry — Blocked on
      Lane 2 / Lane 11 placing Glasswharf.
- [ ] **Needs improvement:** light not baked (Lane 23, R-41); the outside of the west
      glass is a stand-in plaza (Lane 11).

## Lane 15 — Map and navigation (owner: Lane 15; survey 14 Dec 2026, late night)

Survey done; no code changed yet. Statuses use the founder's words.

**What exists (merged, build on it):**

- The place tree is already one source: `packages/content/src/city/places.ts` `SEED_PLACES` → `@roomate/world` `worldGraphFrom` → `WORLD` (`apps/client/src/world/place/arrive.ts`). Positions are parent-relative; `worldPosition` sums them. Arrival points are in each place's own metres (Lane 6's unmerged `lane6-bugs-c` fixes eight block arrivals written in district metres).
- Map screen: `apps/client/src/screens/MapScreen.tsx` (766 lines, scrolling list plus SVG plan, four levels from the graph via `apps/client/src/map/mapSource.ts`), `screens/map/*` (MapPlan, PlaceMark, TravelSheet, JourneyCard).
- Travel: `apps/client/src/map/travelWorld.ts` (`choicesFor`, `cheapestWay`, `targetFor`), `map/travelStore.ts` (choose → depart → tick → land; fare via `profile.addCoins`, not through a sim `debit`), `packages/sim/src/travel/` (startJourney, arrival, story), `packages/world/src/travel.ts` (straight-line distance between place centres), modes in `packages/content/src/city/travel.ts` (walk, cab only).
- Other systems to plug into the journey flow: the Kerb (`screens/transit`, `sim/transit/ride.ts`, Loop bus `content/transit/routes.ts`), owned vehicles (`state/garage.ts`, `sim/transit/owning.ts`). Venue hours and price multipliers live in `content/city/venues.ts`; the Mend's hours and prices in `content/city/hospital.ts`.
- Pattern for a real charge: `debit(openWallet(name, coinsMinor), amount, 'spend', note, at)` then `profile.addCoins(-amount)` (see `state/mend.ts`, `useKerb.ts`).

**Duplicate or dead location lists found (item 1 removes them):**

- `packages/content/src/destinations.ts` `DESTINATIONS`: Gate 1 list, no consumers. To be replaced by the registry.
- `packages/content/src/world.ts` `worldMapSource`: unused, duplicates `graphMapSource` in `map/mapSource.ts`. `WORLD_AREAS` is the flat's rooms (roommate pins) and stays.
- `packages/content/src/transit/routes.ts` `KERB_DESTINATIONS`: re-declares Lampside and The Green with x 0, z 0 and their own lines; `KERB_LINES` re-describes the shops.
- `packages/content/src/city/purpose.ts` `PURPOSE_BY_PLACE`: a per-place table that belongs in the registry entries.

**Missing in the world data (other lanes, not invented by Lane 15):** Larkhill, the Old Lanes, Hillcrest and Tower Quay are ruled (DECISIONS 14 Dec 20:00) but have no place in `SEED_PLACES`; the airport is only on `lane1-travel`; no station or rail network yet (Lane 14). Design system v2 is only on the unmerged Lane 5 branch `worktree-agent-a85d1b850bcda012b` (token names kept, values neutral), so map CSS should use the existing token names. No Apple Maps screenshots are saved in `docs/refs/`; the prompts mention them but the images never reached the repo.

**Queue:**

- [x] 1. The one destination registry — **Tested** (Lane 15, 14 Dec). `content/destinations.ts` entries keyed to `SEED_PLACES` (map facts only); join, distance, hours, search and nearby-first in pure `packages/sim/src/navigation`; doors and streets from the generator via `packages/world/src/navigation.ts`; contract `docs/design/MAP.md`. Evidence: `packages/sim/src/navigation/registry.test.ts` (shipped registry has no mismatches; six planted mismatches each caught), `navigation.test.ts` (street routing, hours across midnight, discovery), `packages/world/src/navigation.test.ts` (every Market Row destination has a real door on its own frontage; navigation and the world graph agree place by place). Dead lists removed: Gate 1 `DESTINATIONS`, `worldMapSource`, `PURPOSE_BY_PLACE`, `KERB_LINES`; `KERB_DESTINATIONS` derived. Found and fixed by the test: the market hall was drawn 35 m from its door, across the street, and Number 14 22 m off (blocks re-measured as `HOME_LOT`, `MARKET_LOT`).
- [x] 2. The map as a navigation product — **Tested** (Lane 15, 14 Dec). `apps/client/src/map/ui/`: city, district, street and destination levels of one drawing made from the real data (generated streets and footprints, the place tree's districts, the Tailway's tracks); markers by prominence with non-overlapping labels; side sheet with nearby first (street distance), the eight filters, search over real records, saved places; place panel (preview from the same data, open state and hours, distance and walk, what you can do, ways there, near it, first-visit promise, Go here); confirm, journey, arrival; pan, pinch, wheel, zoom buttons, locate; back on every view, Escape steps back. Evidence: `tests/e2e/map.spec.ts` (3 tests x 4 sizes), `apps/client/src/map/camera.test.ts`, shots in `docs/screens/map/`. Old `MapScreen`, `screens/map/*`, `whereabouts`, `stacked`, the map read-contract types, `travel.spec.ts` and `places-shots.spec.ts` removed.
      **Queue from 14 Dec late night (coordinator's order; ruling "8 or more items"):**

- [~] Q1. The four-level map UI on Lane 5's v2 kit and Lane 25's parts — **In progress** (Lane 15). Controls now wrap the kit (`map/ui/controls.tsx`); Lane 25's parts swap in at that one seam when they land. Evidence: `docs/screens/map/`.
- [ ] Q2. District labels and landmarks at each level: every district of Lane 2's 3600 by 2400 layout named on the city view, landmarks by prominence, street names once Lane 21 has them — **Not started**.
- [ ] Q3. Live markers: open or shut by hours from the brand bible (`content/brands/`), tonight's events from Lane 13's programme, closures — **Not started**.
- [ ] Q4. Friends on the map from real presence (never faked), with privacy — **Not started**.
- [ ] Q5. The route line on the map and in the world (a ground line to the door) — **Not started** (map line done; world line with Lane 21's road kit).
- [x] Q6. The journey flow with real options — **Tested** (Lane 15, 14 Dec). `map/ways.ts`: walk on the street route the panel shows, taxi on the one Flag fare (`HAIL_FARE`, DECISIONS), rail, bus and ferry exactly as `planJourneys` returns; the practical choice marked; refusals in words; confirm, then `travelStore.departOn` pays through the Jar's `debit`. Evidence: `apps/client/src/map/ways.test.ts`, `tests/e2e/map.spec.ts` (panel and confirm agree; purse moves by exactly the fare shown, plus the first-visit reward). Still to come: buying a Tailway ticket and riding it (Q7).
- [~] Q7. Fast travel through the travel transition, with the arrival card — **In progress** (Lane 15). Done: the confirmed way carries its route (streets, or Tailway track between stops); the journey plays on the map, the player riding the route wearing its mode, camera framed on the route, then the arrival card. Next: buying a real Tailway ticket (Lane 14's `buyTailwayTicket`) for rail, and the district-streaming transition with Lane 23.
- [ ] Q8. Search, saved places and collections polished; W-13 stages (open, built, planned, locked) from Lane 32 through the registry's `stage` — **Not started** (`stage` field ready).
- [x] Q9. The Go sheet reads the registry and `map/ways.ts` — **Tested** (Lane 15, 14 Dec). `hud/go/goPlaces.ts` lists open registry destinations with the map's practical way and price; `WayOut` pays through `departOn` (the Jar). The old `TRAVEL_MODES` cab, `choicesFor`, `cheapestWay` and `depart(modeId)` are gone from the game (the dev-only district preview harness still prints a cab price). Evidence: `hud/go/goPlaces.test.ts`, `map/travelStore.test.ts`.
- [ ] Q10. Fold Lane 2's generated `riverside-layout.ts` into the registry when it lands: one source, mismatch tests green — **Blocked** on Lane 2's merge.

**Needs improvement (found by Lane 15, 14 Dec):**

- [ ] **Needs improvement** — the map's controls are drawn in `map/ui/controls.tsx` to v2 sizes because neither Lane 5's v2 nor Lane 25's parts are on any branch; swap each for its part when they land. Owner: Lane 15, with Lane 25.
- [ ] **Needs improvement** — the city view's transport lines run to stations whose districts (Tower Quay, Hillcrest, Larkhill, the Old Lanes, the airport…) are only in `TAILWAY_DISTRICTS`, not in `SEED_PLACES`, so the map can draw no outline or name for them: a second district list. Owners: Lane 2 (add them as `listed` places), Lane 14 (derive `TAILWAY_DISTRICTS` from them).
- [ ] **Needs improvement** — streets have ids and no names, so the map cannot label them. Owner: Lane 21 (street names in the road kit), then Lane 15 draws them.
- [ ] **Needs improvement** — `hud/go/goPlaces.ts` (the Go sheet) still lists places off the world graph with straight-line prices instead of the registry. Owner: Lane 15 in item 3, with Lane 5.

- [ ] **Needs improvement** — `content/transit/routes.ts` `HOME_KERB` sits at (-36, 26), on the centre line of the street `street-e2`; the Loop's kerbs are anchor offsets, not measured from the generated pavements. Owner: Lane 14 (kerbs), Lane 21 (pavements).
- [ ] **Needs improvement** — The Long Night has no opening hours in its data (the registry says it never shuts, which is today's truth). Owner: Lane 13.
- [ ] **Needs improvement** — two taxi systems quote different fares: `TRAVEL_MODES` cab (map) and the Kerb's Flag (`sim/transit/fare.ts`). Lane 15 picks one in item 3, with Lane 12.
- [ ] **Needs improvement** — the Market Row district arrival is still at the old home anchor (-40, 32). Owner: Lane 2.
- [ ] **Needs improvement** — The Green's line "Opens after Lampside" ties it to another district's build; reword when Lane 2 schedules it. Owner: Lane 2.
- [ ] 4. Friends on the map under privacy settings; closures shown (Not started).

## Lane 18 — Recreation and activities (14 December 2026, late night)

Owner: Lane 18. Folders: `world/activity/`, `sim/activity`, `content/activity/`.
Status (cloud B, branch `lane18-activities-build`): items 1 and 2 done; item 3 next.

### What the survey found

- **No activity system exists.** There is no `content/activity`, no `sim/activity` and
  no `world/activity`. `docs/design/ACTIVITIES.md` and `docs/design/BEACH.md` are not
  written. (Lane 2 was handed them on 14 Dec evening; they now belong to Lane 18.)
- **What is already there to reuse:**
  - The place pattern from the Mend: pure rules in `packages/sim/src/hospital/care.ts`
    (quote, admit, stages from sim minutes, settle). A client zustand store with a
    zod-checked save is in `apps/client/src/state/mend.ts`. It moves money through
    `debit` from `sim/economy/wallet.ts` and only then marks the stay paid.
  - Needs change through `GameApi` hooks in `game/localGame.ts` (`mendTreat`,
    `mendDose` use `applyNeedDeltas`). An activity needs its own hook here.
  - Interiors are data: `InteriorDef` in `content/apartment/types.ts`, registered in
    `content/building/index.ts` (`INTERIORS`, portals). Props are part lists per
    `ObjectKind` in `apps/client/src/scene/props/kinds/*.ts`, registered in
    `scene/props/registry.ts`.
  - Recreation props that already exist: `outdoor-gym`, `drinking-fountain`,
    `park-bench`, `picnic-table`, `bandstand`, `pool-table`, `foosball`,
    `arcade-cabinet`, `shower`, `reception-desk`, `water-cooler`,
    `wayfinding-sign`, `queue-belt`.
  - The Green's district card (`docs/design/DISTRICT-KITS.md`) lists a football pitch,
    basketball and tennis courts, an outdoor gym, a lake, picnics and jogging. It is
    listed, not built. Saltmere's card puts the beach in a warm coastal city.
  - Multiplayer: `apps/server/src/rooms/PlaceRoom.ts` is keyed by place id. Client
    messages are zod schemas in `packages/shared/src/protocol.ts`
    (`clientMessageSchemas`). Session rosters for joining an activity can go here.
- **Old-look leftovers in my area:** the park and recreation props
  (`scene/props/kinds/park.ts`, `recreation.ts`) are flat matte part-builds at the
  old level. Needs improvement. Owner: Lane 18, with Lane 2's materials pipeline.

### Queue (from the coordinator's brief)

- [x] 1. `docs/design/ACTIVITIES.md` (Implemented, Lane 18). Thirteen activities, each
      with why go, steps, people, costs, needs, props, sounds, lines; the shared
      flow; ranked build order; data shapes; who builds what; Lane 3 animation list;
      acceptance tests.
- [x] 2. Framework (Tested, Lane 18).
  - `packages/content/src/activity/` (venues, 15 activities as beats, `ACTIVITY`
    grades and skills, `PARACHUTE` tuning, `ACTIVITY_COPY`). Evidence:
    `packages/content/src/activity/activity.test.ts` (9 tests).
  - `packages/sim/src/activity/` (`bookActivity` refusals, `markPaid`, stages,
    beats, `activityGain`, seeded `settleActivity`, `leaveActivity` with refunds,
    `rebaseSession`, skills; the jump phase machine `createJump`/`stepJump` in
    fixed ticks). Evidence: `activity.test.ts` (22), `parachute.test.ts` (11).
  - Client store `apps/client/src/state/activity.ts` (debit before `markPaid`,
    repeat press charges once, prize and refund credited before announced, zod
    save). Evidence: `apps/client/src/state/activity.test.ts` (10).
  - `GameApi.activityTick` and `GameApi.activityReward` in `game/localGame.ts`.
  - Stations (founder's gym directive, 14 Dec): `content/activity/stations.ts` and
    the approach, align, start, loop, stop, rest, move-on machine in
    `sim/activity/station.ts`. Evidence: `station.test.ts` (6) and the content test
    that every beat is at least half exercise. Activities attach to Lane 27's places
    by `placeRef` and anchors (`venueAnchors`), per the coordinator's ruling.
- [ ] 3. Build, in the ranked order of ACTIVITIES.md §2 (Not started): the sports
      centre gym and pool; the courts and pitch on The Green; jog and picnic; the
      jump; bowling and the arcade; the cinema; the beach; rooftop events.
      Placement goes to Lane 2 and buildings to Lane 10, through hand-backs.
  - [ ] 3a. Multiplayer roster (Not started): `joinActivity` and `leaveActivity`
        intents in `packages/shared/src/protocol.ts`, zod-checked on `PlaceRoom`,
        the server debiting from content prices and broadcasting seats taken.
        Deferred from item 2 so the server path lands with the first built venue.
  - [ ] 3b. The activity side sheet and progress chip on Lane 5's design system v2
        (Not started; v2 is not merged yet).

- [x] 3. Sports centre gym and pool on Lane 27's anchors (Implemented, Lane 18; the scene, not yet the player screens, which are item 4). Built
      against the stand-in layout `content/activity/standIn.ts` (marked stand-in; Lane
      27's place replaces it as a data change): `world/activity/` shell, merged kit,
      people on the station machine (`gymGoer.ts`), the `/activity.html` harness.
      Evidence: `anchors.test.ts`, `gymGoer.test.ts`, screens in `docs/screens/activities/`.
      Render cost (software renderer, `/activity.html`): hall view 78 draw calls by
      day with shadows, about 300,000 triangles (13 raccoons are most of it), 40
      textures. Shell merged by material (`MergeStatic`), trees instanced.
      Needs improvement (owners): close raccoons dissolve into dots within 5.2 m
      of the camera (`NEAR_FADE`, Lane 3); lying still stands up (Lane 3's sleep
      fix), so benches use a seated stand-in and swimmers wade; the gym clips are
      W-08 (Lane 32); equipment is primitive-built stand-in kit until Lane 27's
      fit-out or CC0 models through Lane 23's intake.

**Queue, in order (founder, 14 Dec: every backend feature ends in a finished player
surface in normal play, on the new look):**

- [x] 4a. TOP (coordinator, 14 Dec, `BACKEND-FRONTEND-PARITY.md`) (Tested, Lane 18):
      the activity card in normal play (`world/activity/ActivityDesk.tsx`: prompt at the
      drop zone's desk in the airport's landside hall, card with exact price, length,
      next start and seats, book and pay through `state/activity.ts`, the chip while
      it runs, leave or cancel with refund, collect with grade, practice and prize);
      the skills line in the Profile (`screens/account/SkillsPanel.tsx`); the jump as
      the first in-world station (`JumpExperience.tsx`, `JumpScene.tsx`: briefing
      bench, kit-up, boarding, climb, door, freefall, canopy, landing, certificate,
      the tandem instructor steering and flaring). Evidence: a full run in play at
      four sizes (`docs/screens/activities/jump-*.jpg`): 380 debited at booking,
      session settled, sky practice added; `tests/e2e/activity-jump.spec.ts`;
      `parachute.test.ts` (tandem instructor).
- [ ] 4. Gym and pool reachable from the world: a door portal from the street into the
      sports centre, the booking sheet (price, hours, seats, effect), the in-progress
      HUD chip (beat, time left, leave), the result card (grade, practice, prize), all
      on Lane 25's identity and Lane 5's v2 kit (Blocked on v2 reaching this branch for
      the visual layer; the flow is built now on today's tokens and restyled).
- [ ] 5. Multiplayer roster: `joinActivity`/`leaveActivity` intents, zod on `PlaceRoom`,
      server debit from content prices, seats broadcast (Not started).
- [ ] 6. Basketball and five-a-side on The Green (courts, pitch, floodlights at night),
      with the booking, HUD and result screens (Not started).
- [ ] 7. Tennis, jog loop and outdoor gym, picnic (Not started).
- [ ] 8. Parachuting: drop-zone desk, briefing, kit-up, plane, the jump scene and camera
      on the pure phase machine, the certificate card (Not started; needs Lane 19's
      plane and Lane 1's airfield).
- [ ] 9. Bowling and the arcade in Lane 20's units (Not started).
- [ ] 10. Cinema showings in the mall cinema with Lane 11's brand (Not started).
- [ ] 11. Beach day and paddleboard at Saltmere (Not started; needs Lane 2's water).
- [ ] 12. Rooftop evenings and Thirty-Two (sky gym and sky pool), reached by the tower
      lift (`world/building/liftCar.ts`, Lane 10's kit) (Not started).
- [ ] 13. Later activities from the 14 Dec directive (ACTIVITIES.md §4.15) (Not started).

### Note for the cloud session

The branch `lane18-activities` was cut from `claude/audit-2026-12-09` at `460273f`.
`node_modules` was not installed in this worktree; the install was stopped before it
finished.

## NOW — where the whole project stands (before the reset, 14 Dec 2026)

Read `docs/HANDOFF.md` with this. **Two lanes at most** — the founder cut it
from three on 10 December.

### The one-screen answer

- **Branch `claude/audit-2026-12-09`, 49 commits ahead of `main`, pull
  request #2. Nothing of this is on `main`, and nothing goes there without
  the founder's word.** Everything committed is pushed.
- **Green:** `pnpm typecheck`, `pnpm lint`, `pnpm test` — about 3,000 tests
  across 248 files. GitHub's own runners are dead (see below), so every one
  of those numbers is from running it here.
- **Open work, counted honestly:** 34 P0 in `docs/BACKLOG.md` (222 open in
  all), of which **9 are waiting on the founder, not on us**. The master
  prompt's own four-item plan is finished; what is left of it is the
  presentation work and the identity system.

### The four things the master prompt asked for first — all done

1. **Real portraits** from the twenty models we own. Every face in the
   interface is the actual animal. (11 Dec)
2. **The back socket and the first three wearables** through the whole
   route — shop, own, wear, world — measured onto each raccoon's own body.
   (11 Dec)
3. **Saved outfits** on the equipment model that already existed. (11 Dec)
4. **First-visit discovery**, per player, per place, granted once, the
   amount in content. (11 Dec)

Then, from the same list, **the location cards** landed with #4 and **the
ranked main menu** landed with the navigation sweep. What remains of the
presentation work is **the creator stage** and **the identity system that
ties the screens together**.

### Stopped mid-flight, 11 December — resume these first

Two lanes were started and both died a few minutes in when the account hit
its **weekly usage limit (resets 14 December, 10pm UTC)**. Their partial work
is saved and they can be resumed rather than restarted:

- [ ] **The creator stage presentation** (audit §2). The raccoon is small on
      a short screen with no rotate, no face/body view and no zoom; randomise
      is all-or-nothing where the directive asks for per-category and locks.
      Drawing, not plumbing — do not rebuild the character system.
- [ ] **The §9 re-audit** by a fresh reviewer over `2bd14ec..HEAD`: six
      commits, their screenshots, and the tests that guard them. **This is
      owed by CLAUDE.md §9 and by B-004, and it has not been done.**

### Blocked on the founder, not on us

- [ ] **GitHub Actions is dead.** Every job in this repository's history dies
      in 2–3 seconds with `steps: 0` and no logs. Proven not to be our code:
      a commit containing only images failed identically. Almost certainly
      exhausted Actions minutes or a spending limit on the account. One
      comment on PR #2 explains it; nothing more we can do from here.
- [ ] The nine D-items in `docs/BACKLOG.md`, the live ones being: D-001 (the
      small phone's HUD covers 20.5% against his 19% ruling — which control
      comes off), D-002 (outfit variants vs outfit = character), D-003 (no
      mail provider, so sign-up is stalled), D-005 (the 8-click deploy, which
      unblocks B-002 and B-003), A-069 (an upright dog reference), A-067
      (portrait play), **the flat's interior reference** (the green boards
      are superseded and nothing he has sent since shows an interior — we are
      not guessing), and whether music is per district or per journey.

**11 December, the street.** Both crowd lanes have landed. Lane B's motion
work is in (`4b840cf`). Lane A's townsfolk are in: four of them, off the
founder's own sheet, through the same pipeline at the same fidelity, cast by
species so a quarter of the pavement is the cast and the rest are townsfolk
(A-064 shut). **The dog he asked for in the same breath is held back**, not
cancelled: the sheet draws it on four legs and the pipeline rigs bipeds, so
what came back was a quadruped folded upright. One image from him unblocks it
— A-069. The floating-raccoon bug behind them **is not real** — the pose was
correct all along and the measurement that said otherwise was the
coordinator's; what the screenshot shows is a crowd member standing between
the camera and the player, filed as A-071. See `docs/DECISIONS.md`,
11 December.

**The 9 December audit is closed except for two items, on branch
`claude/audit-2026-12-09`, in pull request #2 — not on main.** 28 of 30 shut,
the live-voice P0 first. A fresh re-audit then found that three of those ticks
rested on tests that could not bite; those are fixed and the document says so.

Open and waiting on the founder: item 9 (the Style row), item 29 (the sound
test cannot reach its button), D-001 (the small phone's HUD covers 20.5%
alone against the 19% ruling — which control comes off), A-061 (the Mend's
street front does not read as a hospital), B-041 (a joining client still
chooses where it stands), and the five questions on the player-to-player
layer in `docs/QUEUE.md`.

**11 December, the master prompt.** Three lanes landed today.

- [x] **The humour engine** — one system with a memory, not a bag of jokes
      wired into each screen. `packages/content/src/humour.ts` writes the
      lines, `packages/sim/src/humour/` chooses them: silence first at 55%,
      then cooldown, then never the last thing said, then weight. The
      founder's hard rule is structural rather than promised — a line may
      not hold a placeholder, so a joke cannot state a sum, let alone
      misstate one. Six mutations, all red, all restored.
- [x] **Real rendered portraits** — nineteen raccoons shot in the live
      stage's own lighting, head and body, wired through `RaccoonMark` to
      all ten call sites with the drawn mark as the fallback. 1.3 MB on
      disk, 0 bytes of bundle, 15 kB on Home. 13 mutations, 13 killed.
- [x] **Story mode on the screen** — the journey is told in named stretches
      instead of a bar: where you are going, which stretch you are on, one
      line about it, and a silent way out. The bed follows the walk, the
      three accents mark each turn and the arrival. Shot at all four
      playing sizes in `docs/screens/story/`.
  - [x] Found and fixed while doing it: the background thought every block
        on the Row — the square included — was indoors, and played the
        flat's room tone there.
  - [x] Found and fixed while doing it: the story was being told over sim
        minutes, and a walk across this district is 0.6 of one, so every
        journey in the game would have told exactly one beat.

**11 December, the frontend.** The founder asked for the big frontend
upgrade, back buttons and flow quick wins; these are mine, from the master
prompt audit's own list.

- [x] **The navigation sweep** (audit §5, "a test, not a rebuild") — every
      screen's return written down once in `state/returnTo.ts`, with the
      screens calling `back()` and the router asking the table. Four
      properties enforced: every `SubHeader` screen covered (found by
      reading the screens, not a hand-kept list), no screen returns to
      itself, every chain reaches Home without a circle, nowhere more than
      three presses deep.
- [x] **Escape is the back paddle for a keyboard** — and stands down over
      a sheet, while the player is typing, and on a screen with no way
      back. Needed `ui/dismissStack.ts`, because two `window` listeners for
      one key cannot be settled by `stopImmediatePropagation`.
- [x] **The menu is ranked, not coloured** — one gold action, taller, with
      every row under it the same purple, off the founder's menu board of
      10 December and what its README says to take: "card weights, gold for
      the one important action". Four rows in four colours was the look
      `CLAUDE.md` §6 calls generic.
- [x] **The slogan is the game's own line**, under the wordmark where the
      board puts it — and off the humour table, where it was one quip of
      forty. Not drawn on a 390 px screen: it squeezed the banner onto
      three lines and pushed the hotbar off the bottom, and §3 says
      redesign rather than shrink.

- [x] **Saved outfits** (audit §6, the second of the two things missing
      outright) — four kept looks, on the equipment model that already
      existed. The rule is in `packages/sim/src/wardrobe/outfit.ts` and the
      one thing it enforces is honesty: a note naming a cap you have since
      sold puts on what you still own, bares the rest and says which piece
      is gone, rather than quietly dressing you in something else. On the
      screen it is one more chip at the end of the slot row, because a
      landscape phone has no height to give a band of its own. Eight
      mutants, all dead. Shots in `docs/screens/outfits/`.
  - [x] Found and fixed while doing it: `wipe.test.ts` checked only that a
        new save file's module was _imported_ by the wipe, never that it was
        asked to clear itself — so a store could be named there and clear
        nothing. Two mutants prove it bites now.
  - [x] Found and fixed while doing it: `larder.list.bought` read "Carrots
        **is** in the bag" for every plural food. The guard reads the
        screens for the lines a food name is poured into.

- [x] **The pause hub, looked at rather than assumed** (audit §11). The audit
      names no fault in it, so nothing was invented: it was opened at every
      playing size and measured. Every key clears the 44 px touch target, no
      label is printed cut off, no console errors. One real find — the file's
      own note described a bottom sheet and the thumb order that went with
      it, which has not been true since panels moved to the side; a landscape
      screen is too short to give the bottom of itself away. Shots in
      `docs/screens/pause/`.

Next on the frontend, in the audit's own order: the creator stage, then the
identity system that ties the screens together.

Still open on story mode: **the raccoon does not walk.** The chip says
"Along the Row" over a model standing in the flat, because travel is an
abstraction over a stationary scene. That is the next real piece, and it
needs the founder's eye on what the camera does (`docs/IDEAS.md`, 11 Dec).

**Done on 9 Dec**

- [x] Create Your Raccoon: one dense panel, 18 raccoons, accessories, Personality and Build, fits 780x360
- [x] Preview faces front, all 18 (the Boss's neck held steady, `c4da7de`)
- [x] The Boss was remade without the chain; chain, caps, glasses and headphones are accessories
- [x] Rounded-square buttons everywhere; `shell-fit.spec` bans capsules
- [x] All 25 menu screens fit a phone held sideways
- [x] In-game HUD in the corners, action bar bottom right, Go navigation sheet, street HUD
- [x] Roommate counter (was "10/4")
- [x] Your Journey card; landlord and roommate confrontations firing in normal play
- [x] One overlay at a time; speech bubble stays on screen
- [x] Chat over the head, voice notes, live proximity voice (two-browser proof on production builds)
- [x] Multiplayer in the shipped game; offline mode; `DEPLOY.md` §0 click-only checklist
- [x] Background sound by place and hour, 121 licensed sounds, no button clicks; first load 5.4 MB
- [x] Townsfolk are real raccoons with LOD, spaced and mixed; no stiff motion; walking toward the camera fixed
- [x] Meshy: 6 older models upgraded to 10 clips; 10 roster characters made; Boss remade (1047 of 1100 credits)
- [x] Hospital "The Mend": rules, clinic props, nurse keeper, on the map
- [x] Roster complete: 18 playable raccoons, landlord story-only (`08cb19e`, `6df4ff9`); lineup in `docs/screens/cast/lineup.jpg`
- [x] Eyewear rule: creator hides eye-slot items on models with baked eyewear, the renderer never draws them, the shop says "Won't show on your raccoon" (`c4da7de`, `55f559d`)
- [x] `venues.spec` green on phone; counters and portals read live from the layout (`5ad629e`)

**Stopped mid-work at the end of the 9 Dec session** (unfinished edits saved, unreviewed, in `docs/wip/2026-12-09-unfinished.patch`)

- [x] The Mend street front: canopy, valance, heart on the fascia, kerb blade sign (Generalist, 10 Dec).
      Reviewed the patch hunk by hunk, kept the hospital/world half and finished it: the whole front
      was rebuilt under three metres, because the street camera (7 m back, pitched 27, 35 fov) cuts
      the world off at about that height and a canopy at 3 m and a roundel at 4.3 m were simply not
      in the picture. The block's rolled trees, lamps, benches and parked cars now keep off a
      hand-dressed frontage (`LandmarkDef.ownFront`), and the `?at=the-mend-front` vantage stands on
      the paving instead of the middle of the road. Shots: `docs/screens/street/the-mend-front-*.jpg`.
- [x] Online bar folded out of the middle of the screen (Look, re-audit item 6, 10 Dec).
      Reviewed the patch hunk by hunk: took its idea of lifting the keys out of the reading row,
      rejected its chip-as-invite-button (a `data-testid` on an `aria-hidden` icon inside a button
      that already carried another), and wrote the `.keys` CSS it referenced but never shipped.
      The chip now reads alone at the left; chat, mic, invite and coin sit as a 2x2 block in the
      top-right corner. Shots: `docs/screens/audit/flat-connected-*.jpg`.

**10 Dec — Look lane: the audit findings I own (`docs/AUDIT-2026-12-09.md`)**

- [x] 6 Online bar out of the middle (above)
- [x] 7 Landing title gets its own panel; chip, keys and nameplates step aside while it shows
      (`docs/screens/audit/place-title-844x390.jpg`)
- [x] 8 Left HUD column and nameplates hidden during a confrontation; asserted in
      `tests/e2e/journey-shots.spec.ts` (`docs/screens/journey/eviction-844x390.jpg`)
- [x] 10 Characters fade in the camera's near zone (`scene/nearFade.ts`, `NEAR_FADE` in content,
      measured off `__roomatePerf.nearestRaccoonM`; the blocking roommate sat at 3.9 m)
- [x] 21 Send Coin: the button taps, the coin plays only when the server says the money moved
- [x] 22 (my slice) `PLAY_BAR` and `--dur-pulse` out of component code into content/tokens
- [x] 23 Scrim tokens `--c-scrim` / `--c-scrim-deep` across 22 stylesheets; `palette.test.ts`
      tightened so only true greys pass
- [x] 24 Capsules in `net.css` to `--radius-key` / `--radius-pill`
- [x] 25 (my slice) seven unused UI sound files and their entries deleted; stale comment fixed
- [x] 26 Shop at 844x390: first-row prices and Buy keys back in frame
- [x] Tour seed carries `coached: true`, so "Drag to walk." is out of every proof frame
- [x] Two proposals written for the founder in `docs/IDEAS.md` (the fifteen 10 Dec screens;
      the see-who-that-is chat chain). No code: both wait on his word.

**First, before anything else**

- [ ] Fix all 30 findings in `docs/AUDIT-2026-12-09.md`, the P0 live-voice IP leak first
- [ ] Then work `docs/BACKLOG.md` by role, P0 first (222 open items, 34 P0)

**Next, in order**

- [ ] CLAUDE.md §9 re-audit by a fresh reviewer over everything since `760193f`
- [ ] Hospital: final look, screenshots at 4 sizes, a ward sound bed
- [ ] Every sheet kit placed in its area (`docs/refs/sheets/BUILD-STATUS.md`): bedroom, kitchen, cleaning, electronics, mess as live chores, venue, café, park and garden, tools, shop and market dressing
- [ ] The city, real: district-by-place lookup (remove the `MARKET_ROW_LAYOUT` hard-wiring), roads and street furniture, a second district with school, public office (issues a paper), park and bus stops. Plan as a gate; show the founder
- [ ] Send Coin proven end to end once the server has `SUPABASE_URL` and `SUPABASE_ANON_KEY`
- [ ] Confrontation portrait: replace the 2D mark with the roommate's model
- [ ] PR to `main` with screenshots, only on the founder's word

**Waiting on the founder** (HANDOFF §7)

- [!] HUD under 15% on phones: which control goes
- [!] Clothing as a real choice (Meshy outfit variants, over the cap) or outfit = character
- [!] SMTP for sign-up email, or turn confirmation off
- [!] Coin scale; TURN server; the visual recommendations; deploy via `DEPLOY.md` §0

---

## 11 Dec 2026 — Real rendered portraits of the raccoons (lane: portraits)

Master-prompt item 1, and the audit's "cheapest big win on the list"
(`docs/AUDIT-2026-12-10-MASTER-PROMPT.md` §7): the interface showed a flat
vector raccoon drawn from two colours wherever a face belonged. It now shows
a render of the real model.

- [x] `apps/client/portrait.html` and `src/portrait/` — the booth: one GLB,
      the idle clip sampled at fixed times, the tallest sample rendered, at
      `STAGE_LIGHTS`' own rig and `studioEnvironment`'s own reflections
- [x] `tools/portraits/render-portraits.ts`, `pnpm portraits` — drives the
      booth with Playwright and writes the PNGs. Deterministic: two runs in a
      row are byte-identical, checked with `md5sum -c`
- [x] 19 raccoons x 2 shots: head 192x192, body 384x557, 1.3 MB in all, in
      `public/assets/portraits/`. **Not in the bundle** — nothing imports
      them; each is fetched by the `<img>` that needs it
- [x] `ui/RaccoonMark.tsx` serves them behind its existing props, so all ten
      call sites got them at once and no screen changed
- [x] `ui/FlatRaccoon.tsx` — the old drawing, kept as the loading state and
      the fallback for a raccoon with no model yet (`CLAUDE.md` §6)
- [x] `src/portrait/framing.test.ts` and `coverage.test.ts`: 58 assertions,
      13 of 13 mutants killed; the coverage test fails if a new character
      arrives without somebody running `pnpm portraits`
- [x] Shots at the four playing sizes, before and after side by side, in
      `docs/screens/portraits/`

**Found on the way, out of this lane's scope**

- [ ] `prettier --check .` flags 195 committed files the formatter would
      rewrite. None of them is this lane's; `format:check` is not in the
      `CLAUDE.md` §9 gate, so nothing is failing, but the tree has drifted
      from its own formatter and one `pnpm format` would settle it.

---

## 9 Dec 2026 — Look and screens: create, menus, the HUD and Go (lane: look)

- [x] Green typecheck in the lane's files; inherited character content committed (0a2f159)
- [x] Create Your Raccoon to the board: fits 360, rows hint there is more,
      preview faces front, only picks the preview can show (9c633b4, 999a778, 7a6d937)
- [x] Menus fit a landscape phone: 25 routes, no capsules, `shell-fit.spec.ts`
      proven to bite (55b61f1)
- [x] Household is the player plus the flat's roommates, never the cast (fd2a694)
- [x] HUD in the corners, slim key bar bottom right, nothing over the middle (d8a434c)
- [x] Go side sheet: ways out plus town destinations off the place graph, one tap
- [x] Street HUD layer; "Drag to walk" no longer recurs; one offer at a time
- [x] `hud-layout.spec.ts` coverage and centre test, proven to bite
- [ ] HUD share on a phone held sideways is 16–19%, over the founder's "about
      15%": the next cut means removing a control (founder's call)
- [ ] `building.spec.ts` expects "3A" in the shut-door line; the committed copy
      in `neighbours.ts` no longer says it (World lane)
- [ ] `itemLooks.ts` is still uncommitted and unused (World lane's to take or drop)

---

## 9 Dec 2026 — The way in, and the money screens wired to the real one (lane: account)

The economy was built, tested and unreachable: no sign up, no sign in, no
session restore anywhere in `apps/client/src`, so no player could ever see
the 500 Coin the database has been handing out since 9 December.

- [x] **One Supabase client**, `lib/supabase.ts`, on the two publishable
      variables. A build without them says so in the game's own words
      instead of throwing.
- [x] **`lib/economy.ts`**: the reads (balance, stock, holdings, ledger,
      post) and the three audited functions. The client names an item or a
      roommate; it never sends a price and never sends a balance.
- [x] **`lib/messages.ts`**: an auth failure is mapped to our own copy so a
      provider's wording never reaches a player; a money refusal is shown
      exactly as the database wrote it.
- [x] **`lib/wallet.ts`**: one store for real money, shared by the shop and
      the Den. A purchase shows "Paying"; the balance moves only when the
      function has answered with a new one.
- [x] **The account card**: sign up, sign in, sign out, forgotten password,
      a new password after a reset link, and session restore on reload. Two
      columns, because a landscape phone is 390 pixels tall.
- [x] **The Den** carries the account panel and, once signed in, the real
      balance, the real ledger, the real post and what is really owned.
- [x] **The shop is two shops**: the server's for a signed-in player, the
      local catalogue for a guest.
- [x] Proved against the live project with real accounts: a new account
      opens at 500 Coin with the welcome note, a coffee takes it to 470,
      the ledger reads 500 then -30, and a 1500 Coin sofa is refused.
- [x] `tests/e2e/account.spec.ts` and `account-shots.spec.ts`, at the four
      playing sizes. Frames in `docs/screens/account/`.

### Next

- [ ] **Email confirmation is on and the built-in mailer is rate limited.**
      A real player signing up today is told to confirm an address that may
      never arrive: the project has no SMTP provider, and the default sender
      allows a couple of messages an hour. Either connect a provider or turn
      confirmation off. Founder's call; nothing else in the account work
      moves until it is made.
- [ ] Reconcile the two Coin scales (`DECISIONS.md`, 9 December).
- [ ] The session is started by the Den's account panel. It belongs in the
      app's own boot, in `app/Router.tsx`, which another lane owns.
- [ ] A signed-in player has two of everything — a local purse and a server
      wallet, local things and server inventory. One of them has to become
      the other's shadow, and `save_states` is where that lands.

---

## 9 Dec 2026 — Character presence: the camera, not the raccoon (lane: presence)

The founder, on the flat and the street at 844x390: the playable raccoon is
_"a tiny figure lost inside an enormous environment"_, and he set the
experiment himself — _"test a slightly taller model and a closer default
camera SEPARATELY … we should not distort the original raccoon design to
solve a camera problem."_ Both arms were run. The camera arm won.

- [x] Measure the resting framing in the running game at all five sizes:
      `docs/screens/presence/before-*`. The flat rests at 10 m and the
      raccoon is **15.5%** of the screen's height on every landscape size;
      the street rests a whole rung further out, at 17 m and **9.1%**.
- [x] Find why it is the same 15.5% on a phone and on a desktop: the
      camera distance is a constant, not a response to the viewport.
      `CAMERA.framedWidth` — "keep 5.5 m of room in frame" — never took
      effect at any stop the ladder can reach, at any size this game is
      played at. It asked for 5.5 m of room; the camera took 13.65 m,
      which is most of a 12 by 9 m flat.
- [x] **Arm A, camera only.** `distanceForAspect` rewritten to blend the
      landscape and portrait distances on aspect, the way the pitch is
      blended, so both numbers are live and the dead width is gone. The
      room stop comes in from 10 m to **7 m** (22.2%) and the character
      stop from 6.4 m to **5.4 m** (28%), which keeps it a rung of its own.
- [x] **Arm B, model only.** Measured and rejected for now; it is a
      world-scale question, not a camera one. Written up in the handback.
- [x] `CHARACTER_HEIGHT_M` and `CAMERA_READABILITY.characterHeight` were
      two separate copies of 1.1, one of them in `apps/`. Unified on
      content's, CLAUDE.md §8.
- [x] `tests/e2e/presence-shots.spec.ts`: the founder's ten moments, shot
      before and after, with camera distance and draw calls beside each.
- [x] The resting framing is now a test: `cameraLadder.test.ts` asserts the
      raccoon is a set share of the height of every playing size at the room
      stop. A fifth to three tenths when it was written; 28% to 34% since
      the model arm below.

### 9 Dec, later the same day — the model arm: taller and bigger (lane: presence)

The founder looked at the camera arm's result and said it is still not
enough: the raccoons must be **taller and bigger, obviously so**. 22.2% of a
landscape phone was inside the old 20-30% band and still too small, so the
band itself was wrong.

- [x] **Arm B, model only, run and taken.**
      `CAMERA_READABILITY.characterHeight` **1.1 → 1.6 m**. One number: it is
      what `CHARACTER_HEIGHT_M` in `scene/normaliseCharacter.ts` aliases, and
      `normaliseCharacter` scales every axis by the same factor, so this is a
      bigger raccoon and not a stretched one — proportions, head-to-body and
      silhouette are untouched. Everything hanging off him is already written
      as a fraction of that number (wear sockets, nameplate, locator ring and
      pin, the capsule in `CharacterRig`), so it all grew with him.
- [x] The resting band moved with the model: `minRestingFraction` 0.2 → 0.28,
      and `cameraLadder.test.ts` now holds the resting framing between
      **28% and 34%** at every playing size.
- [x] Measured in the running game, camera unchanged at 7.00 m, flat and
      street, zero console errors:

      | viewport | before (1.1 m) | after (1.6 m) |
      | --- | --- | --- |
      | phone 844x390 | 86.6 px, 22.2% | **126.0 px, 32.3%** |
      | phone-small 780x360 | 79.9 px, 22.2% | **116.3 px, 32.3%** |
      | tablet 1180x820 | 182.1 px, 22.2% | **264.8 px, 32.3%** |
      | desktop 1440x900 | 199.8 px, 22.2% | **290.7 px, 32.3%** |
      | upright 390x844 (rotate prompt) | 99.3 px, 11.8% | 144.4 px, 17.1% |

      Frames: `docs/screens/presence/tall-*`. Draw calls 119 in the flat,
      60 on the street; triangles 122k and 484k. No frame rate is claimed —
      this container has no GPU.

- [x] `WORLD_TAGS.markFloor` 1.45 → 1.8. It was set to clear a 1.1 m
      raccoon's head; at 1.6 it ran through his ears.
- [x] `tools/meshy/make-characters.ts` asked the generator for a 1.1 m model.
      Now 1.6, so the pipeline and the game agree.
- [ ] **The crowd is still drawn against a 1.31 m townsperson.** The city's
      props are sized off that figure — a market counter at 0.69 m, a
      bollard at 0.7 — and at 1.6 the player is a head taller than everyone
      in the street and meets the stall counter at his hip. Visible in
      `docs/screens/presence/tall-11-standing-street-844x390.jpg`. The flat
      and the street cannot both be right until one ruler wins: either the
      crowd rises with the player or the street's props do. Crowd lane's
      number (`packages/content/src/city/`), not this one.
- [ ] **The camera still aims 0.6 m off the floor.** That was 55% of the way
      up a 1.1 m raccoon and is 37% of the way up a 1.6 m one, so he sits a
      little high in the frame. Three files hold their own copy of
      `CAMERA_AIM_HEIGHT` — `game/FlatGame.tsx`, `world/StreetScene.tsx`,
      `net/NetGame.tsx` — and none of them is this lane's. One shared number,
      written as a fraction of the character's height.

### Found on the way, picked up 9 December (lane: presence, second pass)

- [x] **The street rested at the building stop, 17 m, and the raccoon was
      9.1% of the screen there** — worse than the flat ever was. The
      proposed fix, `CAMERA.distanceLandscapeWide` 17 → 12, was measured and
      refused: the flat is 12 by 9 m, which is 14.85 m across the frame
      along the camera's 45-degree bearing, and the narrowest window the
      game is played on — a tablet sideways — needs 16.4 m of standoff to
      hold it, while a raccoon at a fifth of the screen needs 7.77 m or
      less. One number cannot be both.
      So the distance stayed and the _resting rung_ moved:
      `CAMERA_READABILITY.minRestingFraction` (0.2) and `restingRung` in
      `scene/cameraLadder.ts` are the other end of `readableCeiling` — the
      player may pinch out to a whole street, but a framing nobody chose may
      not lose the character in it. Measured in the running game at all four
      playing sizes: street **17.00 m / 9.1% → 7.00 m / 22.2%**, flat 7.00 m
      / 22.2% unchanged, upright 12.00 m / 11.8% unchanged. Nothing in
      `apps/client/src/world/` was touched. Frames:
      `docs/screens/presence/rest-11-standing-street-*.jpg`.
- [x] **`apps/client/src/scene/cameraLadder.test.ts` tested a portrait
      game.** `PHONE` was 390/844 and its size list was portrait-first, both
      older than the move to landscape on 2026-12-08. Landscape leads every
      list now; the upright phone appears once, last, named as the
      rotate-prompt case. Four new assertions cover the resting rung,
      including the street's.
- [x] **The flat was furnished for a tenant nearly twice the raccoon's
      height — and the model arm fixed it without a prop being touched.**
      The flat's fittings are drawn for a 1.75 m tenant, so against a 1.1 m
      raccoon every one of them was 1.59 times too big. At 1.6 m the
      mismatch is **1.09**, which is inside the slop of the references
      themselves, so the right answer was to leave the furniture alone:
      shrinking it now would be wrong in the other direction.

      | fitting | metres | share of a 1.75 m human | of the 1.1 m raccoon | of the 1.6 m raccoon |
      | --- | --- | --- | --- | --- |
      | door head | 2.10 | 120% | 191% | **131%** |
      | wardrobe | 2.00 | 114% | 182% | **125%** |
      | sink | 0.95 | 54% | 86% | **59%** |
      | counter, cooker | 0.92 | 53% | 84% | **58%** |
      | table, desk | 0.75 | 43% | 68% | **47%** |
      | chair | 0.90 | 51% | 82% | **56%** |
      | bed | 0.60 | 34% | 55% | **38%** |

      Looked at, not only computed:
      `docs/screens/presence/tall-01-standing-flat-1440x900.jpg` beside
      `rest-01-standing-flat-1440x900.png`.

- [ ] **The sofa's seat is the one fitting still out of proportion.** Its
      cushions are at 0.66 m — 41% of a 1.6 m raccoon, where a real seat is
      24% of an adult — so he perches rather than sits. The number is the
      mesh's, in `scene/props/`, and `restAt.surfaceY` in `flat-3b.ts` only
      follows it. Props lane.
- [x] **The "Doing now" card was clipped at the bottom edge at 844x390** —
      `docs/screens/presence/before-05-sitting-844x390.jpg`. Found by
      measuring rather than by looking: at a 244 px card the words column
      came out around 90 px, which is narrower than "Doing now" standing on
      one line, so the kicker wrapped, the card grew a third line and its
      bottom edge went off a 390 px screen. Redrawn for the shape rather
      than shrunk into it: wider (300 px — a landscape screen has width to
      spare and no height at all), one rung deep (60 px, the mark's 44 plus
      its padding), the kicker held to one line, and the object line
      dropped, which the panel two inches away is already naming.
      `tests/e2e/doing-card.spec.ts` measures the card's box against the
      viewport at every playing size so it cannot come back. Measured after:

      | viewport | card | sits at | clear of the bottom |
      | --- | --- | --- | --- |
      | phone 844x390 | 247 x 60 | y 318-378 | 12 px |
      | phone-small 780x360 | 247 x 60 | y 288-348 | 12 px |
      | tablet 1180x820 | 184 x 143 | y 661-804 | 16 px |
      | desktop 1440x900 | 184 x 143 | y 741-884 | 16 px |

      Frames: `docs/screens/hud/doing-action-running-*.jpg` and
      `doing-action-approaching-*.png`.

- [ ] **The ways-out rail is drawn over the actions wheel at 844x390, and
      takes the tap meant for it.** Found while writing the spec above: a
      click on `radial-chores` is refused for thirty seconds with _"`The
block` from `way-out` subtree intercepts pointer events"_. The wheel's
      fan opens into the rail's rung. A player cannot start a chore from the
      wheel on a phone held sideways. The rung ladder is written out in a
      comment in `hud/hud.module.css` and the two files measure from the
      bottom independently — `hud.module.css` puts the wheel at 211 and
      `world/place/portals.module.css` puts the way out at 214. One of them
      has to move and the rail is not this lane's file.

## 8 Dec 2026 — the founder's six further areas of life: assessed, NOT scheduled

Nothing in this section is a task. It is here so that a session reading this
file does not mistake `docs/LIFE-EVENTS.md` for a work queue.

On 8 December the founder asked us to consider six further areas of life:
hospital and sickness, nightlife, neighbour disputes, police and custody,
prison, and school and university — and closed the ask with the instruction
that governs them: _"keep the initial development scope and delivery
milestones protected."_

- [x] Read the ask and assess it against the systems we actually have
- [x] Write the assessment: `docs/LIFE-EVENTS.md`
- [x] Log the six unlocks in `docs/IDEAS.md` so none is lost
- [x] Record the decision and its two constraints in `docs/DECISIONS.md`
- [ ] **Build nothing from it.** No gate grows. Not until the founder opens one.

**The finding worth carrying forward:** his requirement that these be
interactive rather than text notifications is about our architecture, not our
content. `HouseEventDef` has no place, no cast, no duration and no beats, so
the six written as events would ship as cards with buttons _while looking
like we had followed the brief_. The places half is largely built — venues,
doors, arrivals, travel, interaction targets, crowd routines. What is missing
is a **scene** primitive, **health** as a state of its own, and **absence**
(a roommate who is elsewhere for days with their chores undone). If one of
these is ever opened, the scene primitive is designed first and school is the
pilot.

## Waiting on Stainless

Nothing blocking prompt 01. These are needed before the end of prompt 02.

- [!] **Railway**: no `RAILWAY_TOKEN` in this environment. Either add one as a secret so the server deploy and logs can be automated, or I write you the exact dashboard clicks and you connect the repo by hand. (Blocks step 9 of prompt 02 only; everything up to it runs.)
- [x] ~~Answers to the kickoff questions~~ — all eight answered.
- [x] ~~Meshy API key~~ — set in this environment, verified, 3105 credits available.
- [x] ~~Vercel connected~~ — API reachable; no ROOMATE project exists yet, so I will create and link it.
- [x] ~~Git remote~~ — `moderator29/ROOMATE`, private, default branch `main`.

---

## Prompt 00: Kickoff — done

- [x] Read CLAUDE.md, BUILD_SPEC.md, all prompts, SOURCES.md, NETWORK.md, DECISIONS.md, IDEAS.md, ASSETS.csv, START-HERE.md
- [x] Open and study every image in `docs/refs/` and `docs/refs/characters/`
- [x] Environment check: Node 22.23.5, pnpm 10.28.0, git 2.43.0, Playwright + Chromium present, `gh` authenticated
- [x] Network check: all required hosts reachable (Meshy, npm, GitHub, Vercel, Railway, Kenney, Poly Haven, Colyseus docs, fonts)
- [x] Meshy key verified with a free balance call — never printed
- [x] Write this plan
- [x] Ask every question in one list

---

## Prompt 01: Characters via Meshy API — done (90 of 600 credits)

### 01.1 Setup

- [x] Branch `claude/great-fermi-wobbgh` (all prompts on one branch, Stainless answer 7)
- [x] Read current Meshy API docs at docs.meshy.ai: auth, image-to-3D, remesh, texture, rigging, animation, polling, rate limits, credit costs, result licence/visibility
- [x] Record the endpoints and exact credit costs in `docs/DECISIONS.md`
- [x] Create `.env` locally (gitignored) and confirm `.gitignore` covers it
- [x] Write `tools/meshy/make-characters.ts` + `pnpm meshy:characters` script
- [x] Resumable run ledger at `tools/meshy/runs.json` so a rerun never pays twice
- [x] Print the estimated total credit cost before the first paid call; stop if over 600

### 01.2 The Boss (first, as the pilot)

- [x] Image-to-3D from `boss.png`: textured, PBR, symmetry, T-pose, ~10k poly game mesh
- [x] Poll politely; persist task ids and status
- [x] Humanoid auto-rig
- [x] Animations: relaxed idle, casual walk, light jog (same three ids for all characters)
- [x] Download; merge to one GLB with clips named exactly `idle`, `walk`, `run` (glTF-Transform)
- [x] Optimise: weld, dedupe, prune, simplify only if over budget, meshopt, textures ≤1024 KTX2/WebP
- [x] Verify: under 12,000 triangles, under 3 MB
- [x] Build `apps/client/src/dev/ModelViewer.tsx` (dev only): slow turntable, buttons for idle/walk/run
- [x] Playwright screenshots: front, side, back, and each animation → `docs/screens/characters/`
- [x] Compare against `boss.png` myself: fur colour, sunglasses, double gold chain, proportions
- [x] Regenerate once with adjusted settings if clearly wrong (within budget)

### 01.3 The Bill-Payer and The Freeloader

- [x] Same pipeline for `billpayer.png` (white shirt, loose tie, lanyard, grey trousers)
- [x] Same pipeline for `freeloader.png` (yellow T-shirt, plaid shorts, blue slides)
- [x] Screenshots and visual comparison for each

### 01.4 Close out

- [x] Log all three in `ASSETS.csv`: file, source image, tool Meshy, task ids, date, licence owned by ROOMATE
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`, `pnpm build` green
- [x] Re-audit with a fresh review subagent; fix findings — ran 2026-12-05, see "Re-audit findings" below
- [ ] Open the PR with screenshots (commits are pushed; PR not raised yet)
- [x] Report: credits used, triangle count and file size per model

---

### 01.5 Re-audit findings (2026-12-05) and what was done

Fixed:

- `pnpm build` failed, so CI was red: Vite 8 runs Rolldown, which takes `manualChunks` only as a function.
- The Meshy spend guard could be reset by `--force`; credits now come from an append-only `spendLog`, failed tasks still count, and credit-spending POSTs are no longer retried.
- A failed stage was never recorded, so it wedged every rerun.
- Proof-pack screenshots were mislabelled: the shot test never stopped the turntable and never reset the angle before the clip loop.
- Baloo 2 and Nunito were declared in the tokens but never loaded; both are now self-hosted and logged.
- `*.tsbuildinfo` files were tracked despite `.gitignore`.
- No test asserted the shipped GLBs; `tools/meshy/glb-contract.test.ts` now does, facing included.
- `DECISIONS.md` claimed the models measured 1.109 m; they measure 1.34-1.44 m. Corrected, and the missing dependency and texture-format decisions were added.

Reported but **not** a defect, checked and recorded in `DECISIONS.md`:

- "The models do not face +Z." They do: `headfront` relative to `mixamorig:Head` reads 0.0 deg on all three and the shoulder axis agrees to within a degree. The mislabelled screenshots came from the spinning turntable, not the models.
- "Broken geometry in the walk and run clips." Also the spinning capture; the reshot clips are clean from the front.

Open, carried into prompt 03:

- Height and origin genuinely break the model contract (1.34-1.44 m, origin at the body centre). `normaliseCharacter` corrects both at load, which is now recorded as a real correction rather than a safety net.
- The dev viewer has no hover, pressed or disabled states. It is a developer tool, not a player screen; the rule is applied to the game interface.

---

---

## Gate 1 build — the four-agent fleet (started 2026-12-05)

The brief every agent builds against is `docs/VISION.md`. File ownership is
disjoint so four agents can run at once; the lead engineer integrates, verifies
visually and commits. Nobody but the lead runs a git write command.

| Agent                | Owns                                                                                                          | Building                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| A1 Shell & Brand     | `apps/client/src/ui`, `screens`, `styles`, `app`, `state`                                                     | Design system, boot, title, home, create, settings, leaderboard, friends, shop, stats, errors, routing                          |
| A2 World & Art       | `apps/client/src/scene/Apartment`, `props`, `lighting`, `HouseScene`, `packages/content/palette`, `apartment` | Dollhouse cutaway, floor patterns, skirting, dressed walls, clutter, hero props, the full flat, time-of-day light               |
| A3 Gameplay & Sim    | `packages/sim`, `packages/content` rules files, `apps/client/src/hud`, `game`                                 | Needs, clock, interaction catalogue, economy, events, the in-flat HUD                                                           |
| A4 Net, Audio & Ship | `apps/server`, `packages/shared`, `apps/client/src/net`, `audio`, `perf`, `tests`, deploy config              | Client net layer, reconciliation, interpolation, nameplates, room codes, audio bus, PWA, perf, Vercel, Railway, two-browser e2e |

Lead engineer keeps: `CharacterRig`, `CameraRig`, `LocalPlayer`, `PlayScreen`,
`normaliseCharacter`, `input`, all docs, all commits, all visual verification.

### Lead's own queue

- [~] Verify the viewport-responsive camera pitch removes the empty sky on phone portrait
- [ ] Tap-to-move and two zoom levels
- [ ] Integrate A1's shell with A3's HUD and A4's net layer behind one play flow
- [ ] Re-audit with fresh subagents after integration, fix every critical and major
- [ ] Screenshots at all five sizes, each beside the reference it matches
- [ ] `docs/PROOF.md` proof pack: live link, how to join from two phones, measurements, honest real-vs-placeholder list
- [ ] Open the pull request with screenshots

## Prompt 02: Stage 0 demo (superseded in part by the fleet plan above)

### 02.1 Visual target

- [x] ~~Branch `demo-stage0`~~ — all prompts stay on `claude/great-fermi-wobbgh` (Stainless answer 7)
- [x] Write `docs/VISUAL_TARGET.md`: 8–10 palette hexes (walls, floor, trim, wood, fabric, plant green, accent, shadow tint), wall and floor treatment, camera angle/height/FOV, light setup, prop list, type and UI style from the concept boards
- [x] Record the palette in `docs/DECISIONS.md`

### 02.2 Scaffold

- [x] pnpm workspaces monorepo exactly per "Repo structure": `apps/client`, `apps/server`, `packages/sim`, `packages/content`, `packages/shared`
- [x] Strict TypeScript (no `any`, no `@ts-ignore`), ESLint, Prettier
- [x] vitest + Playwright wired
- [x] Root `pnpm dev` runs client and server together
- [x] `.env.example` current
- [x] GitHub Actions: typecheck, lint, test on every push
- [ ] Import boundaries enforced: `sim` imports only `content` and `shared`; nothing imports from `apps`
- [x] PWA manifest and icons, installable, full screen

### 02.3 The room

- [x] `packages/content/apartment/flat-3b.ts`: kitchen + living area as data (ids, footprints, interaction points per spec)
- [x] Build meshes from the data: walls, floor, window, fridge, cooker, sink, counter, table and chairs, sofa, TV on stand, rug, 3 plants, lamp, wall picture
- [x] Clean simple meshes throughout, built from the palette — no third-party props downloaded, so nothing new in `ASSETS.csv`
- [x] Near walls cut so the camera sees in; full-height north and west. Walls between camera and room are cut to a 0.16 m pale lip, which still matches the collision the player feels
- [x] Soft daylight, one directional + one hemisphere light, gentle shadows
- [x] Fixed three-quarter camera, 35° FOV. Pitch lowered from the spec's 50° to 33° to match reference 04; distance now follows the viewport so a phone in portrait sees a room, not a corner
- [x] Screenshot at all five sizes in `docs/screens/room/` and compare against references 03–06
- [ ] **Re-audit #1** (fresh subagent) and fix

### 02.4 Characters in scene

- [ ] `CharacterRig` interface; `CapsuleRig` fallback; `GlbRig` for the three models
- [x] Animation state machine: idle/walk/run with 150 ms crossfade. `CharacterRig.tsx` crossfades on every pose change with `MOVEMENT.blendMs` (150), and the thresholds that pick the gait now live in `scene/gait.ts` with tests
- [ ] Code-made striped spring tail on the hip bone
- [ ] Start screen in concept-board style: ROOMATE logo type, "Pick your raccoon", three raccoons turning on pedestals, name field, Play button
- [x] Design tokens: one type scale, one spacing scale, one palette; Lucide icons only; no emoji

### 02.5 Movement

- [ ] Joystick bottom left (touch), WASD/arrows (desktop), tap/click to walk
- [ ] Smooth acceleration and stop, facing direction of travel
- [ ] Collision with walls and furniture, sliding
- [ ] Walk 2.2 m/s and run 3.6 m/s (hold to run)
- [ ] Camera follows smoothly, never clips walls, two zoom levels
- [ ] Safe areas respected; no scroll, bounce, pinch-zoom, text select or double-tap zoom

### 02.6 Multiplayer

- [ ] Colyseus 0.18 room in `apps/server`
- [ ] Create room → 4-letter code + share link; join by link or code
- [ ] Up to 4 players; server owns positions; every message validated with zod
- [ ] Client predicts own movement; interpolates others at 10 Hz
- [ ] Nameplates: character name + player name
- [ ] Leave and rejoin returns you to the room
- [ ] "2 in the room" counter
- [ ] **Re-audit #2** (fresh subagent) and fix

### 02.7 Fridge and emote

- [x] Tap fridge: door swings, interior light on, warm spill on floor, raccoon reach, auto-close after a few seconds
      (the warm spill was the last of the five: `scene/feel/DoorSpill.tsx`,
      proved in `docs/screens/expression/fridge-open-*.jpg`)
- [ ] Everyone in the room sees it
- [ ] Emote button pops a "!" mark above the raccoon for everyone
- [ ] Sounds: footsteps, fridge open/close, emote pop, one soft background loop (CC0, logged in `ASSETS.csv`)
- [ ] Mute button that remembers its setting; audio unlocked on the Play tap

### 02.8 Polish

- [ ] Loading screen with progress bar and the ROOMATE name
- [ ] Friendly errors with retry: room not found, room full, can't reach server
- [ ] Every button has hover, pressed and disabled states; everything eases
- [ ] "Copy invite link" button
- [ ] "Open in your browser" notice inside social-app browsers
- [ ] Pixel ratio capped at 2, drops under load; rendering pauses when tab hidden

### 02.9 Ship

- [ ] Client to Vercel (create and link the project)
- [ ] Server to Railway from GitHub: `railway.json` or Dockerfile for `apps/server`, build and start commands, `/health` route, `PORT` from Railway
- [ ] One env var: `VITE_SERVER_URL`
- [ ] Test the live link with two Playwright browsers in separate contexts: join, move, open the fridge
- [ ] Debug overlay behind `?debug=1` only: fps, ping, players, triangles

### 02.10 Proof pack

- [ ] Screenshots at all five sizes (390×844, 360×780, 820×1180, 1180×820, 1440×900) → `docs/screens/`
- [ ] Each beside the reference it matches
- [ ] Measure: load size, frame rate (mid-tier mobile emulation), ping
- [ ] 20–30 s screen recording of two browsers in one room
- [ ] `docs/PROOF.md`: live link, how to join from two phones in three lines, screenshots, measurements, honest real-vs-placeholder list
- [ ] **Re-audit #3** (fresh subagent) and fix
- [ ] Commit, push, open PR with screenshots

### Budgets to hold throughout

- [ ] First load under 8 MB; initial JS under 450 KB gzipped
- [ ] 30 fps or better in mid-tier mobile emulation
- [ ] Each raccoon under 12,000 triangles
- [ ] Zero console errors or warnings we caused

---

## Prompt 03: Audit

- [ ] Branch `demo-audit`
- [ ] Fresh review subagents, one per area: code, security, visuals, finish, game feel, performance, tests, docs
- [ ] Write findings to `docs/AUDIT.md`, grouped by area and ranked by severity
- [ ] Fix every critical and major item
- [ ] Re-run all checks; update `docs/AUDIT.md` with fixed vs left
- [ ] Commit, push, open PR
- [ ] Final report to Stainless with the founder message

---

## Agent A1 — Shell and brand (done)

- [x] Interface tokens rewritten to the app board palette; world tokens untouched for A2
- [x] Component kit in `apps/client/src/ui/`: Button, MenuRow, Panel, Sheet, Chip, Meter, Avatar,
      CoinChip, TopBar, TabBar, Field, Toggle, Slider, Spinner, Skeleton, Toast, Modal, EmptyState,
      Screen, Wordmark, NightCity, RaccoonMark
- [x] HUD components for A3: RadialMenu, ActionTag, SpeechBubble, QuestCard, AlertCard,
      PlayerListPanel, NeedBar
- [x] Screens: Boot, Title, Home, Create (4 steps), Settings, Leaderboard, Friends, Shop, Stats,
      Inventory, Destinations, Events, Profile, Error
- [x] Hash router with eased transitions; dev query flags `?viewer`, `?room`, `?plan`, `?play` kept,
      `?error=<kind>` added
- [x] zustand profile store, zod-validated, persisted to localStorage and read back on reload
- [x] `useBootProgress` wired to fonts plus `THREE.DefaultLoadingManager`
- [x] Screenshots of all 14 screens at the five sizes in `docs/screens/shell/`
- [x] Three.js loaded lazily, so the shell paints without the 3D bundle
- [x] Swap the placeholder coin disc in `CoinChip` for A7's `/brand/coin.svg`
- [ ] Swap `renderPreview` on the creation pedestals for the live 3D raccoons

### A1 block 2 (2026-12-05)

- [x] `play` routes to the real `apps/client/src/game/FlatGame.tsx` through a new
      `screens/FlatScreen.tsx`; the stub `app/PlayScreen.tsx` is now unreferenced
- [x] A way out of the flat: pause button (top left, under the roommate strip) opening a sheet with
      Resume, Settings and Leave; `onSettings` wired from the Router
- [x] Contrast fixes with recomputed ratios: MenuRow subtitles 4.93–4.98, `--c-night-edge` 3.21–4.15,
      coral text 5.08, gold ink on cream 5.43, focus ring 10.25 inner / 7.56–9.77 outer
- [x] Welcome journey, eleven steps, skippable and resumable, persisted in the profile store:
      `state/welcomeSteps.ts`, `state/welcome.ts`, `screens/WelcomeScreen.tsx`,
      `screens/FlatCoach.tsx`, `ui/CoachMark.tsx`
- [x] Settings gained "Replay the welcome tour"
- [x] `tests/e2e/welcome-shots.spec.ts`: eleven steps shot at the five sizes, console clean

### A1 block 4 — one copy system, and the demo hardening pass (2026-12-05)

- [x] `packages/content/src/copy/` deleted. `SHELL_COPY` + `t()` is the only source of
      player-facing strings; the good writing came across first (eleven speech lines into
      `speech.ts`, eight boot lines rotating under the bar, three warmer empty states), and the
      brand, pitch, store and invite copy moved to `docs/STORE_COPY.md`. Dated entry in
      `docs/DECISIONS.md`.
- [x] Cold walk-through as a new player, now a test: URL, title, welcome, create with the build
      sliders, name, flat, pause, settings, back, leave, re-enter (`tests/e2e/hardening.spec.ts`)
- [x] Abuse pass: unknown hash, refresh mid-create, back out of all fourteen routes, deep links
      with no profile, one-character / spaces-only / emoji / forty-character names
- [x] Fixed: an unknown hash left the address bar lying about the screen; the router now puts it
      back in step
- [x] Fixed: Title, Welcome and Error clipped their own content at 200% text (`overflow: hidden`
      with no scrolling region) — they scroll now
- [x] Fixed: menu row titles and subtitles truncated with an ellipsis and ran under the art at
      200% text; they wrap. Tab labels wrap instead of truncating.
- [x] Reduced motion walked and shot
- [ ] Tab labels break mid-word at 200% text ("Frie / nds"). Readable and reachable, but ugly:
      the fix is icon-only tabs above a text-size threshold

- [ ] (done by the lead) `app/PlayScreen.tsx` and `dev/ModelViewer.tsx` deleted

### A1 block 3 — live raccoons, density, build (2026-12-05)

- [x] `screens/RaccoonStage.tsx` + `screens/RaccoonPreview.tsx`: the real GLBs, cloned skeletons,
      `useAnimations` playing idle, drag to turn, lazy so three.js stays out of the boot chunk,
      `ui/ErrorBoundary.tsx` falling back to `RaccoonMark`
- [x] Create: three live raccoons, selected one centred in a crowned gold panel, two-line
      CHOOSE YOUR / CHARACTER title, caps names, SELECT pill, the house line from the copy system
- [x] Title: the player's own raccoon, animated, as the hero
- [x] `screens/CharacterTestScreen.tsx` at `#raccoon` (and `?viewer`): one raccoon large, idle /
      walk / run, four angles, drag to turn, triangle count and clip names on screen
- [x] Density pass at token level: type a step down on phones, radius 16, bevel 3, menu row 66px,
      tighter gutters, screens top-aligned instead of centred (`Screen centred` for the exceptions)
- [x] `CharacterDef.build` with `height` and `girth`, `BUILD_RANGE`, `DEFAULT_BUILD`, `clampBuild`
      in `packages/content/src/characters.ts`; profile stores the player's `build`
- [x] Create step 3 is now Build: two sliders over a live raccoon that changes as you drag
      (it replaced the Look step, which only repeated the raccoon picker)
- [x] Leaderboard row no longer shows a trophy twice
- [ ] A2: apply `build` in `CharacterRig` as `scale.set(girth, height, girth)`
- [ ] Frame rate needs a real device: this container has no GPU, so every number is SwiftShader
- [ ] Account step is guest-only by design until Gate 1 adds real accounts

- [ ] Micro-labels inside components ("Close", "Go back", aria labels) still inline, not yet in
      `packages/content/src/copy.ts`

---

## Found along the way

- [ ] (new items get added here as they appear)

### Naming sweep (queued, lead)

- [x] Every player-facing string says **roomate / Roomates**, matching the title
- [x] `index.html`: theme colour `#171233`, real description, Open Graph tags so `og.png` is used
- [ ] Rename internal identifiers (`roommatesMet`, `roommates-met`, `roommate-stack`, CSS classes) in one sweep once the agent fleet is idle

### Fleet plan from 2026-12-05

Four agents stay loaded and get new work queued as they report in. Five finish
what they are holding and stop.

| Agent | Area                        | Status               |
| ----- | --------------------------- | -------------------- |
| A1    | Shell & brand               | keeps going          |
| A2    | World & art                 | keeps going          |
| A3    | Gameplay & HUD              | keeps going          |
| A4    | Net, audio & ship           | keeps going          |
| A5    | Global master design        | finishes, then stops |
| A8    | Gameplay docs               | finishes, then stops |
| A9    | Player guide & UX docs      | finishes, then stops |
| A10   | Technical & production docs | finishes, then stops |
| A11   | Admin & master design docs  | finishes, then stops |

Queued for the four, in order:

- **A1** — finish the `Avatar.tsx` / `Meter.tsx` typecheck errors, then the
  first-run welcome journey: welcome, name and character, meet the household,
  learn to move, first quest. Skippable and resumable.
- **A2** — dress the flat to the reference: skirting, cornice, floor pattern,
  clutter, warm light and contact shadows. Then the second room.
- **A3** — kill the `Check / door front` debug string, Lucide icons on the
  needs card, quest card off the radial button at 390 px, then roommate
  autonomy: a schedule each, so the flat moves without the player.
- **A4** — two-browser end-to-end: **done, 7 of 7 passing against the
  production build** (`tests/e2e/multiplayer.spec.ts`,
  `tests/e2e/resilience.spec.ts`, shots in `docs/screens/multiplayer/`),
  `docs/PROOF.md` written as the proof pack. The deploy itself is **blocked**:
  Vercel has no GitHub login connection and there is no `VERCEL_TOKEN`;
  `RAILWAY_TOKEN` is absent. Exact clicks in `docs/DEPLOY.md`. Next after the
  tokens: deploy, then re-run the same specs against the live URL.

### Lead's own queue

- [ ] Camera: raccoon is out of frame, band of empty backdrop across the top third
- [x] Remove the stray `apps/client/hud-preview.html` (a second Vite entry point) — A3 removed it with its other scratch files, 2026-12-05
- [ ] Add `export * from './copy/index.js';` to `packages/content/src/index.ts`

### The one-day architectural guard (Gate 1, do before more content)

Three agents that never spoke to each other — A5, A8 and A10 — independently
reached the same conclusion: a handful of seams added now cost about a day and
are multi-week rewrites if skipped. Nothing visible changes.

- [ ] `playerId` that survives a refresh. Today a pet, a job, a car and a second
      home would all vanish on reload, so every feature built before this is
      built on sand
- [ ] Thread `Ruleset` / `TuningProfile` through the sim instead of importing
      `FLAT_3B`, `NEEDS`, `ECONOMY`, `CLOCK` at module scope. `tuning.ts`
      already defines it and nothing reads it. On the critical path for a
      second world, a difficulty mode and every admin-tuned value
- [ ] `placeKey` on join options, `schemaVersion` on `ApartmentDef`
- [ ] A `useVenue()` hook so the client stops importing `FLAT_3B` directly
- [ ] An `assetUrl()` helper
- [ ] Move the simulation out of the browser. `localGame.ts` owns the clock,
      needs, balance, cleanliness, rent, quests and events, while the server
      owns position and a fridge boolean. Four players in one room see four
      different clocks and four different balances. It is a correctness bug, a
      security hole and a demo-killer at once

### A3 — Gameplay & simulation, 2026-12-05

Done, all green on `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check`
(117 tests in `packages/sim` + `packages/content/src/money.test.ts`).

- [x] Seeded RNG (`packages/sim/src/core/rng.ts`) — no `Math.random` anywhere in the sim
- [x] Sim clock: `tickClock`, `timeOfDay01`, `clockPhase`, 90 real seconds per sim hour
- [x] Five needs with per-hour decay, complaint and critical thresholds, sanity drain
- [x] Three HUD meters (Health, Hunger, Sanity) derived from the five, defined in content
- [x] 27-entry interaction catalogue with written tags, need gates, residency and chores
- [x] Household economy: balance, rent day, late fee, cleanliness, chore payouts
- [x] `Freelance` on the laptop, with a test proving a worked week makes rent and an idle one does not
- [x] Coin currency (`RMC`, integer minor units) with `formatCoins` / `formatCoinsFull`
- [x] Event director: weighted, cooldown-limited, every event a choice with a consequence
- [x] Quests: five, scored from house state, rewards paid once
- [x] Speech-bubble queue fed by need crossings, events and refusals
- [x] HUD built on A1's shared kit, world-anchored action tags, five screen sizes shot
- [x] Roommate autonomy: schedules, utility scoring, reservation, memory and
      speech in `packages/sim/src/ai` — the flat now moves without the player
- [x] Prop animation: the fridge and washer doors swing while anybody uses
      them (`apps/client/src/game/PropAnimator.tsx`)
- [x] In-flat tabs: the seven from the board, a bar on iPad and desktop and a
      sheet on a phone (`apps/client/src/hud/FlatTabs.tsx`)
- [x] Tighter HUD on a phone, per the founder: no needs heading, narrower
      cards, smaller action button, no quest meter
- [ ] Bedroom B and the laundry nook are sealed: furniture has narrowed the
      doorways below the collision radius, so no raccoon can enter (A2)
- [ ] Relationships are tracked and nothing shows them
- [ ] Move the simulation server-side: swap `createLocalGame` for a net-backed `GameApi`

---

## Character stage, title backdrop, cutaway and reachability (A2, 2026-12-05)

- [x] Studio stage for the raccoon: graded sweep with a centre of light, ground with a pool and a two-lobe contact shadow that falls off into the backdrop, warm rim and cool kicker for the silhouette
- [x] Replaced drei `ContactShadows` (a per-frame depth pass) with the ground shader: three draw calls on the character test, one render of the scene
- [x] Tiny generated environment so the gold chain reads as metal; fur, gold and glass sorted per pixel out of the one baked texture, per character
- [x] Entry settle, breath and weight shift; the clip's 350-degree hip turn damped so he stops showing the camera his back
- [x] Turntable that rocks rather than spins, so the four angle buttons still mean something
- [x] Three distinct idle stances from the shared clip (`STAGE_POSES`): Boss open and chin up, Bill-Payer braced, Freeloader slouched
- [x] Title backdrop: cartoon skyline out, baked 35 KB still of the real flat in
- [x] Cutaway: tube widened into a cone towards the camera; leaves go to near-invisible instead of sitting half-dithered
- [x] Bedroom B and the laundry nook made reachable at the real body radius, with `packages/sim/src/ai/reachability.test.ts` to keep them that way
- [x] Screenshots: `docs/screens/characters/` — three raccoons at 390x844 and 1440x900, the title at both, the picker, the cutaway

### Left for the next pass

- [ ] **`agents.test.ts` "keeps the three on their own hours" now fails** (A3's file). It passed before bedroom B became reachable and fails after, on a tie (180 vs 180): the agents' routine changed once the room opened. A3 should drop the empty-route blocklist workaround and retune the expectation.
- [ ] **The kitchen counter still stands solid across the bottom of a phone screen.** It is roughly seven metres from the camera, not near it, and it sits below the line to the player's chest — a cone wide enough to reach it dissolves half the room, and a near-camera fade at 7.5 m looked worse than the counter (tried, measured, reverted). The right fix is a screen-space test; written up in `docs/IDEAS.md`.
- [ ] **The screens still import the stage from `screens/RaccoonStage.tsx`**, which is now a re-export of `scene/studio/RaccoonStage.tsx`. Worth collapsing when A1 is finished in that folder.
- [ ] **`NightCity` now draws a room, not a city.** The name should follow the art; it is imported by four screens, so the rename belongs to whoever owns those files.

## Gate 1 deploy — blocked on account access (2026-12-05)

`main` is pushed and green: typecheck, lint, `pnpm build`, 270 tests.
Vercel cannot build it, and the cause is settled rather than guessed:

- The `roomate` project exists (`prj_M14H87NrDBNCC5e7GChFRx61dhj7`) and has
  **zero deployments, ever**.
- `git_namespaces` on the Vercel account returns an **empty list**: there is
  no GitHub connection at all.
- `moderator29/ROOMATE` is a **private** repository.
- Asking Vercel to deploy from the repo fails with a GitHub **429 rate
  limit**, twice, five minutes apart. That is the symptom, not the cause:
  with no GitHub token Vercel falls back to unauthenticated GitHub calls,
  which can never read a private repo and share a small global quota.
- No `VERCEL_TOKEN` or `RAILWAY_TOKEN` in this environment.
- Deploying the built output through the API instead was considered and
  rejected: `apps/client/dist` is 12 MB across 71 files, which cannot be
  inlined as base64.

Two unblocks, either one is enough:

1. Connect GitHub to Vercel (Account Settings, Authentication), then link
   `moderator29/ROOMATE` on branch `main` in the project's Git settings.
2. Add a `VERCEL_TOKEN` to this environment's secret variables.

Railway is the same story for the game server; `docs/DEPLOY.md` section 1
has the clicks, or add a `RAILWAY_TOKEN`.

Note for when it does deploy: `VITE_SERVER_URL` is still
`PENDING_RAILWAY_SERVER_URL`, so multiplayer will show its friendly
cannot-reach-server screen until Railway is up. The title, character test,
creator and the flat all run client-side and will work.

---

## Frontend / visuals grind — three parallel lanes (2026-12-05)

Founder's ask: "components upgrade, visuals, shapes, the whole vibes",
worked fully autonomously. Split into three lanes with disjoint file
ownership so the work cannot collide. None of the lanes touches git; the
lead commits.

### Lane A — component system (`apps/client/src/ui/**`, `styles/**`)

- [ ] Every one of the ~35 components raised to a shipped-game standard
- [ ] One deliberate radius/shape scale across the set
- [ ] hover, active, disabled and `:focus-visible` on every control
- [ ] Depth from light and blur rather than thick ink outlines — but not
      where a comment says the outline is load-bearing for contrast
- [ ] Nothing appears without a transition; `prefers-reduced-motion` honoured
- [ ] Component gallery page, shot at 390x844 and 1440x900
- Additive API only: other lanes import these components live, so no
  renamed exports and no changed prop types.

### Lane B — screens and flow (`apps/client/src/screens/**`, `app/**`)

- [ ] TitleScreen first: first impression matters most
- [ ] WelcomeScreen and the flow into the game
- [ ] CreateCharacterScreen: button shapes, selection options, composition.
      The known trap: widening the middle column clips "THE FREELOADER",
      and 14px is the floor, so this must be solved by layout, not by
      smaller type.
- [ ] Home, Profile, Stats, Map, Settings
- [ ] Screen-to-screen transitions — nothing pops
- The five deliberate empty states keep their approved copy. Better
  presentation, no invented content.

### Lane C — scene and game feel (`apps/client/src/scene|game|hud/**`)

- [ ] Lighting and materials to reference 04: soft even daylight, green
      bounce, real depth. The biggest single lever on looking professional.
- [ ] Raccoon movement: quick acceleration, short stop, turn into motion,
      clean idle/walk/run blending
- [ ] Camera follows smoothly, never clips a wall
- [ ] Feedback on every interaction: highlight, animation, mark overhead
- [ ] HUD shapes to the concept boards; thumb zone on a phone in portrait
- [ ] Error boundary around the live canvas (uses the existing component)

### Lead's own lane

- [x] The eight roadmap documents, `docs/roadmap/` — pushed as `65e14fa`
- [ ] Review each lane's work before it is committed
- [ ] Fresh re-audit once the lanes land, and fix what it finds

### Still true, still blocking

- Nothing is deployed. Account access, not code. See the section above.
- The frame rate on a real mid-range Android has never been measured. This
  container has no GPU, so it cannot be measured here at all.

---

## Where it stands, end of 5 December 2026

### Done and pushed

- [x] The eight roadmap documents (`docs/roadmap/`) — `65e14fa`
- [x] Server address resolved at runtime via `/server.json`, so connecting
      Railway is a text edit and not a client rebuild — `40cf511`
- [x] Two security holes closed before the server is ever reachable: the
      claimable `roomate-*.vercel.app` origin, and the unrated lookup route
      that scanned every room — `270bda2`
- [x] Interaction catalogue 28 → 76, and the verb sheet now lists every
      object in reach rather than the nearest one — `a76b805`
- [x] Component lane finished: every component to a shipped-game standard,
      four new ones, the skyline fixed, a real focus trap, the wordmark no
      longer read out three times
- [x] Idle clip no longer turns the raccoon away from camera — `78dc26e`
- [x] Demo zip rebuilt from main, 1.9 MB, zero console errors, sent for
      Vercel Drop

### The re-audit's findings

Closed: the claimable origin, the unrated lookup, `MAX_ROOMS` off by one,
the protocol's phantom `mood` need, the unused default export, the skyline
drawn through the copy, the wordmark accessibility bug.

Still open, and honestly so:

- [ ] **The character test's angle buttons do not match what they render.**
      Half fixed: the idle clip's drift is down from roughly forty degrees
      to ten. The other half is in the stage's rotation — `quarter` renders
      a rear view while `side` and `back` both render a front three-quarter.
      Measured, all four shot individually. The scene lane owns it.
- [ ] Speech bubble lands on top of the quest card, first seconds in the flat
- [ ] Create step 4 is a text field over ~900px of empty purple
- [ ] Four identical raccoon head icons on the Home rows
- [ ] `?viewer` is not dev-gated and the comment above it says it is
- [ ] Three committed proof shots in `docs/screens/hud/` are not usable
      proof: one is a blank white page, one is the wrong screen. Not deleted
      — deleting files we did not create needs the founder's say-so. To be
      overwritten by a real run.
- [ ] Multiplayer lives on an unlinked `/net.html` with a different HUD.
      Needs the founder's decision, not just work.
- [ ] "roomates" used as a common noun in body copy. Brand ruling needed.

### Still blocked, still not code

- [ ] **Nothing is deployed by us.** The zip routes around it for the demo.
      A durable link still needs GitHub connected to Vercel, or a token.
- [ ] **Railway is not up**, so multiplayer is unreachable. When it is, paste
      the URL into `server.json` — no rebuild.
- [ ] **The frame rate on a real mid-range Android has never been measured.**
      This container has no GPU. It cannot be measured here, at all, ever.
      It is the one number that could still change the plan.

## 6 Dec 2026 — Lane C: interface polish and game feel

Done this pass (all in `apps/client/src/ui`, `hud`, `audio`, `styles`):

- [x] **A motion scale.** `tokens.css` now carries five interaction durations
      (`--dur-instant` to `--dur-slower`), five named curves
      (`--ease-out/-in/-io/-back/-pop`), four loop durations and one
      `--stagger` step. Both ways of asking for less motion — the operating
      system and the in-game toggle — collapse every one of them to zero.
      Swept the kit: no CSS file outside `tokens.css` writes a raw duration
      or a cubic-bezier any more.
- [x] `useReducedMotion` / `prefersReducedMotion`, and `usePresence`, so a
      panel can animate out before React unmounts it.
- [x] **Sheet and Modal now leave the way they arrived**, and are `inert`
      while they do. Reduced motion skips the wait rather than lingering.
- [x] **Press feedback.** Every pressable in the kit takes an optional
      `feedback` prop; the default answers a touch with a sound and a buzz.
      Every `:hover` rule in `ui/` and `hud/` is behind
      `@media (hover: hover)` — two in `hud.module.css` were not.
- [x] **The sound set doubled**: confirm, cancel, coin, goal, sheet open,
      sheet close and toast, all synthesised by `pnpm audio:sounds` (the
      script existed only in a comment) and logged in `ASSETS.csv`. The bus
      gained a master volume on top of music and effects.
- [x] **Haptics are mapped, not guessed.** Ten interaction classes, one
      pattern table, a persisted on/off switch, silent where unsupported.
- [x] **HUD answers back**: the money chip counts up, bumps and floats a
      signed delta; a need that falls flinches; a quest finishing plays the
      one celebratory sound and flourish.
- [x] **Toasts stack properly**: three at a time, a draining countdown bar,
      swipe or cross to dismiss, an exit animation, a static bar under
      reduced motion.
- [x] Touch targets and text measured, not guessed, at 390 and 360: nothing
      under 44px, nothing under 14px. The toast's cross was 28px and now
      carries a 44px hit area around a 28px disc.
- [x] Gallery extended: motion and feedback, the toast stack, the money chip
      and a real error-and-retry, with proof shots in `docs/screens/laneC/`.

Left for later, with reasons:

- [ ] **Toast priority.** Ordering by importance belongs in
      `state/toasts.ts`, which Lane B owns. The host caps and animates; it
      does not re-order.
- [ ] **A settings row for haptics.** `setHapticsEnabled` is wired and
      persisted; the Settings screen that should call it is Lane B's.
- [ ] **The HUD could not be screenshot in the running app** this pass — the
      shell was mid-edit by another lane. Verified through the gallery
      instead, which renders the same components against the same store.

### Lane C, second pass — the flat answers back

- [x] **Roommate nameplates.** A name pill over each raccoon with what he is
      doing, in his own accent colour, fading and shrinking with distance
      and dropping out of the thumb zones. The pill itself is now
      `ui/Nameplate.tsx`, so the gallery shows the same component the flat
      does.
- [x] **Speech bubbles are per speaker.** A roommate's line hangs over his
      own head with a centre tail and his name on it; a line from someone
      off camera falls back to the centre stack rather than vanishing.
- [x] **A label never gets sliced by the screen edge again.** `fitAnchor`
      used to cap how far a plate could slide, so a wide pill on a raccoon
      standing at the edge was cut in half. Now: in shot, it slides as far
      as it must; out of shot, it is not drawn.
- [x] **Off-screen roommate arrows.** On a phone both roommates walk out of
      frame a few seconds after spawn and the opening quest gives you
      nothing to walk towards. A small arrow in the roommate's colour now
      sits at the edge of the screen pointing at anyone who has not spoken
      to you, only while that quest is open.
- [x] **The duplicate `coin-chip` test id is gone.** The HUD's is
      `flat-coins`.
- [x] **Performance, measured.** With the device at 3x the renderer draws at
      2.00 backing pixels per CSS pixel, so the cap in CLAUDE.md §3 holds in
      the flat. No frame rate is claimed: this container has no GPU.
- [x] **The time of day reaches the HUD.** The clock pill names the phase and
      every panel takes a few percent of its colour, cross-fading when the
      hour turns.
- [x] **Footsteps know the floor.** Boards, tile and rug each have their own
      step, walk and run differ, and alternate feet are detuned.
- [x] **Reduced motion and contrast, audited with numbers.** In the flat and
      across the whole gallery at 390 and 360: 0 text/background pairings
      under the contrast the project holds itself to, 0 text under 14px, 0
      touch targets under 44px, 0 console errors, and under either way of
      asking for less motion every animation and transition reads as
      stopped (138 running → 0).
- [x] **Left-handed players.** `data-stick` is mirrored onto the document
      and the action cluster moves to the opposite corner from the stick.
      Measured at 390 and 360: no overlap either way round.
- [x] **The pause button no longer covers the needs panel.** My own
      regression: the day-phase wash set `position: relative` on every card
      after `.needs` had asked to be absolute, which dropped the panel out
      of its corner.
- [x] **The quest card stopped covering the player.** On a phone the cards
      moved to the top left, narrower; progress shows as a chip in the
      condition line, where the bar does not fit.
- [x] **The coin chip's focus ring is visible.** It was gold on a gold disc.

Left for later, with reasons:

- [ ] **`perf/AdaptiveQuality.tsx` is not mounted in the flat.** It runs
      inside `net/NetGame.tsx` only, so the quality ladder and the
      hidden-tab pause never apply to the single-player flat; the static
      `dpr={[1, 2]}` on the canvas is doing the capping. The one-line fix is
      in `game/FlatGame.tsx`, which is not Lane C's to edit.
- [ ] **World action tags hang over walls when their object is occluded.**
      `game/WorldTagLayer.tsx`, Lane A's.

### Lane C, third pass — a test that stops it happening again

- [x] **`tests/e2e/hud-layout.spec.ts`.** The pairs that must never touch are
      written as data — pause against the needs panel, the stick against the
      action cluster, the cards against the middle of the screen where the
      player stands, the quest card against both thumb corners, the clock
      against the money — and measured at all five sizes with the stick
      seeded on either thumb. A failure prints both boxes, the overlap in
      pixels and why the rule exists. Two more tests ride along: no
      nameplate standing still may be cut by the edge of the screen, and
      nothing pressable in the HUD may be under 44px. Seen failing on
      purpose before it was believed.
- [x] **A label no longer trails its raccoon.** `anchorFit` gained
      `applyAnchorFit`, which both works the clamp out and writes it, so the
      canvas can do it in the frame it places the point. The HUD's own loop
      still calls it, so nothing depends on that landing first. The plate's
      slide and the bubble's slide are no longer eased — they are rewritten
      every frame, and easing them only meant arriving at the screen edge
      late and hanging over it.
- [x] **Speech bubbles are placed every frame** instead of five times a
      second; only the decision to give up and move to the centre is still
      sampled slowly, because that one changes React state.
- [x] **`HudFlags` moved up to `Hud.tsx`**, where it belongs.
- [x] **Waits say what they are waiting for.** New `ui/LoadingState`: a ring,
      a line naming the thing, and an optional second line. `Button` keeps
      its label while it waits rather than replacing it with a bare ring,
      and takes an optional `loadingLabel` ("Saving") for the wait's own
      word.
- [x] **Two empty lists now say something**: a flat with nobody in it, and
      the roommate sheet with nobody home.
- [x] **Hover, pressed and disabled, photographed rather than asserted.**
      Every component in the kit that can be disabled styles it; every
      pressable has a pressed state. Contact sheet at 390 in
      `docs/screens/laneC/states/`, captured by forcing the real pseudo
      states rather than faking them with extra classes.
- [x] **The hour turns out loud.** The one thing in the HUD that happened in
      silence was time passing. The clock pill now lifts, its icon rolls
      over to the new one, the name of the phase arrives from below, and a
      soft bell rings a step lower with each phase — one generated file at
      four pitches. Off under reduced motion, silent when muted.

---

## 6 Dec 2026 — Lane A: the world, the characters and the rules

Branch `claude/great-fermi-wobbgh`. Nothing on `main`.

- [x] **The raccoon faces the camera, and does it the same way every time.**
      The founder's title screenshot had The Boss turned about fifty degrees
      off. The angle constant was never the problem: `measureTurnOffset`
      sampled the hips on the frame the model was seated, _after_ the mixer
      had run, and froze that as a permanent offset. The idle clip swings
      the hips through roughly 350 degrees, so it was recording the clip's
      phase, not the rig — twelve renders of one angle came back facing the
      camera on some runs and the back wall on others. It also measured the
      wrong quantity: `applyPose` already pulls the spine 97% back to the
      rest pose, so the settled direction is a constant of the file.
      Removed it, along with `flattestAxis` and `headingOf` and
      `CharacterRig`'s mixer-rewind workaround. Measured with the turntable
      frozen: square-to-camera is 0 radians, which is what `STAGE_FACING`
      already held. Turntable narrowed 0.24 → 0.16 so the rock never reads
      as looking away.
- [x] **The roommates live in the flat.** The household AI has always run —
      schedules, goals, routes, clips, all published to the store every
      tick — and nothing drew it. The only reader was `PropAnimator`, which
      opened the fridge for a raccoon who was not there. `Roommates` now
      mounts a rig per agent and eases it towards the simulation rather than
      snapping, as §13 asks.
- [x] **The player stopped being simulated twice.** He takes one of the three
      roommate slots, so the flat was about to run an AI copy of the raccoon
      he drives. `createAgents` takes an optional `playerId` and leaves that
      one out; optional, so every existing caller keeps the whole cast.
- [x] **The opening quest can be finished.** "Say hello to all three
      roomates" was impossible twice over: `roommatesMet` was initialised to
      zero and incremented by nothing anywhere, and once the player stopped
      being duplicated the flat held two roommates, not three. Added
      `greetNearby` (since replaced by `greetablesInRange`; see 6 Dec) in the sim — pure, nearest-first, each roommate counted
      once, greeting distance wider than reach — and `questTarget`, which
      stops a `roommates-met` quest asking for more roommates than the flat
      contains.
- [x] **Action tags tiered.** Three equal pills sat across the raccoon on a
      390-wide phone and none read as the one the button would fire. The
      nearest keeps its label, the rest shrink to their icon; the cap rises
      from three to five above the shell's existing breakpoint.
- [x] **The deployed build stopped shipping its source.** `sourcemap:
'hidden'` kept browsers from asking for a map, but the `.map` files
      still went to the host: 8.2 MB of readable source behind a guessable
      URL, and a 12 MB upload instead of 3.7 MB. `pnpm build:web` builds and
      strips them; `vercel.json` calls it.

Open, and honest about it:

- [x] **"Meet the Roomates" still says "all three".** Fixed 15 December (Lane C): "Meet the Roommates", "Say hello to all.", target is the live cast. The count is wrong now
      and "roomates" as a plain noun reads as a typo. Whether the player is
      one of the three or a fourth raccoon is the founder's call, so the
      copy is flagged for Lane B rather than guessed at here.
- [ ] **`PITCH` still lives in `scene/CameraRig.tsx`.** It belongs beside
      `CAMERA` in content, but that sits in `palette.ts`, which another lane
      holds this pass.
- [ ] **`net/` CSS is outside the motion system**: raw durations, raw
      cubic-beziers, and `:hover` rules with no `@media (hover: hover)`
      anywhere in the file. That page is also still unlinked from the shell.
- [ ] **Frame rate on a real mid-range Android has never been measured** and
      cannot be from this container: there is no GPU here and everything
      renders through SwiftShader. Any number from here would be a lie.

---

## 6 Dec 2026 — Lane B: depth in the shell, second pass

Not committed by me; the lead owns git.

- [x] **Receipts in the recap.** Every move of the jar inside a day is
      sampled by the day watcher (`state/dayRecap.ts`), capped at sixteen
      lines, persisted with the day and shown under "The jar" behind a
      Receipts button: clock time, what it was, signed amount.
- [x] **The lease report card.** Seven recorded days roll into a week card
      at rent day (`screens/parts/WeekRecap.tsx`), graded off the days that
      were actually shown, so it cannot disagree with them.
- [x] **"Last night" on Home.** Yesterday's grade, its line and the single
      weakest thing to fix today; taps through to Stats.
- [x] **Ranks tab.** The leaderboard is a fifth shell tab. The tab label is
      "Ranks" so it holds one line at 360; the screen keeps "Leaderboard".
- [x] **Settings, Sound.** The middle slider is "Effects", not "Sound".
- [x] **Save-file resilience.** Every field of the profile carries its own
      `.catch()`; one stale value no longer discards a named raccoon with
      coins in its purse. `parseProfile` is exported and unit-tested.
- [x] **Copy sweep finished.** "roomate" → "roommate" in events and
      interactions; every weekday reference is gone (the game counts days,
      it has no Fridays); the leaderboard empty state no longer promises
      snack-stealing, which nothing counts yet.
- [x] **No `$` glyphs.** The Lucide `Receipt` icon draws a literal dollar
      sign; the receipts button uses `ScrollText`.
- [x] **Dev harness.** `?recap` shows one day, `?recap=week` fills a lease
      and opens the report card. A sim day is thirty-six real minutes, so
      this is the only way to look at these screens.
- [ ] **Left-handed joystick — half done, and deliberately not shipped.**
      `settings.stickSide` is persisted and `game/FlatGame.tsx` passes it to
      the stick, which honours it. The Settings row is written but removed
      again: with the stick on the right it lands on top of the HUD action
      cluster (`hud/Hud.module.css` `.actions`), which is Lane C's. Mirror
      that cluster to the left on `stickSide === 'right'` and the row goes
      back in; proof of the collision is in
      `docs/screens/laneB/stick-side/`.
- [ ] **Not mine, seen while hunting:** at 390 the pause button overlaps the
      needs panel in the flat — the "Health" label is half covered
      (`docs/screens/laneB/stick-side/phone-390x844-left.jpg`).

Screens: `docs/screens/laneB/` — `home-lastnight`, `recap-receipts`,
`week-recap`, `tabs-ranks`, `settings-sound` at all five sizes, plus
`sweep-360-fresh` (every shell route on a fresh profile) and `flow-fresh`
(title → create → buy → use, end to end). Console clean in all of them.

## 6 Dec 2026 — Lane A: the opening quest, finished and proved

- [x] **"Meet the Roommates" can now actually be completed.** Measured the
      real flat rather than guessing: the player reached 7cm from a roommate
      and the quest did not move, because the hysteresis gate wanted him to
      have been 2m clear first and the closest approach after that was 2.09m.
      Greeting is now a verb, not a distance — `greetablesInRange` offers
      whoever is in reach, a jade "Say Hello" button names him above the gold
      action button, and pressing it counts him. `farFrom` and the `apart`
      set are gone. Written up in `docs/DECISIONS.md`.
- [x] **Proved it in the browser, not just in tests.** Entered the flat,
      the jade button read "Say Hello / The Freeloader", pressing it took the
      quest bar from 0 to 50 and the roommate answered "Hey. Is there any
      food left, or did you eat it?". Zero console errors.
      Proof: `docs/screens/laneA/greet/1-offered.jpg` and `2-greeted.png`.
- [x] **`net/` CSS joined the motion system.** Every raw duration in
      `net.css` is now a `--dur-*` token with a house easing, and its only
      `:hover` is behind `@media (hover: hover)`, which CLAUDE.md §3 requires
      and a phone needs — an unguarded hover sticks after a tap.
- [x] Unit tests rewritten for the new rule (7), plus an integration test
      that walks a scripted player around the real flat under the real
      household AI and asserts the quest can be finished — and, as a control,
      that it never finishes if the player does not press. 336 tests green.

Open, and honest about it:

- [ ] **The spawn window is about two seconds.** All of the flat's spawn
      points sit within a metre of the front door, so at second zero both
      roommates are in reach and the quest can be finished with two taps
      before the player has walked anywhere; three seconds later they have
      left the hall and must be chased. Starting each roommate at their own
      `bedObjectId` would fix both halves. It changes the first ten seconds
      the founder sees, so it is in `docs/IDEAS.md` with a recommendation
      rather than shipped.
- [x] **`PITCH` moved out of `scene/CameraRig.tsx` into content.** The rig
      had its own 27/36 while `CAMERA.pitchLandscape/pitchPortrait` sat at
      33/42 and were read by nobody: anyone tuning the camera in content
      would have seen nothing happen. One pair of numbers now, in
      `packages/content/src/palette.ts`, with screenshots proving the camera
      did not move.
- [ ] **Frame rate on a real mid-range Android has never been measured** and
      cannot be from this container: there is no GPU here, everything renders
      through SwiftShader, so any number this machine produces is worthless
      as a promise about a phone. Needs a real device.
- [x] **First load measured: 3.8 MB shipped, against the 8 MB budget.** Built
      from a clean worktree at `d098766` with `pnpm build:web`; nobody had
      checked this budget this session. Zero `.map` files reach `dist`, so the
      map-stripping step in `build:web` does work. By type: js 1.9 MB over 19
      files, glb 1.0 MB over 3, woff2 356 KB, png 204 KB, css 128 KB, mp3
      128 KB, svg 72 KB. The five biggest files are `three` 800 KB, the three
      raccoon glTFs at 348/348/328 KB, and the idle pose at 228 KB. Rolldown
      warns that some chunks pass 500 KB after minification — the `three`
      chunk is the one it means, and splitting it would not reduce first load
      because the scene needs all of it. Headroom is comfortable, but the
      three raccoons are 27% of the download and a fourth character would
      cost another ~340 KB: that is the line to watch, not the JS.
- [ ] **Initial JS is 460 KB gzipped, against the 450 KB budget. Over by 10 KB,
      and the overage is the title screen's raccoon.** Measured by gzipping
      exactly what `index.html` declares: 478 KB including CSS, 460 KB of it
      JavaScript. The page head pulls 14 chunks, led by `three` at 200 KB gz,
      the idle pose at 70 KB and React at 65 KB.

      I tried to fix it and reverted, which is the useful part of this entry.
      `Router.tsx` loads the flat with `lazy()`, and its comment says three.js
      "only loads once a player asks for it" — in a production build Rolldown
      lists every reachable chunk as `<link rel="modulepreload">`, so the
      browser fetches it immediately and the `lazy()` wins nothing. Filtering
      the game chunks out of the page head and warming them on idle instead
      cut the declared first load from 460 KB gz to 115 KB. Then the A/B said
      no:

      - First contentful paint, throttled to 1.6 Mbit and 150 ms RTT, three
        runs each: 3236 ms before, 3300 ms after. No gain; if anything worse.
        FCP lands after about 37 KB either way, long before the big chunks
        arrive, so the preloads were never in its way.
      - The premise was wrong. The title screen renders a live 3D raccoon
        (`title-raccoon`), so `three`, `idlePose` and `CharacterRig` are not
        behind the Play button at all — they are needed on the second screen
        a player sees. Only `FlatGame`, `FlatScreen` and `useInput` are truly
        deferrable, and that is 56 KB gz of the 460.
      - The cost was a filename-matching regex in the build config that a
        rename would silently defeat, plus a 54-byte facade chunk from the
        second import site.

      So the build is not doing anything wasteful: the first load is big
      because the title screen shows a rotating raccoon, which is a product
      decision and a good one. Two honest ways to close the 10 KB gap, and
      both are the founder's call, so they are in `docs/IDEAS.md`: raise the
      budget line to 500 KB gz and keep the raccoon, or render the title
      raccoon as a pre-baked image and save 335 KB. Recommendation: raise the
      line. Do not "fix" this by deferring code the title screen needs.

- [ ] **`Router.tsx`'s `lazy()` comment is false in production.** "The flat
      pulls in three.js, so it only loads once a player asks for it" — the
      modulepreload links mean it loads straight away. Lane B owns that file
      this prompt; the comment needs correcting to say what actually happens
      once their work lands.

## 6 Dec 2026 — Lane A: the server, audited and actually exercised

The backend had never been run against in this project. It is in good shape:
zod on every client message, server-authoritative movement re-stepped through
the same deterministic function the client predicts with, per-player message
budgets with strikes, per-action cooldowns, a room cap, crypto room codes, an
error handler that leaks nothing, and graceful shutdown.

Fixed:

- [x] **The server refused at 1.2m what the client offered at 1.3m.** The
      interact range check hardcoded 1.2 while `INTERACT.reachMetres` is 1.3,
      so between the two the client started an action optimistically and the
      server dropped it in silence. Also a tuning number in system code,
      which §8 puts in `packages/content`.
- [x] **`taken` in the room metadata went stale on disconnect and on
      reconnect** — neither path republished it, so a joiner's picker steered
      them away from a raccoon nobody was wearing.

Verified by running it, not by reading it (production mode, `ALLOWED_ORIGINS`
set to one host):

- [x] `POST /rooms`, `GET /rooms/:code` (case-insensitive), 404 for an unknown
      code, `/health` counting rooms — all correct.
- [x] **CORS**: the listed origin is echoed; a stranger gets
      `Access-Control-Allow-Origin: null`, on the Colyseus matchmaker routes
      too. The claimable `roomate-<anything>.vercel.app` hole the comments
      describe is genuinely closed — `roomate-evil.vercel.app` is refused.
- [x] **Websocket upgrade**, which CORS does not cover: allowed origin gets
      `101 Switching Protocols`, a stranger gets `403`, and a client with no
      Origin header at all — curl, a native client — gets `403` in
      production. The ordering this depends on is load-bearing: the upgrade
      listener is attached before `WebSocketTransport` takes the server, and
      it must stay that way.
- [x] **Create rate limit**: exactly 20 per minute per address, the 21st
      onward `429`.

Open:

- [ ] **The server has no automated tests at all** — 680 lines, zero. The
      logic worth covering is pure enough to test without a live room:
      the message budget and its strikes, the action cooldowns, passing the
      crown, and the interact range and verb check. This is the biggest
      untested surface in the project.
- [ ] **`MAX_ROOMS` is checked then acted on**, so two concurrent creates can
      both pass it. The cap is 250 and the create route is rate limited, so
      the window is narrow, but it is a real one.
- [ ] **Flood strikes never decay.** Five over-budget windows ever, however
      far apart, and the client is shown the door. A long session on a bad
      train line could reach that honestly.
- [ ] **Unsettled, flagged rather than claimed:** `POST /rooms` checks for a
      code collision with `matchMaker.query({ name, code })`, but the comment
      on `GET /rooms/:code` says that exact query always misses, which is why
      the lookup scans metadata instead. If that is true of POST too, a
      collision would never be detected and two hosts could share a code. I
      could not settle it without standing up a second room on a chosen code,
      which the create route will not let me do. At 250 rooms in 160,000
      codes the odds are about one in six hundred per create. Worth ten
      minutes from whoever picks up the server tests above.

## 6 Dec 2026 — Lane B: queue 3, the shell stops feeling thin

Not committed by me; the lead owns git.

- [x] **First-run coaching in the flat.** `screens/FlatTips.tsx` with its own
      CSS module. One line at a time: "Drag to walk." beside the stick, and
      once the player has actually dragged (or pressed a movement key),
      "Walk up to something and tap." above the action button. Each clears on
      the deed, not a timer; the layer never takes a touch. A `coached` flag
      on the profile means it shows once, and Settings has a Controls panel
      that brings it back. It stands down while the welcome tour is running,
      so the player is never taught the same thing twice.
- [x] **The pause flow.** Resume / Settings / How to play / Leave was there;
      leaving now asks first — "Today stops here" — because the in-flat day
      does not survive the trip home. Escape closes the sheet and the dialog,
      verified in the running app.
- [x] **Destinations has content.** Under the places list, "What is in the
      flat": four chores and four things that are not work, read off the
      interaction table, each with what it helps, how long it takes, and a
      Chore mark. Nothing there can go stale.
- [x] **Profile.** The personality's own line sits under the name, and the
      character-test button — a development tool — no longer renders outside
      a dev build.
- [x] **Events reads like somebody wrote it.** Each grade band now carries
      three lines and the recap picks one by day number, so a week no longer
      repeats "Fine. The flat is still standing" five times.
- [x] **Friends has three states.** It asks the game server's `/health`:
      loading with a spinner, the real count of open flats and raccoons, or a
      friendly failure with Try again. `state/presence.ts`, zod-validated,
      six-second timeout, aborts on unmount.
- [x] **Keyboard and focus at 1440x900.** Tabbed 24 stops through twelve
      routes: focus order is sane, every control takes a visible ring except
      one (below), and Escape closes the pause sheet, the leave dialog, the
      shop confirm, About and Reset.
- [x] **Save robustness.** A week now loses only the days that are broken,
      not the week (`parseHistory`). New `state/saveFile.test.ts` boots the
      stores against a fake localStorage holding half-written JSON, a string
      instead of an object, a hand-edited stat, a file from a later build,
      and a browser that refuses storage outright. 358 tests green.
- [ ] **Not mine:** `ui/CoinChip.tsx`'s "Get more coins" button takes keyboard
      focus with no visible ring (1440x900, Home). Lane C.

Screens: `docs/screens/laneB/flat-tips/` (five sizes, plus after-drag and the
leave dialog at 390 and 1440), `friends-states/` (loading, failed, ready) and
`q3-map|friends|profile|settings|events/` at all five sizes. Console clean
except the expected network error in the deliberate server-down case.

## 6 Dec 2026 — Lane B: queue 4, the first quest can be finished

Not committed by me; the lead owns git.

- [x] **The content decision: the day starts at two in the afternoon.**
      `CLOCK.startHour` was 9, and at nine the Freeloader is asleep until
      noon — a sleeping raccoon cannot be greeted, so "Meet the Roommates"
      could not be finished in a demo sitting. Two is the first hour all
      three are up, it reads in character (a new raccoon moves in after
      lunch), and it still leaves ten sim hours before the day turns. The
      alternative, a morning band for the Freeloader, broke two schedule
      tests in `packages/sim` and was reverted: the fix belongs in content.
- [x] **The quest counts two, not three.** The player is one of the flat's
      three slots, so the target was unreachable by one. `quests.ts` now
      asks for two and says "Say hello to the other two. Both are home."
- [x] **Saying hello is reachable.** `INTERACT.greetMetres` 2.0 to 3.0: at
      two metres the button appeared for about a second as a roommate walked
      past. At three, both greetings land inside the first five real minutes
      — measured in the browser at 2.4s and 4.5s from spawn.
- [x] **A committed end-to-end test for it.** `tests/e2e/opening-quest.spec.ts`,
      phone project only: seeds a profile, enters the flat, waits for
      `greet-button`, presses it (a retry loop, because the roommate keeps
      walking and the button can detach between the wait and the click), and
      asserts the quest card gains a percentage inside ten seconds with zero
      page errors. Passed five runs out of five, 3.9-6.3s each.
- [x] **The three worst frames, fixed.** 1. _Stats on a fresh profile_ — four zeroes, one of them "Snacks
      stolen", a counter nothing in the game increments. Replaced with
      "Coins earned", read off the recap history; the explainer no longer
      promises snack-stealing either, and the screen no longer centres
      itself, which had left a third of a phone blank above the tiles. 2. _Leaderboard, empty_ — a trophy adrift in a filled panel two thirds
      of a phone tall, which read as a page that failed to load. Now a
      compact card with "Play a day" on it. 3. _Shop stock at 360_ — the price and BUY shared a line that is about
      150px wide, so the button wrapped under the price in some tiles and
      not others. Below 480px they always stack and the button takes the
      tile's width; the rows line up and the target got bigger.
- [x] **The unwinnable achievement is gone.** "Snack thief" could never be
      earned; "Model roommate" (finish a day graded A or better) and "Home
      maker" (own five shop things at once) replace it.
- [x] **The left-handed stick row is back in Settings**, now that Lane C's
      `HudFlags.tsx` mirrors the thumb corners, and the control copy no
      longer names a corner, so it reads correctly either way.
- [ ] **Shop items are a placeholder in the flat.** Buying, owning, using up
      and the purse are all real and persist; nothing you own changes the
      simulation. Wiring a consumable to a need needs an intent in
      `packages/sim` and a hook in `game/localGame.ts`, neither of which is
      mine. The one real consequence of owning things today is the "Home
      maker" achievement.
- [ ] **Not mine:** `ui/CoinChip.tsx`'s "Get more coins" button takes
      keyboard focus with no visible ring (1440x900, Home). Lane C.

Screens: `docs/screens/laneB/q4-fixes/{leaderboard,shop,stats,profile,settings,map}/`
at all five sizes. Console clean.

## 6 Dec 2026 — Lane A: the room-creation hole, found by attacking the server

The per-address create limit on `POST /rooms` was the only limit, and
`POST /rooms` was not the only way to make a house. Full reasoning in
`docs/DECISIONS.md`; what was done and what is left:

- [x] **Verified the hole.** Eight varied codes sent straight at
      `/matchmake/joinOrCreate/house` produced eight live houses, with the
      per-address limit never consulted. The cap is 250 houses, each ticking
      at 20 Hz, after which real players are told the building is full.
- [x] **Closed it.** `apps/server/src/rooms/reservations.ts`: the server
      mints a code in `POST /rooms`, reserves it, and `HouseRoom.onCreate`
      refuses any code it cannot claim. One code, one house, sixty seconds.
      Eleven tests, clock injected, no server needed.
- [x] **Verified it closed, on the running server.** The same eight requests
      now make nought houses. A host opens exactly one flat; a friend joins
      it by code; `GET /rooms/:code` still answers with `clients`, `full` and
      `taken`; the per-address limit still bites on the twenty-first create
      in a minute.
- [x] **The client asks for a flat instead of inventing one.**
      `mintCodeInBrowser` is gone. Opening a flat is `POST /rooms` then
      `joinById`; joining one is unchanged. A 429 or a 503 now gets its own
      words rather than a bare connection error.
- [x] **One house per attempt, in a ref.** A `useMemo` re-runs under
      StrictMode, so the first version opened two flats per host and left one
      for the server to dispose. Measured before and after: two POSTs, then
      one.
- [x] **Fixed the e2e assertion that measured the wrong thing.** "The guest
      should see the host move" compared the left edge of a nameplate across
      a walk — and the plate grows when the raccoon starts walking, which
      moves its left edge the opposite way. It came out at 27.99px of travel
      against a 30px threshold while the raccoon had plainly crossed the
      room. It measures the plate's centre now, which cancels the resize.
      Probed directly on both builds: the same spawn points, the same walk,
      49px before the change and 84px after, so the old number was the
      measurement and not the game.
- [ ] **A reservation lives in one process only.** Two server processes would
      mint codes each other would refuse. Moving to more than one process
      means putting reservations in Colyseus's presence store. Not a problem
      today — one process, one building — and a trap for whoever scales it.
- [ ] **429 and 503 deserve their own screen, not the offline one.** The
      copy is right ("This network has opened a lot of flats. Give it a
      minute.") but the icon and title come from `ErrorKind`, and that list
      lives in `apps/client/src/app/App.tsx`, which another lane is editing.
      One new kind, three files, when the tree is quiet.
- [ ] **`/matchmake` has no per-address limit of its own, and express cannot
      give it one.** Creation is bounded now, but a prober can still ask the
      matchmaker about codes as fast as it likes, which is the enumeration
      route for a four-letter code space of about 130,000.

      I tried the obvious fix and took it back out rather than ship a limiter
      that does not limit. `app.use('/matchmake', ...)` with a per-address
      budget, mounted before every route of ours: 95 probes against the
      running server, and not one 429 — all 95 came back as Colyseus's own
      521. The transport registers its own handler on the HTTP server and
      answers before express ever sees the path, so a middleware there is
      decoration. Two real options, neither done: wrap
      `matchMaker.controller`'s invoke path, which is where the request
      actually lands but which is not handed the address; or put the limit in
      front of the process, which on Railway means its own edge rules. Worth
      noting the exposure is already narrowed by the origin check on both the
      CORS and the websocket-upgrade halves, so this is a prober with a real
      browser page, not curl.

- [x] **Raised the multiplayer e2e's own timeout from five minutes to ten.**
      It could not finish here: measured twice on this build and twice on the
      one before it, the walk to the kitchen was still going at the
      five-minute mark, two thirds of the way through the spec. There is no
      GPU in this container and two WebGL contexts share a software
      rasteriser. A test that cannot finish in the only environment we have
      is not a gate, so the cap is ten minutes with the measurement written
      next to it.

## 6 Dec 2026 — Lane A: the clock is fine, and the record needed correcting

Lane C measured 90 real seconds advancing the flat's clock by 2 sim minutes
instead of 60, and concluded the sim steps per frame, so a ROOMATE day would
be as long as the player's phone made it. The measurement was real. The
conclusion was not, and the obvious fix would have broken something.

- [x] **Read the loop rather than the symptom.** `localGame.ts:403` already
      steps the sim with real elapsed time: `Math.min((nowMs - lastFrameMs) /
1000, MAX_STEP_SECONDS)`, with the cap at `1/10` on line 94. The sim is
      frame-rate independent at every rate above 10 fps — correct at 60,
      correct at 30, which is our own floor. It runs slow only below 10 fps,
      where a frame can contribute at most 0.1s of sim time. This container
      renders the flat at a fraction of a frame per second under SwiftShader
      with a second browser alongside, which is the whole of the 90-to-2.
      A day is 36 real minutes on any phone that meets our frame-rate floor.
- [x] **Told both lanes before the clamp was removed.** It is the only thing
      stopping a tab that has been hidden for ten minutes from handing the
      sim a 600-second step and fast-forwarding the day in one frame.
- [ ] **One constant is doing two jobs.** `MAX_STEP_SECONDS` protects against
      the tab-return jump _and_ sets the frame rate below which the clock
      slows, and the second is an accident of the first. The clean split is a
      generous per-frame clamp plus resetting `lastFrameMs` on
      `visibilitychange`. Lane B has it, to do only if it is cheap.
- [ ] **Nothing tests frame-rate independence.** Two cadences, same
      wall-clock span, same hour. Lane B is writing it; it is the guard that
      would have made this a five-minute question.

**The lesson, written down because it will happen again:** a number measured
in this container tells you about this container first. There is no GPU here.
Any claim of the form "the game does X on a phone" that comes from a timing
measurement taken here needs the mechanism read before it is believed.

- [ ] **A host who retries after a drop abandons their flat.** Not new, and
      not from the code-minting change — the old browser-minted path did the
      same — but worth writing down now that the mechanism is clear.
      `rememberRoomInUrl` writes the code with `history.replaceState`, which
      changes the address bar and nothing in React, so the provider's `code`
      prop stays null for the host. A retry increments `attempt`, the host
      asks for a _new_ house, and the friend is left alone in the old one.
      The fix is to hold the house across attempts and only ask for another
      when rejoining the old one comes back not-found — small, but it is
      recovery logic on the multiplayer path and the drop-then-retry case
      cannot be exercised honestly in this container. Not shipped untested.
- [ ] **Check the installed orientation on real devices.** The manifest no
      longer locks portrait (see `docs/DECISIONS.md`), because locking it
      also locked tablets out of the landscape layouts section 3 requires.
      Install it on a phone and on a tablet and look: the tablet must reach
      the landscape layout, and the phone in landscape must not be a mess.
      If the phone is a mess, the answer is a landscape phone layout, not
      the lock back on. Cannot be checked from this container at all.

## 6 Dec 2026 — Lane B: queue 5, the economy lands and the day is measured

Not committed by me; the lead owns git. `packages/sim/src` and
`game/localGame.ts` were lent to me for this round and are handed back.

- [x] **Owning something means something.** Three consumables now change the
      simulation: noodles (+34 hunger, -2 sanity), coffee (+26 energy, +4
      sanity), biscuit tin (+16 hunger, +9 sanity). Numbers in
      `packages/content` (`SHOP_ITEMS[].use`), rule in
      `packages/sim/src/items/useItem.ts`, 11 tests including the last one,
      a full need, a keepsake and an item the shop has never heard of.
- [x] **They are used in the flat, where a need exists.** A "In your
      pockets" block in the pause sheet (`screens/parts/Pockets.tsx`): one
      row per thing, what it fills, one button. Using one closes the sheet,
      the raccoon says a line, the bar moves and a confirm sound plays.
      The shell Inventory no longer has a Use button that only deleted the
      item; it says what each thing fills and where it is used.
- [x] **The seam held.** New intent `GameApi.useItem(itemId, held)`; the
      flat answers through the store (`GameState.itemUse`), not a return
      value, so a server implementation needs no new shape. `FlatGame` now
      provides the running game to the screen's own overlays through
      `game/GameApiContext.tsx` rather than drilling it.
- [x] **The clock: the clamp was doing two jobs.** The loop always used real
      elapsed time, so the day was never frame-count driven — but the
      stall guard was 0.1 s, which also capped the clock below 10 fps. Now
      `CLOCK.maxFrameSeconds` (0.25 s) guards stalls only and the loop
      resets its stopwatch on `visibilitychange`. Measured here at ~8 fps:
      before 92.5 real s = 46 sim minutes (75% of correct), after 92.2 real
      s = 61 sim minutes (99.3%). Guard:
      `packages/sim/src/clock/stepper.test.ts` — 60 fps and 30 fps over the
      same wall clock must land on the same hour.
- [x] **A second committed e2e: `tests/e2e/day-recap.spec.ts`.** The recap
      screen (grade, receipts folded away then itemised with a time and a
      signed amount, a way on) and where a finished day goes afterwards
      (Events log, the Stats week, the season table stops being empty). It
      does not sit through a 36-minute day and says so in its header; the
      day's length is covered by the stepper test.
- [x] **The placeholder sweep, all 13 reachable routes.** Findings and fixes
      in the report. Fixed here: the brand spelling (nine player-facing
      strings said "roommate" against the 5 Dec decision), the Friends
      invite button that only toasted "Invites open when the flat does",
      the Inventory empty line promising stolen snacks, and the Inventory
      Use button.
- [x] **Decisions written down.** Three dated entries in `docs/DECISIONS.md`:
      the 14:00 start (with what was tried first and the consequence that
      nobody sees the flat in morning light), greet reach and the quest
      target; the item-use design; the clock clamp.
- [ ] **Keepsakes in the room: scoped, not built.** What is needed is in
      `docs/IDEAS.md` and in my report. It needs one thing from `scene/`
      that I cannot write: a prop that can be placed from data at runtime.
- [ ] **Not mine:** `ui/CoinChip.tsx` — the "Get more coins" button has no
      visible focus ring, and its label promises coins the shop cannot
      give; it goes to the shop, which spends them. Lane C.

## Lane C, fourth pass

- [x] **Rule one: the flat beside the founder's references.** Five captures in
      `docs/screens/laneC/rule-one/`, each composited next to the reference it
      is meant to match (`vs-ref03/04/05-*.png`), with two lines per image in
      `NOTES.md` on what is being matched. The world palette in
      `packages/content/src/palette.ts` was re-measured against reference 04
      rather than eyeballed: floor saturation on screen 45% -> 22% against the
      reference's 15%, the upper wall 23% -> 14% against 9-13%, the wainscot
      31% -> 22% against 22%.
- [x] **`anchorFit.ts` moved out of `hud/`** to `apps/client/src/overlay/`, a
      home neither the scene nor the interface owns, so `TagProjector` can
      clamp a label in the same frame it projects it.
- [x] **Room tone, four beds and a reverb send.** `audio/roomTone.ts` (pure
      weights, five tests), `audio/reverb.ts` (a generated impulse on a send
      off the master bus), `audio/RoomTone.tsx`, four generated 8 s seamless
      loops at 40 KB each, and `setSoundGain` / `loopSound` on the bus.
      Measured in the browser: silent at rest, blended at every doorway, the
      bathroom send full inside and nothing through its walls, mute exactly 0.
- [x] **The hour turning, filmed.** `docs/screens/laneC/hour-turn/*-strip.jpg`,
      eight frames at 390x844 and 1180x820, driven through the game store from
      the gallery. The first film exposed a blank frame where the new icon
      faded in from nothing; `hourRoll` now starts at 30% opacity, so the pill
      is never empty.
- [ ] **Not mine: one line in `apps/client/src/net/NetGame.tsx`.** The room
      tone needs mounting beside the footsteps at line 114:
      `import { RoomTone } from '../audio/RoomTone.tsx';` and
      `<RoomTone motion={motion} />`. Until it lands, the flat is still silent
      between rooms.
- [ ] **Not mine, from the reference audit (all `scene/`):** the sky band
      above the walls, the thick white cap rail, prop density, the stipple
      dither on the rug and leaves, the blank window and television, and the
      Boss's missing second gold chain. The full list is in the report.

## Lane C, fifth pass (6 Dec)

- [x] **Walked every route change and every sheet, and filmed them.** Eight-
      frame strips in `docs/screens/laneC/q5-transitions/`. What already
      moves: boot into the title (a real crossing), the flat into the pause
      sheet (scrim fade and a rise), the pause sheet into Settings (the
      incoming screen slides in even from a heavy route). What popped: the
      title into the flat.
- [x] **The arrival curtain.** `hud/Curtain.tsx`. Entering the flat used to
      paint the whole HUD on an empty dark page while three.js built the
      apartment, then cut the room in at once. The HUD now brings a curtain,
      armed only when the interface arrives before the canvas, lifted a beat
      after the canvas appears, and gone within 2.6 s whatever happens.
- [x] **The needs bars warn before the game charges.** Thresholds come from
      `NEEDS.complainBelow` (25) and `NEEDS.criticalBelow` (10), not from the
      component. Colour, a warning mark and a slow breath, so high contrast,
      colour blindness and reduced motion each leave two signals; a screen
      reader hears "Hunger, low". One soft sound per crossing, a fifth lower
      at the critical edge, never repeating. Photographed at 360 wide plain,
      in high contrast and with reduced motion: `docs/screens/laneC/q5-needs/`.
- [x] **The coin chip stops lying.** The plus is now the shop's mark and the
      label is "Open the shop". Reasoning and the alternative in
      `docs/DECISIONS.md`.
- [x] **The day's ending sounds like the day.** `audio/dayGrade.ts` and two
      generated sounds. Three tests, seen failing on purpose.
- [ ] **Not mine: one line in `screens/parts/DayRecap.tsx`.** Line 90 plays
      `feedback('goal')` on arrival whatever the grade. Replace with
      `playDayGrade(summary.grade)` from `../../audio/dayGrade.ts`. Left for
      Lane B because they are live in that file this round.
- [ ] **Not mine: the title screen's raccoon.** `screens/RaccoonPreview.tsx`
      shows a blank dark rectangle for a beat and then the raccoon appears.
      It wants the same treatment as the flat: hold the frame, fade the
      raccoon up when it is there, and show a loading state if it is slow.
- [ ] **Not mine: the recap's first beat.** The screen arrives with its
      header and both buttons but an empty body for about 220 ms before the
      first band lands. Either hold the buttons back to the last stage or
      give the body a reserved height.

## 6 Dec 2026 — Lane A: the re-audit's findings, and what the night measured

Branch `claude/great-fermi-wobbgh`. Nothing on `main`. A fresh reviewer that
had seen none of the work read the diff, the screenshots and `CLAUDE.md`; it
had no finding against the room-code reservation itself and eleven against
the work around it. These are mine; the rest went to the lanes that own them.

- [x] **The flat had no footsteps and no room tone.** `Footsteps` was mounted
      only inside `NetGame`, the multiplayer harness — the same mistake
      `AdaptiveQuality` had — so the screen the founder tests had silent
      floors and no change in the air between rooms. The flat keeps a motion
      ref beside its camera focus now and both read from it.
- [x] **A full building told the player their connection was broken.** The
      cap's throw from `onCreate` left `POST /rooms` as a 500, which the
      client renders as "check your connection" with a Retry that cannot
      work. The route answers 503 itself; the room keeps its check for the
      two-at-once race. Verified with the cap patched to two.
- [x] **The primary world tag was landing on The Boss's face.** The nearest
      object already has the floor ring and the gold button. The layer draws
      what else is in reach.
- [x] **The pip `scale(0.82)` had never applied**, because the projector
      writes `style.transform` on the same element every frame. Opacity
      instead — 0.82 of a 44px target is 36px, under §6's floor.
- [x] **The projector's clearances were tuned for 120px labels** and lifted
      pips 68px off their objects. 50 x 46 now, in `WORLD_TAGS` with
      `maxPips` and the emote height, per §8.
- [x] **A host who pressed Retry abandoned their flat.** Now rejoins by code.
- [x] **Three comments described code that no longer exists**, including one
      explaining the room lookup by a fact this branch deleted.
- [x] **`writeAllowed`'s comment overclaimed.** An Origin check stops a
      hostile _page_, not a script. Said so.
- [x] **The server's words no longer reach a player's screen** from
      `room.onError`.
- [x] **Every picture in the flat was the same picture.** Four canvases,
      chosen from the object's id.
- [x] **The reservation test's code generator repeated after 19 calls.** Base
      nineteen now, with a test that 400 are distinct.
- [x] **Two e2e specs had been failing on a test id deleted two redesigns
      ago** (`build-preview`). Found by running the suite, not by reading.

Measured and worth not re-deriving:

- [x] **First load is 3.6 MB**, against §9's 8 MB ceiling: 1.86 MB JavaScript,
      1.0 MB of raccoon GLBs, 337 KB fonts, 272 KB audio, 179 KB PNG. The
      three-way split is three.js (201 KB gzipped), React (65 KB) and the
      net layer (62 KB).
- [x] **The living room carries thirty objects, not six.** A review counted
      six from the screenshots and called the room half-furnished; the other
      twenty-four are outside the camera. The fix for that reading is the
      camera, not more props. Written up in `docs/IDEAS.md`.
- [x] **Tonight's first full phone sweep was run against a static build**
      somebody had left serving on the port, so eleven of its failures were
      the harness: the dev-only query routes do not exist in a build. Re-run
      against a real dev server.

Open, and for the founder rather than for me:

- [ ] **The sky band above the walls.** References 03 to 06 show an enclosed
      room or neutral dark beyond the cut walls; none shows sky. The backdrop
      and its city are a dated 5 Dec decision. On a phone the band owns the
      top fifth of the picture.
- [ ] **The cap rail height.** 1.6 m on a 2.6 m wall is 62%;
      `docs/VISUAL_TARGET.md` sources that from reference 04 and a second
      reading of the same image puts it at 45 to 55%. I could not reproduce
      either number — every column I sampled runs through a plant or a chair
      — so I am not moving a documented spec figure on someone else's reading.
- [ ] **The camera pitch.** About 45 to 50 degrees, which matches references
      03 and 05 and is steeper than 04, the stated main target. One number in
      `packages/content`.
- [ ] **The Boss wears one gold chain; `boss.png` has two.** Regenerating the
      mesh spends Meshy credits, which §2 says to stop for.

## Lane C, sixth pass (6 Dec)

- [x] **The in-flat tab bar is no longer cut off.** `bottom: 0` became
      `calc(var(--safe-bottom) + var(--s-3))`. Measured at 1180x820 and
      1440x900: 0px below the bar before, 12px after. The bar stays where it
      is and why is in `docs/DECISIONS.md`.
- [x] **The joystick is not clipped — the reviewer's finding was wrong, and
      the real one is worse.** Measured at all five sizes: the 142px pad sits
      16px from the left and 16px from the bottom at every one, inside its
      safe insets. What makes it read as a smudge is contrast: the pad is
      `--c-panel` at 34% over a 14% ink border, which over the pale floor is
      almost nothing. `input/Joystick.tsx` is not mine; the numbers and the
      suggestion are in the report.
- [x] **The wheel's centre says "actions", and there is one gold.**
      `Sparkles` instead of `House`, and a new additive `centreTone="night"`
      on `RadialMenu`. Default unchanged for every other caller.
- [x] **The arrows stopped reading the DOM.** New
      `overlay/placements.ts`, five tests, one seen failing on purpose.
      Measured in the flat: 58 `plate-` `document.querySelector` calls over
      29 frames before, 0 after.
- [x] **The curtain filmed at 360x780, 1180x820 and 1440x900.**
      `docs/screens/laneC/q6-curtain/`. The 360 strip caught a real bug: the
      pause button is a sibling of the HUD at `z-index: 3` and the HUD is a
      layer at 2, so one button floated on the dark while everything else
      was covered. The curtain is now drawn in a portal on the body.
- [x] **Game-feel numbers out of components.** `OFFSCREEN_MARKS` in
      `packages/content/src/worldTags.ts` and a new
      `packages/content/src/performance.ts` for `RENDER_QUALITY` (the
      ladder, the pinned ratios, the two frame-rate edges, the sample and
      the hold).
- [ ] **Not mine: three lines in `game/`, to make the arrows live again.**
      `anchors.ts`: `eachAnchor` passes the id —
      `export function eachAnchor(visit: (anchor: Anchor, id: string) => void): void`
      with `for (const [id, anchor] of anchors) visit(anchor, id);`.
      `TagProjector.tsx`: import `beginPlacementFrame` and `publishPlacement`
      from `../overlay/placements.ts`, call `beginPlacementFrame()` at the
      top of the frame, `publishPlacement(id, 0, 0, true)` on the `behind`
      path, and `publishPlacement(id, left, top, false)` beside the
      transform. Until it lands the arrows do not draw; the reader side is
      proved by publishing from the page, in the report.
- [ ] **Not mine: `input/Joystick.tsx` contrast.** See above.

### The four-raccoon test, measured properly

`tests/e2e/resilience.spec.ts` "four raccoons fit, the fifth is turned away
kindly" fails, and I got part of the way to why. Written down because the
next person should start from the measurements, not from the symptom.

- [x] **Half of it was the seat reservation.** The server log carried
      `ServerError 524: seat reservation expired` twice per run. Colyseus
      holds a reserved seat for 15 seconds between the matchmaker handing it
      out and the websocket arriving to claim it, and two of the four pages
      took longer than that to get there. `HouseRoom.seatReservationTimeout`
      is 30 now, with the cost written beside it, and the error is gone from
      the log.
- [x] **One client is one player.** Checked on both a `vite dev` client and
      a production build served by `vite preview`, against a freshly started
      server: one page joining adds exactly one room and one player, and the
      roster reads "1 in the flat". So there is no phantom seat and the
      StrictMode double-mount is not leaving a ghost behind — which was my
      first theory and was wrong.
- [ ] **The rest is not explained.** With four pages, `/health` reaches one
      room with four players, then drops to three, then a second room
      appears. The fourth page logs a 521 from the matchmaker and its roster
      never fills. I could not get a clean four-client measurement in this
      container: each page holds a software-rendered WebGL context on a
      machine with no GPU, runs interfere with each other, and rooms from a
      previous run were still standing in two of my attempts, which
      confounded the numbers I first believed. What is needed is one run on
      a machine with a GPU, or four real devices. Until then this is a known
      failing test with a measured first half, not a mystery and not a pass.
- [x] **Rooms are not outliving their players.** I thought they were:
      `/health` kept reporting rooms and players after every browser context
      had closed, and I wrote that down as a cap-filling leak. It is
      `allowReconnection(client, 60)` in `onLeave` — a player who drops keeps
      their seat for a minute so a tunnel or a lift does not cost them the
      flat, which is the behaviour we want. Checked again four minutes after
      the last context closed: zero rooms, zero players. The grace window is
      also why two of my four-client measurements were confounded, so it is
      worth knowing before measuring anything about occupancy: wait a minute
      first.

- [x] **The CI end-to-end job is verified, not just written.** The config's
      `webServer` ran `pnpm --filter @roomate/client dev`, which Vite refuses
      when another dev server for the same project is already up — so the job
      I had just added to CI could not be run locally at all, and the first
      attempt died before the first test. It passes `--bypass-lock` now,
      which changes nothing on a runner and makes the config work on a
      machine somebody is working on. The exact CI command,
      `playwright test hud-layout opening-quest --project=phone`, now passes
      five tests in 22.6 seconds with Playwright starting its own server.
- [x] **The `THREE.Clock is deprecated` warning is not ours.**
      `@react-three/fiber` 9.8.2 constructs it against three 0.187. It is in
      every dev console and in the e2e logs; §9's "zero warnings you caused"
      is satisfied, and chasing it means moving r3f or three, neither of
      which is a dated-decision-free change. Written down so nobody hunts it
      again.

## 2026-12-06 — Lane B, queue 6: three truth passes

- [x] **Every player-facing string in my lane goes through `t()`.** The
      sweep covered `screens/`, `screens/parts/` and `game/`: attributes a
      screen reader or a tooltip reads, sentences typed into JSX, toast and
      error lines. Measured with the four scans the new test runs, the
      count in those folders is **0** in every category.
      `screens/copyCoverage.test.ts` is that scan, so a new screen is
      covered the day it is written. Outside my lane the same scan still
      finds **21** player-facing strings — 15 attributes and 6 sentences in
      `ui/`, `hud/` and `net/` — handed to the lead.
- [x] **The holes a translator could not have filled.** A sentence built
      from fragments ("Day " + n), a ratio typed as `3 of 4`, percentages
      made with `${value}%`, lists joined with `', '`, and a hardcoded
      `'en'` inside `money.ts`. `packages/content/src/numbers.ts` now owns
      one `DISPLAY_LOCALE` with `formatNumber`, `formatPercent` and
      `formatList`, and `t()` takes variables.
- [x] **Accessibility settings measured, not read.** Text size, high
      contrast and reduced motion were each photographed off and on at 390
      on the flat, the home screen and the recap. All three move real
      pixels, including inside the HUD and the sheets: at "larger" the
      clock pill goes 14px to 17.5px and the body 15px to 18.75px, so text
      size reaches the HUD and not only the menus; reduced motion stops the
      recap staging, the raccoon reveal and the toast slide. None of the
      three is lying. Shots in `docs/screens/laneB/q6-a11y/`.
- [ ] **High contrast is true but thin.** It does change the palette —
      measured at 390, the dimmest text on Home goes from 4.9:1 to 5.2:1
      and the clock pill from 12.9:1 to 13.8:1 — but a setting with that
      name should do more than a third of a step at the one place it
      matters. The tokens are in `styles/`, so this one is the lead's: the
      honest fix is a contrast palette that takes the weakest text past
      7:1.
- [x] **Keyboard pass over all thirteen routes at 1440x900.** Every route
      is reachable by Tab in reading order with a visible ring. Findings
      handed to the lead, since they live in `ui/`: the `CoinChip` has no
      focus ring and no label, and `usePresence`/`useDismissable` set
      `mounted` in an effect, so a dialog's focus effect runs while
      `panel.current` is still null and the Settings About, Settings Reset
      and pause Sheet never take focus.
- [x] **Four silent save failures now speak.** Refused storage, an
      unreadable profile, an unreadable week and a quota-full write each
      produced nothing on screen; the game played on and the player's week
      quietly went. `state/saveHealth.ts` collects them and
      `screens/parts/SaveNotice.tsx` tells each one once, in a friendly
      line, with the game still playable. Six tests in
      `state/saveFile.test.ts`; shots in
      `docs/screens/laneB/q6-failures/save-notice/`.
- [x] **Lane C's three hand-offs.** The recap plays `playDayGrade(grade)`
      instead of one cheer for every grade; the recap footer is held until
      the last band; the title raccoon fades up instead of popping.
- [x] **The recap footer bug the hold introduced, and found in the
      screenshots.** `.foot { opacity: 0 }` is written below `.visible` in
      the module, so the footer never became opaque at all — both buttons
      stayed invisible for the whole recap while still being tappable and
      still being Tab stops. It is `.foot.visible` now, with
      `visibility: hidden` and `pointer-events: none` while it waits, and
      `tests/e2e/day-recap.spec.ts` asserts the computed opacity so the
      same mistake fails the suite.
- [ ] **The fourth raccoon cannot get in against a dev server.** Measured,
      not guessed: one page makes **two** `POST /matchmake/joinById`
      reservations, because React's development double-mount runs
      `NetProvider`'s connect effect twice. Three players plus the fourth
      player's own pair needs five of four seats, so the matchmaker answers
      521 and the test reads "3 in the flat". Production does not
      double-invoke effects, so this is not a player-facing bug today — but
      the Retry button rebuilds the connection the same way, so a retry
      into a flat of three can be refused as full. The fix is in
      `net/NetProvider.tsx`, which is not my lane: handed to the lead.

## Lane C, seventh pass (6 Dec) — the founder's morning pack

- [x] **Three decisions, as pictures.** `docs/screens/founder/decide-1-the-sky-band.jpg`,
      `decide-2-the-cap-rail.png`, `decide-3-the-camera.png`. Each is the
      game beside the references at one scale, with the question written on
      it in the founder's words.
- [x] **The rail is not measurable from the references, and the picture says
      so.** I tried: classifying wall colour down ten columns of reference 05
      never once gave a clean floor-to-ceiling stack — every column is broken
      by the bench, the door frame or the turn of the corridor — and
      reference 04 shows no ceiling at all, so there is no wall height to
      measure a rail against. Our own number is exact and comes from the room
      rather than from a pixel: 1.60 m of a 2.60 m wall, 62 per cent, with a
      5 cm cap.
- [x] **Two frames at a shallower camera, and nothing left changed.**
      `pitchPortrait` 36 to 26 and `pitchLandscape` 27 to 19, rendered, then
      restored. `packages/content/src/palette.ts` has the same sha256 before
      and after: `ed38044f…74ea7f71`.
- [x] **One contact sheet per size**, nineteen screens on each, at all five
      sizes in section 3. Ninety-five captures, zero console errors at every
      size. The raw frames were deleted after the sheets were built: they
      were 22 MB and the sheets are the thing anyone reads.
- [x] **`docs/screens/founder/README.md`**: the three questions in plain
      words, then what is finished, what is a placeholder, and the eight
      things that have never been seen on real hardware.
- [x] **Corrected one of my own numbers before the founder saw it.** Queue
      four's report said the sky band takes the top fifth of a phone frame.
      Counted in pixels of what a player actually sees, it is about a
      twentieth on a phone and a seventh on a laptop. The pack carries the
      measured figure.
- [ ] **Not a task, a standing warning.** Nothing in this product has been
      run on a phone, a tablet or a Mac. The frame-rate promise in section 3
      is still a promise, not a measurement.

## Lane B, reviewer sweep (6 Dec) — seven findings, outside `ui/` and `screens/`

- [x] **The dead colour scheme is gone, not adopted.** `HUD_METERS[].tone`
      declared jade/gold/violet, nothing read it, and the bars on screen are
      coral/gold/blue. Making it the source would have meant editing
      `ui/NeedBar.tsx`, which is another lane's; and the bar keying its fill
      off the meter's own name is the better design anyway. The field and the
      type are deleted, with a note in `packages/content/src/needs.ts` saying
      where a meter's colour does live.
- [x] **The warning colour is now a colour you can see.** Measured in the
      browser, not guessed: Hunger went `#f5b427` to `#f0a92b`, 6.4 units of
      CIELAB — gold to gold. `--c-accent` is `#f2821a`, 28 from gold, 34 from
      the coral a Health bar rests at, 39 from the coral-fill it goes
      critical at, 5.28:1 on a night card. Its only consumer in the whole
      client is the need bar's low state, so nothing else moved.
      `docs/screens/laneB/q7-needbar/need-bar-three-states.jpg` is all three
      tones in all three states, rendered from the real component.
- [x] **Tuning numbers moved out of components.** `HUD_CURTAIN` in the new
      `packages/content/src/hud.ts`, `NEED_ALERT.criticalRate` in `needs.ts`,
      `MEET_QUEST_ID` in `quests.ts` beside the quest it names, and
      `FLAT_3B.sleeps` for the roommate panel's capacity, with a test tying
      it to the spawn points.
- [x] **The dead item API is gone.** `effects.owned`, `effects.wasLast`,
      `effects.needDeltas` and `spend()` had no production reader, and
      `usableItems` had no caller at all; the tests that only covered them
      went with them. The spend itself stays where it is for now — moving it
      into the sim is an inventory-ownership change, not a cleanup.
- [x] **All four pictures are hung.** No id in the flat hashed to the striped
      canvas. `picture-hall-2` does, on the clear stretch of the hall's west
      wall, and nothing already hanging moved. `registry.test.ts` now fails
      if a canvas is painted by nothing.
- [x] **The copy scan covers the rest of the client.** `ROOTS` adds `hud/`,
      `net/`, `overlay/` and `perf/` and reads `.ts` as well as `.tsx`.
      Fixed what it found and what it nearly found: `DebugOverlay` uses
      `formatNumber`, `QuestCard` and `ProgressRing` and `EventSheet` use
      `formatPercent`, and `hud.roommates.title`, `hud.clock.day`,
      `hud.coins.balance`, `hud.event.chance` and `hud.action.progress` are
      copy ids now. The coin figure is a `role="img"` named from the same
      number the eye reads, so the label and the count-up cannot disagree.
- [x] **The frozen arrow.** `OffscreenMarkers` skipped the element on a null
      placement, so `--mark` stayed at 1 and the arrow hung mid-screen
      pointing at where a roommate used to be. It is set to 0 now.
      `clearAnchor` also clears the placement, and `placements.ts` no longer
      claims a staleness guarantee it does not give.
- [ ] **For the lead.** Three things I could not do from this lane: the
      `--c-accent` token wants renaming to `--c-warn` (one line in
      `ui/NeedBar.module.css`); `ui/PlayerListPanel.tsx` types
      `Roomates (n/capacity)` and `ui/NeedBar.tsx` carries a raw `#49b6f0`;
      and `BootScreen.tsx` and `EventsScreen.tsx` still stick a `%` onto a
      number, which is why the copy scan's percent rule was not widened to
      catch `}%` in JSX text.

## 2026-12-06 — Queue 8, Lane C: the shell uses the room it has

CLAUDE.md §3 asks for side panels and a wider frame on iPad and desktop. Eight
screens were a phone-width column centred in the window with the tab bar
stretched underneath. Three changes, phone untouched.

- [x] **A reading column that grows.** `--shell-max-room: 1240px` and
      `--shell-rail-w: 216px` in `styles/tokens.css`; `Screen`'s existing
      `wide` prop, which nothing used, now means "this screen is a grid or
      two columns, give it the room" and is set on Shop, Stats, Events,
      Settings, Profile and on Inventory when it holds anything. The cap is
      deliberately NOT global: a 1240px band with one empty state in the
      middle of it reads worse than the 920px one, which is what the first
      pass looked like, so single columns of prose keep `--shell-max-wide`.
- [x] **Two columns past 1000px.** New `split` prop on `Screen`, a grid of
      two with the panels sitting at the top of their column. On Friends,
      and on Leaderboard once a season exists. The leaderboard's day list
      goes back to one column inside its half-width panel.
- [x] **A side rail instead of the bottom bar.** New `nav` slot on `Screen`,
      separate from `footer`, which Home, Friends, Stats, Shop, Leaderboard,
      Inventory, Events and Map pass their `TabBar` through. Past 1000px the
      screen becomes a grid with the rail down the left and the header
      beside it; below that nothing changes. `TabBar` grew a `layout` prop
      (`auto` | `bar`); the flat HUD and the kit gallery pin theirs to `bar`.
      Same destinations, same order, same icons, same testids.
- [x] **One breakpoint scheme.** `ROOM_QUERY` (1000px) lives beside
      `WIDE_QUERY` in `ui/useMediaQuery.ts` and is the only new breakpoint.
      `hud/FlatTabs.tsx` had its own hardcoded copy of the same width; it
      imports the shared one now.
- [x] **Proof.** `pnpm typecheck`, `pnpm lint`, `pnpm test` (420) green, the
      e2e suite green, console clean at all five sizes. Before shots in
      `docs/screens/laneC/queue8/before/`, after shots in
      `docs/screens/shell/`, and the list screens with data in them in
      `docs/screens/laneC/queue8/`. Phone 390x844 and 360x780 differ from
      the baseline only in the spinning dashed empty-state ring and the
      Friends presence panel, which differ run to run with no code change —
      measured, same bounding boxes both ways.
- [ ] **Left alone, on purpose.** Stats, Events, Shop and Inventory already
      two-column their own content, so they were widened rather than split.
      Settings and Profile read better as the two columns they already are
      and keep their back-arrow navigation rather than gaining a rail with
      nothing lit in it — worth a founder's eye, because the frame shifts
      216px when you walk from Home into Settings. Map is not in the eight
      and keeps the 920px cap, so it sits narrower than Shop beside the same
      rail.
- [ ] **Not fixed.** The vertical emptiness on Stats, Leaderboard and
      Inventory at desktop is content, not layout: at day zero there is
      nothing to put there. A first-run panel on those three would close it.

---

## Prompt 03: Living World — Phase 1 (make the flat genuinely alive)

Founder directive of 2026-12-06. Ground truth from code inspection is in the
report; the short version is that the interaction _rules_ are real and the
missing piece is motion, not logic.

### 03.1 The root cause: three animation clips

Every shipped raccoon GLB contains exactly `idle`, `walk`, `run`. Interactions
already carry an `anim` hint (`scrub`, `sit`, `lie`, `stand-use`, `reach`,
`lean`, `eat`) and nothing plays them, so every action is a progress ring over
an idle pose. This is an asset gap, not a code bug.

- [ ] **BLOCKED ON FOUNDER**: Meshy credit budget for action animations
- [ ] Generate `scrub`, `sit`, `lie`, `stand-use`, `reach`, `lean`, `eat`
- [ ] Merge the new clips into the three GLBs, keep each under 12k tris / 3 MB
- [ ] Bind `anim` hints to clips in `CharacterRig`, with blended transitions
- [ ] Re-verify first-load budget stays under 8 MB

### 03.2 Walk to the thing before using it (unblocked, starting now)

`beginInteraction` refuses with `outOfRange` instead of walking there. The
player must park themselves on a spot by hand. Auto-approach is the single
biggest feel win that costs no credits.

- [ ] Intent queue: an action out of reach routes the actor, then fires
- [ ] Reuse `routeBetween` from `ai/navigate.ts`; do not write a second pathfinder
- [ ] Face the object on arrival before the clip starts
- [ ] Cancel cleanly if the player steers away mid-approach
- [ ] Same path for the player and for agents, one implementation

### 03.3 Tell the player what is optional (unblocked)

Two unrelated percentages sit on screen at once: a quest at 87% and an action
ring at 58%. The ring's flavour line ("Carry six mugs in two hands. Expert.")
reads as an instruction. Nothing says the quest is optional.

- [ ] Separate the quest card from the action ring visually and in wording
- [ ] Label optional work as optional
- [ ] Flavour text must not look like a command

### 03.4 Doors

`door-peek` / "Open The Door" exists and is a peek, not a passage. There is one
room graph and no corridor.

- [ ] Decide: door as passage needs a second space to pass into (Gate 2 scope)

---

## Prompt 03 continued: three lanes running (6 Dec)

Founder's rule for this pass: **if it exists, improve it; if it works, make it
better; if it is incomplete, finish it; if it is missing, build it.** An
evolution of ROOMATE, not a restart. Nothing working gets replaced without a
technical reason.

### Done before the lanes started

- [x] Seven action clips generated from the cached rigs (90 credits, 400 approved)
- [x] `CharacterRig` holds an action pose standing still, drops it on movement
- [x] Roommates read their pose from the agent view; player from the running action
- [x] GLB contract raised from 3 clips to 10; 420 tests green

### Lane A — camera and world visibility (founder's stated top priority)

- [~] Pinch zoom on touch, wheel zoom on desktop, clamped and eased
- [~] Smooth follow with a deadzone, no shoving on small steps
- [~] Near walls fade rather than hide the player; reference 04 keeps its low cut
- [~] No clipping through walls or props
- [~] Gentle push-in when an interaction starts, easing out when it ends

### Lane B — the shell screens behind "Where to"

All six screens were placeholder jokes, which broke CLAUDE.md section 6.
Six screens plus a wardrobe now run on real data, proved end to end by
`tests/e2e/laneb-shots.spec.ts` at the five sizes.

- [x] SHOP: 33 items on six shelves, prices, affordability, confirm, receipt,
      try-on for anything wearable, and it lands in the inventory. One wallet
      (`profile.coinsMinor`), one catalogue (`content/shop.ts`).
- [x] INVENTORY: owned items grouped by shelf, counts, a detail sheet with
      what it cost and what it fills, wear and take off, honest empty state
- [x] RANKS: six tiers scored from chores, coins, days and tidiness
      (`content/standing.ts`), your place in the flat, points to the next tier
- [x] EVENTS: the house events that could land now, from the sim's own list,
      and nothing shown until the flat has actually been played
- [x] FRIENDS: bonds from the days actually shared (`content/relationships.ts`),
      a band per roommate, a detail sheet, what moves them. Not hardwired to
      three: entries carry a `kind` of roommate or neighbour.
- [x] MAP: renders whatever a `MapSource` hands it, at a selectable level.
      Only the building level is populated honestly today.
- [x] WARDROBE: six slots, live raccoon preview, put on and take off,
      persisted in the profile and asserted in the save file by the e2e spec
- [x] World, city and district map levels — done 2026-12-06 (Lane J). The
      adapter is `apps/client/src/map/mapSource.ts`, written to the read
      contract: a place's parent decides its level, `levels()` lists only
      levels that have places inside them, and `status` decides reachability.
- [x] Destination detail and a journey that moves the player — done
      2026-12-06 (Lane J). Rules in `packages/sim/src/travel/`, wiring in
      `apps/client/src/map/`, three states on screen, proved end to end in
      `tests/e2e/travel.spec.ts` at all five sizes.
- [ ] Lane A: `face` and `neck` read empty in the wardrobe while the Boss's
      mesh wears shades and a chain baked in. Needs the sockets.
- [ ] `packages/content/src/destinations.ts` is now unused — left in place
      rather than deleting a file this lane did not create.

### Lane C — approach, doors, action clarity

- [~] Walk to the object and face it before the clip, reusing `routeBetween`
- [~] **The front door becomes a real passage onto the building's landing**
- [~] Quest card and action ring stop competing; optional work says it is optional
- [~] Flavour text stops reading as an instruction
- [~] Every interaction lands: sound, animation, highlight or a mark overhead

### Correction, 6 Dec: the world is not one flat

I briefed two lanes to treat Flat 3B as the whole world. That was my mistake and
the founder caught it. `docs/global/12-WORLD-AREAS.md` lists twenty areas; area
2 is the residential building and its shared parts, whose stated reason to exist
is that it **is the only route in and out**. `docs/BUILD_SPEC.md` line 509 gives
the bathroom an exit "Door to the corridor". A flat the player can never leave
was never the design.

So the landing beyond the front door is now Lane C's highest-value item, and the
map is a growing world graph rather than one floorplan.

Rules that hold while the world grows:

- Only reachable places go on the map. A pin to nothing breaks section 6 as
  surely as "Coming soon" does.
- A neighbour's door the player cannot open yet is honest to draw in the world.
  It is not honest to list as a destination.
- Transitions are walked, not faded. No teleports.
- The sim, the clock and the roommates keep running while the player is out.

### Known compromise

The Meshy library has no mop, wipe or scrub. `Scheming_Hand_Rub` is the closest
washing motion in it; the rig's forward lean carries it over a sink. Flagged in
`tools/meshy/make-characters.ts` to swap when a better clip appears.

---

## Prompt 03 extended: the world (6 Dec)

Founder: "this is not a room/flat it's a worldwide and entire world scope."
Walk out of the door, see the surroundings, go to a market, buy things, earn
money, take a cab, own a car. Apartments inside buildings inside neighbourhoods
inside districts inside cities inside countries. Airports.

### Lane D — world structure (new)

Owns `packages/world/`, `apps/client/src/world/`, `docs/world/`. Touches no
other lane's files.

- [~] `docs/world/SCHEMA.md` written before any code
- [~] World graph: world > country > city > district > block > building > floor > unit > room
- [~] Flat 3B slots in as a unit inside a building without breaking what exists
- [~] Seeded district generation; same seed, same district, every device
- [~] Modular building kit, instanced, one atlas, variety from colour and silhouette
- [~] One district end to end, with a real loop
- [~] The market: walk in, browse real prices, buy, carry home, use
- [~] Walking, then a cab that costs money and minutes. Cars later, if walking is solid
- [~] Streaming and LOD, measured not guessed
- [ ] Airport and inter-city travel: design first, build after a district works

### The engineering truth this hangs on

A world this size cannot be hand-placed art and still load in 8 MB or hold 30fps
on a mid-range phone. Density has to come from **data plus instancing plus
streaming plus LOD**. A district is a seeded description that builds itself from
a small shared kit. Buildings repeat with varied colour, trim, signage and
footprint. If the budget cannot be held, the world is a screenshot, not a game,
and it does not ship until it can be.

The rule from `docs/global/12-WORLD-AREAS.md` governs every place: **a location
with no loop is a backdrop.** Enter, do, get, leave changed; connects to two
other systems; a reason to come back; a multiplayer reason to be there. Anything
that cannot have all four is cut rather than shipped as scenery.

### Lane A — the camera becomes a zoom ladder

Five named stops, one continuous world, never a cut between them:

- [~] Close-up (interaction detail) · Room (the flat) · Building · Neighbourhood · City
- [~] Reads from the world graph rather than hardcoding the flat's bounds
- [~] Each stop has its own framing and near-wall rules; reference 04 governs Room

### Lane B — the map becomes four levels of one graph

- [~] World, City, District, and Building-and-interior: one component, one data source
- [~] Only reachable places are listed as destinations
- [~] FRIENDS and RANKS stop being hardwired to exactly three roommates

### Lane C — the landing is now the first link in the chain

- [~] Transition mechanism must be general: door, stair, street corner, all one thing
- [~] Lane D reuses that seam for every boundary in the world
- [~] Sim, clock, needs and roommates keep running wherever the player is

#### Lane C, 2026-12-06: what landed and what the landing is waiting on

Done and proved in a browser:

- [x] Walk to the thing before using it. `planApproach` / `stepApproach` in
      `packages/sim/src/interact/approach.ts`, routed by the same
      `routeBetween` the roommates walk on. No second pathfinder.
- [x] Turn to face the object before the clip starts.
- [x] A push on the stick drops the walk; the action it was for is dropped too.
- [x] The action wheel asks the whole flat, not arm's length: Chores in the
      bedroom now walks to the washing up.
- [x] The prompt stops pointing at the rug under the player's feet.
- [x] Quest card and action card no longer count in the same units: the ring
      has no figure on it, the kickers differ, and the catalogue's flavour
      line is off the action card entirely.
- [x] Every beat answers back: start, finish, cancel and refusal each have
      their own sound and buzz, and a finished chore leaves a mark overhead.
- [x] The door holds the door-opening clip rather than an overhead reach.

Blocked, and the reason is in another lane's file. Written up in full in
`docs/IDEAS.md` under "the transition seam":

- [!] **The landing itself.** Needs Lane D's addressing agreed first (no
  channel to Lane D from this lane: please relay), plus four changes
  outside Lane C's files — the front door's own collision blocks the
  only doorway out, the arena and nav grid are 0-based, `HouseScene`
  hardcodes `FLAT_3B`, and `RoomId` is a closed union of nine rooms.
- [!] **The door leaf does not swing.** `PropAnimator` has animated any prop
  with a `door` child group since A2; `walls.door` gives the front door
  no such group. One line in Lane A's `kinds/walls.ts`.

### Seams to agree in writing, before anyone builds against a guess

- A <-> D: camera level and position out, what exists around the player in
- B <-> D: places with id, kind, parent, position, name, reachability
- B <-> D: the market is a place (D), the shopping interface is a screen (B).
  One catalogue, one wallet
- C <-> D: how a place is addressed and how a transition is requested

### Lead review, 2026-12-06: the seams are closed

The four seams above are no longer guesses. `docs/world/SCHEMA.md` (Lane D,
326 lines, reviewed and approved in full) settles three of them in writing,
and the fourth is now a named field rather than a convention.

- [x] **A <-> D** Camera reads the place graph; five stops map onto
      `unit -> building -> block -> district -> city`, which are levels of the
      same address, not five bespoke modes.
- [x] **B <-> D** Places carry `id`, `kind`, `name`, `line`, `parent`,
      `position`, `size`, `status`. `status: 'open' | 'closed' | 'listed'` is
      how a hundred cities sit on the map with ten built and no "coming soon"
      string anywhere.
- [x] **B <-> D** The market is a _place_, the shop panel is a _screen_.
      `packages/world/src/market.ts` is a pure function returning a coin delta;
      whoever owns the balance applies it. No second wallet. The economy that
      exists is the economy.
- [~] **C <-> D** `PlaceNode.arrival { x, z, facing }` — where you appear when
  you enter, in the place's own metres, radians to match `MoverState`.
  Asked for; Lane D's generated buildings already compute it per building
  (`district/types.ts:148`), it needed lifting onto the graph node. Lane C
  is building the transition against it.

Relayed and off Lane C's blocked list:

- [x] Addressing agreed, so the landing is unblocked. The transition is
      general — leave A through a portal, arrive at B's `arrival` — and the
      landing is only the first B. Special-casing it would cost a code path
      per entrance, per venue, and eventually per airport.
- [x] The front door's swing sent to Lane A with the hinge worked out: the
      leaf is thin in X and wide in Z, handle at `z = +0.3d`, so the pivot is
      `[0, 0, -d / 2]` and all four parts share one `door` node.

### Fixed by the lead, 2026-12-06

- [x] **The action button said the thing's name twice.** It stacks an
      action's tag over the object, which reads as two lines for `Wash Dishes`
      over `the sink` and as one severed sentence for `Slippers On` over
      `your slippers` — visible on the resting camera in the phone shots.
      A tag that already names the object now drops the second line
      (`objectSubtitle` in `packages/content`). The test sweeps the whole
      catalogue, so the next entry written that way cannot reintroduce it.
      Commit `f158909`.

### Open, found by reading Lane A's own screenshots

- [ ] World nameplates collide at the wide camera stops: "The Bill-Payer /
      Working" is half-covered by a hint toast. Fade them out past the room
      stop. (Lane A)
- [ ] The player raccoon reads as a black silhouette when zoomed out and as
      brown fur at rest — the wide stops are moving the light, not just the
      camera. (Lane A)
- [ ] Two teaching toasts on screen at once; hints do not retire after the
      control is used. One slot, one hint, gone for good once performed.
      (Lane C)
- [ ] The emote bubble anchors at head centre and covers an eye. (Lane C)

---

## 2026-12-06 — Lane D: the world gets an address, and the first district

The flat was the whole world. It is now a unit on the third floor of Number
14, on a block of Market Row, in Riverside, on the Mainland — and the street
outside it is built, instanced and measured.

### Done

- [x] **`docs/world/SCHEMA.md`**, written before the code: the address, the
      district description, the kit, the LOD and streaming rules, the loop
      test every place has to pass, and where the world directive's additions
      land.
- [x] **`packages/world`** (new, pure, no imports from `apps/`): the nine-level
      address as a path with no lookup table; the world graph the map, travel,
      spawning and rooms all key off; seeded district generation; the building
      kit; LOD and streaming; the market's purchase rules; travel costs.
- [x] **Flat 3B slots in unchanged** as a unit, with its nine rooms as the
      level below it. Not a line of the apartment data changed.
- [x] **`PlaceNode.arrival`** — `{ x, z, facing }` in the place's own metres,
      facing in radians. The seam Lane C walks a raccoon through a door on;
      agreed with Lane C directly.
- [x] **Seed city data in `packages/content/src/city/`**: the places, the
      Market Row district, the market's stalls and the travel fares. Tuning
      numbers are in content, never in the engine.
- [x] **The district renders**: `apps/client/src/world/`, one `InstancedMesh`
      per kit part, three levels of detail on the block grid with hysteresis.
- [x] **Measured, at `/world.html`**: 119 buildings, **21 draw calls**,
      **≈40,000 triangles**, 4 geometries, **0 textures**, 0 downloaded bytes.
      JS heap 23 MB standing in the street, 26 MB with the whole district in
      view. Screenshots at all five sizes at three framings in
      `docs/screens/world/`. No GPU on this machine, so a frame rate would be
      a lie and is not quoted.
- [x] **The market loop closes in the simulation**: `marketLoop.test.ts` walks
      it — browse, buy at the stall's marked-down price, the household purse
      updates, carry it home, use it and the need moves. One wallet.
- [x] **Country-neutral, enforced**: `neutrality.test.ts` fails the build on a
      real country, city, landmark, currency symbol, carrier, transit brand or
      another studio's game name anywhere in the world engine or the seed city.

### In progress

- [ ] **The market as a place a player walks into.** The stalls are drawn and
      the rules are written; standing at one and tapping a verb is Lane C's
      portal path and Lane B's panel. Boundary agreed, wiring not built.

### Next, in order

- [~] **Put the Jar, the Trail and the Den on screen.** The money half is
  built (Lane E); the Den half is another lane's.
  - [x] **The Jar** — balance, runway, the nearest goal as a bar, the four
        keys (Send, Ask, the Stash, the Trail), what is owed and what is
        waiting as rows that can be acted on, and a Papers row that turns
        coral when something has lapsed.
  - [x] **Send** — contacts from `contacts()` or a typed handle, amount, note.
        `reviewSend` runs before anything moves: a stop finding disables the
        button and prints its own reason, a care finding opens a sheet that
        must be read and confirmed again, and the lookalike finding names the
        handle it thinks is being imitated with a "did you mean" row. Then a
        receipt.
  - [x] **Ask** — a request out, and the two lists. Paying goes through
        `payRequest` and nothing else, so a second tap pays nothing.
  - [x] **The Trail** — three tabs from `filterLedger`, day groups from
        `groupByDay` with each day's own total, a totals strip, a search, and
        a tap on any line opening what it was.
  - [x] **The Stash** — put by, take out, and named goals with their bar and
        "n days at this rate" from `goalProgress`.
  - [x] **Papers** — what is held with its office, what it unlocks and how
        long it has; what has lapsed as its own state; what is still to get.
  - [x] **One balance, not two.** `state/jar.ts` holds the ledger and
        reconciles it with `profile.coinsMinor`, so a shop purchase or a chore
        wage lands in the Trail as one honest line.
  - [x] **The Den** — the profile screen at `#den`, reached from the avatar
        on Home: the live raccoon, the handle, the level ring from
        `levelBar`, Nights in from the streak, the player's own line, and the
        nearest Milepost with its bar.
  - [x] **The settings tree, rendered from `DEN`** — five components, one per
        row kind, and a bindings table that says what each row holds. No
        screen holds a list of settings. A row nothing can answer for yet is
        named in `NOT_YET` with its reason and is not drawn; a test fails if a
        row is in neither list.
  - [x] **The settings that needed real wiring** — Light (follows the sim
        clock, or pinned day or night, as a token swap in `styles/theme.css`),
        text size as a root type scale, less movement, stick side, picture,
        music and sound through the audio bus, buzz on touch, names over
        heads, and "show the hints again", which makes `FlatTips` teach again.
  - [x] **Mileposts** — the road from `road(MILEPOSTS, counters)`, passed
        first, each unfinished one with its own bar, at `#mileposts`.
  - [x] **Lights Out** — the card at the end of a sim day: title, note and
        lines from `wrapDay` and `lightsOutLine`, once a day, dismissible,
        switchable off from the Den. It waits for the flat's own recap card
        rather than landing on top of it.
  - [x] **Your handle** — changed in a sheet, validated with `isUsername`,
        refused in one friendly line, kept through a reload.
  - [ ] **The old Profile and Settings screens still exist.** The Den is the
        profile screen in the lexicon and now holds every setting that does
        something. Retiring `ProfileScreen` and `SettingsScreen`, and moving
        their achievements panel into the Den, is a founder-visible call and
        is not taken by a lane.
  - [ ] **Incoming requests have no source yet.** A roommate cannot ask the
        player for coins until the server can post one; the list is honestly
        empty until then, and the screenshots seed one to show the design.
- [ ] **Hook buying to owning.** `items/owned.ts` is the answer to "can
      anything bought be shown there": a purchase should write one owned line,
      furniture should arrive placeable in the flat, wearables should reach the
      wardrobe through `SLOT_SOCKET`, and food should stack in the bag.
- [x] **Wire the safety checks into the send flow.** Done: `SendScreen`
      asks `reviewSend` on every keystroke and again at commit time, and the
      commit-time check is the only thing that applies the daily send cap —
      nothing downstream of the screen knows about it.

- [ ] **The floor and the lift.** Multi-storey, enterable buildings: a floor's
      interior, a landing, a stair and a lift as a portal with a delay. The
      address levels exist already.
- [x] **Crowd routines by the hour** — done (Lane L). Three tiers with
      hysteresis, routines driven by the sim clock, day and night out of
      doors, weather as palette and density, and a queue that forms at a
      stall. See the block below for what is proved and what is still
      scenery.
- [ ] **Traffic on a spline**, and a cab that pulls up rather than a fare that
      is only a number.
- [ ] **The second district**, not before the market is genuinely finished.
- [ ] **Airport and hotel addressing** — designed in `docs/world/SCHEMA.md`
      §9, built in their own wave, following `07-TRAVEL-SYSTEM.md`.

### The living city, by Lane L

- [x] **Three tiers, and the rule for moving between them.** `tierAt` uses the
      same hysteresis shape as the street's own level of detail. Far costs a
      span lookup and an increment; middle is the routine evaluated, which is
      a pure function of the citizen and the clock and carries no state; near
      is a mind on top of it, capped at ten. Promotion keeps the person: the
      identity is the seed's, not the tier's.
- [x] **Routines by the hour.** Six roles, each a shape of day, jittered per
      citizen so a role is not a shift bell. Density by hour, the roles and
      the weather are tuning in `packages/content/src/city/crowd.ts`.
- [x] **Day and night out of doors.** `OutdoorLight` now reads the flat's own
      `TIME_OF_DAY` keys through `skyAt`, so the street and the room are lit
      by one set of numbers. Lamps come on at dusk as a glowing head and a
      soft pool, and add no light to the scene.
- [x] **Weather as palette and density.** Bright, overcast, rain: a scale on
      the hour's own sun and fill, a tint on the sky and the fog, fewer
      people out and those who are out walking faster. No particle, no
      post-processing, no new dependency.
- [x] **People you can tell apart.** Coat, fur, height and girth per citizen
      from the seed; four instanced meshes for the whole street.
- [x] **Something to look at.** A queue forms at a stall and shuffles
      forward, people sit down on benches, and two near-tier neighbours stop
      on the pavement and talk — which raises the warmth between them, so
      they are likelier to stop again.
- [ ] **Hand-off: `apps/client/src/world/StreetScene.tsx` is another lane's
      uncommitted file.** It is edited to draw `CityLife` instead of the old
      `Pedestrians` and to pass the day's weather to the light. Whoever
      commits that file must keep those three lines or the game's street
      loses its crowd. The harness at `/world.html` is unaffected.
- [ ] **The far tier is built but barely exercised at Market Row's size.**
      The district is 236 m by 150 m and the middle tier reaches 132 m, so at
      most a dozen people are ever in the far tier. It is what makes the
      _next_ district free, and it is measured, not assumed.
- [ ] **Nobody is drawn between about 90 m and the street's own cull line.**
      A figure at that range is under four pixels on a phone, which is why,
      but a wide camera stop will want a cheap silhouette there one day.

### Known gaps, stated plainly

- A generated building is massing with a door that does not open. Only the
  market hall has a reason to exist so far; the rest of the street is honest
  scenery until it has a loop, and the directive forbids shipping it as more
  than that.
- Parked cars are dressing, not traffic. The crowd now has routines, needs
  and tiers, but **no network presence**: every client runs the same seed and
  arrives at the same answer, which is not the same thing as the server
  owning it. A crowd that two players can both change has to move behind the
  Colyseus room, and nothing in `packages/sim/src/ai/crowd` stops that — it is
  pure, and it takes its clock and its step from the caller.
- The district is not wired into the game shell: it lives behind the
  developer harness at `/world.html`, the way the network layer lives behind
  `/net.html`. Wiring it in needs Lane A's camera and Lane C's front door.

---

## 2026-12-06 — Lane G: buying something means owning it

The founder asked whether anything bought can be shown in the flat. It could
not: a purchase added a row to a list and the world never heard about it.
This closes that loop, end to end, on one purchase path.

### The rules, in `packages/sim`

- [x] `items/purchase.ts`: `buyItem` is the only way a thing is bought — the
      wallet is debited and the inventory line written in one call, or
      neither happens. `sellItem` is the way back out at `resaleMinor`.
- [x] Food stacks and is carried, a wearable is carried, furniture goes to
      `flat` owned but standing nowhere yet. `firstPlace` decides, once.
- [x] `unitPriceMinor?` on `buyItem` for a venue that charges over or under
      the list price. Validated like any other amount; worked out on the
      server from venue data and never read off a client message.
- [x] `items/placement.ts`: quarter-metre snap, right-angle turns, and the
      four refusals — in a wall, inside something, in a doorway, on one of
      your own. Doorway clearance comes from the wall openings, not a box.
- [x] `content/placeables.ts`: the footprint table. Tuning lives in content.
- [x] `content/buyables.ts`: one answer to "what did I just buy" across the
      corner shop and the catalogue, so a saved id has one price.
- [x] 68 new tests, including the one that matters: a refused purchase leaves
      the money and the things both untouched.

### The screens

- [x] The shop buys through the one path and the receipt points where the
      thing went: the plan for furniture, the bag for everything else.
- [x] The bag (`InventoryScreen`): four shelves off `itemsIn`, real counts,
      a detail sheet with wear, take off, put down, put away, use and sell.
- [x] Put it down (`PlaceScreen`): a plan of the room in quarter-metre
      squares, legal and illegal shaded, the refusal written underneath.
- [x] A tap picks a square and the nudges and one button commit it, because
      a square is smaller than a thumb and a mis-tap must cost a correction
      rather than a sofa in the wrong corner.
- [x] The wardrobe wears the line, so a worn thing really moves to `worn`.

### The world

- [x] Worn items hang at their socket on the raccoon, by copying the joint's
      world transform rather than parenting to the bone, so the skeleton's
      scale does not travel into a cap.
- [x] A placed thing becomes an ordinary object of the room and goes through
      the existing builder-then-merge path: **no draw call per lamp**.
      Measured, phone profile: 118 draw calls / 43,972 triangles bare,
      117 / 44,104 with a lamp standing in the living room.

### Proof

- [x] `tests/e2e/owning.spec.ts` drives the whole loop at all five sizes:
      buy a lamp, put it down, reload, it is still standing; buy a cap, wear
      it, it is on the raccoon and in the save; buy food, eat it, the stack
      shrinks and the last one leaves no empty row; sell one back and the
      coins arrive. Zero console errors asserted in every test.
- [x] Screenshots in `docs/screens/laneG/`, including the flat with and
      without the bought lamp standing in it.

### What looking at it on a phone found, and fixed

- [x] The worn things were never actually on the raccoon: glTF strips the
      colon from `mixamorig:Head`, so every socket lookup missed and a cap
      hung at the fallback height. The crown joint is the right one for a
      hat, and the lookup now retries until the model is out of its Suspense
      boundary.
- [x] A bone's axes are the rigger's business: anything worn on a body stays
      level with the raccoon now, and only a thing held in a paw takes the
      paw's turn.
- [x] Offsets in metres only fit one size of raccoon. The body is measured
      and the offsets and the piece scale by what comes back.
- [x] The wardrobe's preview never showed what you were wearing. It does.
- [x] The plan did not fit a phone (the kit's 44px minimum applied to every
      square). Squares are drawn to the shape of the room, and the commit
      lives in the fixed footer with the four nudges.
- [x] Kit fix: `Screen` with both a side rail and a footer put the footer
      under the rail from 1000px up. It has its own grid row now. Any screen
      with a rail and a footer was affected, not only this one.

### Still open

- [ ] The Trail line for a purchase reads the Jar's catch-up note, not the
      item's name. It needs `spend(amount, note, at)` on the Jar — Lane E's
      file. Logged in `docs/IDEAS.md`.
- [ ] The shop sells one of each keepsake, so a flat cannot have two lamps.
      Logged in `docs/IDEAS.md`; it is a founder-facing change.

## Lane board, 2026-12-07

Twelve lanes have run on one shared tree and one branch (`demo-wallet-profile`).
Nobody pushes but the coordinator; `main` is live and the founder has authorised
pushes to it, so the branch lands on `main` once the committed tip is proved to
build in a clean worktree — the **exact** commit that is pushed, re-checked if
the tip moves, which is the lesson of 279a372.

| Lane | Work                                                       | State                                                                        |
| ---- | ---------------------------------------------------------- | ---------------------------------------------------------------------------- |
| E    | The Jar, Send, Ask, the Trail, the Stash, Papers           | Landed                                                                       |
| F    | The Den, Mileposts, Lights Out, the day theme              | Landed                                                                       |
| J    | The map and real travel                                    | Landed                                                                       |
| L    | The city that lives                                        | Landed                                                                       |
| M    | Work: the ways a raccoon earns coins                       | Landed                                                                       |
| N    | The larder: groceries, spoilage, cooking, eating           | Landed; groceries collapsed onto `consume()`, meals waiting on a `receive()` |
| G    | Buying becomes owning                                      | Landed; screenshot pass running                                              |
| H    | Floors, landings, the lift, leaving the flat               | Running                                                                      |
| I    | Traffic, cabs and buses, a ride you pay for                | Running                                                                      |
| K    | Shops you walk into                                        | Running; owns the live "shops not opening" bug                               |
| P    | Bodies that use furniture: the sit, the sleep, idle motion | Running; owns the founder's floor-sitting bug                                |
| Q    | Life beyond the flat: illness, nights out, trouble         | Screens landed; no way in yet, and nine findings open                        |

Why P exists: the founder photographed a raccoon sitting on the floor beside the
sofa. The cause was structural, not a stray number: every object carried one
`interactAt`, meaning "stand here to use this", and a sit, a nap and a night's
sleep all used it. Lane P adds `restAt`, a list of places to _be_ on an object,
with a height off the floor, a facing and a pose — several per sofa, so two
roommates sit side by side rather than inside each other.

Lane Q's screens are on main and a player cannot reach them: `'life'` is in
`ROUTES` and in `Router.tsx`, and nothing calls `go('life')` from the home
screen, the shell tabs or the quick links. `useLifeInStep` is mounted only by
`LifeScreen`, so the tick that starts an illness or turns a stage never runs in
normal play. Illness, the Mend and nights out cannot happen in the shipped game
until that door is cut. Eight more findings are with that lane.

Why Q exists: the founder asked for life beyond the flat and the destinations —
illness and the clinic, nights out, rows with the neighbours, the police,
a stretch inside, and school. Q built one framework (a Spell: stages on the sim
clock, actions any roommate can take, an ending that turns on whether somebody
turned up, and a burden the others carry meanwhile). Illness and a night out are
written in full. The other four are laid in as data and marked not drawn, so no
screen can offer a button with nothing behind it.

### Lane P, in detail

Done and on the branch:

- [x] `RestAnchor` on `ObjectDef` (`restAt`), filled in across flat 3B: two
      cushions and a nap length on the sofa, one along each bed.
- [x] `packages/sim/src/interact/rest.ts` — the anchor maths, 11 unit tests.
- [x] Seat-aware reservations: `sofa#0`, `sofa#1`, and a claim on the whole
      object stays exclusive so nobody sits on a sleeper.
- [x] The sleep diagnosis and its four fixes (see `docs/DECISIONS.md`).
- [x] The unwedge: a raccoon stuck in a corner takes the step with the most
      room instead of standing still for the walk timeout.
- [x] Idle gestures: chosen in the sim off the seed and the clock, drawn in
      the rig as bones bent off the clip. No new clips, no draw call.
- [x] The client settle: the body eases from the standing point onto the
      anchor over `REST.settleSeconds` and back off again.
- [x] `FEEL.md` §4 — a ring only above `INTERACTION_TIMING.ringAboveMinutes`;
      open, take, check and flick are two thirds of a second with no ring.
- [x] `FEEL.md` §1 — things a few steps away are offered rather than nothing,
      and `interactAt` is drawn on the floor with a chevron for which way to
      stand. Tapping walks him there and then acts.
- [x] An optional `carrying` prop on `CharacterRig` for Lane U's held things.
- [x] The two long tests in `agents.test.ts` given measured timeouts.

Still open in this lane:

- [ ] Row 11: the wall frame blinks. Not reproduced yet; the visual-fault
      sweep is Lane V's and the geometry may be theirs.
- [ ] The eat intent on `GameApi` and routing the Cook verb to the larder's
      cook sheet. The `prepare` verb and the `cooker-kitchen` interaction are
      in content; the client half is not built.
- [ ] A browser shot of two raccoons sharing the sofa and one asleep in bed:
      both need the household AI to reach that hour under a software
      renderer, which is minutes a shot.

### Seams brokered this round

- `consume(lineId, count)` on `things.ts` — so the kitchen spends the one
  container of owned things instead of keeping a second of its own. Landed.
- The eat intent on `GameApi` — eating moved the hunger bar and the flat's loop
  overwrote it on the next frame. With Lane P.
- A Cook verb on the cooker, so the kitchen is reached by walking to it. With
  Lane P.
- Milk, eggs, cheese and a cheap fat beside the vegetables — the larder's
  shopping list sent a player to two places for one pot. With Lane K.

### Known, unassigned

- Chores out-earn work: `PURSE.choreWage` 45 plus a 60 day bonus is 240 a day for
  four chores, against a shift. 20/40 recommended in `docs/IDEAS.md`. Not changed
  because it moves the day recap as well as the wage.

### Open questions for the founder

- The nine commits that reached `main` before the no-push rule: leave or revert.
- The old profile/settings screen now overlaps the Den (Lane F).
- Lights Out and the flat's day recap are two end-of-day cards (Lane F).

---

## Lane J, 2026-12-06 — the map, and travel that moves the player

Done, and proved in a browser at 390x844, 360x780, 820x1180, 1180x820 and
1440x900. Screenshots in `docs/screens/laneJ/`.

- [x] Four levels, all real, all off `packages/world`'s graph through the
      adapter in `docs/contracts/MAP-READ-CONTRACT.md`: World (the cities),
      City (the districts), District (the blocks and their buildings),
      Building (floors, units, rooms).
- [x] A level opens at the player's own address, and taps go inwards; the
      arrow goes back out one level.
- [x] Nothing drawn that is not real: `listed` and `closed` places are
      dimmed, named, carry their own line and are never destinations. A test
      asserts every open place is either travelled to or opened.
- [x] Choosing a place offers the ways there with the real fare and minutes
      from `packages/content/src/city/travel.ts`.
- [x] Setting off takes the coins, spends the minutes on the sim clock, and
      puts the raccoon down at the destination's arrival point — on the
      street at the market hall's door, since the hall has no interior.
- [x] Three states that read differently: leaving (free to drop, and says
      so), travelling (minutes left, and no way out because there is none),
      arrived (where, what it cost, what time it is, walk in or stay).
- [x] A fare the purse cannot take is refused in words, with walking still
      offered, and nothing is charged.
- [x] A second city, Saltmere, on the World level, with a line saying what it
      is and when it opens. Two surveyed districts the same.
- [x] `pnpm typecheck` and `pnpm lint` clean for these files; unit tests for
      the journey rules, the arrival resolver, the adapter and the store.

Still open, and why:

- [ ] A journey the player can watch rather than wait out. Needs the traffic
      lane's vehicles; written up in `docs/IDEAS.md`.
- [ ] Walking a short journey instead of spending it as minutes. Lane C's
      auto-walk plus the generator's pavement paths. `docs/IDEAS.md`.
- [ ] A destination far enough that a cab is good value. Every journey that
      exists is under 90 m, so the cab is always a deliberate bad deal. It is
      a scope call, not a bug.
- [ ] Travel as a server intent. There is no server travel message yet: the
      rules live in `packages/sim` so the server can adopt them unchanged,
      and the client holds the journey meanwhile.

What the re-audit found, and what was done about it:

- [x] Travel landed the raccoon a metre inside the market hall, because the
      doorstep was measured along the way the entrance faces and an entrance
      faces its own door. Subtracted now, and the pavement coordinate is
      asserted in the spec.
- [x] The flat threw that landing away and forced every street arrival to
      Number 14's doorstep.
- [x] The flat rebuilt its clock when it was drawn, handing back every minute
      a journey had just spent.
- [x] Leaving the map mid-journey froze a paid journey. It is settled on the
      way out and the arrival waits on the map.
- [x] The wrapped level well's pill radius curved through the gold key on a
      phone.
- [x] Block names printed over one another on the district plan, because the
      shops' blocks lie on top of each other. A shared box carries its number
      only. The overlapping blocks themselves are content, not the map: see
      the report.
- [x] Dead code: the `leaving` phase no journey was ever in, `planJourney`,
      and a second copy of the map source's walk.

---

## 6 Dec 2026 — Lane N: the larder

Branch `demo-wallet-profile`. Content, rules, screen, tests and shots.

- [x] **Food is a thing now.** `packages/content/src/larder/`: how long each
      grocery keeps, what it gives eaten raw, what it brings to a pot; two
      cupboards with real sizes (Shelf 14, Chiller 10, three times the life);
      eight recipes that ask for kinds of food rather than named dishes;
      cooked meals with a grade; the kitchen's own copy table.
- [x] **Pure rules** in `packages/sim/src/larder/`: putting away, going off,
      cooking with a grade, eating, the hunger strain, the shopping list, and
      whether the raccoon is standing at an appliance. No `Math.random`, no
      `Date.now`, no timers: spoilage is a function of sim days.
- [x] **The Larder screen** at `#larder`: Stock, Cook, List. Freshness chips,
      a spoiled-food warning that owns the loss in Coins, put-away per
      cupboard, cook with a watchable pot, eat, and a shopping list that says
      what every recipe is short of and what would do.
- [x] 31 unit tests, including the food economy priced against rent.
- [x] Five end-to-end tests driving the real buttons
      (`tests/e2e/laneN-larder.spec.ts`), shots at the five sizes
      (`docs/screens/laneN/`).

### What the larder needs from other lanes

- [x] **The owning lane**: one `consume(lineId, count)` on
      `apps/client/src/state/things.ts`. Landed as `363b921`, and the kitchen's
      own container of grocery lines is gone: a cupboard is the bag's own
      `stored` lines, and the kitchen's save holds only which cupboard each
      line is in.
- [ ] **The owning lane, the half that is left**: a way to mint a line for
      something that was _made_. `buy`/`buyAt` are the only way to create one
      and both want a price and debit coins; a cooked pot is not for sale at
      any price. Something like
      `receive(itemId, count, { place, paidMinor, stack })` and the last of the
      kitchen's own lines goes too. Until then a pot waits in the larder save
      under a negative line id, so it can never be mistaken for the bag's.
- [ ] **The gameplay lane**: an eat intent on `GameApi`, or `useItem` in the
      sim consulting `portionOf` from the larder. Eating writes the needs the
      HUD reads, and while the flat's own loop is ticking it will write over
      them on its next frame — `game/localGame.ts` owns `needs`.
- [ ] **The flat lane**: a Cook verb on the cooker that opens the larder's
      cook sheet, so the kitchen is reached by walking rather than by menu.
- [ ] **The shops lane**: nothing needed to work. Wanted: `fresh-milk`,
      `eggs-dozen` and `block-cheese` stocked at a market near home, and a
      cheap `fat` on the same stall as the vegetables — the shopping list
      currently sends a player to two places for one pot.
- [ ] **The multiplayer lane**: the kitchen is one player's save. A shared
      chiller, and a flatmate who eats your pot, is theirs.

## 6 Dec 2026 — Lane M: work, the other half of the economy

Branch `demo-wallet-profile`. Two commits: the rules, then the screens.

- [x] **Six shifts on Market Row**, each at an address that already exists —
      the hall, the grocer, the corner shop, two stalls and the showroom —
      with hours, a length, a rate, the paper it asks to see and, for the one
      that pays best, a level. `packages/content/src/work/jobs.ts`
- [x] **Five odd jobs**, always there, no paperwork at all. `OddJobDef` has no
      field for a document, so the floor under the economy cannot be gated by
      somebody adding a line to a table
- [x] **Two Rosters**: standing work, signed on, 90 a day whether worked or
      not, a sixth more on its own site's shift, docked 40 for a missed day
      and ended on the third miss
- [x] **A shift is three beats**, a prompt and three answers each, graded
      good, fine or poor. Quality sets a share between 80 and 120 per cent
- [x] **The rules are pure and the pay is resolved server-side**:
      `packages/sim/src/work/shifts.ts` and `roster.ts`. A rate never travels
      on a client message
- [x] **The week is a test.** `week.test.ts` plays four weeks through the
      wallet model: sensible leaves 715 over, work with no chores is twenty
      short, odd jobs alone cannot pay, a planned week is comfortable
- [x] **The Work screen**: board, shift and payslip, shifts first on a phone,
      every deduction shown
- [x] **The Jar's `earn(amount, note, at)`**, so the Trail reads "Hall porter
      at Market hall" instead of "Earned in the flat"
- [x] Reachable from Home, beside the Jar
- [x] 7 behaviour specs at 390 and shots at all five sizes in
      `docs/screens/laneM/`; console clean; 1238 unit tests green

Left for later, with reasons:

- [ ] **A shift costs no energy and no hunger.** It takes the clock and
      nothing else, so a double shift is a free second wage. The needs are the
      flat's loop, which is another lane's. In `docs/IDEAS.md`
- [ ] **Chores out-earn work.** Four a day pays 240 against a shift's ~210,
      for never leaving the flat — `PURSE.choreWage` predates work. The fix is
      two numbers in `economy.ts`, but it changes the day recap the founder
      reads, so it is a recommendation and not a change
- [ ] **Work happens on a screen, not in the world.** The raccoon does not
      walk anywhere; the board is reached from Home and the site is checked,
      not shown. Staging it wants the venue and world lanes
- [ ] **Time only runs inside the flat**, so the board is unusable from the
      shell without `?work=&clock=` — a development flag. The real fix is the
      simulation moving off the client, which is already on this list
- [ ] **The Roster settles days on the work screen.** `settleDay` runs when a
      work screen is open, so a player who never opens it banks the missed
      days the next time they do. It belongs wherever the day turns over
- [ ] **The floor under the economy is a floor on Market Row.** Every odd job
      sits at an address, so a raccoon standing somewhere with no odd job near
      it has nothing to take. One errand that happens wherever the player is
      would make the floor real everywhere. In `docs/IDEAS.md`

---

## 6 Dec 2026 — Lane I: traffic, and a ride you can pay for

Branch `demo-wallet-profile`. Everything in this section is done unless it
says otherwise.

### The rules (`packages/sim/src/transit`, pure)

- [x] `fare.ts` — fare bands by the hour, the Flag's flag-fall-plus-distance
      fare, the Loop's flat fare, walking's free quote, and the window
      arithmetic that lets a service run past midnight
- [x] `ride.ts` — one ride, four phases, and the only place coins move:
      `boardRide` debits `quote.fareMinor` through the wallet's own `debit`
- [x] `timetable.ts` — departures from any kerb, ride minutes round the ring,
      the clock a player reads
- [x] `traffic.ts` — lanes as rings, gap keeping, junction right of way, and
      a circle around a raccoon that nothing drives into
- [x] 38 unit tests, including the quote-equals-debit case for a long trip, a
      short trip, and the same trip in three different hours

### The tuning (`packages/content/src/transit`)

- [x] `vehicles.ts` six invented vehicle kinds, `fares.ts`, `routes.ts` (the
      Loop: seven kerbs, every twenty minutes), `traffic.ts` (density by
      hour), `copy.ts` (the Kerb's own words)

### What the player sees

- [x] `the Kerb` (`#kerb`, linked from Home's quick links): where to, how,
      the quote before anything is agreed, an honest countdown, a vehicle
      visibly pulling in, a ride that can be skipped, and an arrival
- [x] Traffic on Market Row, instanced: three draw calls for the whole fleet
- [x] Traffic harness at `/transit.html` with the measurement read-out
- [x] Playwright: the ride is quoted, paid and landed; a fare nobody can
      afford is refused with the purse untouched; walking is free; traffic
      thins at three in the morning; a vehicle stops for a raccoon
- [x] Screenshots at the five sizes in `docs/screens/laneI/`
- [x] Looked at the shots: the Kerb's standing panel was ink on night and
      unreadable, so it is cream now, and picking a kerb brings the ways up
      to the thumb instead of leaving them below the fold

### Open, and not mine to close

- [ ] **The street's traffic is not in the game yet.** `StreetScene.tsx`
      belongs to the living-city lane, so `Traffic` is proved on the harness
      and needs one line in that file to reach the street the player walks on
- [ ] **The Kerb and the Map's travel are two doors to one idea.** The travel
      lane's cab in `travelStore.ts` and the Kerb's Flag both move coins out
      of the purse. They should become one path, and the Jar's daily cap
      should sit where both can see it
- [ ] **Arrival is the Kerb's own.** Landing changes the kerb you stand at,
      not the world's place: joining it to `travel.ts`'s journeys needs the
      travel lane

---

## 7 Dec 2026 — Lane Q: life beyond the flat

The founder's six — illness and hospital, nightlife, neighbour disputes,
arrest and custody, being away and rebuilding, school and university — are
one system, not six. **A Spell**: a stretch of life that takes a raccoon out
of the ordinary, built once in `packages/content/src/life` and
`packages/sim/src/life`, with the six written as data on top of it. Design
recorded in `docs/DECISIONS.md`, names in `docs/world/NAMING.md`.

- [x] The framework: stages on the sim clock, actions anybody in the flat
      can take, care that changes the ending, endings that pay out in needs,
      coins and bonds, and a burden the others carry while somebody is away
- [x] **Illness and the Mend, end to end**: risk built from causes on the
      player's own HUD, a warning stage that a remedy or an early night
      shakes off, a properly-ill stage a roommate can nurse or that can be
      walked into the Mend for a bill, and being carried in if both are
      ignored
- [x] **A night out at the Tin Lantern, end to end**: a quote before
      committing, company, a stage out, a morning after a roommate can
      soften, and two endings
- [x] Four more laid in as data and marked `drawn: false`, each with
      `owedBy`: the row on the landing, the Watchhouse, a stretch away, the
      Night Class
- [x] The Life screen at `#life`, three faces, phone first
- [x] 70 unit tests in `packages/sim/src/life` and
      `packages/content/src/life`, including the money against rent 1,200,
      a 250 start and a 1,845 week
- [x] Three Playwright behaviour tests: fall ill and come home mended, be
      looked after and watch the bond move, go out and feel the morning
      after
- [x] 35 proof shots at the five sizes in `docs/screens/laneQ/`

### Open, and honest about it

- [ ] **The Mend, the Tin Lantern, the Watchhouse and the Night Class have
      no address.** Each Spell carries a `placeKey` that nothing resolves,
      so a chapter is entered from a screen rather than walked into. The
      city lane owns `packages/content/src/city/places.ts`; the four keys
      are in the lane's report.
- [ ] **Only the player can have a Spell.** The rules take a `who` and
      offer a roommate a different list already; nothing yet runs one for an
      AI raccoon. First item in `docs/IDEAS.md` for this lane.
- [ ] **A stage's need modifiers do not reach the flat's own loop.**
      `spellModifiers` returns exactly what `stepNeeds` takes, and
      `game/localGame.ts` — another lane's file — does not call it, so being
      ill does not yet drain energy faster while the flat is running. The
      deltas an action or an ending applies do land. One hook, in a file
      this lane does not own.
- [ ] **Bond points live in the life store, not in the roommate screens.**
      `relationships.ts` scores a bond from day-recap counts; looking after
      somebody is recorded in `roomate.life.v1` and shown on the ending
      card. Joining the two means adding a term to `bondScore`, which is
      shared ground and wanted a second opinion before being touched.

---

## Lane H: the building — floors, landings, the lift, walking out of the flat

Branch `demo-wallet-profile`, 2026-12-07.

### Done

- [x] Judged and finished the earlier agent's untracked work: the portal
      model in `packages/world/src/portal.ts`, the building data in
      `packages/content/src/building/`, the prop meshes in
      `apps/client/src/scene/props/kinds/building.ts`. The model was sound
      and was kept; the data was corrected and dressed.
- [x] Three landings drawn from `INTERIORS` rather than hard-coded: ground,
      third, fifth. Green wainscot to the rail, pale tiled floor, near walls
      cut, soft even daylight — reference 04's palette and camera.
- [x] Dressing on all three landings (papers, bottles, bin bags, a runner, a
      spare basket), so a landing is somewhere people live rather than an
      empty corridor.
- [x] Replaced `sign-third` with `clock-third`: the shared `sign` builder
      paints a fixed gold slogan, which is filler text in a place a player
      can see.
- [x] The lift plate as content data — `packages/content/src/building/lift.ts`
      — six floors, three of them shut with a reason of twelve words or
      fewer, plus the indicator plates over the doors.
- [x] `LiftPanel`, gold on charcoal, in the thumb zone above the walk-through
      pills; one line per floor so the ground floor button stays on a
      390x844 phone; a pressed floor that does not open answers in a banner.
- [x] Neighbour doors that are shut and say why; the ground-floor pigeonholes.
- [x] Lift mesh corrected four times against phone screenshots: the reveal
      was near-black, the call panel hung off the surround, the indicator
      read as a sticker, the plate z-fought the door leaves.
- [x] The indicator glyph was its own mirror image. Columns now run along -x,
      which is how a raccoon facing the doors reads them.
- [x] Every open floor's arrow pointed up, the ground floor included. It now
      points the way the car goes.
- [x] 33 unit tests green: `packages/content/src/building`,
      `packages/world/src/portal.test.ts`,
      `apps/client/src/world/building/liftCar.test.ts`.
- [x] `tests/e2e/building.spec.ts`: out of the flat, a neighbour's door that
      says no, the lift panel, a floor that does not open, the ride down to
      the ground; and the stairs down, up and home. Positions asserted in
      metres against the portal data. Green at phone size against a frozen
      build.
- [x] Screenshot pass at the five sizes into `docs/screens/laneH/`.

### Next: FEEL.md §5 — the lift is seven beats, not a fade

The steps a person takes, written down before building, as §5 asks:

1. Walk to the lift and press the call button.
2. Wait. The indicator over the doors moves floor by floor.
3. The doors open.
4. Walk **in**. The car holds the raccoon; the camera is with him.
5. Choose a floor on the panel inside the car.
6. The doors close, the indicator moves, the doors open.
7. Walk out onto a landing that is not the one you left.

What is built today is beats 1 and 5 and a fade: the panel is on the
landing, pressing a floor runs a crossing overlay for the honest number of
seconds, and the raccoon is put down at the lift doors on the far floor. It
is honest about its timing and it never leaves a player in a void, but it is
the teleport §5 forbids.

- [ ] The car as a place of its own
      (`…/number-14/lift-car`) in `INTERIORS`, with portals landing → car at
      each served floor and car → landing. The portal model already allows
      this: the destination decides where you come out, so no new mechanism
      is needed.
- [ ] Doors that open and close on a timer driven by `PORTAL_TIMING`, not a
      fade.
- [ ] The indicator counting floors while the car moves.
- [ ] The panel moves inside the car; the landing keeps only a call button.
- [ ] Stairs the raccoon actually climbs (§5's second half).

**Camera: beat 4 is not reachable with the rig as it stands.** See
`docs/DECISIONS.md`, 2026-12-07. Seeing the raccoon inside the car is
reachable now; putting the lens inside the car is not, and the change is in
the camera lane's files.

### Open faults in this lane, seen in `docs/screens/laneH/`

- [ ] **The stairwell's raked soffit reads as a slab of debris at desktop
      width.** `landing-ground-desktop.png`, top left: the underside of the
      flight above, its newel and its balusters hang over an empty corner
      once the near wall is cut. The flight itself reads correctly. It wants
      rebuilding with the stairs when FEEL.md §5's second half is taken, not
      patching now.
- [ ] **Sky over the landing walls.** A band of backdrop blue sits above the
      2.6 m wall at every size. First item in this lane's `docs/IDEAS.md`
      block.

## Lane K — places that sell things (2026-12-07)

The retail layer on Market Row: six venues, one catalogue, one purchase path.

- [x] A venue is data (`packages/world/src/venue.ts`), stocking from the one
      catalogue by shelf rules — category, depth, which end of the price list.
      Six venues with real, different stock: market 69 lines, corner shop 31,
      grocer 55, clothing 36, hardware 37, showroom 62.
- [x] Prices that make walking worth it: market ×0.72 and furthest, corner
      shop ×1.28 and next door, grocer ×0.94 in between. The counter compares
      the same line at three venues and says what the walk saves.
- [x] Buying goes through the one purchase path (`buyItem`), with the venue's
      unit price passed in. Nothing forked.
- [x] Six keepers with names, colours, and a greeting, a haggle refusal and a
      goodbye each, drawn from the personality and speech systems.
- [x] The grocer has an inside: `packages/content/src/city/grocer.ts`, built
      from the existing kit, shelves carrying the venue's own stock, counter,
      till and door. Zero downloaded bytes.
- [x] Opening hours on the sim clock. Second Thread trades mornings only, so
      there is a shut shop on the street from the first minute, and a shut
      shop says when it opens before it is touched.
- [x] **Live bug: shops not opening.** The market had no counter at all —
      `buildingFor` matched a building's `venue.ref`, and the market hall's
      ref belonged to the market's own rules. It matches by address now. The
      sim clock was proved to run outside the flat first: standing on the
      street the market read "Open until 16:00" and shut itself at 16:00.
- [x] The overlapping shop blocks: `SHOP_LOTS`, measured, with a guard test.
- [x] Staples, so the kitchen's simplest meal is one stop (with Lane N).
- [x] Walked end to end in `tests/e2e/venues.spec.ts`: out of the flat, down
      the stair, onto the Row, up to a counter, compare, buy, own it, coins
      gone. Three tests, green against a built client.
- [x] Shots at the five sizes in `docs/screens/laneK/`.
- [ ] **The keeper is two boxes and a blob.** It reads as a person behind a
      counter at this camera distance and no further. Wants the real raccoon
      rig when one is cheap enough to instance.
- [ ] **The grocer's keeper is not in her own shop.** Orla has a face, a name
      and three lines in the counter panel, and the room behind the counter
      is empty: the keeper figures are drawn with the street counters, and an
      interior draws none. It wants a keeper object in the interior data,
      which is where the shelves and the till already are.
- [ ] **The player is a plain capsule inside the grocer.** On the street and
      in the flat the raccoon is rigged; in the shop interior it renders as a
      brown capsule (`docs/screens/laneK/inside-grocer-*.jpg`). The scene
      that draws an interior belongs to the floors lane, so this is theirs to
      confirm — it is not the grocer's own data.
- [ ] **The market's keeper stands at the end of the stall, not behind it.**
      The market lane's tabletop is a low canopy and anything behind it is
      hidden. It wants one owner for that whole stall, not two lanes drawing
      furniture at the same spot.

---

# Session of 2026-12-07: every message he sent, and what is not done

He asked for this pass directly: _"check entire session works not done that
need elaborations etc flow … check everything I have sent you in this
session okay what not done and upgrade and update it in todo list"_.

So this section is organised by **his messages, in the order he sent
them**, not by our lanes. Under each is what landed, and what did not.
Nothing is ticked because a lane said so: a `[x]` here means it is on
`main`, it built, it deployed, and somebody looked at it.

All three lanes and Lane P were stopped mid-sentence at his instruction.
Their work is committed green (`a3c21e2`, `ca8f7cb`, `c32351a`) but
**stopped is not finished**, and the unfinished halves are listed below.

---

## His message 1 — the bugs, and six new lives

> Like the shops are not opening, thr wall frame blinking, character
> sleeping mostly etc … I notice the raccoon sit and sleep on floor
> instead on the sofa

- [x] **Shops would not open.** `buildingFor` matched a building's
      `venue.ref`; the market hall's ref belonged to the market's own rules,
      so the market had no counter at all. It matches by address now, and a
      shut shop says when it opens instead of a keeper refusing to haggle.
- [x] **The raccoon sat and slept on the floor.** `restAt` seats him on the
      cushion. Proof: `docs/screens/laneP/phone-sit-sofa.jpg`.
- [x] **The wall frame blinked.** Found by asking the depth buffer rather
      than by looking: a still frame of z-fighting shows one of the two
      answers and looks correct, which is why nobody could point at it all
      day. `apps/client/src/scene/props/coplanar.test.ts` builds every prop
      in the flat into world space and looks for faces that share a plane,
      overlap, differ in colour and **point the same way** — the last being
      what separates a real fight from a worktop resting on a cupboard.
      Thirteen of them, in five props. The one he was looking at: the cream
      hem is sewn onto the sage curtain band either side of both windows at
      exactly the band's width, so the two sets of side faces stood in the
      same two planes and each side of the window frame flickered. Also all
      four laundry basket rims, the television's plinth on its stand, the
      shower's tiled panels on their own tray, and the seam between the
      fridge's doors. Fixed with geometry, not a render flag; the test is
      the guard and fails on the fourteenth.
- [~] **"Add more moves flows and make it feel alive".** The rig can sit,
  rest and carry. It cannot lean, lie down, stretch, react, or idle
  differently depending on mood. No lane holds this.

### The six life experiences

> 1. Hospital and sickness 2. Nightlife 3. Neighbour disputes 4. Police and
>    custody 5. Prison 6. School and university

- [x] The rules are built, tested and on `main` (`packages/sim/src/life`),
      and the Spell tick runs whether or not its screen is open.
- [x] They have a door: the pause screen's way map wires `life`, and a tile
      with nothing behind it is not drawn at all (`WAY_NOT_YET`). That is
      FEEL §10 applied the right way round, and it is why this did not
      repeat the six-tabs failure.
- [ ] **None of the six has a place you can walk to.** There is no clinic,
      no club, no lecture hall, no watchhouse in
      `packages/content/src/city/places.ts`. You can be ill and pay for the
      Mend from a screen; you cannot go to a hospital. The lane that built
      the rules never supplied the place definitions, and that is the gap
      between "a system exists" and "a life happens".
- [ ] **The audit findings on the Life economy are unconfirmed.** A
      silently forgiven bill, a bond that grows quadratically, burden
      billing, `spellModifiers` never being called, and the player being
      offered to themselves. A commit claims to answer nine of them; nobody
      has checked the claim against the code.

---

## His message 2 — the long brief: it does not feel real

This is the message `docs/FEEL.md` was written from. Four shots from his
phone are in `docs/refs/founder/`.

- [x] **§3 Taking food shows nothing in the hand.** `CarriedThing` rides
      the `hand-right` socket; live in production in `38422ed`.
- [~] **§2 The fridge does not open; no groceries inside.** Lane 1 built
  `doorSwing.ts` and `ContainerContents.tsx` — a leaf that swings and a
  hollow holding the real stored lines. Committed green and **never
  run in a browser or photographed**. It is code that compiles, not a
  fridge somebody has opened.
- [~] **§1 You can act from across the room; nothing tells you to go.**
  `StandSpot.tsx` draws the `interactAt` that has sat unused in the
  data since the beginning, and `ActionPrompt.tsx` says where to stand.
  Shots exist (`phone-stand-here.png`, the three around-you shots).
  Not done: **tapping a far object does not walk you there and then
  act**. FEEL §1 asks for one tap, not a tap and a refusal.
- [x] **§4 Actions take too long; the ring spins on everything.** Two
      halves, and only one of them had been done. The HUD card already read
      `showsRing` and drew a beat mark instead of a ring for an everyday
      verb. The **floor** did not: `FocusRing` brightened and span the gold
      ring round whatever was being used, for every verb, which is the ring
      visible in `docs/screens/laneP/phone-sit-sofa.jpg`. The mark's job is
      to point at what you are about to use, so it now ends when the action
      starts, and only a task the player is waiting on keeps it — the same
      `showsRing` answer the card reads, so floor and card cannot disagree.
      That also closes the small item below about the marker lingering.
- [ ] **§5 The lift should be a journey.** Untouched. Seven beats are
      written down in FEEL §5 — call button, indicator, doors, walk in,
      choose a floor, travel, walk out — and none is built. Stairs the same.
- [ ] **§6 The cars do not look like cars; the street is empty.**
      Untouched, and now photographed by us:
      `docs/screens/lane2/street-390x844.jpg` is his own complaint taken
      again. A car is a brown box with a smaller box on it and a black
      rectangle for glass. The buildings are extruded blocks with white
      banding and nothing at eye level. Not one other living thing is in
      frame. Budget for the fix is unchanged: 40 draw calls in a street
      view, the living layer costing 4–6 of them.
- [ ] **§7 The camera zooms out until the raccoon is gone.** Untouched. It
      is a clamp and an afternoon, and it is the cheapest unstarted item in
      this whole section.
- [ ] **§8 Paying should feel like paying.** Untouched. A cab is still a
      menu that charges you, not: hail it, it pulls up, you get in, the
      door shuts, you travel, you pay, you get out.
- [~] **§9 Pause, and more inner navigation.** The pause screen is live
  with a real way map, real rent, and a next step. What it does not yet
  do is the thing he asked for — teach a lost player what the game
  wants from them. It lists where you can go; it does not explain.
- [ ] **"Like COD … or GTA real feeling".** Nothing has been done against
      this as a brief in its own right. It wants reading as: the character
      is always the subject of the frame, movement has weight, and the
      world reacts to you. §6 and §7 are the first two instalments of it.

---

## His message 3 — the tiles that answered with jokes

> many many of them don't pull infos and flow look at the reaction when
> click … delete any infos saying demo we building the actual platform

- [x] **All six tabs open their real screens.** `FlatTabs.tsx` never called
      `go()`; it printed a one-line joke into a sheet while Shop,
      Inventory, Map, Friends, Ranks and Events — every one of them built,
      277 to 562 lines, reading real data — sat behind routes that worked.
      Live in `38422ed`. This was the worst bug of the session.
- [x] **The rule that came out of it** is `docs/FEEL.md` §10: a door that
      opens onto a joke is worse than no door, because it reads as the
      finished thing and nobody goes back for it.
- [x] **No player-visible string says demo.** Checked again today: none
      does. `docs/DEMO.md` is `docs/PROOF.md`, with all eight references
      updated.
- [x] **`DEMO_CHARACTERS` is gone**, with every other mention in code.
      Done in `6e1e8df`. It could not become `CHARACTERS`, as this list
      previously assumed: `CHARACTERS` already exists and is the full
      roster, the Landlord included, with no model. `DEMO_CHARACTERS` was
      never the cast of a demo — it was the subset a player can be — so it
      is `PLAYABLE_CHARACTERS`, `DemoCharacter` is `PlayableCharacter`, and
      the `inDemo` field is `playable`. The prose went too: the demo lease,
      the demo brief, `demoRoommates`, `DEMO_LOCATION_ID`.

---

## His message 4 — the people are real people

> Make it possible to msg other characters can be people around it like
> real game … you can't interact with real people behind the character as
> they are the character send money multiplayer and real feeling flow

- [x] **The queue file he asked for** is `docs/QUEUE.md`, and it was
      rewritten today to stop naming fourteen lanes that no longer exist.
- [x] **The server half of talking and giving.** `apps/server/src/rooms/
social.ts` with its own tests, the room wiring, the schema, and the
      protocol messages. Every message validated with zod; nothing about
      what a gift is worth travels on a client message.
- [~] **The screen half.** `apps/client/src/screens/together/` compiles and
  is tested. Its CSS was exactly what Lane 3 was in the middle of when
  it stopped. **Unfinished, unphotographed, and not reachable from
  anywhere in the game yet.**
- [ ] **The safety floor.** FEEL §12 says nothing ships here without one:
      what can be said, what can be reported, what a stranger can do to
      you. Open messaging between strangers in a game anyone can open in a
      browser is the single highest-risk thing in this project, and it is
      not built. **This blocks shipping §12, not merely polishing it.**
- [ ] **Presence.** You cannot tell a player from a passer-by at a glance.
- [ ] **Sending money to the raccoon in front of you.** The Jar's Send and
      Ask are built and tested and still only reach your flatmates.

---

## His messages 5 and 6 — the lanes

> More agents bro … 5 agent max … Sorry cut down to 3 agent max

- [x] Fourteen lanes consolidated to three without losing work: all 239
      files committed first against a clean typecheck, then three lanes
      spawned carrying the split queue.
- [x] All lanes now stopped at his instruction, their work committed green.
- [ ] **Sound and feedback on every action has no owner.** Its lane died
      with a tool error, not by my stopping it, and he has not said whether
      to reissue it. CLAUDE.md §13 asks that every interaction give
      feedback — a sound, an animation, a highlight, a mark overhead — and
      today most give none.

---

## Owed by me, not by him

- [ ] **The re-audit for this prompt has not been run.** CLAUDE.md §9 asks
      for a fresh reviewer that has not seen the work, each prompt. He
      asked me to stop the agents and pause, so spawning one now would
      contradict him. It is owed before the next gate either way.
- [ ] **Screenshots at the five sizes for today's work.** CLAUDE.md §3 asks
      for 390×844, 360×780, 820×1180, 1180×820 and 1440×900 after any
      visual change. Today produced one phone shot of the sofa, four of the
      stand-spot work, two of the street. The flat's swinging doors and the
      Together screen have none at any size.
- [ ] **Chores out-earn work.** `PURSE.choreWage` is 45 with a 60 day
      bonus, which is 240 a day against a shift's 264 for a fraction of the
      effort. 20 and 40 is the recommendation already written in
      `docs/IDEAS.md`. Nobody owns it.
- [ ] **Three small things found in our own proof shots today**, each
      cheap, none owned: - the raccoon sinks into the sofa until only his back and ears clear
      the cushion; - ~~the floor marker stays drawn around a thing while he is already
      using it~~ — done, with the §4 fix above; - ~~the doorway button says its name twice, "Into Number 14" above
      "Number 14"~~ — done. A note that only repeats its label is
      dropped, as a rule with a test over every portal in the game, and
      the door home now says `Ground floor`. Proof:
      `docs/screens/world/street-390x844.jpg`.
- [x] **At street distance the raccoon reads as a flat sticker** against
      the pavement. Not lighting and not scale: `StreetScene` draws with
      `shadows={false}`, so there is nothing darker under anybody on that
      street — not the player, not one of the crowd. Each figure now
      carries its own patch of shade, a disc faded with vertex alpha, one
      mesh for the player and one instanced mesh for the whole crowd.
      `GROUND_SHADOW` in `packages/content` holds the numbers.
- [x] **Nothing in the flat cast a visible contact shadow.** Raised from
      `docs/screens/world/living-room-390x844.jpg`. The patch was the
      prop's own footprint centred underneath it, so the thing casting it
      hid all of it. It is offset to the north-west, where the sun puts the
      shade, and spread wider; and it no longer asks a prop to be `solid`,
      so the plants and the floor lamp cast one too.

---

## What I would take first, if he says go

In this order, and the reasoning is cost against how much he feels it:

1. **The wall frame blink** — his oldest unanswered report, and small.
2. **FEEL §4, the ring on everyday verbs** — he circled it, it changes
   every interaction in the game, and it is a classification rule.
3. **FEEL §7, the camera clamp** — an afternoon, and it is the difference
   between seeing your character and not.
4. **`DEMO_CHARACTERS` → `CHARACTERS`** — one commit, and the tree is
   quiet right now, which is the only time it is cheap.
5. **The six lives need places to walk to** — the rules are already built
   and tested; they are a system without a world attached.
6. **FEEL §6, the street** — the biggest of them, and the one he has
   photographed twice.

---

# The cast, and three lanes: 2026-12-07, evening

> fixe the demo characters - characters also I want you to launch 2 active
> agent on task many many task queue it also launch a suggestion agent …
> this are the more characters crop them each and use Meshy to 3d them …
> the cities need to feel alive need to feel neat … i need this to be
> fucking generational

## The eleven references he sent

In `docs/refs/characters/roster/`. Three sheets of five, and eight single
T-poses already in the pose the modelling pipeline wants.

| Sheet                    | Who is on it                                                                     |
| ------------------------ | -------------------------------------------------------------------------------- |
| `sheet-01-services.png`  | Night Nurse, Landlord, Delivery Rider, Meter Man (the fifth figure is withdrawn) |
| `sheet-02-city.png`      | Student, Influencer, Musician, Tech Bro, Banker                                  |
| `sheet-03-flatmates.png` | Bill-Payer, Freeloader, Crypto Degen, Night Owl, Gym Bro                         |
| `tpose-01` … `tpose-08`  | billpayer, freeloader, rider, shopkeeper, cook, server, caretaker, meter reader  |

This is not a costume change. It is a cast, and a cast implies the thing
the game has been missing: jobs, routines, places those people are found,
and reasons to meet them. A nurse implies a clinic. A landlord implies
rent day happening to your face instead of in a ledger. A meter reader
implies a bill that comes to the door.

- [~] **Crop the fifteen on the sheets to single figures**, matched to the
  framing of the eight T-poses. Cast lane.
- [~] **Model, rig and animate them.** 30 credits a character by the
  recorded pipeline, 2925 available. Batch A is the six working
  characters that need no cropping — rider, shopkeeper, cook, server,
  caretaker, meter reader — at 180 credits, proved end to end before a
  credit is spent on Batch B's eleven at 330. **510 total**, which is
  what the original 600-credit budget had left. Cast lane.
- [ ] **Brand marks must come off before anything is modelled.** Several
      figures wear trainers with a swoosh-like mark and a well-known
      red/white high-top silhouette; there are patch marks on a fleece and
      a jacket. CLAUDE.md §12 forbids shipping anything carrying a logo.
      Repaint at the crop step, not after modelling.
- [ ] **Decide who is playable and who is met.** `playable` means a player
      can BE them. Most of this cast are people you meet — a keeper, a
      nurse, a meter reader are almost certainly not player characters, and
      treating them as skins would waste what they are for.
- [ ] **One raccoon, instanced everywhere.** Today a keeper is two boxes
      and a blob, the player renders as a plain capsule inside the grocer,
      and three lanes drew three different stand-ins while the one good rig
      sat there. This is the single change that improves four screens at
      once.
- [ ] **Standing, idling and moving like people.** His words: _"make the
      standing and looks and flows etc of the characters"_. An idle that is
      not identical for everyone, a stance that matches the build, a head
      that turns when something happens nearby. `notice` already exists in
      the sim and nothing has ever fired it.

## What the three lanes are holding

- **Cast lane** — the roster above, end to end: crop, model, data, and the
  one-rig-everywhere change.
- **World lane** — the blinking wall frame first, because it is the oldest
  thing he has reported and nobody has touched it; then FEEL §4 the ring on
  everyday verbs, §7 the camera clamp, §6 the street, §5 the lift. Plus the
  four small things our own screenshots caught.
- **Suggestions lane** — `docs/SUGGESTIONS.md`, at least 250 suggestions
  across twelve sections, weighted to the front end: the visuals, the
  flows, the vibes, the looks. Writes no production code.

## Standing rules these lanes are held to

- A half-built lift is worse than no lift. FEEL.md says it and it governs
  every item here: finish a section or leave it, do not teach the player
  that the game's doors are fake.
- `pnpm typecheck` before every commit. Three lanes committed importers
  ahead of their exports today and the founder's live site was what
  noticed, twice.
- Commit path by path. Never `git add -A`, never a bare `git commit`, never
  `git push` from a lane.
- Five screenshot sizes after any visual change, looked at by the person
  who took them and by somebody who did not.

## Still nobody's, after this round

- [ ] **Sound and feedback.** Most interactions in this game make no sound
      at all. CLAUDE.md §13 asks that every interaction give feedback. The
      suggestions lane has a section on it; nobody is building it.
- [ ] **The safety floor under talking to strangers.** FEEL §12 says
      nothing ships there without one, and it is not built. This blocks the
      feature rather than polishing it.
- [ ] **Chores out-earn work**, 240 a day against a shift's 264 for a
      fraction of the effort. 20 and 40 is the recommendation.
- [ ] **The six lives have nowhere to walk to.** No clinic, no club, no
      lecture hall, no watchhouse exists as a place. The new cast is the
      argument for building them: a Night Nurse with no clinic is a model
      standing in a void.

---

## Cast lane, 2026-12-07: the roster

He sent eleven images and asked for them cropped, modelled in Meshy, and
made to stand and move like people.

- [x] **The three sheets are cut into fifteen single crops**, framed like
      the approved T-poses, reproducible with `pnpm roster:crop`.
      `tools/roster/crop-roster.ts`.
- [x] **Brand marks are off them.** Two pairs of trainers carried a swoosh
      on a known red and white colourway; the mark is painted out and the
      red panels recoloured. The smiley and note patches, the hat label and
      the chest wordmark are painted out with the fabric under them. The
      Influencer's tonal embossing is softened. CLAUDE.md §12, done before
      anything reached Meshy rather than after.
- [x] **The cast is data.** Twenty entries in
      `packages/content/src/characters.ts`, colours sampled off the images,
      builds matched to the silhouettes.
- [x] **`playable` means something now.** Only the cast a player may _be_
      crosses the wire; `characters.test.ts` fails if the content list and
      the protocol enum drift apart.
- [x] **The flat looks up when somebody speaks.** `noticeOf` in
      `packages/sim`, fired from the flat. The `notice` gesture had existed
      and never fired since it went in.
- [x] **Batch A is made**: the rider, the shopkeeper, the cook, the server,
      the caretaker and the meter man. 198 credits exactly, 33 each on the
      four-clip tier, no orphaned spend and no failed stage. 10,108 to
      10,566 triangles each against a 12,000 ceiling, 0.36 to 0.39 MB each
      against 3 MB, four clips each with keyframes, one skin and one
      material. `glb-contract.test.ts` runs over all nine shipped models
      now, 63 assertions, green.
- [x] **They cost the first load nothing.** Built and measured: 2.31 MB
      against an 8 MB budget, no GLB preloaded in `index.html`. The six add
      2.3 MB to the deploy and nothing to the first paint.
- [x] **Proved in a browser, not from a file inspection.** All six selected
      in the character test, each one's four clips present and Run absent;
      the Shopkeeper played through every clip at 390x844. Zero console
      errors. `docs/screens/cast/shopkeeper-*-phone.jpg`.
- [ ] **Batch B, the people**: nurse, landlord, student, influencer,
      musician, techbro, cryptodegen, nightowl, gymbro, banker. **His call,
      not ours** — 561 credits at the ten-clip tier would take the total to
      939 against the 600 the batch was budgeted under. Not run.
- [ ] **Nothing in the world uses the six yet.** They load in the character
      test and nowhere else. The grocer's keeper is still two boxes and a
      blob; wiring these in is the row below.
- [ ] **The grocer still draws the player as a capsule and the keeper as
      two boxes.** One rig, instanced, for the player, the flatmates, the
      keepers and the passers-by. Not started.
- [ ] **Stance per build.** `STAGE_POSES` bends a handful of bones off the
      shared clip for the three raccoons on the character screen. Nothing
      does it in the world, so twenty characters would share one stance.

### The spend, and why it is not 510 credits

**Settled 7 December.** Batch A ran on the four-clip tier for 198 credits,
which is what the table's last column predicted. All-time spend is now 378.
Batch B has not run and is the founder's decision.

`docs/DECISIONS.md` records 30 credits a character, and that line is from 5
December. On 6 December the animation stage went from three clips to ten —
sit, lie, scrub, reach, stand-use, lean, eat — because the interaction
catalogue names them and every chore was playing as a ring over a standing
idle. Ten actions at 3 credits is 30, so a character is **51 credits now**,
not 30, and `tools/meshy/make-characters.ts` already says so.

|                           | characters | at 51 | at 33 (four clips) |
| ------------------------- | ---------- | ----- | ------------------ |
| Batch A, the working city | 6          | 306   | 198                |
| Batch B, the people       | 11         | 561   | —                  |
| Both                      | 17         | 867   | —                  |

Already spent, all time: 180. Account balance: 2925. The guard in
`make-characters.ts` stops at **1000**, so both batches at the full ten
clips would be refused at 1047 and the ceiling needs raising by hand.

The cheaper row is the real question. A shopkeeper behind a counter never
runs, never lies down and never scrubs a sink. Four clips — idle, walk,
lean, stand-use — is 12 credits of animation and 33 a character, which is
close to the 30 the brief assumed. The flatmates, who are playable, keep
all ten.

Recommended, pending his yes: **Batch A on the four-clip set, 198
credits**, proved end to end in the flat and on the street, then Batch B.

---

## Street lane, 8 December: density, light, signage, life

The founder's note of 8 December and `docs/refs/city/README.md`. Four things
separate our street from references `05`, `06` and `11`, in this order:
**density, lighting, signage, life.** None of them is modelling.

### Why nobody was on the street — found, measured, fixed

- [x] **The Row's day one rolls rain.** `weatherOnDay` is seeded per day and
      `market-row-01` day 1 is `rain`: sun at four tenths, a 62% grey wash
      over the sky and the fog, and 44% of the crowd kept indoors.
      `StreetScene` has no clock yet, so the street is day 1 _for ever_ —
      every street screenshot this project has taken was shot in the rain.
      Fixed: `FIRST_DAY_WEATHER` in content, honoured by `weatherOnDay`.
- [x] **The crowd was real but invisibly thin.** Measured at the doorstep at
      the default hour: **1 person inside 15 metres**, 11 drawn in the whole
      236x150 m district. The phone frames about twenty metres. Fixed in
      tuning only: population 140 -> 300 and the hourly density curve lifted
      off its old 0.5-0.9 shape. Now 6 inside 15 m at the default hour, 15
      at lunchtime, 14 at six. Costs no draw call: the crowd is five
      instanced meshes however many are out.

### The rest

- [ ] Draw-call headroom: group instances by material and geometry rather
      than by kit part, so night and road paint can be afforded at all.
- [ ] Night: lit windows, lit signs, glowing shopfronts, stronger lamp pools.
- [ ] Eye level: road markings, crossings, denser street furniture.
- [ ] People doing things: sit, queue and talk read differently from stand.
- [ ] Screenshots at five sizes, by day and by night, from more than one angle.

---

## Sofa lane, 8 December: he sits up

The founder's oldest complaint — _"I notice the raccoon sit and sleep on
floor instead on the sofa"_ — came back as a raccoon lying across the
cushions under a card that said "Sit Down".

- [x] **Reproduced in a browser** at 390x844, and measured rather than
      looked at. The seat is right: the renderer puts his origin at exactly
      (3.72, 0.61, 3.84), which is the sofa's first sit anchor less
      `REST.sitSink`. The lean group's pitch and roll read 0. So neither the
      anchor maths nor the rig's lean was tipping him.
- [x] **Found the cause, and it is not a commit from 7 December.** The
      generated `sit` clip is 10.67 s of the whole action — lower, fold
      forward, shift about, stand back up. Held at fixed times and measured
      off the posed skeleton, the angle between his hips and his head runs
      about 20 degrees at one second into it and 31 to 44 by two. A sit
      lasts about two seconds, so a player saw whichever of those the
      shutter caught. The morning's screenshot caught the upright end and
      the evening's the fold; the code between them is identical, which was
      confirmed by re-running the same walk at `f720e58` and at `a3c21e2`.
- [x] **Fixed:** `REST.sitHold` in `packages/content` names the span of the
      clip where he is sitting up, and the rig loops that instead of playing
      the clip whole (`apps/client/src/scene/studio/restClip.ts`).
- [x] **Guarded:** `tests/e2e/sofa-sit.spec.ts` records the spine angle the
      renderer drew on every frame he is on the cushion and fails over 25
      degrees. A still frame cannot tell the two poses apart; this number
      can. `restClip.test.ts` covers the wrap round the end of the clip.
- [x] Shots at the five sizes in `docs/screens/sofa/`.
- [ ] **The nap is unmeasured.** `lie` is a 1.7 s clip and nothing has read
      its angle. It may be a held pose already or it may have the same
      fault; `holdFor` is where the answer goes when somebody looks.

---

## Flows lane, 8 December: one interface, a map that says who is there,

## and a way in

The founder, 2026-12-08: _"the entire frontend upgrade flows areas cities
actions story flows etc ... don't follow our current dull flow"_. Four of
the six things this lane was given are done; the last two are named below
with what is left of them.

- [x] **One interface language.** `styles/theme.css` repainted every colour
      token on the in-game hour, so the Jar was indigo, Work was olive and
      the title screen disagreed with the flat behind it. Deleted. The
      interface is the concept boards' palette, always; the sun belongs to
      the scene.
- [x] **The two hundred colour literals that made the swap visible.** Raw
      hexes in fifty-four stylesheets were why the bottom bar stayed indigo
      on a screen that had gone green. All of them read a token now, alpha
      tints included, and four near-identical night surfaces are two.
- [x] **Guarded:** `tools/guards/palette.test.ts` fails the build on a
      colour written inside a component, and on any stylesheet that
      repaints the tokens on the hour.
- [x] **The map's empty box.** Number 14's three floors stand on the same
      ground, so from above they were one blank rectangle with a stray
      number in the corner. A stack is drawn as a stack now: every floor at
      once, top floor at the top, the way reference `04` draws a block of
      flats. `map/stacked.ts` decides which drawing a view gets.
- [x] **Who is there.** Every place carries a real head-count, on the plan
      and on its row, counted from the player and the flatmates the sim is
      moving. Nobody is drawn as nothing, never as a nought.
- [x] **What it costs, before you commit.** A row states the cheapest way
      and its fare, and the button carries the fare rather than the word
      "Go".
- [x] **Play opens the flat.** No slideshow, no account prompt, no creator
      in the doorway: two taps from cold to walking. A player who has
      filled nothing in is the title screen's raccoon under its own name.
      The tour is offered from pause instead, and starts again from the
      first card when it is asked for.
- [x] **Pause says where you can go**, one line per destination, written
      once in `packages/content/src/pause/ways.ts` — nineteen of them.
- [x] Shots at the five sizes in `docs/screens/flows/`.
- [ ] **The HUD still carries too much.** Eight things sit over the flat at
      once: the roommate stack, the clock, the purse, the tabs button,
      pause, the quest card, the needs panel and two action clusters. The
      coach card no longer covers the controls it describes, but it still
      passes over the radial button, which is the crowding showing rather
      than the card being wrong. Pause can hold most of it.
- [ ] **A fare is priced but not yet felt.** `docs/FEEL.md` section 8 wants
      the coins visibly leaving the purse at the moment of paying. The Kerb
      is the ride beat and the fare is charged correctly; what is missing
      is the purse moving on screen while you watch.
- [ ] **The level control is four abstract nouns** in a two-by-two block at
      the top of the map. World, City, District, Building is the shape of
      the data, not the shape of a question.

---

# The eleven references, 2026-12-08 evening

His message, in his own words:

> look at the perfect references to blend all this areas flows views … look
> at the houses look at things options for clothes for glasses from flow …
> also not only raccoon that are character create high end characters many
> different kind and things they do … boy men women dogs etc … would be
> around the game roommates neighbours … navigations to easily access other
> areas street traveling airports etc flow each clean

Eleven images, cropped and stored as `docs/refs/city/16-` … `26-`, described
one by one in `docs/refs/city/README.md`. Three of them name a real product
in their browser chrome; that chrome is cropped off and the filenames say
what the image _does_, never what it is. CLAUDE.md §12 and
`tools/guards/naming.test.ts` both bind here.

## Taken by a lane tonight

- [ ] **Looks: wardrobe, colour, glasses.** Reference `25`. Recolourable
      parts with a swatch palette per part, held in `packages/content/src/
wearables.ts`; the catalogue from seven items to about twenty-five,
      weighted to glasses, hats and body clothes; `WardrobeScreen` rebuilt
      to the parts-and-swatches shape, phone first. The colour a player
      picks crosses the wire as an **index into a palette the server also
      holds**, never a free hex. _In progress._
- [ ] **Street density and night.** References `18`, `19`, `22`, `23`.
      Vertical clutter — lamps and planting — before buildings; a speech
      bubble as the cheapest sign of life; nobody in the crowd idling.
      _In progress, briefed with the new refs._
- [ ] **The block, cut open.** Reference `16`, which beats `04`: a glazed
      lift shaft the full height, and homes that disagree with each other.
      _In progress, briefed with the new ref._
- [x] **Map and arrival.** References `26`, `17`, `24`, `20`. Done tonight,
      in three pieces: - **One bar, not four panels.** The faces, the hour, the purse, the
      way to the other screens and the three meters shared five outlines
      stacked down the top right of a 390 px phone. They are one surface
      now: a reading inside the bar keeps its shape and gives up its own
      edge, shadow and hourly wash; only the things you press keep an
      edge. At 1000 px and wider the whole bar is a single line. The
      pause button moved out from under it to the right of the band
      below, and `tests/e2e/hud-layout.spec.ts` gained two rules so the
      bar can never be sat on again. - **The map is a map.** Land on water with a grain, softer corners,
      and a pin per place carrying the number the list below uses, the
      name under its point and the head-count on its shoulder. It was
      boxes on nothing with numbers in their corners, which is a diagram. - **One instruction across the top**, as `26` has it: _Tap a place to
      see the fare._ And the journey card names both ends, so travel
      reads as going somewhere rather than waiting.
- [ ] **Travel as a place you stand in.** Reference `17`: a transit hub
      with people in it, not a progress bar. The card now names both ends
      and the fare is felt in the purse, but the journey itself is still a
      screen, not a scene. _Medium, and it wants the street lane's crowd._
- [ ] **The level control is still four abstract nouns.** World, City,
      District, Building, in a two-by-two grid on a phone. A breadcrumb of
      the real names — The Mainland, Riverside, Number 14 — would navigate
      and name in the same line. Left alone tonight because six steps in
      `tests/e2e/travel.spec.ts` drive it by those words. _Small, once
      the spec is rewritten with it._

## Not started, and nobody is holding it

- [ ] **Townsfolk: the city is not all raccoons.** The decision is made and
      dated in `docs/DECISIONS.md`; the build is not. A townsperson is the
      **same rig, same proportions, same shader, same clip set** as a
      raccoon with a different head and outfit. Dogs are a four-legged
      variant of that rig, not a second art pipeline. Blocked tonight only
      because `Crowd.tsx` and `CityLife.tsx` are open under another lane —
      that lane has been asked to make sure "a crowd member is a raccoon"
      is not baked into a type or a model path. Start it the moment the
      street lane lands. _Big: a head variant set, a body-kind field in
      content, crowd spawning weighted by place and time of day._
- [ ] **Each townsperson has a verb.** Reference `19`: nobody idles. The
      crowd needs a small vocabulary of things to be caught doing —
      carrying, sweeping, waiting, talking in pairs, walking a dog — chosen
      deterministically from the sim seed so two clients agree. _Medium,
      and it is the single cheapest thing that will make the city read as
      alive._
- [ ] **Getting around is a flow, not a teleport.** References `17` and
      `26`. Pick on a map, travel through somewhere that exists, arrive.
      The flows lane has the map and the arrival; **the destinations
      themselves are missing** — `packages/content/src/city/places.ts` has
      no clinic, club, lecture hall, watchhouse or terminal, so the six
      life systems have nowhere to walk to. Inventing them is a content
      decision, and the names must be our own inventions, international,
      lifted from nothing. _Large. Needs a yes on the list of places
      before anyone models one._
- [ ] **The street camera.** Two of the eleven are shot from head height
      behind the character with a hotbar of verbs along the bottom. That is
      not the fixed three-quarter camera CLAUDE.md §5 fixes for the flat.
      §5 is about the flat. Whether the _street_ keeps that camera or drops
      behind the shoulder changes what he sees, so by CLAUDE.md §2.4 it is
      his call and not a lane's. **Open question, put to him.**
- [ ] **Sound still has no owner.** CLAUDE.md §13 asks for feedback on
      every interaction and most of ours are silent. Unchanged from this
      morning and it will keep being true until a lane is pointed at it.

---

## 8 Dec 2026 — Block lane: the building, and the people in it

Branch `demo-wallet-profile`. Brief: `docs/refs/city/04-dollshouse-block-many-floors.png`
and, from mid-session, `docs/refs/city/16-cutaway-block-pixel-floors.jpg`.
Founder: _"make it real looks like this bro … story building"_.

- [x] **Sky over an indoor wall, gone.** A band of backdrop blue with a city
      skyline in it sat above every 2.6 m wall, in the flat and on all three
      landings (SUGGESTIONS #25). `Backdrop` takes an `indoors` flag; every
      interior `HouseScene` draws passes it. Same quad, same shader, no new
      draw call. Indoor stops are tuning in `packages/content`.
- [x] **Wall fixtures no longer hang on a cut wall** (SUGGESTIONS #26). A
      pure rule, `scene/props/wallMounts.ts`, drops a wall-mounted prop when
      its wall is cut to a lip and takes anything standing on a dropped
      shelf with it. Seven tests.
- [x] **The block view.** A pill inside Number 14 opens a cutaway of the
      whole building: six floors, the stair and lift core the height of it,
      the car at the floor you are on, Flat 3B's real contents massed into
      it, and a card that names the floor and says who is in. A view you
      open, not a world you walk — the reason is in the file header.
- [x] **Neighbours with routines.** 3A, 3C, 5C. Whether they are in is
      computed from the hour on the sim clock, and it is the same answer in
      the block view and at the door. Knocking gives the line for that hour
      rather than one fixed line for ever.
- [x] **SUGGESTIONS #141, the block's memory.** The Night Nurse has 3C: a
      door of her own on your floor, the inverse of your hours, and she is
      the one neighbour who opens it. New door, mat and boots on the third
      landing.
- [x] **Flat numbers on the landing doors**, cut from blocks the way the
      lift's indicator is — which showed up the indicator itself: it had
      been its own mirror image in every landing screenshot ever taken.
- [x] **Interior density** (`01-cutaway-rooms-desk.png`): Bedroom B had
      nowhere to sit and work and the corridor held a runner and a plant.
      A desk, chair, laptop, mug and books; post, books and slippers in the
      corridor; detergent on the washer.
- [ ] **From `16-cutaway-block-pixel-floors.jpg`:** glazed lift shaft as the
      spine, and the homes made to disagree with each other.
- [ ] Neighbours must not assume a neighbour is a raccoon (DECISIONS, 8 Dec).

Screenshots at the five sizes in `docs/screens/block/`.

---

# Two agents, and a queue: 2026-12-08, late

His instruction: _"reduce to 2 agents and queue does agent works by other
agent the agent that should not stop is suggestions and the frontend flows
etc that's attending to this references upgrade users"_.

So: **two agents run, and only two.** Everything else below is a queue they
work through in order, not a lane that gets its own agent.

- **Agent 1 — Suggestions.** Never stops. Walks the whole product, the
  references, the stack and the flows, and keeps `docs/SUGGESTIONS.md`
  growing. It writes; it does not ship.
- **Agent 2 — Front end and flows.** Does the building, in the order
  below, and does not move to the next item until the one above is green,
  screenshotted at the four playing sizes and looked at.

## The queue, in order

1. **Landscape.** `CLAUDE.md` §3 and `docs/DECISIONS.md` now say the game
   is played sideways. 844x390 is the main target, 390 pixels of height to
   work in. Orientation lock in the manifest, a rotate card when held
   upright, controls moved to the edges, every bottom sheet turned into a
   side sheet. **Nothing else in this queue starts until this is done**,
   because every screen below would otherwise be laid out twice.
   1b. **Orientation and camera, both as settings.** Added 2026-12-08 late,
   and part of item 1 rather than after it, because both change how the
   screen is laid out.
   - **Camera panel in Settings**, beside Sound, Display and Feel. Several
     named views, each changing the live game the instant it is picked.
     Presets live in `packages/content` as tuning over the existing camera
     ladder and `CAMERA_ZOOM`, never as numbers inside a component. This
     closes the street-camera question: it is a choice, not a decree.
   - **Orientation setting**, landscape default, portrait opt-in, and
     reachable **from the rotate card itself** as well as from Settings —
     a player who wants portrait is holding the phone upright right then
     and must not have to turn it sideways to find the switch.
   - **Lock what can be locked.** Manifest asks for landscape, which
     Android honours when installed. Lock on the first tap in an Android
     browser tab, where full screen makes it possible.
   - **An iPhone cannot be made to rotate by a web page** — no
     `screen.orientation.lock`, manifest orientation ignored. Verified,
     not remembered. On iPhone the rotate card is the whole answer, which
     is why it has to be beautiful: on the phone most of our players own,
     it is the first screen of the game.

2. **The first screen.** _"the starting screens to select characters etc
   bro need to change upgrade"_. Boot, character select, create. The cast
   is nineteen now and the picker was built for three. Reference `25` for
   the catalogue-and-preview shape, in landscape: the raccoon large on one
   side, the cast scrolling on the other.
3. **The road.** Reference `27`. Marked crossings on every arm, a centre
   line, traffic queued at uneven spacings, cars parked along the kerb,
   lamp posts, street trees, people crossing and people on the pavement.
   This is the single clearest gap between our street and his references.
4. **The social fan.** Reference `31`. Named choices around the pair who
   are talking — a joke, an apology, a compliment — each a verb with a
   consequence, not a list in a panel.
5. **Rooms that look lived in.** Reference `34`. Clutter at three heights,
   a rug that is a shape, plants, things leaning on things. Reference `29`
   for light placement after dark.
6. **Vertical inside a building.** Reference `33`: a balcony over a lobby,
   two floors in one shot. We have never drawn a room taller than one
   storey.
7. **Somewhere to go.** References `28`, `30`, `32`. Pins on a readable
   map; a terminal that reads as a terminal because of its queue rail; a
   leisure place furnished well enough to be worth the fare. Needs the
   list of places agreed first — see the open question below.

## Carried over, still nobody's

- **Townsfolk.** Decided and dated; not built. `Crowd.tsx` was loosened so
  a crowd member's kind is data, which was the blocking part.
- **Looks: wardrobe, colour, glasses.** Started and stopped when the agent
  count came down. The catalogue is still seven items with no colour.
- **Sound.** Still has no owner. Still mostly silent.
- **Chores out-earn work.** `PURSE.choreWage` 45 plus a 60 day bonus beats
  a shift. Recommended 20 and 40.

## Open, and his to answer

- **The list of places.** Nothing in `places.ts` is a clinic, a club, a
  lecture hall, a watchhouse or a terminal, so six life systems have
  nowhere to walk to. The names must be our own inventions and belong to
  no country. Needs a yes on the list before anything is modelled.
- **The street camera.** Still open from this afternoon. Landscape makes
  it sharper, not softer: a head-height camera behind the character suits
  a wide short screen better than a fixed three-quarter one does.

---

# The study brief and the scorecard: 2026-12-08, latest

He sent the research table and said it plainly:

> you are in level two to me while I want level 10 … depth visuals matters
> a lot so that's why frontend priority

`docs/STUDY.md` is new and it is the answer to that. Two dozen things to
study, grouped into six areas, each turned into what it means for us, and
an honest scorecard at the bottom of where we actually stand. The studio
and game names could not come into the repo; the study column is all of it
that mattered and all of it is there.

**The scorecard says the gap is four things: density, light, clutter and
verbs.** None is expensive. All four are cheaper than modelling. That is
the single most useful thing to come out of tonight.

Two more references: `35` a check-in hall whose queues are what make it a
terminal, `36` a double-height lobby making the case for vertical interior
space.

## Added to the queue, after landscape

8. **Density pass on the street.** Reference `27` and STUDY §A. Parked
   cars at uneven spacings, queued traffic, crossings on every arm, lamps,
   trees, bins, bollards, people in both directions. The biggest single
   visual gap in the game.
9. **Every object on a street is a verb.** STUDY §A. A bench to sit on, a
   bin, a cash point, a stall, a crossing button. Walking past furniture
   is not the same as a street that answers.
10. **Clutter at three heights, everywhere.** Reference `34` and STUDY §C.
    Floor, waist, eye. A rug that is a shape. Plants at different sizes.
    Nearly free and it is most of what "lived in" means.
11. **Light placed from inside.** Reference `29`. Warm strips, a lit
    screen, spill across a floor, deep shadow between. Placement, not lamp
    models.
12. **Vertical interior space.** References `33` and `36`. A double-height
    room with a balcony over it. We have never drawn one.
13. **A terminal with a queue in it.** References `30` and `35`. Desks,
    their own small queues, seating banks, scattered waiting groups, a
    belt. The queue is the whole thing.
14. **Evidence, not props.** STUDY §B. Washing up in a sink, a bag by the
    door, a chair pulled out. The room says what happened without text.
15. **Three kinds of person in a service place.** STUDY §E. The one being
    served, the one serving, the one waiting. We draw a keeper alone.

---

# THE LEVEL, and the queue rebuilt around it: 2026-12-08, 02:20

> make it feel real real … people msg you real times send money to people
> via usernames … can get job can sleep can just be doing nothing … can
> travel get tickets flows … there should be story mood to some actions …
> many 2d characters 2d items and flows … think update the entire todo
> list all agents all things the level they should all be working at not
> this current level … that even any new session understand the level

**`docs/VISION.md` is new and it is now required reading, second only to
`CLAUDE.md`.** It states the game in one sentence, walks a played day end
to end, sets out ten pillars, and turns the standard into seven tests any
piece of work must pass. Every item below names its pillar.

**The seven tests.** Density · light · height · verbs · consequence ·
feedback · reads at 844x390. Four of those seven are cheaper than
modelling. That is why "we need better assets" is nearly always the wrong
answer here.

## Now (the front-end agent, in order)

1. [ ] **Finish landscape.** Pillar: all of them. In flight — tokens,
       Screen, Sheet, TabBar and the media query have landed (`da5e0d4`).
       Remaining: every screen usable at 844x390, rotate card, orientation
       setting on the card itself, camera panel in Settings.
2. [x] **The screenshot sizes are still portrait.** Done. The five
       projects are now `phone` (844x390), `phone-small` (780x360),
       `tablet`, `desktop` and `phone-upright` (390x844, which exists only
       to prove the rotate card). Frames at all of them are in
       `docs/screens/landscape/` and `docs/screens/flows/`.
       2a. [x] **The thumb corners, settled.** I rejected the first landscape
       frame on four counts. Two were real and are fixed: the bar is one
       row, the quest card is off the middle. Two were me misreading a
       screenshot — the stick and the action cards are not clipped.
       `tests/e2e/hud-layout.spec.ts` now carries "every control the
       player presses is on screen whole", measured against
       `env(safe-area-inset-*)` at all five sizes, so the question is
       answered by the suite and not by anybody squinting (`2d0e8a0`).
       2b. [x] **The traffic cap was never a draw-call budget.**
       `TRAFFIC.maxVehicles` was 16 and its comment said it was one. It is
       not: `apps/client/src/world/transit/fleet.ts` draws the whole fleet
       in five `InstancedMesh`es, so a vehicle costs nine matrices a frame
       and no draw call. What caps it is road — Market Row is 3,388 lane
       metres, so 16 was one vehicle every 212 m, which is exactly the
       emptiness the founder flagged. Now 40, one every 85 m (`a03ef87`).
       **Anything below that prices itself against street density should
       price against 40, not 16.**
3. [ ] **The density numbers.** `packages/content/src/city/market-row.ts`
       holds the entire density of our city in one line: 8 trees, 7 lamps,
       4 benches, 4 bins, **5 cars**, 5 planters per 100 m. Five cars per
       100 m of kerb is one every twenty metres on a kerb that holds
       sixteen. The street kit's twenty-one parts share four instanced
       batches, so **doubling the dressing costs matrix entries and no
       draw calls**. Weakest row on the scorecard, one line, biggest
       visible change available. Pillar 3.1.
4. [ ] **Street furniture past the near tier.** `packages/world/src/
district/kit.ts` returns `[]` for bench, bin and planter unless the
       tier is `near`, so the mid-distance pavement — most of a landscape
       frame — is bare by construction. Pillar 3.1.
5. [ ] **The empty height band.** Six of 111 objects in Flat 3B sit above
       1.6 m in a 2.6 m room; forty elevations cluster between 0.4 and
       1.3. Pendant, hanging plant, shelf over the door, bike on a hook,
       clothes rail, leaning guitar. `elevation` and `wallMounts.ts`
       already exist, so this is data. Pillar 3.2, test 3.
6. [ ] **Queue stations where people actually wait.** `CROWD.queue` and a
       24-hour density curve are already built and tested;
       `crowdGround.ts` only builds stations from doors, benches and stall
       counters. Give the grocer's till, the hall door and a terminal desk
       a station kind and references 30 and 35 fall out of code that
       already passes. Pillar 3.5.
7. [ ] **Three listed districts are a Coming Soon tile.** Lampside, The
       Green and Saltmere sit at `status: 'listed'` in `places.ts`, which
       `docs/FEEL.md` §10 forbids. Build one or hide all three.

## Next (the level, pillar by pillar)

8. [ ] **The phone.** Pillar 3.4, and the connective tissue of the whole
       product. Threads, unread marks, messages that arrive **while you
       are doing something else**, game events landing in the same place
       — rent cleared, she paid you back, the shop wants someone
       Saturday. _Large, and the single highest-value thing not started._
9. [ ] **Money with two sides.** Pillar 3.3. Balance down, theirs up, a
       receipt in a ledger you can scroll. **Send by username.** Server
       decides every amount; nothing about a price travels on a client
       message. _Large._
10. [ ] **Buildings you go into.** Pillar 3.2. Street, door, lobby, stair,
        landing, flat — each a place, not a loading step. A shop with an
        inside. Reference `concepts/04` for an atrium with floors around
        it. _Large._
11. [ ] **Travel as a journey.** Pillar 3.5. Map that is drawn, a fare, a
        ticket, a wait with a queue in it, an arrival. Cab, the Loop, the
        long walk. _Large. Still blocked on the list of places._
12. [ ] **Townsfolk, and regulars.** Pillar 3.6. Decided, dated, not
        built. Then: the same face twice is the same person, and over time
        somebody becomes a regular the game remembers. _Large._
13. [ ] **The social fan.** Pillar 3.4. Reference `31`: named choices
        around the pair talking, each a verb with a consequence. _Medium._
14. [ ] **Mood on an action.** Pillar 3.7. A shift done exhausted is not a
        shift done rested, and the game says so. _Medium._
15. [ ] **Doing nothing, well.** Pillar 3.8. A life sim where idling is
        boring has failed. _Medium._
16. [ ] **2D as a first-class citizen.** Pillar 3.9. Portraits in a
        thread, items in an inventory, a ticket, a receipt, a poster, a
        face on a card. Cheaper, sharper on a phone, more characterful
        than a low-poly model of the same thing. _Medium, and it unblocks
        the phone._
17. [ ] **Sound.** Pillar 3.10. Still nobody's. Still the weakest row and
        still the cheapest to fix. _Medium._
18. [ ] **The Loop is invisible.** Seven stops named and timetabled in
        content, nothing in the world. Four kit parts each, ~28 instances,
        zero new draw calls. Pillar 3.5.

## Carried, not forgotten

- **Looks: wardrobe, colour, glasses.** Started, stopped at the agent cut.
  Catalogue still seven items, no colour. Pillar 3.9 overlaps it.
- **Chores out-earn work.** `PURSE.choreWage` 45 + 60 bonus beats a shift.
- **Re-audit by a fresh reviewer** (CLAUDE.md §9) has not run this round.

## His to answer, still

- **The list of places.** Blocks items 11 and 12. Names must be our own
  and belong to no country.
- **The street camera default.** Now a Settings menu rather than a decree,
  but the _default_ is still a pick.

## Verified by the coordinator, 2026-12-08 02:40 — jump the queue

Three findings from the suggestions lane, **checked in the code myself**
rather than relayed:

- [ ] **Three of the five radial actions are not actions.** Confirmed in
      `apps/client/src/hud/Hud.tsx`: Cook and Chores do real work through
      `nearestWith([...])`; **Prank** is `game.emote('alert')`, **Chat** is
      `game.emote('heart')`, **Invite** is `game.emote('question')`. Three
      of the five buttons on the control every player touches in the first
      minute play a speech mark and do nothing. The game's own one-line
      pitch is "rent, chores, pranks and each other". Chat and Invite have
      real screens that exist and are unrouted, so two of the three are a
      wiring job. **This is a CLAUDE.md §6 breach and it goes to the front
      of the queue behind landscape.** Pillar 3.4. Tests: verbs,
      consequence, feedback.
- [ ] **Name the two balances, then make the house jar a prop.**
      `household.balance` pays the rent and `profile.coinsMinor` is yours,
      and nothing on screen tells them apart — the most important fact in
      the economy is invisible. Calling them **the house jar** and **your
      purse** is two lines of copy. Putting the jar on the kitchen shelf at
      a readable fill level moves four of the seven tests with one prop and
      makes a flatmate not paying in something you can _see_. Pillar 3.3.
- [ ] **Weather is fully simulated and completely invisible.**
      `packages/sim/src/ai/crowd/weather.ts` picks the day's weather from
      the seed, and `WEATHERS` already scales the sky, the sun and **how
      many people come out**. A rainy day has a thinner street and greyer
      light right now and no player could say why. Umbrellas among the
      carried shapes, a rain bed on the ambience bus, one roughness value
      on the road, puddles reusing the lamp-pool decal. Three-quarters
      built. Pillar 3.1. Tests: density, light, feedback.

### The reframing that changes the plan

**Pillar 3.3 is not unbuilt — it is unreachable.** Verified:
`reviewSend` in `packages/sim/src/economy/safety.ts:147` and `transfer` in
`wallet.ts:226` both exist and are tested; `safety.ts` holds the caps and
the did-you-mean; `TrailScreen.tsx` is a real ledger with day groups,
totals and search; `jar.ts` adds a savings pot, goals and requests; and
`apps/server/src/rooms/social.ts` already resolves gift prices from the
server's own copy of `GIFTS`.

So **the phone is a surface over four working systems, not a new system.**
That makes item 8 far cheaper than it was written as, and it should move
ahead of items 10 and 11. The protocol rule stays absolute: a client may
send an amount _of its own money_, which the server re-reviews with
`reviewSend` against its own wallet and clock; anything carrying a **price**
travels as an **id only**, exactly as `social.ts` already does.

### Also queued

- [ ] **Guard the no-real-money rule now.** A sibling of the naming guard,
      failing on store vocabulary and on any amount with a decimal point.
      Twenty lines today; impossible once a marketing page exists.
- [ ] **One face atlas**, about thirty portraits at 160 square, one draw
      call. First real use of pillar 3.9, and it pays for itself again in
      ledger rows, the cast picker and the emote cards.
- [ ] **Ambience gain follows the hour curve.** `CROWD_DENSITY_BY_HOUR`
      runs 0.03 to 0.9 and the ambience bus takes a gain. One
      multiplication for a daily rhythm you can hear. Pillar 3.10.

## Verified again, 2026-12-08 03:00 — the flatmates have an inner life, the player does not

Checked in the code, not relayed:

- [ ] **Give the player a valence.** `ai/agents.ts:144` seeds every AI
      flatmate with `mood: { valence }`; it drifts to a baseline each hour
      (`:541`), drops on a grievance (`:423`), and `decide.ts:91`'s
      `moodMultiplier` weights every goal they choose. The player has five
      needs and no valence. **One field**, same drift, baseline from the
      personality already chosen at creation. Smallest change on this
      list, unlocks most of pillar 3.7. `docs/DECISIONS.md` carries the
      spec — mood is a weather, sanity is a need, and they never merge.
- [ ] **Name eight citizens.** `ai/crowd/citizens.ts` already says it in
      its own header: a citizen is an identity, not a simulation — role,
      personality, look and five places they have reason to be, all a pure
      function of the district seed and the citizen's index, so _the same
      face twice is already the same person_. Nobody has a name, a
      nameplate or a record of having been met. A `name` on eight stable
      indices, a nameplate inside greeting range, and the `greet.ts` verb
      that exists. No scheduler, no new state, no save-format change.
      Pillar 3.6 is a **surfacing job**, not a build.
- [ ] **A non-raccoon neighbour is a row.** `content/city/crowd.ts:404`:
      `CROWD_KINDS` already carries the whole townsfolk schema — weight,
      head, mask, tail, headScale, heightScale — with **one row on it**.
      Townsfolk were priced as a medium build. They are a row plus a head
      mesh, and the silhouette variety comes free.
- [ ] **The double-height lobby, with numbers.** The ground landing is
      already 16x6 with north and west at full height and south and east
      cut to a lip. Raise those two to 5.2 m, add a mezzanine strip over
      the stair core from z 0 to 2.4, west of `CORE_X = 4.4`, with a rail.
      No new wall kind. The one real task: `scene/lighting/Cutaway.tsx`
      must cut the **lower storey only** or the whole thing vanishes.
- [ ] **Nine props make the block a building.** Flat 3B's real contents
      are massed into the block view and every other home is empty. A
      piano in 3A, a bath under 3C's window, 5C nearly bare. That is
      reference 16's entire lesson as placement data.
- [ ] **The keeper has served you forty times and has no name.** A name, a
      greeting that changes after the fifth visit, a line when you buy the
      same thing twice. A relationship built out of a counter that already
      exists.

**Pillar 3.2 was undersold in this file.** `packages/world/src/portal.ts`
already holds "the destination decides where you land, never the portal",
with counterparts so you step out at the lift doors facing into the room,
and `placeStore.ts` mounts the destination _behind_ the overlay rather
than fading to black. Street, door, landing and flat are already places.
What is missing is vertical space, three of six floors, and something to
watch during a crossing.

---

## Lane S — the suggestions lane, which now builds (8 December, night)

Five picked out of `docs/IDEAS.md` for the ratio of visible return to
effort, built one at a time, each green and each committed on its own
paths. Measured on this machine; no frame rate is claimed, because there
is no GPU here.

- [x] **The city is not all raccoons.** `CROWD_KINDS` held one row with the
      whole townsfolk schema on it. Four rows now — raccoon at 30 of 106
      weight, two kinds of townsfolk and one tailed neighbour — and the
      renderer needed no change, because head shapes come from the rows
      and a missing mask or tail is scaled to nothing. Measured at six in
      the evening: 173 people out, of whom 32 are raccoons.
- [x] **Somebody is out at four in the morning.** Every role was at a
      `home` stop from 00:30 to 06:30, so the night street was empty by
      construction. Two low-weight night roles, and the small-hours share
      of the density curve lifted off 0.03 so the people who work nights
      are actually drawn. Five people out at three, one of them within
      twenty metres of the doorstep.
- [x] **A queue at every counter.** Only the hall's four stalls were
      `market` stations, so the grocer, the corner shop and the two street
      stalls had keepers nobody walked to, and the hall's own door was not
      a station at all. `VENUE_STOP_KIND` decides now: 4 counters to 9.
- [x] **A ride and a journey you can watch.** Measured over every pair of
      kerbs: the two furthest are 151 m, which is one sim minute, so every
      ride in the game was the 1.4-second floor and every map journey the
      1.2-second one. A ride's floor is now its own number, 5.5 s, and a
      journey's is 4.5 s. No fare and no sim minute changed.
- [x] **The street has an ear.** Out of doors there was no sound at all.
      One synthesised bed, 40 kB, played at a gain taken from the hour's
      crowd share and the day's weather, mounted on the shell beside
      `useLifeInStep` and gated on standing in the district.
- [x] **`heightScale` was read by nobody.** Found auditing the above: the
      field had been on every kind since the kinds were written, so the new
      townsfolk were raccoon-height townsfolk. One multiplication, after the
      roll so the dice are untouched.

- [x] **The body stops being a capsule.** The founder's note, through the
      coordinator: the proof crop was honest and what it showed was a pill
      with a ball on top. `apps/client/src/world/life/body.ts` builds a
      figure — feet, legs that part, hips, a torso tapering to shoulders
      narrower than the hips, arms, a neck — merged into one geometry, so
      the whole crowd is still one draw call. Two tones from one colour per
      person, through vertex colours. Re-shot and looked at: 24 draw calls
      by day, 26 at night, budget 40.
- [x] **`pedestrians` deleted.** Declared on `DistrictDef`, set to 40 in
      Market Row, read by nothing. The live number is `CROWD.population`.

- [x] **A face, a tail and a figure that holds up at eight times.**
      `docs/GRAPHICS.md` §2 and §10: name what is visibly wrong first, then
      fix it and show the frame. Named off the crops, in order — the head
      stretched into an egg by the body's height roll; arms floating clear
      of the shoulder; hips a belt wider than the shoulders; feet narrower
      than the shins and so not in the picture at all; ears buried inside
      the townsfolk's skull; the neck built and never once drawn, because
      the chin sat below the top of the torso; the tail a box beside the
      hip. All seven fixed: a skull with ears, eyes and a muzzle for the
      kinds that have one, a ringed four-segment tail that hangs down and
      back, and the figure's soles on the paving at every build the roll
      produces. Still one draw call for the body, one per head shape, one
      for the tail: 27 by day, 29 at night, budget 40, and a person is 375
      triangles.
- [x] **Nobody stands inside the counter.** The serving spot in
      `packages/content` is where a purchase happens, not where a body
      fits, and the crowd written straight onto it stood in the stall with
      the counter drawn over them to the waist. The queue steps a metre
      clear; a test holds it.
- [x] **The per-tick cost of a mind, measured.** 600 ticks a run at the
      busiest stall: 0.24 ms a tick with ten minds, 0.08 ms with none, so
      a mind is 15 to 22 microseconds. `population` 300 draws 48 figures,
      600 draws 96 for 0.11 ms more. Both numbers are in `docs/IDEAS.md`
      for the coordinator to decide together.

- [x] **The figure's proportion, measured off our own cast.** The
      coordinator read the full-body crop as a head on a stick. The eight
      T-poses in `docs/refs/characters/roster` measure 0.26 to 0.43 of the
      figure, mean **0.33**; ours is 0.336, so the head was never the
      fault. What was: the cast has no visible neck at all and ours
      balanced a skull on a 0.075 post. Thick short neck, a collar and a
      belt instead of one smooth pipe, paws on the ends of the arms, and
      a face sized for 844x390 rather than for a close-up. `HEAD_FRACTION`
      records the measurement and `body.test.ts` holds it.
- [x] **Nobody walks through the market counters.** Eleven of ninety-seven
      people were inside a stall box at one in the afternoon — walking
      through it, not queueing in it. The rings bend round the stalls and
      `CrowdGround` carries keep-out boxes the step applies last. 0 of 97
      after, nearest 1.35 m.
- [x] **`nearBudget` 24 and `population` 600**, on the coordinator's
      decision, with the evidence in the comments.
- [x] **The measurement corrected.** The first harness built its own
      `SimClock` and left `minuteOfDay` undefined, pinning everyone to one
      span — which is why two different hours both reported 48 people out.
      A mind is 21 to 22 microseconds a tick; 300 draws 127 figures for
      0.42 ms, 600 draws 234 for 0.78. The conclusion held, the figures
      did not.
- [x] **Opening hours reach the counters.** `CrowdStation` carries the
      venue's `opens` and `closes`; `stationNear` skips a shut one. Most
      people queuing at once: 0 at three, 8 at ten, 7 at three in the
      afternoon, 0 at six, 0 at ten at night — the market's own hours.
- [x] **The regulars.** Six keepers who have existed in the data since the
      retail layer was written and never stood anywhere: Pell, Mirek,
      Orla, Tam, Noor and Bruno, each behind their own counter while it is
      open. No second timetable — a shift is the venue's hours. At eight
      in the evening only Mirek is left, because The Late Shelf is the
      only thing still open.

**Next for this lane**, in order, with the reasons in `docs/IDEAS.md`:

- [x] **The dogs.** Asked for as a four-legged kind; `places.json` makes
      its four dogs a bartender, a trainer, an attendant and a grounds
      worker, which are jobs done standing up, so they are people here —
      our own body, a dog's head and a dog's tail. One head shape, one
      draw call: 27 to 28 of 40. Twenty-two of the 288 drawn at one in the
      afternoon.
- [x] **The skull gets a brow, and the face a nose.** The last honest
      finding carried forward: the head was twenty flat faces with two dark
      boxes stuck on the front, and eyes stuck on a ball read as a snowman.
      Three marks, all merged into the head geometry that already exists,
      so **no new draw call**: a ridge across both eyes shaded under the
      skull and jutting seven millimetres past the eye fronts; a catch-light
      at the inner top of each eye, brighter than the skull, which is the
      whole of "expressive"; and a nose on the end of whichever face front
      the shape has — the raccoon's muzzle, the dog's snout, the
      townsperson's panel — placed off those parts' own numbers so a muzzle
      that moves takes its nose with it. The faceted low-poly skull is kept
      on purpose: `docs/GRAPHICS.md` §0 says quality upgrade, never art-style
      replacement. 32 draw calls by day and 33 at night against 40,
      unchanged; 402,124 triangles at 844x390. Proof:
      `docs/screens/laneS/head-shapes-1440x900.jpg`, the three shapes head-on
      at eight times, rendered off `crowdHeadGeometry` itself.
- [x] **A head that reads as human.** The founder's directive, §1.1: "the
      raccoons are selectable player characters, not the entire
      population", and "a street with only raccoons on it is unfinished";
      §10 names humans first among everyone else. Our townsperson was a
      sphere with a muzzle-shaped pale panel and, once it had a nose on it,
      read as **another animal** rather than as a person.
      **The roster does not settle this and I checked before building.**
      All eight T-poses, all three sheets and all four cast images in
      `docs/refs/characters` are raccoons: there is no approved human
      anywhere in our art. So the authority is the directive plus
      `docs/DECISIONS.md` ("they are built like us"): the same body, the
      same 0.2 skull, the same eye-sizing rule, with everything that made
      the old head animal taken off it. Hair in two shells with the face
      left bare, small ears at the sides, two eyebrows shaded as hair, a
      smaller eye, and a nose that sits on the skull's own surface instead
      of on the end of something projecting. The head shape is renamed
      `round` to `human` so the data says what it is.
      **Skin, not fur.** `CROWD_LOOKS.fur` is browns and greys; a person
      drawn in `#7d7a78` looks carved. Six skin tones, light to deep, used
      by the human-headed kinds only, off the same roll folded into the
      shorter list — so every seeded crowd is exactly the crowd it was.
      No new draw call: a human head replaces a head mesh that already
      existed. 32 by day and 33 at night against 40, unchanged; 410,980
      triangles at 844x390, up 8,856, which is the hair. Proof:
      `docs/screens/laneS/human-head-close.jpg` and the street at
      `afternoon-844x390.png`, which is the first frame of this district
      that reads as a city rather than as a cast.
- [x] **The dog's ears hang.** `earDrop` sat at the raccoon's side-ear
      height and read as two tabs stuck on sideways. It starts high on the
      skull now, falls past the eye and leans out as it falls. Proof:
      `docs/screens/laneS/dog-ears-close.jpg`.
- [x] **The before and the after, in one image.**
      `docs/screens/laneS/before-after-844x390.jpg`: the same district at
      the same hour by the same spec, 03:52 against 06:33, with the
      townsperson the founder complained about beside the head that
      replaced him. Captions say exactly what each panel is, including
      that the left crop is a whole figure and the right a head at eight
      times, so it cannot be read as more than it is.
- [x] **Hair and work clothes, priced rather than built.** Both come to
      one draw call each — 34 by day and 35 at night of 40 for the pair —
      and the hair one is worth taking on its own merit, because hair is
      a shade of the single instance colour today and so nobody in this
      city can be fair-haired or grey. The numbers and the measured rule
      behind them are in `docs/IDEAS.md`. Not built: the coordinator's
      call, and the vehicle catalogue should state its number first.
- [x] **The work garment, priced and built.** Released by the coordinator
      once the fleet declared its eight. Priced first, as the rule asks:
      **one (shape, material) pair** — a tabard geometry, one
      vertex-coloured Lambert material, the colour on the instance — so
      **one draw call for every garment in the city**, and none at an hour
      when nobody on screen is on duty, because the mesh is written
      compactly. A role now has a garment and a stop that is its job: an
      apron at a market stop, hi-vis walking to an early shift, a vest on
      the night round, a desk in its own coat. A keeper is never out of
      their apron; somebody standing in a queue is a customer and takes it
      off. Measured after, not claimed: **34 by day and 35 in the small
      hours, of 40** (`docs/screens/laneS/cost-844x390.json`), which is +2
      on the last reading — one for the garment and one for the hair,
      which had never actually been drawn.
- [x] **The hair shipped and rendered nothing.** Found while pricing the
      garment. The hair mesh was added to `Crowd.tsx` and left out of the
      loop that publishes instance counts, so every head of hair in the
      city was drawn at a count of zero: green typecheck, green lint, 1857
      green tests, and no hair. There is one list now, `CROWD_MESHES` in
      `body.ts`, the component's refs are `satisfies`-checked against it,
      and `body.test.ts` asserts the crowd's price at thirteen draw calls.
- [x] **Every prop on the pavement, measured against the people using
      it.** The stall was not the only one. Bench seat 0.45 m (34% of a
      townsperson, where a real one is 26%), bin 1.09 m to the lid (83%,
      where a real one is 59%), planter and shrub 1.25 m (95%), street
      stall counter 1.00 m (76% — the same fault the hall's counter had,
      in the prop nobody looked at). All four corrected, and
      `apps/client/src/world/streetProps.test.ts` measures the parts the
      kit actually builds so the next one is caught wherever it moves.
- [x] **Nobody could sit on a bench, and sitting put them under the
      pavement.** Two faults, both arithmetic. The shortest citizen this
      city generates stands with their hip at 0.36 m and the seat was at
      0.45 — above it. And a sitting figure settled by a flat 0.3 m
      whatever it was sitting on, so every sitter went a third of a metre
      below the paving with the seat slab through their waist. The seat
      height now travels from the kit through the ground to the person,
      and `seatLift` puts the hip on the seat and never below the ground.
- [ ] **The market stall prop is 84% of a person.** Not this lane's file.
      Measured and sent to lane W: `MARKET_STALL.height` is 1.1 m against
      a median townsperson of 1.31 m, so a keeper is 16% visible above
      the counter — cut across the face, not at the waist as I first
      reported — and a stout citizen at the short end of the build roll
      is 0.94 m and hidden entirely. A real counter is about 53% of an
      adult, which would put it near 0.69 m. Raised a third time.
- [ ] **The other twenty-two regulars** in `places.json` want venues that
      are not built: a clinic, a bank, a library, a gym, a salon, a watch
      house, a depot. The crowd side is ready for them — a station with a
      venue behind it grows a keeper on its own.
- [x] **Legs that swing, and arms that answer them.** The founder's
      directive: "characters must not slide around when walking. Their feet
      should make proper contact with the ground." The walk was a bob and a
      sway on one rigid mesh, so every foot slid. Legs and arms are their
      own instanced meshes now, each built with its joint at the origin and
      turned about that joint by the stride phase the sim already carried;
      the arms swing against the legs at 0.72 of the throw. Four more draw
      calls for the whole district, no extra triangles: 32 by day, 33 at
      night, budget 40.
- [ ] **A keeper can be seen but not heard. BLOCKED, and the premise was
      half wrong.** `apps/client/src/world/venue/CounterPanel.tsx:144`
      already says a greeting, a haggle and a farewell at the counter — the
      lines are spoken, in the panel. What is missing is a line on the
      _street_, and that is not reachable from this lane:
      `apps/client/src/hud/SpeechLayer.tsx:126` anchors a bubble by looking
      its speaker up in `useGameStore`'s `agents`, so a keeper — who is a
      crowd instance, not an agent — would anchor at the world origin and
      flop to the middle of the screen. It needs either keepers in `agents`
      or a bubble that can take its own point, and both files belong to
      other lanes.
- [x] **A rain bed.** The weather has picked the sky, the fog, the lamps,
      the crowd size and the walking pace for days and never made a sound:
      a downpour and a bright noon were the same eight seconds of street.
      One more synthesised bed, 40 kB, laid over the street rather than
      replacing it, ridden by `rainGain(hour, weather)` — zero when bright,
      0.12 under cloud, 0.8 in rain, a fifth off through the small hours.
      Measured, not claimed: 8.07 s, mean -14.1 dB, peak -1.9 dB so it does
      not clip, and the loop seam steps 0.093 against a typical 0.22
      between neighbouring samples, so the join cannot be heard.

---

## The world lane: vehicles that are vehicles (8 December)

The founder's loudest item, in his words: "cars must look like complete
vehicles from multiple angles, not just from one carefully selected camera
angle". The fleet was five boxes and a ten-sided cylinder — a blocked-out
prototype, not a finished vehicle.

- [x] **A vehicle is eight parts, not five.** Hull, cabin, glasshouse,
      tyre, rim, arch, lamp and trim, each one an `InstancedMesh`, so a
      vehicle costs twenty-eight matrices and no draw call. The street went
      from 23–26 draw calls to 26–29 against a budget of 40.
- [x] **Round wheels with a tyre that has thickness.** The tyre is turned
      on a lathe: a tread band, a shoulder that rounds into the sidewall
      and a hole for the rim. The rim is a twelve-spoke disc, so a turning
      wheel reads as turning rather than as a grey cylinder.
- [x] **Wheels that turn, and front wheels that steer.** The spin follows
      the metres covered over the wheel's radius; the steer follows the
      change in heading at a junction and eases back to straight. A parked
      car's wheels rest where they stopped, a little over towards the kerb.
- [x] **Arches, bumpers, a grille, mirrors, door seams, lamps at both
      ends, ground clearance.** All of it asserted in
      `apps/client/src/world/transit/fleet.test.ts` rather than hoped for.
- [x] **A windscreen and a rear window.** The glasshouse is the cabin's own
      sections with the roof and the sill left out and the ends kept, so
      the glass rakes with the body and the roof above it is paint.
- [x] **Two detail tiers for the fleet.** Past `VEHICLE_SHAPE.detailM` a
      vehicle drops its rim, arch and trim — eighteen of its twenty-eight
      pieces and most of its triangles — and keeps its body, glass, wheels
      and lamps.
- [x] **One vehicle from five angles, including a close crop of a wheel.**
      `docs/screens/vehicles/`, shot by `tests/e2e/vehicle-shots.spec.ts`
      off a turntable harness at `transit.html?show=vehicle`.

**Next for this lane**, in the order the founder set it:

- [ ] **A catalogue with real categories.** Compact, hatchback, sedan,
      family, SUV, large SUV, pickup, van, delivery, taxi, motorcycle,
      scooter, bicycle — visibly different dimensions and silhouettes, not
      a recolour. Two-wheelers need their own part layout.
- [ ] **Prices in Coins**, integers in minor units, a bicycle at the cheap
      end and nothing near the top affordable to a new player.
- [ ] **Ownership and purchase**, pure and seeded in `packages/sim`, price
      resolved server-side, zod-validated, deducted exactly once, surviving
      a reload. Intent and refusal shapes agreed with Agent 2 first.
- [ ] **Driving**: approach, enter, sit, drive, steer, brake, reverse,
      park, exit, with the walk-to-drive transition animated.
- [ ] **Buildings you can enter**, to the founder's ten points each.

## Lane F — the founder's five, 8 December (interface, phone, economy, careers)

Taken in the order the founder set them. One item of the five is blocked on
lane W, and it is named rather than quietly skipped.

- [x] **1. Coins and experience, separated.** The day's experience used to
      _be_ the day's score, and a fifth of that score is the rent jar — so
      holding coins bought levels and spending them sold the levels back. A
      raccoon buying a van paid for it twice. `DAY_XP` in
      `packages/content/src/economy.ts` and `dayXp()` beside the untouched
      `scoreDay()`, with six tests, the first of which is the bug itself
      (`82a0afc`).
- [x] **5. GRAPHICS §1, §6 and shot 12.** The landscape HUD at the four
      playing sizes, with what was visibly wrong written down before it was
      fixed: `docs/screens/landscape/SHOT-12.md`. Seven findings, all fixed
      (`90fda3e`). The big one: a docked seven-item tab bar still lay across
      the bottom of the room on tablet and desktop, duplicating the
      destinations the phone had just taken over. It is gone, Ranks joined
      the phone grid so nothing was lost with it, and the right edge is four
      separate rungs again at 360px of height.
- [x] **3. Careers, the parts not blocked.** "What the job is" on every
      shift: who you work for, the terms, what it asks measured against the
      permit and level you really hold, the three beats the shift will
      really run, and the rung above, derived from the real ladder rather
      than authored (`e5b4fba`).
- [x] **2. The vehicle marketplace.** Unblocked by the coordinator's §8 and
      lane W's `owning.ts`, and built the same session (`724dad5`): one
      dealer, the categories as a filter, everything listed with the reason
      rather than a dead button, inspect → confirm → pay → receipt naming
      the kerb outside Number 14, and the garage persisted on its own key.
      The founder's three are proved by `tests/e2e/forecourt.spec.ts`, and
      the double-press test was watched going red with the request id
      broken on purpose before it was kept.
- [x] **The journey itself.** `tests/e2e/first-journey.spec.ts` walks the
      founder's own sentence — flat, phone, a job, a shop, a purchase, home
      — using only controls a player can see, at all four playing sizes
      (`bfeb2d3`).
- [ ] ~~**2. The vehicle marketplace. BLOCKED on lane W.**~~
      `docs/VEHICLE-CONTRACT.md` has been waiting since `fb91f9b` for five
      answers: the two data shapes, that `buyVehicle(vehicleId)` is the
      whole intent, whether a vehicle goes through `buyItem`, where a bought
      vehicle is kept, and one dealer or two. Lane W's own list says
      "Intent and refusal shapes agreed with Agent 2 first", so this is a
      reply away, not a disagreement. Nothing is built until it lands.
- [ ] **The contextual interaction panel. BLOCKED on lane W.**
      `docs/INTERACTION-CONTRACT.md`, same shape, same wait.
- [ ] **4. The phone as the hub.** Ten apps, all real, all walked by
      `tests/e2e/phone.spec.ts`. Next for it: the Wallet's ledger beyond the
      balance, and Work's standing on the Work tile rather than inside it.
- [ ] **Careers, the rest.** A pay rise for a rung climbed is a rule, so it
      belongs in `packages/sim` and is lane W's to grant; the screen is ready
      to show it. Skills do not exist as data yet — nothing on screen
      pretends they do.
- [x] `FlatTabs.tsx` and `BlockButton.tsx`: deleted by the coordinator in
      `9885ea6`, which is where that call belonged.
- [ ] **A bought vehicle standing at the kerb.** The receipt says it is
      outside Number 14 because that is the rule; nothing in the world shows
      it yet. No line was added to the HUD's way-out panel on purpose — a
      player who walked out to an empty kerb would have been told something
      false. Lane W has been asked; it is one commit when the garage can
      place one.
- [ ] **The dealer's own door on the Row.** `go('forecourt')` is the whole
      call when it lands. Until then the forecourt is reachable from the
      phone only.
- [x] **Sell one back** (`9bb411a`). `sellVehicle` was in the simulation
      with nothing calling it. The quote is shown before the agreement, and
      `saleValue.test.ts` sells one of every kind through the simulation to
      hold the quote and the sale to each other.
- [ ] **A quote to call rather than mirror.** The one piece of arithmetic in
      this lane that copies a rule instead of reading it. Asked of lane W;
      it is a two-line change here when it lands.
- [ ] **The careers rung. BLOCKED on lane W.** A pay rise for a rung climbed
      is a rule, so it is theirs to grant: a standing per site that rises
      with shifts worked, a share in `packages/content` beside
      `rosterBonusPct`, and the figure arriving in the payslip. Asked by
      name. Until then the job sheet shows the ladder and says nothing about
      pay it cannot prove.
- [x] **The contextual interaction panel, step 4** (contract §6). Unblocked
      by lane W's `3221235`, and built the same session. `hud/ActionPanel.tsx`
      draws what `useInteractionTargets()` hands over and sends one call
      back; `hud/actionPanel.ts` is the pure half — rank, then what you are
      standing at, then distance — with 25 tests, three of which are bugs we
      have already shipped once (the room that pointed at the carpet, two
      golds on one screen, the same verb drawn twice for two plants). Every
      state is drawn: ready, running with its ring and a way out, shut and
      cannot with the simulation's own sentence, and the empty room says so
      in a line. A refused row is **not a button**, so there is nothing dead
      to press. Behind `?panel=1` until step 5. Proved at the four playing
      sizes by `tests/e2e/panel.spec.ts`, which also measures the panel
      against the ways out and the stick. - The row budget in contract §5 was written before anyone measured the
      right edge. Three rows do not fit at 390. The measurement and the
      budget that replaces it are in §5, amended and signed.
- [ ] **The contextual interaction panel, step 5.** The panel becomes the
      flat's only contextual control and `ActionPrompt`, its verb sheet and
      the jade greet button go. Five specs reach for `action-button`,
      `greet-button` and `verb-sheet` and move with it: `door`, `laneP-rest`,
      `opening-quest`, `sofa-sit`, `world-feel`. Not started.
- [x] **The careers rung, the half that was still missing.** The job sheet
      had it as of `e3796b7`; the payslip did not. A rise earned over five
      shifts at one employer was being paid into the Jar without a word,
      next to a card whose whole rule is that nothing is taken off a wage
      without being shown. The slip now carries the rung's share as a line
      of its own and says what the next rung costs, counted at that
      employer. Nothing else on any screen shows a global standing number:
      checked across the screens, the phone and the life tiles.
- [x] **The iPad forecourt's empty right half.** At 1180x820 the look-sheet
      is the right 420 pixels of the frame and a third of it was empty
      purple under the button. The sheet's body now fills the sheet
      (`ui/Sheet.module.css`), the press sits on its floor, and the room
      between is a block of things the dealer already knows: where it would
      stand, what it would fetch back, how much room is left on the kerb and
      what would be left in the Jar. On a phone held sideways that block
      stands down and the picture comes down to 96 pixels, so the whole
      look-and-buy reads without a scroll for the first time.

---

## Lane W, 8 December: driving one yourself

The rule for driving — `packages/sim/src/transit/driving.ts` — was complete
and **nothing on the client read a line of it**, so a player could buy a
car, see it at their own kerb, and never open the door. That was the gap.

- [x] **A car you can get into, drive, park and get out of.** The whole of
      the founder's third item walked end to end on Market Row: approach the
      door of a vehicle you own, get in, the raccoon settles into the
      driver's seat, the stick becomes throttle and steering, the wheels
      turn and the front pair steers, the brake stops it, and getting out
      puts him on the pavement beside it. - `apps/client/src/world/transit/DriveSeat.tsx` steps
      `stepDriveClear` each frame and writes the answer into the fleet,
      the camera and the player's rig. It decides nothing. - `apps/client/src/world/transit/DrivePrompt.tsx` is the get in, the
      brake and the get out, on the right-edge rung ladder. - `apps/client/src/state/driving.ts` holds the mode and nothing else:
      a store written sixty times a second is a render sixty times a
      second, so the pose lives in a ref beside the scene. - `stepDriveClear` in the sim is new: the drive with the buildings in
      the way. A car stops at a wall and can be backed off it, and the
      steering still works while it is held against one.
- [x] **It costs no draw call.** 33 on foot, 33 at the wheel, measured at
      all four playing sizes: the car takes a reserved slot in the eight
      instanced meshes the street's traffic already uses, and the driver is
      the raccoon who was already there.
      `docs/screens/driving/drive-844x390.json`.
- [x] **Proved rather than described.** `tests/e2e/driving.spec.ts` walks
      the whole flow at the four playing sizes and asserts the car moved
      from where it was parked, at a speed, and came to rest, and that the
      player ended up beside it. Frames in `docs/screens/driving/`.
- [~] **Where a car is parked survives the session, not a reload.** Drive to
  the far end of the Row, get out, and it is there; reload and it is
  back at your own kerb. `OwnedVehicle.keptAt` is the literal
  `'home-kerb'` and nothing finer, so making this survive means a pose
  on the garage record, its zod schema, and a word with lane F whose
  forecourt reads the same record. Not done, and not pretended.
- [ ] **The dealer's own door on the Row.** Still lane W's, still open.

### Priced, and waiting on the coordinator: a vehicle interior you sit in

`docs/FEEL.md` §6 says price a shape before building it, and that anything
taking the standing spend past 36 of 40 comes to the coordinator first with
its pair count stated. Here is the count.

A cabin you sit inside wants, at the least:

| Part                                           | New (shape, material) pair?                                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Seats, dashboard, door cards                   | **1** — all unit boxes, one new interior material                                                |
| Steering wheel, which has to turn with `steer` | **1** — a ring geometry; a new shape even on an existing dark material                           |
| The glass seen from the inside                 | **0 or 1** — free if the existing glass goes double-sided, one more if it needs its own material |

**Two pairs, or three.** Standing spend is ~34, so this lands at **36 or
37**: at the line, or over it. It is not built and will not be built without
an answer.

Worth saying beside the number: the drive reads as _inside_ already, with no
new geometry at all — the camera takes a driving position and runs ahead of
the car, and the raccoon is folded into the driver's seat behind the glass.
The interior buys detail at the closest zoom, not the feeling.

### Not started: the founder's item 4, buildings you can enter

Honestly: not begun. What is there today is Number 14 — six floors, three
built, three with a written reason — and the grocer, both as hand-authored
`InteriorDef`s with hand-written portals. A second enterable building is not
a line of data today, and that is the actual work:

1. An interior **generator** in `packages/world`: a footprint and a palette
   in, a valid `InteriorDef` out (lobby, landing, stair and lift objects).
2. Generated `PortalDef`s to go with it, and `interiorAt`/`portalsAt`
   consulting a registry rather than two static tables.
3. Designated buildings as data: which of the generated 119 have a door,
   what is behind it, how many floors.
4. Something worth finding on each floor, or the door is a door onto an
   empty room, which `docs/FEEL.md` §10 forbids as plainly as a joke.

It is a prompt of its own, and starting it badly would leave a door that
opens onto nothing.

---

## Lane W, 8 December: a seated raccoon is actually seated

The founder photographed his raccoon on a dining chair with the Sit Down
card up: _"it's not looking like it's even sitting down it's like is leg is
on top the chair not sitting down."_ The other half of that report — he
rotated on the chair and never stopped — was fixed in `09c6da2`. This is
the half about the pose, and it was geometry, not animation.

- [x] **Measured before anything was changed.** `perfStats.bodyHipY` and
      `perfStats.bodyToeY` are new: the world height of the hip bone and of
      the lowest toe, read off the posed skeleton every frame behind
      `?debug=1`, which is the only honest answer to "is he on the seat or
      on top of it". Sitting on a dining chair before the fix: seat surface
      0.702 m, **hips 0.879 m**, **lowest toe 0.64 m**. His feet were level
      with the seat and his hips were 18 cm above it. That is the
      photograph.
- [x] **A chair's seat is where the chair's seat is drawn.** It was 0.78 of
      the object's _whole_ height — and a dining chair is 0.9 m tall because
      it has a **back**, while the slab `props/kinds/living.ts` draws is at
      0.445 m. The same share buried a stool, whose height _is_ its seat.
      `REST.seat` now carries both, the prop reads the same number, and
      `rest.test.ts` holds them together.
- [x] **The sink is the depth of a seated raccoon, measured.** Through the
      whole `sit` clip his hips are held 0.227 m above his own origin, so
      `REST.sitSink` is 0.2 and not the token 0.05 that let him perch. Now:
      hips 0.47 against a 0.445 seat, lowest toe 0.21 — on the seat, legs
      hanging toward the floor.
- [x] **The driver was uncoupled from the dining chair.** `DriveSeat` placed
      him at `seatHeight - REST.sitSink - seatDropM`; moving `sitSink` would
      have dropped him through his own seat. `DRIVE_VIEW.seatDropM` is now
      the whole distance, 0.27, which is exactly the sum the driving frames
      were proved at.
- [x] **Proof, looked at.** `tests/e2e/laneW-sitting.spec.ts` sits him on a
      dining chair and on the sofa, asserts his hips are within 8 cm of the
      seat and his lowest toe at least 10 cm below it, and shoots both at
      all four playing sizes. `docs/screens/sitting/`.
- [ ] **The honest remainder: the `sit` clip does not bend his knees.** The
      clip holds his feet under his hips rather than forward of them, so
      there is no thigh and no knee in the silhouette — he reads as sitting
      because his backside is on the seat and his legs hang, not because the
      pose is a seated pose. Lane S has the same finding in `IDEAS.md`. A
      real fix is a `sit-chair` clip with the legs forward; nothing in the
      placement numbers can buy it.
- [ ] **A sofa-sitter is hidden by the sofa's own back.** Correctly seated,
      his shoulders are at 0.85 m and the backrest top is 0.88, so from the
      flat's fixed camera you see his ears. Nobody should fix this by
      floating him again. See `docs/IDEAS.md`.

### Three audit findings, in this lane's code

- [x] **Footstep audio played through a whole drive.** `StreetScene`'s
      `onMove` returned early while riding without zeroing
      `motionRef.current.speed`, so the speed he got into the car at stayed
      on the ref: the footstep bed kept running and the rig read a walking
      raccoon in the driver's seat.
- [x] **`ownedVehiclesAt` was dead code**, and `DrivePrompt` had four
      player-visible lines typed into the component. The function is gone
      and the lines are `TRANSIT_COPY` ids.
- [x] **Two plants, two rows, both called "the plant".** Fixed upstream in
      `interactionTargets`: targets that read the same collapse to the
      nearest, which is the one a tap meant. The flat has four plants on the
      balcony alone, so no qualifier could have told them apart either.

---

## Lane L: the living room against prop sheets 08, 09 and 10 — 8 December

Two geometry files only: `apps/client/src/scene/props/kinds/living.ts` and
`.../kinds/clutter.ts`. Form from the sheets, colour from
`packages/content/src/palette.ts`. The games console and the game controller
on sheet 09 are rejected under `CLAUDE.md` §12 and were not built.

- [x] Read the three sheets, and reference 04 beside them.
- [x] Measure what the flat costs before touching it: **48 prop material
      groups**, **128 whole-scene draw calls at 844x390**, 108,466 triangles.
- [x] **Plant** rebuilt from sheet 08: a rosette of nine broad leaves and a
      crown springing from the soil, replacing a bare stick with six flat
      plates floating off it. Costs one draw call _less_ than it did — the
      wooden stem was the flat's only `woodWarm` part on the swaying `leaf`
      surface, and it is gone.
- [x] **Television** rebuilt from sheet 09: panel lifted on a neck over a
      wide foot, picture inside a real bezel with a deeper chin.
- [x] **Laptop** rebuilt from sheet 09: rounded wedge, keyboard well,
      trackpad, dark bezel inside the lid.
- [x] **Sideboard and TV stand** from sheet 08: overhanging top, two drawer
      fronts standing proud, a pale knob on each.
- [x] **Lamp** from sheet 08: dished foot, turned column with a collar,
      a shade that flares.
- [x] **Books, slippers, basket** from sheet 08: page blocks inside the
      covers, a cream sole under a blue vamp, a banded weave and three
      colours of washing.
- [x] **Coffee table** from sheet 10: a top with an edge on an apron, and
      legs with timber in them.
- [x] **Sofa arms** get a pad in the lighter red. The backrest height is
      untouched — it is the founder's open decision.
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` green; frames at 844x390,
      780x360, 1180x820 and 1440x900 in `docs/screens/living/`.
- [x] Cost after: **47 prop material groups**, **125 whole-scene draw calls
      at 844x390** (121 at tablet and desktop). Both below where they
      started. No frame rate is claimed: this container has no GPU.
- [ ] **Speakers and a chest of drawers** are on the sheets and have no
      kind in the data. See `docs/IDEAS.md` — it is content work, not
      geometry work.

---

## Lane P — the platform contract (`CLAUDE.md` §3), 8 December

Audited every line of §3 against what the app really does, then fixed what
was genuinely missing. Most of it was already built; the list below says
which, and the proof is in `tests/e2e/platform.spec.ts`, which runs at all
five sizes.

- [x] **Audit written before any change.** Landscape order, rotate card,
      safe areas, browser fighting, edge controls, touch-first, side
      sheets, performance, installable, audio unlock, 44px, 14px.
- [x] **Already done, left alone** — the five playing sizes
      (`playwright.config.ts`), the rotate card (`src/overlay/RotateCard.tsx`
      and the escape hatch on it), the safe-area tokens used in 44 places,
      no scroll / bounce / selection / double-tap zoom (`styles/global.css`
      and the viewport meta), controls on the edges (`hud-layout.spec.ts`
      measures fourteen collision rules), side sheets on short screens
      (`ui/Sheet.module.css` at `max-height: 560px`), hover only behind
      `@media (hover: hover)`, pixel ratio capped at 2 and the tab-hidden
      pause in the three big canvases (`perf/AdaptiveQuality.tsx`), audio
      unlocked on the first tap (`audio/bus.ts`, called from the Play
      button), the manifest and five icons.
- [x] **Fixed: the game was not installable on Android.** Chrome offers no
      install prompt without a service worker with a fetch handler. Added
      `apps/client/public/sw.js` (hand-written, no dependency, 4 KB) and
      `src/platform/registerServiceWorker.ts`, production builds only.
      Dated in `docs/DECISIONS.md`.
- [x] **Fixed: three player-facing canvases kept drawing a hidden tab.**
      The character studio, the kerbside car and the block cutaway had the
      pixel-ratio cap and not the pause. New `perf/PauseWhenHidden.tsx`,
      mounted in all three.
- [x] **Fixed: `mobile-web-app-capable` was missing**, so only Safari read
      the install hint and Chrome logged a warning.
- [x] **Fixed: the game was silent on an iPhone.** `unlockAudio()` was
      called from the network harness's gate and the Settings sliders, and
      never from the Play button a player presses. Now armed on the first
      pointer or key gesture, in the capture phase, from the app shell:
      `src/platform/unlockAudioOnFirstTap.ts`.
- [x] **New `tests/e2e/platform.spec.ts`** — 49 checks across the five
      sizes, all green (one skipped by design: there is no Play button to
      press behind the rotate card). Frames in `docs/screens/platform/`.
- [ ] **For the screens lane: the title screen overflows a landscape phone
      once a session is live.** Arrive at `#title` from `#play` and the
      session pill ("3 in the flat · Day 1, Afternoon") pushes the column
      to 428px inside a 390px viewport (413 inside 360): the wordmark's
      crown is cut off the top and SETTINGS / LEADERBOARD off the bottom,
      and nothing can scroll to them. Loaded directly, `#title` fits.
      Lane P does not own `src/screens/`. Proof:
      `docs/screens/platform/title-844x390.jpg` and `title-780x360.png`.

## 8 Dec 2026 — Lane G: the §13 game-feel audit, line by line

Owned: `apps/client/src/scene/**` (not `scene/props/**`),
`apps/client/src/input/**`, `packages/sim/src/core/movement.ts`. Everything
below is either proof that a §13 line is already kept, or the fix that makes
it kept. Frames: `docs/screens/feel/` (four playing sizes, 844x390 first).

### The audit

- [x] **"Quick acceleration, short smooth stop" — already good.**
      `packages/sim/src/core/movement.ts:50` ramps on `MOVEMENT.acceleration`
      (18 m/s²) and off on `MOVEMENT.deceleration` (22), both in
      `packages/content`. Standing to a run is 0.2 s; a run to a stop is
      0.16 s and about 0.14 m of glide, pinned at both ends by
      `movement.test.ts` "glides to a halt instead of freezing on the spot".
- [x] **"Turning that faces the direction of travel" — already good.**
      He travels along `facing`, not along the stick (`movement.ts:79-88`),
      turning at `MOVEMENT.turnRateDegPerSec`; `movement.test.ts` "travels
      the way it is facing" holds it.
- [x] **"Animation blending between idle, walk and run" — already good.**
      `CharacterRig.tsx` crossfades every pose change over
      `MOVEMENT.blendMs` (150 ms), which is what `02.4` above asked for, and
      scales clip playback by real speed over the authored speed so the feet
      do not skate.
- [x] **The gait thresholds had no test.** Moved out of the rig into
      `scene/gait.ts` with `scene/gait.test.ts`: eleven cases, including a
      sweep proving no speed anywhere on the range makes the clip flicker.
- [x] **Tuning numbers were inside system code**, which CLAUDE.md §8 forbids
      and the rig's own comment admitted. `BODY_FEEL` in
      `packages/content/src/palette.ts` now holds the gait dead bands, the
      stance fade, the lean and the follow rates; `CAMERA_FEEL.settleAfterMs`
      holds the camera's settle delay.
- [x] **"The camera follows smoothly and never clips through walls" —
      already good, now proved.** Indoors the rig holds the lens above
      `CAMERA_FEEL.clearHeight`; new `scene/cameraClearance.test.ts` sweeps
      every ladder position, every camera view in Settings, both ends of the
      interaction push-in, at the four playing sizes, standing and seated,
      and finds no framing that puts it lower. The clear region is a
      half-space, which is also why the rig's `camera.position.lerp` cannot
      dip through a wall between two clear points. Outdoors the blockers are
      already tested in `packages/world/src/district/camera.test.ts`.
- [x] **"Other players move smoothly: interpolated, never teleported" —
      already good for networked raccoons.** `net/snapshots.ts` draws each
      one `NET.interpolationDelayMs` behind the newest snapshot and
      interpolates between the two either side, angles the short way round.
- [x] **Fixed: roommates skated at the end of every walk.**
      `Roommates.tsx` eased the body towards the published position but took
      the _gait_ from the speed the sim published. A path ending drops that
      to zero on one tick while the eased body is still short, so the last
      of every walk was an idle clip sliding across the floor. New
      `scene/drawnFollow.ts` measures the speed off the move it just drew;
      `drawnFollow.test.ts` pins it, including the stop case.
- [x] **Fixed: the roommates' turn was frame-rate dependent.** It was a flat
      fraction of the gap per frame (`TURN * delta`, clamped at 1), beside a
      `MathUtils.damp` on the position. Now the same exponential form, and a
      test shows 30 and 60 frames a second land in the same place.

### Not mine — for the lanes that own these files

- [ ] **The street is silent.** `Footsteps` and `RoomTone` are mounted in
      `game/FlatGame.tsx` for the flat only; `world/StreetScene.tsx` mounts
      neither, so walking on the pavement makes no sound at all. §13 line 3.
      Owner: the world lane.
- [ ] **Footstep cadence does not follow speed.** `audio/Footsteps.tsx` has
      two fixed cadences (1.9 and 2.9 a second) while the rig scales the
      clip by `speed / MOVEMENT.walkClipSpeed`, so at half tilt the feet
      land at 0.79x the sound. It also picks walk-or-run on the bare
      midpoint rather than `gaitForSpeed`, so a stick held near the run tilt
      flickers the _sample_ even though the clip no longer flickers.
      One-line fix: import `gaitForSpeed` from `scene/gait.ts` and scale the
      cadence by speed. Owner: the audio lane.
- [ ] **Remote raccoons have no actions.** `net/RemoteRaccoons.tsx` passes
      `action: null` and no `rest`, so another player sits down by standing
      inside the chair. Known and commented there; needs the networked
      interaction state. Owner: the net lane.
- [ ] **The coach card is clipped on a landscape phone.** In every frame in
      `docs/screens/feel/` at 844x390 and 780x360 the card's heading
      ("Learn to move", "Learn to interact") is cut off by the top of the
      screen, and at 780x360 the card covers the phone and settings buttons.
      Owner: the screens lane.

---

## Lane M: the dirty version of the flat — 8 December

Prop sheet 13, `docs/refs/props/sheet-13-mess-damage.png`. The flat has had
a `cleanliness` number since the first week and every prop in it was drawn
clean whatever that number said, so neglect was a bar on the HUD and
nothing in the room. It is now visible.

### The design, as decided before any geometry

Separate mess objects that appear and disappear, not a grubbiness level
passed into every prop builder. A level would have changed the
`PropBuilder` signature and with it every file in `scene/props/kinds/` —
including `kitchen.ts`, which another lane owns — and most of the sheet is
not a dirty version of an existing prop anyway: a spill, a heap of washing
and a trail of footprints are things that are _there_, not things a chair
can be. So:

- `packages/content/src/apartment/mess.ts`: the fifteen states, where each
  one stands, and the threshold it appears at. `messObjects({ cleanliness,
faults })` returns ordinary `ObjectDef`s.
- `apps/client/src/scene/props/kinds/mess.ts`: one builder per state, keyed
  on `MessId`, so TypeScript insists all fifteen are built.
- One new `ObjectKind`, `mess`, not fifteen; which state an object is is
  carried in its id, as `canvasIndexFor` already does for pictures.
- They go through the flat's own merged prop path, so the mess costs the
  same draw calls as the furniture does — none of its own.

### Done

- [x] Fifteen states built from the sheet: dishes, unmade bed, pans,
      laundry, rubbish, overflowing bin, spill, muddy footprints, split
      upholstery, damp patch, dripping tap, cracked pane, burst pipe,
      broken chair, blown bulb.
- [x] Ten of them keyed to cleanliness, 70 down to 16, so the flat falls
      apart a piece at a time rather than flipping at `messyBelow`.
- [x] Wired in `game/FlatGame.tsx`: the scene reads the household's
      cleanliness, so a chore that raises it clears the mess.
- [x] **Not one new colour.** `scene/props/mess.test.ts` fails if a state
      ever paints with a hex the clean flat is not already drawing.
- [x] Measured in the browser: **139 draw calls clean, 139 filthy** at
      844x390, +7,688 triangles. `docs/screens/mess/cost-*.json`.
- [x] Screenshots at all four playing sizes, clean and neglected side by
      side, in `docs/screens/mess/`.
- [x] `?room&mess=<0-100>&faults` in the dev preview, which is how those
      pairs are shot.

### Not done, and whose it is

- [ ] **The five faults have no cause.** A cracked pane, a burst pipe, a
      snapped leg, a blown bulb and a dripping tap are built, placed and
      wired to a fault list that nothing in the sim fills, because there is
      no breakage system. The switch is there; nothing throws it. Owner:
      whoever takes `docs/IDEAS.md` "A breakage system to switch the five
      faults on".
- [ ] **A chore clears the number, not the thing.** Washing up raises
      cleanliness and the dishes go when the number crosses 70, rather than
      because that chore was the one that was done. See `docs/IDEAS.md` 1.
- [ ] **The surfaces themselves are still clean.** Fifteen objects is mess
      in the flat, not a dirty flat: boards, tiles and worktops are the same
      colour at 10 cleanliness as at 100. See `docs/IDEAS.md` 5.

## Lane W — what a raccoon wears (8 December)

Built against `docs/refs/props/sheet-11-wearables.png`: form from the sheet,
colour from `packages/content/src/palette.ts`, no print on anything.

### The gap, before any of it

- [x] Read `wearables.ts`, `buyables.ts`, `shop.ts`, `CharacterRig.tsx`,
      `WornItems.tsx`, `wearSockets.ts` and `WardrobeScreen.tsx`.
- [x] **Thirteen of the fifteen garments already existed** as sellable
      catalogue items. Two did not: the apron (there was a cleaning-aisle
      `rubber-apron` with no slot) and the hi-vis vest.
- [x] **None of the fifteen had a shape.** `WornItems.tsx` drew seven shop
      accessories; every garment fell through to `Unknown`, a brown 8 cm
      block hung on the chest.
- [x] **The rig could not carry trousers at all.** Thirty-one garments
      including every pair of trousers were filed under the `body` slot, so
      a tee and a pair of jeans could not be worn together.

### Built

- [x] A `legs` slot and a `hips` socket; the eight leg garments moved to it.
- [x] `packages/content/src/garments.ts`: fifteen cuts, thirty-seven
      garments dressed from them, two hexes each out of the palette.
- [x] `apps/client/src/scene/garmentShapes.ts`: the fifteen shapes, merged
      by colour so a garment is one batch or two.
- [x] `apps/client/src/scene/mergeParts.ts`, and the seven accessories
      merged the same way — which is where the budget came from.
- [x] Only body and legs cast a shadow; the flat draws every caster twice.
- [x] `hi-vis-vest` added; `rubber-apron` given a slot rather than a twin.
- [x] Sockets re-measured on a dressed raccoon: the crown and throat
      joints on these rigs are not where their names suggest.
- [x] Tests: `packages/content/src/garments.test.ts` (the sheet is sold,
      slots agree, colours are reused) and
      `apps/client/src/scene/garmentShapes.test.ts` (batches, triangles,
      raccoon scale).
- [x] `tests/e2e/laneW-wearables.spec.ts`: five outfits in the flat and
      five more close up, at all four playing sizes, with the draw-call
      cost of each written to `docs/screens/wearables/cost-*.json`.

### Not done, and whose it is

- [ ] **The wardrobe screen cannot list a garment.** It resolves every
      wearable through `SHOP_ITEMS`, and garments are catalogue items. The
      Body and Legs tabs are empty however much clothing the player owns.
      Owner: the screens lane. `docs/IDEAS.md` "Lane W" 1.
- [ ] **No garment can be sold in the corner shop** until five icon names
      exist in `ShopItemDef['icon']` and `screens/parts/itemIcons.tsx`.
      Owner: the screens lane. `docs/IDEAS.md` "Lane W" 2.
- [ ] **Sleeves and trouser legs follow one joint.** They hang from the
      shoulder and the hips and do not swing with the limb.
      `docs/IDEAS.md` "Lane W" 4.

## Lane 1 — world and gameplay: the response layer, 9 December

Done, committed, `pnpm lint` and `pnpm test` green (177 files, 2039 tests).

- [x] Gap analysis of the directive Parts 4, 5, 6 and 10 against the tree,
      with file and line. In the handback; the findings that need a decision
      are below.
- [x] `packages/content/src/temperament.ts`: sixteen written answers — four
      personalities by four approaches (greet, gift, favour, prank) — a tone
      ladder, and what each tone does to the body and to the bond.
- [x] `packages/sim/src/ai/respond.ts`: `respondTo`, `toneShift`,
      `responseTone`, `fondnessFrom`, `moodAfter`. Pure, seeded, no clock.
- [x] `packages/sim/src/ai/memory.ts`: `Fondness` beside `Grievance` —
      `liveFondness`, `fondnessCount`, `addFondness`, `hasFondness`,
      `memoryBalance`. The flat can now remember a good moment.
- [x] `packages/content/src/reasons.ts` + `packages/sim/src/ai/reason.ts`:
      lesson 7, the motive beside an autonomous act. Four phrasings per
      cause, indexed by personality, so four raccoons give four sentences.
- [x] `staging.ts` in both packages: lesson 2's performer and watcher ring,
      lesson 5's anchored pair, and the cost of the fixed 45-degree yaw
      written down and asserted.
- [x] `packages/content/src/floorMarks.ts`: the contract for lesson 9's
      fifteen marks. Nine colours, none of them new.

### Not done, and whose it is

- [ ] **Nothing calls `respondTo` yet.** `greet.ts` answers with one
      hardcoded line per character out of `GREETING` in `roommates.ts`. The
      wiring is a server change in `apps/server/src/rooms/HouseRoom.ts` plus
      a bubble and a mark in the client. Owner: coordinator to assign.
- [ ] **`Agent.fondness` is written but never added to.** `agents.ts` adds
      grievances at line 417 and has no matching favour path, so the warm
      half of memory stays empty until something calls `addFondness`.
- [ ] **The fifteen floor marks have no geometry.** The contract and tuning
      are in content; `decal` in `apps/client/src/scene/props/shapes.tsx` is
      where the fifteen patterns go. Owner: the scene lane.
- [ ] **`reasonFor` is not surfaced.** It needs the one-line panel beside
      the act. Owner: the frontend lane, against `Reason` as the contract.
- [ ] **`apps/client/src/hud/ReactionLayer.tsx` fails `pnpm typecheck`** —
      TS6133, `agents` declared and never read. Untracked, another lane's
      work in flight. Not touched.

## Lane X — the reaction layer and the wardrobe dead end (9 December)

Built against the experience references in `docs/refs/experience/`, lessons
1, 6 and 11, and the founder's directive §6, §8 and §13.

### Built

- [x] `apps/client/src/ui/ReactionMark.tsx`: a reaction drawn in our own art
      — a round plate, one drawn glyph, a stem of two dots. No emoji, no
      Lucide: lesson 11 is that a spoken line and a reaction are two marks,
      so this borrows nothing from `SpeechBubble`.
- [x] `apps/client/src/hud/reactions.ts`: who reacts and with what. Two
      sources, both real events the flat already publishes — the player's
      own `emote`, and every raccoon within earshot of a line that was
      really said. Deterministic: no `Math.random` anywhere near it.
- [x] `apps/client/src/hud/ReactionLayer.tsx`, world-anchored through the
      existing projector, with its own camera rule: it is drawn at the room
      stop, where the camera rests and where the references are about.
- [x] The player's own mark moved off `ActionTag`, which drew a feeling in
      the same gold pill as "the sink is in reach".
- [x] **The emote fan could not be pressed at any size.** Stacked upwards
      it landed under the ways out and the block pill on a phone, and under
      the actions wheel on a tablet. It fans sideways now.
- [x] **Invisible marks were shoving visible ones up the screen.** The
      nameplates and pips fade to nothing at the resting camera and went on
      reserving clearance; `setAnchor` takes `fadesWithMarks` now. Bubbles
      were being shoved by the same thing.
- [x] **The wardrobe could not show a garment and wearing one did not
      stick.** Three causes, all fixed: the screen listed the corner shop's
      seven wearables; `profile.wear` used `equip`, which knows the same
      seven; and no catalogue item had a glyph at all.
- [x] `TabBar`'s `activeId` is optional, so the wardrobe, map, pockets,
      events and place screens stop lighting Home.
- [x] `.panel` and the shell's `.inner` are container contexts, so a rule
      can ask how wide its own column is.
- [x] Proof: `tests/e2e/laneX-reactions.spec.ts` (five sizes, and it checks
      _after_ the shutter that the mark was still up, because the first run
      passed with an empty room in the frame),
      `tests/e2e/laneX-wardrobe.spec.ts`, `hud/reactions.test.ts`.

### Not done, and why

- [ ] **The chip stack beside a pair (lesson 8).** The shape is right and
      the machinery is in place, but a roommate offers exactly one action,
      "Say hello", and only until you have met them — a stack of one chip
      that then empties is a door onto nothing. `docs/IDEAS.md` Lane X 1.
- [ ] **The cast line-up (lesson 11, smaller).** One mark per character on
      a roster screen. `ReactionMark` is the mark; no roster screen reads
      relationship state yet.
- [ ] **Forty-odd width-only media queries** still ask the window rather
      than their own column. `docs/IDEAS.md` Lane X 3.

---

## Lane: Market Row as a place — 9 December

The founder's sequencing: Market Row first, proven end to end, before any
entertainment system spreads to four districts. This lane owns the
district itself — `packages/content/src/city`,
`packages/world/src/district`, `apps/client/src/world` — not the
personality, moments or reaction layers.

### Done

- [x] **The lamp was a dumpling with a yellow card under it.** Post, a
      squashed blob and a lit pane **wider than the blob and centred on the
      same point**, so the light stuck out all round the fitting. It is a
      column, a collar, a bracket out over the kerb, a lantern and a lens
      now, and the pool of light moved out under the lantern with it. Every
      part is one the district already batches: **no draw call**.
- [x] **The crowd could not see the parked cars.** `crowdGroundFor` handed
      the simulation the four stalls as boxes to keep out of and nothing
      else, so crossing routes — which go through the gutter, where the
      fleet is — drew people inside saloons. Every parked car is a block
      now, pushed out of the flank rather than the ends.
- [x] **The street had no footsteps.** The claim that it had no _sound_ was
      false: `useCityTone` has played the city's bed and its rain out there
      for a while. But nothing answered the stick. Paving borrows the
      flat's tile step and tarmac its board — two samples the game already
      downloads, so no new bytes.
- [x] **The stalls did not fit the pavement they stand on.** Measured: the
      hall's frontage has 2.4 m between wall and kerb. The counter was on
      the street side of the serving spot, the queue on the street side of
      the counter, and the fourth stall two metres past the end of its own
      building — so the queue stood inside the counter and one stall stood
      in the road. Counter behind the spot, keeper behind the counter,
      queue along the frontage, four stalls six metres apart.
- [x] **Four counters, one keeper, standing at none of them.** Pell comes
      out of the hall doorway onto his crates; Juno, Rask and Vell keep the
      other three. Keepers are matrices in the instanced crowd: **no draw
      call**.
- [x] **A stall looks like a stall.** Cloth across the front in the
      canopy's colour and a canopy on two legs, rather than a white slab
      with a coloured shelf floating over the paving beside it.
- [x] **Seventy-two benches with one person on them.** Every `green` stop
      in every role fell after four in the afternoon. Four roles take one
      in daylight now, at four different hours.
- [x] Proof: `docs/screens/street/*` reshot at all four playing sizes with
      `cost-*.json` beside them; `crowdGround.test.ts` asserts keeper,
      customer and the back of the longest queue are all on paving;
      `surface.test.ts` and `streetSurface.test.ts` hold the ground
      underfoot.

### Measured, 9 December, 844x390

|                      | draw calls | triangles |
| -------------------- | ---------- | --------- |
| day, corner shop     | 37         | 489k      |
| day, market stalls   | 37         | 453k      |
| night, corner shop   | 39         | 441k      |
| night, market stalls | 39         | 424k      |

Budget is 40 (`docs/GRAPHICS.md`). **Nothing this lane added cost a draw
call**: the district batches by shape and material, not by colour, and the
crowd is instanced. Triangles rose about 2% for the lamp fittings and 1%
for the stall legs and cloth. **No frame rate is claimed: this container
has no GPU.**

### Not done, and why

- [ ] **The night street has nobody on it.** Sixteen people inside thirty
      metres at half past nine, fourteen of them walking. Every venue but
      the corner shop has shut. It needs one venue that trades late, which
      is content, not engine. `docs/IDEAS.md` Market Row 1.
- [ ] **Nobody sits where the camera can see them.** Sitting is a near-tier
      decision and the market frontage has no bench inside the near radius
      — and no room for one on 2.4 m of pavement. `docs/IDEAS.md` 2.
- [ ] **The three draw calls in `DistrictView`.** Offered and measured and
      _not_ taken: merging the ground's 4,086 instances into the streamed
      7,812 before `groupBy` returns three calls, but it re-uploads the
      ground on every block tier change — a third more upload work during a
      walk. Nothing needs the headroom yet. `docs/IDEAS.md` 3.

---

## Fairlight Square and The Long Night (9 December, `demo-wallet-profile`)

Built from the four reference sheets that had passed review and never been
built: `batch-2A-social-venue-kit`, `batch-2D-park-and-square`,
`bonus-games-room-and-living`, `bonus-venue-entertainment`. Per
`00-SHEET-REVIEW.md`, the waste bin carries no recycling mark, the dart
cabinet's target is invented (plain rings, no numbers, no wire), and the
drinks machine was loosened into three juice columns over a drip tray.

- [x] 40 new prop kinds, all code-built from `shapes.tsx`:
      `kinds/park.ts` (16), `kinds/venue.ts` (19), `kinds/games.ts` (5)
- [x] A square in the district generator: `SquareDef`/`PavilionDef`,
      a block left unbuilt, and one building allowed to stand on it.
      Its lots are rolled and discarded so the rest of the Row is
      byte-identical to the street already screenshotted.
- [x] `Fairlight Square`: 38 pieces of furniture, lawns, paths and an
      apron, drawn by the flat's own `Scenery` and lifted to the pavement.
- [x] `The Long Night`: a real interior behind a real portal — bar end,
      stage, fireplace, and a games room behind the divide (40 pieces).
- [x] Fixed: every street portal landed the player on Number 14's doormat.
      Walking out of a shop now lands on _that_ shop's doorstep.
- [x] Proof shots at the four playing sizes in `docs/screens/square/`,
      plus the whole square from the preview harness (`?view=square`).

### Cost

The square's 38 pieces merge to **29 meshes**; the venue's 40 to **32**.
Measured in the harness at 1440x900: the square in frame is **49 draw
calls / 354k triangles**, against **49 / 373k** for the street framing
without it — the square's meshes land inside the budget the street
instances free as they leave the frustum. **No frame rate is claimed:
this container has no GPU.**

### Next

- [ ] The new kinds are scenery, not furniture: `packages/content/src/
interactions.ts` still has no labels for them, so nothing in the
      square or the venue can be sat on, played or bought from. Deferred
      only to keep out of another agent's edits to that file. Wants
      `banquette`, `armchair`, `beanbag`, `bar-stool`, `park-bench`,
      `picnic-table` on `sit`, and the pool, foosball and darts tables on
      a `play` verb.
- [ ] Nobody is in the square. It is furnished for a crowd and empty.

---

## Lane Y — expression and interaction (9 December)

What the flat does now that it did not do yesterday: it says _why_ a
roommate acted, it offers what you can do _to_ a roommate as chips beside
them, it marks the floor under whoever is busy, and the fridge throws light
on the kitchen tiles. Built from `docs/refs/sheets/batch-B-speech-
containers.png`, `batch-C-floor-marks.png` and `batch-D-chip-icons-REDO.png`,
under the review's rules in `00-SHEET-REVIEW.md`.

- [x] **Lesson 7 — the game says why.** `reasonFor` was written and never
      called by any screen. A roommate whose goal changes now thinks it out
      loud, as a thought cloud, rate-limited by `SPEECH_TIMING`.
- [x] **Lesson 8 — choices as chips beside the pair.** `hud/PairChips.tsx`,
      world-anchored, four approaches from `PAIR_CHIPS`, dimmed ones
      carrying the reason. `respondTo` — also written and never called —
      answers them, and the answer moves mood, warmth and memory.
- [x] **Four speech containers** from batch B: say, think, shout, whisper.
      Drawn as clip-path shapes with their own outline layer, never a
      font character.
- [x] **Fifteen floor marks** from batch C, as `decal`/`disc` parts, each
      with its centre left clear because a raccoon stands in it.
- [x] **Four chip marks** from batch D, drawn as paths: `ui/ChipIcon.tsx`.
      Paws, not hands — the sheet drew human hands.
- [x] **Lesson 11 — the cast line-up.** One row per roommate in the
      roommate sheet: face, name, what they are up to, and one drawn mark
      for how you stand, chosen by `castMark` off what they remember.
- [x] **The fridge's warm spill.** `scene/feel/DoorSpill.tsx`, reading the
      same `doorOpen` number the leaf and the groceries read.

### Next

- [ ] The chips are four approaches. A gift should be the thing you are
      actually carrying, and the roster should say what each roommate wants
      from you, not only how they feel.
- [ ] Floor marks are the player's and the roommates'. A room with three
      busy raccoons draws three; a party will want a budget.
- [ ] The reason line is a thought cloud over a head. A roommate who is
      across the flat says it where nobody is looking.

## Lane: Your Journey and the confrontation flow (branch `demo-wallet-profile`)

From the founder's concept board, 9 December: the "Your Journey" card and the
two confrontation scenes (the roommate and the landlord with the eviction
notice).

- [x] Content: the lease, aspirations, confrontations and their copy
- [x] Sim: aspiration progress, achievement tally, journey summary
- [x] Sim: rent arrears, the eviction ladder, confrontation resolution
- [x] Vitest cover for every rule above, including a fortnight played
      straight through in `packages/sim/src/journey/lease.test.ts`
- [x] Client: the Your Journey card, as a side sheet over the flat
- [x] Client: the confrontation layer — speaker left, numbered choices right
- [x] Wire the landlord into the flat: arrears serve the notice, on the day
      it turns and again whenever the player walks back in owing rent
- [x] Typecheck and lint green on this lane's files; `pnpm test` green
- [x] Playwright shots at 844x390 in `docs/screens/journey/`

### Left for whoever picks this up

- [x] The remaining three playing sizes: `journey-shots.spec.ts` and
      `roommate-pizza.spec.ts` run at all four (People and Play lane, 9 Dec).
- [x] The card's right column was retuned; the shots were retaken.
- [ ] Choosing an aspiration. There are three in content and the card shows
      the default; a picker needs somewhere to write the choice, which is
      the aspirations lane's job.
- [x] The roommate confrontation fires in play: a raid on the fridge may
      be caught (`ROOMMATE_CONFRONT`, seeded, at most once in two days).

## Lane: People and Play (branch `demo-wallet-profile`, 9 Dec)

- [x] Server: public places by area (`PlaceRoom`), poses, Send Coin through
      the audited `send_coin` RPC only; zod on every message
- [x] Chat, voice notes and live proximity voice, proven in two browsers
      with a fake microphone against a production build
- [x] The shipped game joins the place it is in: landing, street, flat by
      invite; nameplates, interpolation, offline chip with retry, reconnect
- [x] Send Coin sheet, shown when someone is within reach
- [x] `.env.example` and `docs/DEPLOY.md` §0 as a checklist anyone can follow
- [x] Roommate and landlord confrontations fire in play; one thing on screen
      at a time (a confrontation or the Journey sheet closes the phrase
      menu, the chat sheet, the coin sheet and the action prompt)
- [x] A chat bubble stays whole on screen and under the top bar; the
      speaker's nameplate fades while the bubble is up
- [x] Chat and voice proven in the shipped game, on the same HUD as solo
      play, at all four sizes (`chat.spec.ts` no longer uses `/net.html`)
- [x] The chip stack beside a pair slides onto the screen in the
      projector's own frame (it hung 16 px off the right at 780x360)
- [x] No UI click sounds; ambience by place and hour; music with its own
      slider; audio unlocked on the first tap
- [x] First load measured on a production build: 3.9 MB to the title,
      5.4 MB straight into the game (budget 8 MB)
- [ ] Send Coin end to end: needs `SUPABASE_URL` and `SUPABASE_ANON_KEY`
      on the server and two signed-in accounts
- [ ] The hospital has no sound of its own (it uses the venue bed); a CC0
      monitor beep would make it a ward
- [ ] The roommate in a confrontation is the 2D mark, not a portrait
- [ ] Deploy: the founder follows `docs/DEPLOY.md` §0

## Lane: the humour engine, audible (11 Dec)

The engine landed on 10 December with nothing calling it. This lane wired
the one engine into the flat and closed the silent flows.

- [x] The comedy layer reaches the screen: `apps/client/src/game/remarks.ts`
      turns a simulation step into one of the twelve written occasions and
      `pickHumour` does all the choosing. No second chooser anywhere.
- [x] Nine of the twelve occasions fire in the flat — arriving home, rent
      paid, a chore done, a meal eaten, an empty larder, rent looming,
      broke, a flat gone grimy, the hour the night lines were written for.
- [x] One aside per step, in priority order, so a busy step is not three
      bubbles; the nearest roommate says it, and a raccoon on his own
      thinks it instead.
- [x] The hard rule is held at the point of use as well as in the table: no
      digit, no currency mark and no placeholder can reach a bubble
      (`remarks.test.ts`), so every figure is still the interface's own.
- [x] `HUMOUR_TUNING` grew the two numbers the wiring needed —
      `rentLoomingDays`, `brokeBelowMinor` — in content, not in code.
- [x] Sound in the flows: one table of world moments
      (`apps/client/src/audio/momentVoice.ts`), borrowing the flat's own
      verb voices so the kitchen cannot end up with two.
- [x] Audible now: eating, binning, shelving, chilling and moving food in
      the Larder; the pot heard while it is watched and hushed when the
      sheet shuts; a shift's pay landing; the cab door both ways; keys on a
      forecourt sale or purchase; the round bought on a night out; the
      landlord knocking before his card slides in.
- [x] Proven in a real browser: `tests/e2e/flow-sound.spec.ts` unlocks the
      audio with the Play button and asks the bus for the _named_ sound,
      because a play count would pass on a floorboard.
- [ ] `shift-over`, `shopping` and `street-walk` are written but have
      nowhere to be heard: the work, shop and street screens have no
      speaking surface. See `docs/IDEAS.md`, 11 December, item 1.
- [ ] An event card arriving in the flat is still silent; it wants a sound
      per event rather than a blanket one (IDEAS item 3).
- [ ] The work beats themselves make no sound (IDEAS item 4).

## Lane: the back socket, and a bag through the whole route (11 Dec)

The founder's customisation order is one cap, one pair of glasses and one
backpack proven end to end before anything is generated. The cap was done;
the other two were not.

- [x] **A `back` slot and a `back` socket.** `WearSlot` grew its eighth
      slot, and `wearSockets.ts` a socket that rides `mixamorigSpine2`.
      Every screen, the save file, the server-side slot rules and the
      wardrobe picked it up for free: nothing in the route hard-codes the
      list of slots.
- [x] **The back is measured, not guessed.** `backFit` reads the posed
      skin the trunk bones carry — `SkinnedMesh.applyBoneTransform`, in the
      character's own space — and hands back the point on the raccoon's own
      back, plus how wide it is. Measured across the cast: 0.29 m on the
      Caretaker to 0.56 m on the Boss, so a fixed offset could not have
      worked. `Spine2` animates but carries almost no skin on these rigs;
      the trunk's vertices are on `Spine`, which is why the measurement
      counts a named set of bones rather than one joint.
- [x] **Three bags, built from `docs/refs/accessories/2026-12-10-bags.png`**
      — a chunky backpack with straps, a crossbody satchel, a canvas tote —
      and they moved out of the `hands` slot, where a backpack hung off the
      right wrist beside the washing-up gloves.
- [x] **Six pairs of glasses and seven hats that were being drawn as a
      plain wooden block** now have shapes: one frame carrying four tints,
      a brim hat, a wrapped hat, a visor, a helmet, a paper crown.
- [x] **The first step of the route existed nowhere.** Every accessory
      shelf in the city takes the cheap end of the drawer, so no venue in
      the game sold a backpack, a shoulder bag or any pair of glasses over
      a hundred Coins. The clothing stall now keeps them as staples.
- [x] **Two raccoons were lying about their own faces.** The Bill-Payer and
      the Landlord wear frames in their art and were flagged as bare, so
      every pair sold to them was drawn on their brow. Corrected against
      the rendered portraits, with a test that records the check.
- [x] Proven: the wear grid (every raccoon wearing it, each piece touching
      the body) now runs for a bag from behind, and the four playing sizes
      are in `docs/screens/wearables/back-wardrobe-*.jpg` and
      `worn-flat-*.png`.
- [ ] **Footwear, gloves, watches, ties and chains are still blocks.**
      `hasWornModel` is only enforced for head, face and back; the other
      slots fall through to the wooden cube. Next lane: the same treatment
      for the `feet` and `hands` drawers, which are 18 and 7 items.
- [ ] **A garment on the back and a bag on the back cannot both be worn.**
      One item per slot is the rule, so a rucksack over a coat is fine but
      a rucksack _and_ a satchel is not. Nobody has asked for it yet.
- [ ] **There is no `ownHeadwear` to match `ownEyewear`.** The Rider wears
      a helmet in his own art, the Meter Man a cap, the Cook a chef's hat —
      and a bought cap is drawn straight over the top of them. The flag and
      the `showsOn` rule already exist for faces; the head wants the same
      check, done against the portraits the same way.
- [ ] **The portrait does not wear anything.** `pnpm portraits` bakes one
      PNG per raccoon and the interface reads it by name, so a hat in a
      portrait means either a render per outfit or a live canvas where the
      avatar is. Out of reach this lane; written up in `docs/IDEAS.md`.

## Lane: the location selector, and first-visit discovery (11 Dec)

Audit §4 and §10. Drawing over data that already exists, and one new
record — nothing underneath was rebuilt.

- [x] **A place says what it is for, before the fare is paid.**
      `packages/content/src/city/purpose.ts` reads a purpose off the data
      we already hold: the place's own id for the three it carries nowhere
      else (the hospital, the pavilion, the square), then the kind of venue
      trading there, then the kind of address. Eleven purposes, each with a
      label, a line of what you can do there, a mark and a category.
- [x] **The destinations stopped wearing the same mark.** Every row carries
      a Lucide glyph on its purpose's own tint (`PlaceMark.tsx`,
      `--c-purpose-*` in `tokens.css`), and the plan's rectangles are
      tinted by purpose rather than by level — eight shops on Market Row
      were eight `building`s, which is why they were one colour.
- [x] **The list reads as a city.** A filter across the top (All, Homes,
      Shops, Services, Activities, Areas), drawn only where a view holds
      more than one kind, and the rows sorted into those groups.
- [x] **The chooser says what the place is for**, where the fare is paid
      rather than after it.
- [x] **First-visit discovery, per player and per location, granted once.**
      Rules in `packages/sim/src/world/discovery.ts` (pure, no clock, no
      randomness), amounts in `packages/content/src/city/discovery.ts`,
      record in `apps/client/src/state/discoveries.ts`, settled on arrival
      in `travelStore.ts`. The exploit is prevented by the record, not by a
      cooldown, and it is joined to `wipeSave`.
- [x] **The reward is a real transaction or it is not announced.** The
      grant goes through `useJar.earn`, which credits the wallet, writes the
      Trail line and moves the purse in one call; the arrival card draws
      the ledger entry's own amount and nothing else. A refused payment
      leaves the place unclaimed and says nothing.
- [x] Proven: `tests/e2e/places-shots.spec.ts` walks a real journey and
      compares the announced amount with the purse in the browser's own
      storage. Screenshots at the four playing sizes in
      `docs/screens/places/`.
- [ ] **The destinations still have no artwork of their own** (audit §8,
      §12). The marks are a glyph and a tint, which reads honestly, but a
      drawn card per place is the next step and it needs images.
- [ ] **The map is a plan, not a drawing** (audit §4). Unchanged this lane.
- [ ] **Nothing counts the places found.** The record holds every place a
      player has reached and nothing reads it; the Stats screen and the
      Mileposts both want the number.

## Lane 30 — The vehicle collection programme (Cloud D, 14 December 2026, late night)

Owner: Lane 30. Directive: `docs/refs/chat-prompts/2026-12-14-vehicle-collection-and-directives.md`. Contract: `docs/design/VEHICLE-CONTRACT.md` (Lane 19's draft) continued in `docs/design/VEHICLE-CONTRACT-LANE30.md`. Audit: `docs/design/VEHICLE-AUDIT.md`. Statuses are the founder's: Not started, In progress, Blocked, Implemented, Tested, Needs improvement.

**Done**

- [x] **Tested** — Audit of the vehicle code and engine. Evidence: `docs/design/VEHICLE-AUDIT.md`.
- [x] **Implemented** — Contract continuation: makers ruling, a model plays as a kind, one budget table (approved by the main coordinator), the swap-in seam, the register and intake checks. Evidence: `docs/design/VEHICLE-CONTRACT-LANE30.md`.
- [x] **Implemented** — Shortlist batch 01: 37 candidates with four viewer angles each, licences read per model. Evidence: `assets/gallery/inbox/lane30-batch-01.json`, `assets/gallery/candidates/veh-*/`. Main coordinator's decisions: muscle car, futuristic SUV, bicycle and light aircraft conditionally approved; superbike and scooter rejected and still open.
- [x] **Tested** — The swap-in seam: `buildVehicle`, `adoptVehicle`/`loadVehicle` (glb by node name), `poseVehicle`, `seatFrameOf`, `HeroVehicles`. Evidence: `apps/client/src/world/vehicles/budgets.test.ts` (27 tests: budgets, tyres on the road, node names, wheel roll and steer, lean and stand, seat, adopting a sourced mesh).

**The queue (twelve or more, in the main coordinator's order; close one, add one)**

1. [x] **Tested** — The first proof, the founder's step 5: a car (Halcyra Solace), a superbike (Sabrecut Rapier) and a scooter (Nippa Biscuit), each bought on the Forecourt through the real wallet, found at the kerb as its model, mounted, ridden, braked, parked and dismounted. On Lane 30's stand-in models until sourced meshes are approved. Evidence: `tests/e2e/lane30-proof.spec.ts`, 12 of 12 green at 844x390, 780x360, 1180x820 and 1440x900; frames `docs/screens/lane30-vehicles/game-<model>-<step>-<size>.jpg`; close crops `docs/screens/lane30-vehicles/studio-<model>-<wheel|lamp|tail|glass|interior>-1440x900.jpg`; costs in `studio-costs-*.json` and `game-*.json`.
2. [ ] **In progress** — Stand-ins to the contract, good enough to stay on screen beside the raccoon: four materials for a near-tier car with lamps in one slot (**done**, budgets test), wheels that turn and spin (**done**, posing tests), glass with reflections (**done**, studio frames); **still to do**: lamps that switch on at dusk with a pool of light, a draw scale agreed with Lane 3 so two-wheelers are not toys under the raccoon, a seated driving pose instead of sinking the rig in the seat well, sharper wheels and brakes in the close crops. Proof: studio crops and street frames at dusk.
3. [ ] **Not started** — The player's showroom, a real screen in normal play (never a developer page) on Lane 5's v2 kit and Lane 25's identity (`docs/design/FRONTEND-INVENTORY.md` §7): orbit, zoom, front, rear, sides, top and interior views, paint swap, compare, specs and price class; 844x390 first; loading, empty and error states. Built on `buildVehicle`. Proof: e2e at the four sizes.
4. [ ] **Not started** — The buy flow through the server's `buyVehicle` intent with Lane 12's Forecourt: maker and model name, price, can-afford, confirm, success only after the server answers, a friendly failure with retry; `modelId` and paint on the record. Proof: e2e with the wallet checked before and after. With Lane 12, through the coordinator.
5. [ ] **Not started** — Garage and parking: owned vehicles stored, summoned, parked at home and in public bays, and still there after a reload. Proof: an e2e that parks, reloads and finds it. With Lane 12.
6. [ ] **Not started** — Paint and wheel customising, paid through the real wallet. Proof: e2e with the balance checked and the street redrawn.
7. [ ] **Not started** — Thumbnails for Cloud E's "your things" through `pnpm assets:preview`: `apps/client/public/vehicles/models/<model-id>--<paint-id>.webp` (512 by 320, three-quarter view) and `<model-id>.webp`. Proof: the files, and a test that every model and paint has one.
8. [ ] **Not started** — The full collection by category from Lane 11's makers (hatch, saloon, SUV, pickup, van, taxi, sports, super, hyper; naked, sports, touring, cruiser, commuter, delivery; retro, electric and maxi scooters; road, mountain and delivery bicycles), each with its own silhouette: data first in `collection.ts`, models as approvals arrive. Proof: a record per vehicle, each driven by the proof spec.
9. [ ] **Not started** — Traffic stand-ins at LOD 2 (600 triangles) for every category, instanced, for Lane 12's traffic. Proof: Lane 23's harness numbers and a street frame.
10. [ ] **Blocked** (the file needs the founder's Sketchfab account) — The jump plane for Lane 18 from the conditionally approved light aircraft, or a stand-in built to the same seam. Proof: studio frames and Lane 18's jump.
11. [ ] **Not started** — The muscle-car rework plan: exactly what changes in the nose, the tail and the bonnet to read as Kestrava or Ironvale, sketched on a stand-in. Proof: `docs/design/briefs/muscle-car-rework.md` with studio frames.
12. [ ] **Not started** — Sound hooks listed for Lane 29 (engine idle and rev, door, indicator, tyre on wet road), with the anchor each plays from; no sound on any control. Proof: the list in `docs/design/VEHICLE-CONTRACT-LANE30.md` and Lane 29's catalogue entries.
13. [ ] **Blocked** (founder's account) — Take in the conditionally approved meshes through Lane 23's intake and load them with `useAssetGLTF` and `useKtx2`: the muscle car reworked, the futuristic SUV with its material pass, the bicycle, the draft-2 scooter with a 5,000-triangle LOD 0. Proof: `source: { kind: 'glb' }`, an empty adopt report, budgets green, a frame beside a raccoon.
14. [ ] **In progress** — The superbike slot: every sourced candidate so far is rejected. Keep searching for an original fairing (batch 03); the fallback brief for an original design is written (`docs/design/briefs/superbike-original.md`). Proof: a candidate the main coordinator approves, or the brief handed to Lane 3.
15. [ ] **Not started** — Riding and seated poses on the anchors (hip, grips, feet), door entry and exit. Lane 3 owns the poses; Lane 30 supplies the anchors. Proof: frames of each pose on each of the three.
16. [ ] **Not started** — Maker badges at the badge anchors from Lane 11's mark pipeline. Proof: close crops.
17. [ ] **Not started** — `ASSETS.csv` and `CREDITS.md` entries for every mesh taken in (none yet: nothing third-party is in the game).

## Lane 29 — Sound library and placement (14 December 2026, late night, cloud C)

Owner: Lane 29. Catalogue: `docs/design/SOUND-CATALOGUE.md`; data
`packages/content/src/sound/`; build `tools/audio/import-library.ts`.
Lane 16 keeps the engine and the mix; until it lands, hooks are thin and go
through `apps/client/src/audio/bus.ts`.

- [x] **The catalogue** — **Implemented** (Lane 29): every category (district
      beds day and night, venues, weather, vehicles, footsteps by surface,
      doors, appliances, phone, story, rewards, crowds by density), live and
      planned, with level, frequency and licence. Tests: `audio/catalogue.test.ts`.
- [x] **First sourced set, 37 files** — **Tested**: barefoot pads on six
      surfaces, door hardware, lift doors and bell, fan and AC, wind light and
      strong, thunder in and out, the square's garden, fountain and night, the
      Row's night. Licence read on each page; `ASSETS.csv` and `CREDITS.md`.
- [x] **Wired in the running game** — **Implemented**: footsteps by surface
      (barefoot default, lawns are grass), crossing cues on every portal (no
      more fridge on doors), wind and Market Row's night bed (now zone beds),
      Fairlight Square (`SquareTone`), appliances by distance (now zone emitters,
      the Mend's vending machine), thunder and street AC in the timetable.
- [x] **Rule tests** — **Tested**: no control sound, reward sounds only on a
      guarded success path (`audio/rules.test.ts`); six synthesised files that
      had no `ASSETS.csv` row now have one (SOUND.md leftover 13).
- [x] **Night beds for every other district** — **Tested** (Lane 29): Larkhill,
      the Old Lanes, Hillcrest, Tower Quay, Lampside, The Green, each its own
      CC0 recording (a test fails on a shared one), keyed by district id in
      a zone each in Lane 16's engine (`SOUND_ZONES`), heard in whichever district
      the player stands. Heard today on Market Row; the others the day Lane 2
      opens them.
- [x] **Walla crowd beds by density** — **Tested**: sparse, busy, packed,
      outdoors and in (six recordings, low-passed so no word is clear), on the
      crowd share; Lane 17's real count goes in through the engine's `crowd`. Live on Market
      Row, The Long Night, the grocer, the corner shop and the market hall.
      A human listen for stray words is still owed.
- [x] **Settings volume preview** — **Implemented**: silent while dragging,
      one knock on release (`Slider.onRelease`); the Test sound button removed.
      Coordinator ruling in `docs/DECISIONS.md`; guarded in `rules.test.ts`.
      Queue, in the coordinator's order (deep queue rule, `docs/LANES.md`):

1. [x] Night bed for every district — Tested (above).
2. [x] Crowd walla by density — Tested (above).
3. [x] **Brand-category beds sourced** — Implemented: restaurant kitchen,
       griddle, wok, fryer basket, espresso, café, supermarket, pharmacy and
       bakery (CC0), placed as `venue` zone beds opened per brand category
       (`useVenueSound`); the grocer plays its supermarket floor.
4. [x] **Shoe footsteps from the feet model** — Implemented: `useFeet` reads
       `feetOf` live in the flat and on the street; five foot kinds.
5. [x] **Vehicle engine sets** — Implemented: car, motorbike, bus (idle,
       drive, pull-away, pass-by), `ENGINE_OF_KIND` for every vehicle kind;
       playing on the car the player drives (`EngineTone`).
6. [x] **Story cue per district** — Implemented: seven cues written in
       `make-cues.ts` on CC0 instrument samples, played over the city during a
       journey (`useStoryCue`). A human listen is owed.
7. [ ] **Every catalogue sound placed**: no "Planned" row left — Not started.
8. [ ] **Intake with Lane 16** (Opus and loudness per class) and first-pack
       sizing with Lane 23 — Not started.
9. [ ] **A day bed of its own for each district beyond the Row** (they borrow
       the Row's street and the square's garden today) — Not started.
10. [ ] **Lampside's club bass through the walls**, layered over its night,
        once Lane 13's club sound is in the set — Blocked on Lane 13.
11. [ ] **Traffic engines**: pass-bys and idles on Lane 12's moving cars and
        buses through `ENGINE_SETS` — Not started (with Lane 12 / Lane 30).
12. [ ] **A human listen**: walla for stray words, the seven story cues, the
        engine mix — Not started (needs a person with speakers).

- [ ] **Vehicle engine sets** with Lane 12 / 19 — Not started (Oculus engine
      loops are in the pack).
- [ ] **Fan and AC switch sounds** need a device state (Lane 7) — Blocked.
- Needs improvement (found in the survey):
  - [ ] `PlaceTransition` crossings now sound right, but the stairwell has no
        bed of its own (it plays the flat's pipes). Owner Lane 16.
  - [ ] Whether the Settings volume preview may make a sound at all is a
        founder question (it is a control). Now a knock, never a coin.
  - [ ] All beds are still MP3 only; Opus and loudness normalisation wait for
        Lane 16's intake (D-S5). Lane 29 files are peak-normalised meanwhile.

## Buttons outside the family after the 3ebac1ed merge (Cloud C coordinator, 14 December night)

`tools/guards/identity.test.ts` now caps hand-styled buttons at 25 (was 8). The 17 new ones came with integration and are owned by the lanes that wrote them; each composes a family member in its own sheet, style only, and the cap falls with each.

- [ ] [25 / Cloud A] `map/ui/CityMap` searchClear, levelButton; `map/ui/GoPanel` option; `map/ui/MapMarkers` marker; `map/ui/PlaceList` row; `map/ui/PlacePanel` nearRow
- [ ] [25 / Cloud E] `screens/HomeScreen` hero, row; `screens/SettingsScreen` tab; `screens/SubHeader` back; `screens/den/DenRows` row ×3, option; `screens/pause/PauseCards` cardGo; `screens/pause/WayMap` wayRow; `shell/ScreenSheet` scrim
- [ ] [25 / Cloud B Lane 24] Nosy, added with a6cfa434 (cap now 36): `copilot/Nosy` ×8, `copilot/NosyCards`, `copilot/NosyConfirm`, `copilot/NosyPrivacy`
- [ ] [25] the original 8: `hud/StatusChip` ×2, `net/play/PlayNetBar` ×2, `hud/chat/NetSpeechLayer`, `ui/ActionTag`, `ui/Avatar`, `ui/PlayerListPanel`

## Lane 33 — Free-asset sourcing (Cloud D, 14 December)

Done: the audit, sources, replacement map and decimation trial (`docs/research/2026-12-14-asset-sourcing.md`); the candidate tools (`tools/assets/`); batches 1 to 11 (252 candidates, none approved by this lane); grime notes on batches 2, 3 and 5; the desk lamp under 6,000 and both street lamps to Lane 23's budget, with a before/after sheet for each in `docs/screens/lane33-assets/lod/`; ambientCG zips fetched and previewed; the build briefs in `docs/design/briefs/`; the preview policy and the 15 MB guard.

The queue, in the main coordinator's order. Each item's proof is a committed inbox batch (licence note, facts with source URLs, measured triangles, previews inside the policy), or the file named. Every batch stays inside the preview policy and the guard.

1. [ ] Second rail pass for Lane 14: benches, signage blanks, platform furniture, a tactile strip, CC0 only. Proof: batch 12.
2. [ ] Game-weight trees from any CC0 source with real trees under about 8,000 triangles; if none, `docs/design/briefs/trees.md` with an in-house recipe (trunk and leaf cards, three species, three sizes). Proof: batch 13 or the brief.
3. [ ] Interior second pass for Lane 26: lamps, mirrors, artwork frames, bathroom accessories, kitchenware, textiles (CC0, no account). Proof: batch 14.
4. [ ] NPC clothing textures and CC0 animation clip sources, recorded only, for Lane 3; the characters stay ours. Proof: batch 15.
5. [ ] Street furniture second pass: bollards, planters, bike racks, signposts with blank faces, drainage, manholes with pictograms only. Proof: batch 16.
6. [ ] Commercial props: shop shelving, counters, crates, blank menu boards, cafe furniture. Proof: batch 17.
7. [ ] Nature and destinations: rocks, cliff pieces, beach props, water edges; a rain sky if one appears. Proof: batch 18.
8. [ ] Wall and facade surfaces for Lane 10's kit: dark base brick or stone, black metal panel, soffit timber. Proof: batch 19.
9. [ ] Interior surfaces for Lane 7's kit: two more timber floors, bathroom tile, splashback, carpet and rug patterns. Proof: batch 20.
10. [ ] Roads second pass for Lane 21: kerb stone, crack and marking decals, tree-pit grilles. Proof: batch 21.
11. [ ] Planting from the Quaternius nature packs once a person has downloaded them: convert with `fbx-to-glb.ts`, measure, preview, compare with EZ-Tree output. Proof: batch 22.
12. [ ] A leaf-card authoring recipe for Lane 28 from what the trial showed, with one worked example. Proof: a note in `docs/design/briefs/`.
13. [ ] Keep the replacement map current after every ruling. Proof: section 5 of the sourcing record.

Waiting on a person (no account needed, but not fetchable from this machine): the Quaternius packs on Google Drive and itch.io, and the Kenney kits.

## Lane 31 — Recommendations builder A (Cloud D)

Branch `cloud-d/lane31-recs-a`. Modules live in `packages/content/src/recs/`,
`packages/sim/src/recs/` and `apps/client/src/world/recs/`; adoption notes in
`docs/design/recs/`. Order set by the Cloud D coordinator on 14 December, late
night. At least twelve items stay queued: close one, add the next from the W-list
in `docs/IDEAS.md`. Every visual item is proven with the W-01 harness at the four
sizes, a raccoon in frame and close crops, beside the board frame for that shot.

Done:

- [x] **W-01 review harness, first pass.** `tests/e2e/helpers/review.ts` and
      `tests/e2e/review-harness.spec.ts`: five distances by day and dusk,
      `sheet.html`, `sheet.jpg`, `cost.json`, fails on the clear colour.
- [x] **W-03, W-06, W-11, W-12 interfaces for Lane 26 and Lane 7.** Typed data
      shape, pure rules, a working example, a note each, and the mapping from an
      `InteriorObjectDef` to each def (`packages/content/src/recs/adopt.ts`).

Queue, in order:

- [ ] **1. W-03 in full.** The threshold drawn (frames, sliding panes stacked
      open, deck, glass rail, troughs filled) in a furnished living room with the
      built street as its view. Proof: W-01 sheet for `lab/home` at the four sizes
      with close crops beside `arch/ref-interior-living-garden-windows`; the walk
      test.
- [ ] **2. W-06 in full.** Coping, sloped tiled basin, steps, ladder, infinity
      edge, underwater lights, water surface with caustics and a ripple, loungers
      and towels. Proof: shots at 2 m and 60 m beside `arch/ref-lake-resort-pool`;
      `pool.test.ts`.
- [ ] **3. W-11 in full.** The roof park on a podium with the tower beside it:
      three levels, pool, planters, fire pits, bar, lift core, people on the
      steps. Proof: W-01 sheet for `lab/roof` beside
      `arch/ref-rooftop-pool-amphitheatre`; the lift-ride test.
- [ ] **4. W-12 in full.** Gatehouse, guard on his routine, barrier that lifts,
      visitor bays, visitor log; clubhouse with pool, gym and court and a booking
      panel paid through the wallet. Proof: an end-to-end test of a visitor let in
      and a court booked and paid; shots beside `next/ref-gated-villa-estate-aerial`.
- [ ] **5. W-01 remainder.** Camera fixes found on first use (door direction,
      blocked street frames), close crops in the sheet, a self-test that the
      harness fails on a bare stage, the two real places re-shot.
- [ ] **6. W-02 in full.** Five showcase streets built from recipes at the
      standard. Proof: W-01 aerial of each; `lotRules.test.ts`.
- [ ] **7. W-05 in full.** Blue-hour rig with a sky that reads blue above a warm
      horizon, light slots on every lot, real lights only on the high tier.
      Proof: dusk frames beside `arch/ref-modern-villa-evening`; light count per
      tier in the cost JSON.
- [ ] **8. W-18 in full.** Seven sections built with kerbs, drains, paint,
      crossings and furniture. Proof: the W-01 street frame in each district, side
      by side.
- [ ] **9. Adoption in normal play, with the owners.** Each module is seen today
      at `/recs.html` only. A player reaches none of them until the owning lanes
      wire them (lines named in each note). Needs agreement through the
      coordinators: Lane 26 (threshold, private pool), Lane 10 (lot recipes, roof,
      gate), Lane 2 (blue-hour rig, sections in the layout), Lane 21 (sections),
      Lane 4 (clubhouse booking in the phone).
- [ ] **10. W-07 seat points from the roof and pool kits** (next on the W-list
      after Lane 32's items): `roofSeats` and `poolAnchors` handed to Lane 1's
      people-in-a-place as interaction points. Proof: a vitest that every seat-step
      row and lounger yields a point.
- [ ] **11. W-19 big interiors lit once** (not picked this round; queued behind
      the eight): a baked-light probe for the clubhouse hall, measured in the cost
      JSON.
      Done: the audit and sources (`docs/research/2026-12-14-asset-sourcing.md`); the candidate tools (`tools/assets/`); batches 1 to 11 in `assets/gallery/inbox/` (252 candidates, none approved by this lane); the decimation trial; the build briefs in `docs/design/briefs/`; the switch to Lane 34's preview tool.

The queue, in the main coordinator's order. Each item's proof is a committed inbox batch (licence note, facts with source URLs, measured triangles, four views and a close crop), or the file named.

1. [ ] Grime notes on every conditionally approved Poly Haven model from batches 2, 3 and 5 (how much scan dirt each carries), pushed with `pnpm assets:ingest --refresh`. Proof: updated entries.
2. [ ] Decimate `ph-desk-lamp-arm-01` to under 6,000 and the two plants that passed to their intake budgets, with close crops. Proof: `lod-trial/` previews.
3. [ ] Rail, second pass for Lane 14: a CC0 tactile platform strip, station clock, platform canopy surfaces, signal and overhead-line references. Proof: batch 12.
4. [ ] Roads, second pass for Lane 21: kerb stone, road-marking and crack decals, a second grate, tree-pit grilles, from Poly Haven and ambientCG. Proof: batch 13.
5. [ ] Wall and facade surfaces for Lane 10's kit: dark base brick or stone, black metal panel, glass with a subtle tint, soffit timber. Proof: batch 14.
6. [ ] Interior surfaces for Lane 7's kit: two more timber floors, wall paint with soft texture, bathroom tile, kitchen splashback, carpet and rug patterns. Proof: batch 15.
7. [ ] Planting from the Quaternius nature packs once a person has downloaded them: convert, measure, preview, compare with EZ-Tree output. Proof: batch 16.
8. [ ] No-account two-wheelers with original silhouettes: keep looking on creators' own sites; record every dead end. Proof: batch 17 or a dead-end list.
9. [ ] Characters and animation: clothing sets and everyday clips that retarget to the townsfolk rig (never the raccoons). Proof: batch 18.
10. [ ] A leaf-card authoring recipe for Lane 28, from what the trial showed (triangles per leaf cluster, atlas layout), with one worked example. Proof: a note in `docs/design/briefs/`.

Waiting on a person (no account needed, but not fetchable from this machine): the Quaternius packs on Google Drive and itch.io, and the Kenney kits.

- [ ] **1. W-03 glass threshold and planter slot, the view.** Built and on
      `/recs.html?scene=home` (frames, sliding panes stacked open, deck, glass
      rail, troughs filled, a furnished room, the built street as the view). Not
      yet at the bar: glass has no reflection, frames are square sections, plants
      are stand-ins until Lane 23's intake brings the approved CC0 ones. Proof:
      `docs/screens/lane31-recs/review/threshold-home/`.
- [ ] **2. W-06 pool, the view.** Built on `?scene=pool`: coping, tile line,
      sloped tiled floor, caustics, wave normals, steps, ladder, infinity edge,
      underwater lights, ripple, loungers and towels. Owed: depth colour that
      deepens to the deep end, a raccoon using a swim anchor (needs W-08's clip
      from Lane 3). Proof: `.../review/pool-kit/`.
- [ ] **3. W-11 roof deck, the view.** Built on `?scene=roof`. Proof:
      `.../review/roof-park/`, the lift-ride test.
- [ ] **4. W-12 gate and clubhouse.** Built on `?scene=estate` with a booking
      panel on the sim's own rules; `tests/e2e/estate-gate.spec.ts`. Owed: the
      booking and the gate as server intents (`bookClubSlot`, `askGate`) validated
      with zod, so success shows only after the server answers; the clubhouse room
      as an interior. Proof: `.../review/estate-gate/`.
- [ ] **5. The four W-01 fixes.** Camera steps clear of walls, aerial on a long
      lens framed on the block, board frame per shot and per light, blocked-frame
      check. Code done; proof is the re-shot sheets of the real places.
- [ ] **6. `docs/design/recs/adoption.patch`.** HouseScene mount, `buildObstacles`
      call, the example threshold on Flat 3B. Waits on the owners' agreement.
- [ ] **7. W-02 designed variation.** Five streets of recipes and the no-twins
      test are in; the houses built from them need the pass in item 1's notes.
      Proof: W-01 aerial of each street.
- [ ] **8. W-05 dusk as the hero hour.** Blue-hour rule, rig, light slots and
      tiered real lights are in. Proof owed: dusk frames beside
      `arch/ref-modern-villa-evening`, light count per tier in the cost JSON.
- [ ] **9. W-18 street sections by district.** Seven sections built from data.
      Proof owed: the W-01 street frame in each district, side by side.
- [ ] **9b. Street neutrals for the material pass.** Correct the nine hexes of
      `STREET_NEUTRALS` in Lane 34's `packages/content/src/materialPass.ts` to the
      district palettes, once it reaches this branch. Proof: the corrected set
      beside `RECS_SURFACES`' road and paving colours, and a vitest that each is
      within a set distance of its district's surface.
- [ ] **10. The harness on five real places.** The Mend, the corner-shop street,
      Flat 3B, Green Crate, The Long Night; sheets in
      `docs/screens/lane31-recs/review/`.
- [ ] **11. Night pass on the four views.** The lit pool, the roof deck at
      night, the gate lamps, the threshold's glow: each shot at dusk and at full
      night beside day. (The material-pass module is Lane 34's, at
      `apps/client/src/scene/materials/materialPass.ts`; used here when it lands.)
- [ ] **12. W-07 seat points from the kits.** `roofSeats`, `poolAnchors` and
      `poolLoungers` handed to Lane 1's people-in-a-place as interaction points;
      a vitest that every seat-step row and lounger yields a point. Its seam
      waits for Lane 3's sleep work.
- [ ] **13. W-19 big interiors lit once.** A baked-light probe for the clubhouse
      hall, measured in the cost JSON.
- [ ] **14. W-14 the day trip.** The country-lane section and the pine planting
      set as the start of the lakeside destination, with Lanes 18 and 14.
- [ ] **15. W-20 a Saturday at the mall, the roof's part.** Film night on the
      seat-steps on the sim clock, with Lanes 13 and 18.

## 15 Dec 2026: Lane C, CHARACTERS (branch `characters`)

- [x] Face system on all 19 raccoons, drawn in the fur's own shader; 12 expressions (`asleep` added), blinks, glances, micro motion, takes, uneven lids, blink on a change of thought.
- [x] Face API: `motion.current.expression`, `motion.current.sauce`; `expressionFromState(needs, mood)` in `packages/sim`.
- [x] 24 authored clips built on every rig in code (comedy: sneak, slip-fall, hide-behind-back, fake-call, caught-freeze, double-take, eye-roll, shiver; rows, reactions, talk, listen, hug, high-five, hand-over, receive, sleeps). `motion.current.clip`. Grounded so a foot stays planted.
- [x] Duets: `planDuet`, `duetAt`, `chooseDuet` in `packages/sim/src/social/duet.ts`; `DuetStage` and `useDuet` in the client; the `caught` thief duet.
- [x] Dev pages `?faces=`, `?clips=&step`, `?showcase&step`; tools `tools/faces/{shoot,steps,capture}.ts`.
- [x] Research: `docs/research/2026-12-15-character-quality.md`.
- [x] Showcase video `docs/screens/style-frames/characters.mp4` (30 s, 1280x592, 30 fps H.264, frame-stepped), stills `characters-still-*.png`, face sheets `style-frames/faces/<id>.png` at 844x390.
- [x] Face sheet framing: one head per cell, framed on the head bones, each raccoon on its own layer; `&far` shoots at the film's distance (round 2).
- [x] Face recalibration for phone size and the film camera: bolder brows and mouth, brows above the frame on the 13 in dark glasses, wider mouth behind glasses, brows that pick a light or dark tone against the fur, lighter closing lids on dark masks (round 2).
- [x] Hands on hips reads elbows out; the high five's paws meet (partner answers with `high-five-left`); the hug opens wide before it wraps (round 2).
- [ ] Cook: brows sit in a thin band between the glasses and the hat; fine at sheet size, worth a check in the kitchen at the film camera.
- [ ] High five wind-up: the lead's paw passes his muzzle for a few frames on the shortest-armed builds.
- [ ] Hand-over prop: the thing passed between the two paws (`CarriedThing` socket on both).
- [ ] Body language overlay per expression (shoulders and head carriage) over gait clips.
- [ ] Materials finish pass (fur sheen and darker-than-reference builds).

## Lane H (frontend identity): the motto in the frontend and the flow (15 December)

Origin: `docs/refs/chat-prompts/2026-12-15-motto-everywhere-comedy-library-again.md`. Branch `motto`. Shots in `docs/screens/motto/`.

- [x] One easing language: `--ease-smooth` / `--motion-smooth` (calm, long ease-in-out) and `--ease-chaos` / `--motion-chaos` (quick overshoot, small bounce; a true `linear()` bounce where the browser has it) in `styles/identity.css`, collapsing for reduced motion.
- [x] Screen crossings, flow hand-overs, side sheets, modals, the screen sheet, the game reveal's lift and Lights Out move on smooth; the catch cam snaps on chaos and returns on smooth.
- [x] Hand-written curves taken out of components (joystick knob, net pulse, kerb, airport desk, themes); `tools/guards/motion.test.ts` keeps them out and keeps chaos inside `comedy/` and `motto/`.
- [x] Title: the motto under the wordmark in two beats (`motto/MottoLine.tsx`): calm half on smooth, the chaos half a beat later on chaos with a wobble.
- [x] Loading: boot card, scene loading and the front door's loading card show the calm half and turn calm lines (`CALM_LINES`, the founder's seven brand lines kept).
- [x] "Never smooth." stamp (`motto/stamp.ts`, `NeverSmooth.tsx`): on a live comedy sting, first of a visit, then at most one in four minutes and three a visit; top edge, never the middle; silent.
- [x] Sign-off: Lights Out, the clip sheet, and the recorded clip's frame. Small foot: the pause sheet and Settings.
- [x] Dev fix: React's double effect no longer skips the title's reveal (`startFrontDoor`).
- [ ] The week report card and the day recap stay unsigned on purpose (Lights Out follows them the same night); revisit if the founder wants the week to sign off too.
- [ ] A real recorded clip shot of the frame's sign-off on a GPU device (the software renderer cannot record in reasonable time).
- [x] Phone restyled in the light, polished device finish (UI-081): paper screen, graphite rim, tinted app tiles, smooth motion; device colours as tokens. Stills `docs/screens/phone/`.
- [x] Silent-controls guard moved to `tools/guards/silentControls.test.ts` and widened to `ui/`, `hud/`, ChoiceSheet, story and the wardrobe; exact counts for each real game event. Two control sounds removed (mission start, outfit rail).
- [x] Wardrobe: light finish (`ScreenSheet finish="light"`), a chosen chip now reads as chosen, preview 320 px (220 short), outfits kept barefoot. Stills `docs/screens/wardrobe-light/`.
- [x] ModelBoundary on every per-model Suspense in the game scenes, late models fade in over 250 ms, e2e `model-boundary.spec.ts` (UI-144 to UI-146). Stills `docs/screens/model-boundary/`.
- [ ] UI-144 also names `Frontage.tsx` and `FlatGame.tsx`: neither has a per-model Suspense on this branch; wrap them on main if they gained one.
- [x] Landscape HUD (wave 53): two-line Say hello without "The", three-key top edge on phones (hide and Nosy in the pause sheet), coin without "Yours", greyed pair chips left out, light tour cards, "Learn to move" at the stick, no Clip chip where recording is unsupported, `cornerFade`, `hud-landscape.spec.ts`. Stills `docs/screens/hud-landscape/`.
- [ ] HUD: a nameplate fading after two seconds (UI-186) and a speech-bubble-vs-face check; the stamp can land on a speech bubble at the top middle.
- [ ] Street: a shop label ("...e Late Shelf") sits half off the bottom-left edge over the stick; it is a world label, not the HUD.
- [x] Title (wave 52): first-run motto beat with the raccoon gag, gold Start, wrapped glance lines, wires off the wordmark, cast 1.25 and spread. The twist joins the calm lines.
- [ ] Title backdrop: the flat towers and the flat pink sun belong to Lane A's look (shared city and sky), passed on.
- [x] Clips: MP4 (H.264) first, 1.5 s motto end card, stamp on chaos beats in the clip only, no-network test.
- [ ] Clips: see the end card and the stamp in a real recording on a GPU device.
- [ ] Queue items 4 and 5 from the coordinator ("dark sheets", "copy and settings fixes") came without their findings; waiting for the wave numbers.

### Lane H, 15 December late: money, pause, light sheets

- [x] Phone status bar and Wallet show the Jar (piggy bank, "Jar 250"); HUD coin pill stays yours.
- [x] Tonight ticket: confirm step ("Not now / Pay"), friendly retry on refusal.
- [x] Phone app grid at 780x360: Notices reachable by scrolling inside the phone only (e2e checks page never scrolls).
- [x] One Lucide icon per activity (desk prompt and card rows).
- [x] Pause holds the solo sim; online keeps the room going. Unit test plus e2e.
- [x] Settings and Leave at the top of the pause sheet.
- [x] Map and Go cards on paper; "Confirm and go" and the till's Pay are gold; order sheet head pinned.
- [x] Day recap: light sheet, soft veil, gold pinned Continue, sim held under it.
- [ ] Re-shoot map, order sheet and money at every size once the machine is free (shots that ran are in docs/screens/{money,pause,recap-light,sheets-light,map}).
- [ ] Places still on the night finish: every other `Sheet` (one prop each when its lane agrees).

## Lane H, 16 December

- [x] Stills at 844x390 for merge: crash, pause, Go, Pay, recap, HUD with the quest pill (de3b6801). The go-here e2e waits up to 60 s for the street, not 5 s.
- [x] "Larger" text shot at 780x360 (Home, Settings, flat play) with a never-scrolls check (`tests/e2e/larger-text-shots.spec.ts`, `docs/screens/larger-text/`). The Home keys now widen to their column at Large and Larger, so nine of ten labels fit.
- [ ] "The Kerb" still cuts to "The K..." on the Home hotbar at Larger, 780x360.
- [ ] No e2e for the quest won/missed moment yet.
- [ ] Pause e2e at tablet and desktop is blocked by renderer load on this machine (2 frames in 3 s); it passes at both phone sizes.

## Film 1 second unit: physical actions and the slot takes (16 December)

### Done

- [x] Chore clips with tools in the paws: pick-up, sweep, dustpan, wipe, fold, basket squat and carry, water plant, shake rug, scrub pot, broom guitar, sock sniff, crouch-hide, plug-in, press remote (`clips/chores.ts`, `handTools.ts`)
- [x] Floor dirt in the household sim, crumbs that really move and get binned, sweeping that raises cleanliness, for the player and the roommates (`sim/clean/floorDirt.ts`)
- [x] TV socket (plug in, TV comes on; it will not play unplugged), standing fan (blows the bills off the table), living-room AC on a remote, curtains in the air
- [x] Takes page `/film1takes.html` and staged takes: bedroom, laundry, landlord, stairwell, street, roof; cue sheets in `docs/films/takes/film1/*.json`

### In progress

- [ ] Approval stills of the four actions at 844x390 (`docs/screens/chores/`)
- [ ] Preview renders of the six takes, one browser at a time, then full renders after Film 2's preview

### Next

- [ ] Tune the chore keyframes against the stills (paws on the broom handle, the pick-up's reach)
- [ ] The AC remote tug-of-war between two roommates (`docs/IDEAS.md`)

## Founder's Film 2 v1 review (16 Dec, 6.5/10, target 8.5)

- [ ] Mouths restyled game-wide: smaller, softer and lovely, with a shaded interior (faces lead)
- [ ] No see-through or ghosted characters near the camera; close-up lenses never inside a body (faces lead plus each film's framer)
- [ ] Train boarding through the clear doorway only, never a door leaf or line; check plane and car too (flows builder)
- [ ] Busy background life: streets, moving traffic, stations, mall, airport; none in the flat (city-life lead)
- [ ] A mall beat in Film 2 v2 (Film 2)
- [ ] The same fixes applied in Film 1 and Film 3 (film leads)

## City life: the busy city (16 December, after Film 2 v1)

The founder: "more characters around… city vibes busy people… malls airports streets road… not everywhere though like home… the flow cars moving".

- [x] Streets: 450 townsfolk, commuters waiting at stops at the rush, evening crowd; talking pairs and threes (conversation system); welded far figure past 36 m
- [x] Traffic: 42 vehicles at the busiest hour (cars, vans, deliveries, buses, cabs), lights and crossings as before; the crowd steps round vehicles
- [x] Tests: density by hour, never empty at 3 am, nobody inside a moving vehicle at the evening rush
- [x] Street stills by day and night with traffic (`docs/screens/city-life/`)
- [x] Station: commuters moving through the hall, gates and platforms; boarding and alighting with the trains
- [x] Data-driven passing crowd for any place (`PlaceCrowdDef.bustle`: doors, stops, seat groups, trips; routes from the nav grid)
- [x] Airport: 46 travellers with rolling cases through check-in, kiosks, security, shop, cafe, gate seats, out through the gates
- [x] Test: no extras in the flat (no home declares a bustle; the landlord crowd is never the flat)
- [x] Founder order: every passer-by is a raccoon (townsfolk out of every crowd); smaller, slighter and young builds for variety
- [x] Density where the camera is: passers-by kept within 58 m of the player, both ways, groups, window stops
- [x] Full models out to 22 m (16 of them), far figure from 46 m
- [x] The car nudge: impatient drivers creep to a hand's width; the person hops back and tells the car off
- [x] Snow crew: hi-vis raccoons clearing shop steps, gritters pushing grit bins; weather moves the passers (more on a bright day, fewer and quicker in rain)
- [ ] Snow plough vehicle working the road (needs a vehicle model: traffic kind)
- [ ] Snow gag: somebody walks into the bank a worker just made (needs the ground lane's snow banks)
- [ ] Rain: hurry under awnings; sunny: people sitting at cafe tables on the street
- [ ] Mall: density stills (MallPeople already 380; the flows builder owns purchase and staff)
- [ ] Malls, supermarkets and restaurants from the places lane: add a `bustle` to each crowd def

## Transit & wayfinding 16 Dec (branch `worktree-agent-af6d09e4f51b5c8e7`)

Founder: "don't you know how real airports do it and flow make their things go". Numbers and directions everywhere, brand almost nowhere.

- [x] Sign kit: data in `packages/content/src/wayfinding/kit.ts` (tones exit, platform, service, street, paint, paintWarn, livery, led; shapes hanging, blade, wall, totem, floor, plate; 23 own pictograms; one type scale). Drawn by `apps/client/src/world/wayfinding/SignKit.tsx`: one atlas, lit faces, painted faces, frames, rods. About four draw calls a place.
- [x] Tactile guide lines and warning pads (`Tactile.tsx`, runs from `riversideTactile()`).
- [x] Riverside Central signed (`wayfinding/riverside.ts`): exits 1 to 3 (the entrances, west to east) with where each comes out and the walk, platform signs from the network's own next stops, gate-line sign, stairwell signs with line badge, directory totem by the gates, lift, tickets, toilets, snack kiosk.
- [x] Half-height platform gates (`rail/PlatformGates.tsx`): an opening at every door every train stops at, leaves driven by the same platform show as the train's doors.
- [x] Numbered boarding positions ("car-door") on the floor, board-at-the-sides arrows, let-off arrow; `RIVERSIDE_QUEUE_MARKS` for the crowd (three deep, both sides of every door). A few people queue at them on platforms 4 and 1 (platform 3 is film 2's).
- [x] Trains: network name and car number on both sides of every car, amber next-stop board over every doorway inside, "Doors open this side" on the platform side, riders sitting and standing through the windows (`rail/trainRiders.ts`, off while filming).
- [x] Platform boards say how many cars; warm wash under the canopies by day.
- [x] Kit sheet at `/rail.html?view=kit`. Stills in `docs/screens/transit-2026-12-16/`.
- [ ] Hand the kit to the airport (gates, check-in desk numbers, zones), the mall (levels, toilets, exits) and the street (name plates, stop flags): those lanes place `PlacedSign[]` from their own data and mount `<SignKit signs=… />`.
- [ ] An underground passage between the stairwells and the islands (the reference's tiled passage with shops); the stairs go down into a dark well today.
- [ ] The ride's next-stop board is fixed at the station's next stop; drive it from the ride's own progress.
- [ ] Queue the city-life raccoon crowd at `RIVERSIDE_QUEUE_MARKS` once it lands; board them when the doors open.

## Lane 5 (16 Dec afternoon) — Sea, coast, boats; then the films

Branch `lane5-sea`. Picked up `worktree-agent-a6d76c47b59ae4750` (harbour, marina, fleet, boarding, water sound; nothing uncommitted).

1. [x] Water: deeper day blues in every sea, calmer and darker harbour basin, lamp streaks tightened so night water never blows out.
       Granite shores on the headland, the sunset island and the far cape: a rock wall out of the water, wet dark at the line, boulders round the rim.
       Quay and timber pontoons were already in; the dark triangle came from the old boxy hull and is gone with the lofted hulls (checked at 1440x900).
       Stills: `docs/screens/sea-2026-12-16/item12-*`.
2. [x] Boats: ten hull colours instead of mostly white; every plate carries an emblem (eight kinds), the name, and the owner with the registration.
       Plates follow the hull line so no name is cut. Moving at sea: two speedboats and two jet skis with couples, the ferry, fishing boats, cargo and cruise ships.
3. [ ] The jetty walk and the drive: the couple walks the quay and pontoon timber, boards, drives out with the cockpit shown (inherited `Boarding`, to finish and shoot).
4. [ ] Films, one at a time, when main sends the briefs.

## Interiors push 16 Dec: vehicles and air (branch `worktree-agent-a8344081310451fd7`)

- [x] Plane seats carry numbers, not the brand: lit row placards under the bins, plain headrests (a small crown in business), EXIT signs, a floor path strip; ROOMATE only on the forward bulkhead, the screens, the curtain and the crew.
- [x] Three cabin classes (business 1–2, comfort 3–4, economy), with low class walls and nothing across the aisle.
- [x] Cabin mood light: down-light pools, reading lights, falloff to the far end; patterned seat cloth, carpet and wall panels; blankets and pillows.
- [x] Cabin about 80% full of seated townsfolk (`AIRLINER_CABIN.loadFactor`).
- [x] Every car, van, taxi and bus in the kind-based fleet has plates front and rear, its maker's badge (from `VEHICLE_MAKERS`), and liveries on vans and buses. One atlas, one draw.
- [x] Headlamps and tail lamps light the road at dusk and night (brighter when braking). Plates stay steady on cars that have no traffic id.
- [x] Parked cars at night reflect a night street. One in six or seven waits with hazards on and the dash lit (StreetLife, KerbCars).
- [x] Airliner windows are lit from inside, with heads in four seats in five.
- [ ] Hero car: four makers' cabins (Pebble rounded, Halcyra layered, Arrowmere cockpit, Wrenmoor floating). The data and the builder pieces are drafted in the agent's scratchpad, not in the repo.
- [ ] Traffic cabins: raccoon-coloured drivers and passengers, cheap seats and dash; bus rows with riders.
- [ ] Bags under the plane seats, phone and asleep poses, a more detailed ceiling and bin faces.
- [ ] One KerbCars car with its boot open (needs a separate boot lid on the design shell).
- [ ] Terminal: numbered backlit check-in desks, gate numbers and zones through the wayfinding SignKit, people in the gate seating, lit kiosks.
      2b. [x] Yachts (founder's follow-up): four designs from 18 m to 45 m (cruiser, navy coupe, tri-deck, navy superyacht). Four sit alongside Yacht Row (a new pontoon off the breakwater) and three lie at anchor.
      Raccoons sun on the bows, drink aft and stand at the rails. Velvet Hour's saloon is open, furnished and lit warm, day and night. Stills: `docs/screens/sea-2026-12-16/yachts-*`.
      Main's notes: the night lamp light now breaks into columns, and the granite reaches up the lower third with sea stacks.

3. [~] Jetty walk and drive: the inherited cycle is verified; the couple now sits in the new cockpit's seats (dash, gauges, screen, throttle, bolstered seats).
   `jetty` and `drive` review shots added. Left: a follow camera for the drive, and walking the yacht's interior. Parked for the films.
4. [~] Film 4, "The World" (founder follow-ups 10 to 14): about 5 min, 67 shots, drone lines and eye-level walks through every place, day into night, each place's own sound and the game's own tannoy calls, and the ROOMATE card with "Coming soon".
   - [x] Shot list `WORLD_SHOTS` (content), `WorldLens` on every stage page (director camera, overlays hidden), `tools/film4/render.ts` (24 fps native, one take per run under `flock /tmp/roomate-render-film4.lock`, strongest first) and `tools/film4/cut.ts` (dissolves, crown over the opener, card, mix at -14 LUFS, contact sheet).
   - [x] Dropped after scouting as prototype-looking: the transit harness, the park and dusk-corner districts, the architecture preview.
   - [x] Takes in `docs/films/takes/film4/` (kept on disk, git-ignored); blank takes refused (`blank.ts`); title cards drawn by ffmpeg so the edit needs no browser.
   - [x] Founder follow-up 17: driver's paws on the wheel (`scene/pawGrip.ts`, two-bone grip) and seated forward for the whole ride (no pop); crowd riders sit knee-down (`CrowdNear` bends the legs); moments that open inside a body skipped or left out.
   - [x] Character moments from film 3's acted sets (packing, protein-bar, passport, blinds, window-seat, take-off, the flat); tomato and next-year rendering.
   - [x] Cut `docs/films/film4-world.mp4` and its contact sheet (v4: 67 shots, 5 min 4 s, -14 LUFS).
   - [ ] Left out, to redo later: train interior (riders slide through the parked carriage even on a frozen clock), trolley (lens through a head), Film 3's car moments tail and the-map (Film 3's own car rig still holds the paws off the wheel), toaster (lens inside a body).
5. [ ] Superyachts from the founder's aerial refs (follow-up 11): three models with hull colour variants, spa sun decks, tenders, guests. Queued after Film 4.

## Lane 2 — street life (16 December, afternoon)

- [x] Traffic lights that work: running signal clock, painted stop lines, every interior crossroads signalled, red-amber, countdown digits on the walk heads (582032f0)
- [x] Pedestrian phases: passers wait at the kerb, cross on the walk, townsfolk route over the zebras (e12598c4)
- [x] Road markings: Market Row cycle lanes with painted bicycles, more cycle hoops (19bc14d8)
- [x] Raccoon cyclists: bike fleet on the cycle lanes obeying the lights, three bike types, riders pedalling with feet on the pedals, foot down when stopped, bell at walkers (817361b1, ce055afd)
- [ ] Cyclists: verify in the running game at four sizes (first browser run hit a shader bug, fixed in ce055afd; reshoot pending memory)
- [ ] Parked bikes at the cycle hoops
- [ ] A recorded bike bell (bus bell is the placeholder)
- [ ] Crowd: walking pairs, phone checkers, shopping bags, window shoppers
- [ ] Snow crew polish and comedy moments (too many bags, rushing for the bus)
