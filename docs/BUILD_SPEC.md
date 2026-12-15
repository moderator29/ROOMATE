# ROOMATE — Build Spec for Claude Code

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

Dec 5, 2026 · EBEN STUDIO

## How to use this spec

This spec is the single source of truth for building ROOMATE: Life in the Trenches as a 3D multiplayer browser game. Build one milestone at a time from the Build order section, and stop when its acceptance checks pass.

Setup, once:

1. Export this doc as Markdown and save it in the repo as `docs/BUILD_SPEC.md`.
2. Create `CLAUDE.md` at the repo root with the working rules below and a pointer to `docs/BUILD_SPEC.md`.
3. Start each Claude Code session with one milestone: "Implement M3 from docs/BUILD\_SPEC.md. Stop at its acceptance checks and report."

Working rules:

- **Scope.** Build only what the current milestone lists. Log anything else in `docs/BACKLOG.md` and do not build it.
- **Decisions.** Record every non-obvious choice in `docs/DECISIONS.md` with the date and the reason.
- **Library docs.** Before using a library API, read that library's current documentation. Pin exact versions in `package.json` and note them in `docs/DECISIONS.md`.
- **Simulation purity.** `packages/sim` is pure TypeScript. No `Math.random`, no `Date.now`, no DOM, no three.js imports. All randomness comes from the seeded RNG and all time from the sim clock.
- **Server authority.** Cash, items, events, votes and meters change only on the server, or in the local sim in practice mode. The client sends intents, never results.
- **Content is data.** Events, objects, the apartment layout, profiles and tuning live in data files validated by schemas. No event logic is hard-coded in components.
- **Placeholders, never blockers.** If an asset is missing, use a capsule raccoon or a grey box and continue.
- **Tests.** Every sim system ships with unit tests. Run typecheck, lint and tests before each commit.
- **Look at it.** After each visual milestone, run the client, capture screenshots at 390x844 and 1440x900, and check them against the milestone.
- **Budgets are requirements.** The performance budgets in this spec are pass or fail.
- **Assets and licences.** Log every third-party asset in `ASSETS.csv` with source, licence, tool, plan and date. Add nothing without a licence that allows commercial use.
- **Secrets.** No keys in the repo. Keep `.env.example` current.
- **Commits.** Small commits on a milestone branch, one pull request per milestone.

Never add without written approval: free-text chat between strangers, real-money purchases, wallet or token features, runtime calls to an AI model, a physics engine, or a dependency this spec does not name.

## Start here: the Stage 0 demo

The founder wants to see two things before the full build is committed: his raccoon as a working 3D character, and two devices in the same room. Build this demo first, and make it look like his references.

**What the demo shows, from one public link.**

1. **The room.** The kitchen and living area of Flat 3B, styled after the green apartment references: green walls, pale floor, chunky props, soft daylight and a fixed three-quarter camera.
2. **The raccoon.** The three demo raccoons (see Demo cast) as rigged GLBs with idle, walk and run. Each device picks one before joining.
3. **Two devices.** A room code and a link. Two phones on different networks join the same room and see each other walk in real time, with nameplates.
4. **One interaction.** The fridge door opens, its light spills on the floor, and the raccoon reaches in.

**Not in the demo.** Meters, events, rent, shop, saves, accounts, Supabase, computer roommates, and sound beyond one footstep and one fridge sound.

| Check | Pass when |
| --- | --- |
| Looks right | A screenshot beside references 03 to 06 shows the same palette, camera angle and prop style |
| Character | The GLB is 12,000 triangles or fewer and plays idle, walk and run. Without a GLB, the capsule raccoon appears |
| Two devices | Two phones on different networks see each other move within a quarter of a second. Closing and reopening the tab rejoins the room |
| Phone | Loads in under 5 seconds on 4G, under 8 MB, at 30 frames per second or better on the test phone |
| Shareable | One link works in Chrome on Android and Safari on iPhone |

**Path through the milestones.** The demo is a cut-down pass through M0, M2, M3, M4 and M6: the scaffold, one styled room in place of the greybox, the controller, the GLB rig, and a Colyseus room that syncs position and animation only. Keep the code in its final folders so nothing is thrown away.

**The raccoon model.** The developer makes it by hand in the AI 3D tool: one clean full-body image of the hero raccoon, image to 3D, reduce to 12,000 triangles or fewer, auto-rig, then export idle, walk and run in one GLB. It goes in `apps/client/public/assets/raccoon/boss.glb, billpayer.glb, freeloader.glb`. Claude Code writes the loader, maps the clip names and compresses the file.

**Demo cast.** Three approved characters, each with a T-pose image in `docs/refs/characters/`. Together they show range: the brand face and the classic roommate pair from the fridge raid.

| Character | Image | Model file | Role in the demo |
| --- | --- | --- | --- |
| The Boss | `boss.png` | `boss.glb` | Brand face and default pick: dark brown fur, double gold chain, sunglasses |
| The Bill-Payer | `billpayer.png` | `billpayer.glb` | Tired office worker: white shirt, loose tie, lanyard, grey trousers |
| The Freeloader | `freeloader.png` | `freeloader.glb` | Scruffy roommate: yellow T-shirt, plaid shorts, slides |

The Landlord follows straight after the demo, for the rent-day knock.

**Global game.** ROOMATE launches worldwide. Keep the setting, prices, signs and lines neutral and international. Regional flavour belongs in optional packs later.

## Visual references

The founder's images in `docs/refs/` are the art direction. Open them before any scene, character or interface work.

| File | What it is | Take from it |
| --- | --- | --- |
| `01-concept-board-final.jpg` | ROOMATE final concept board | Screens and wording: main menu, HUD with Health, Hunger and Sanity, choice panel, Create Your Raccoon, Your Journey. The raccoon cast |
| `02-concept-board-original.jpg` | ROOMATE original visual concept | The cast again, the landlord, the three choice buttons, the tone |
| `03-apartment-A-green-kitchen.jpg` | Green tiled kitchen | Wall tile colour, pale checked floor, top-down readability, white units |
| `04-apartment-B-green-open-plan.jpg` | Green open-plan flat | The main target: green panelled walls, plants, chunky low-poly furniture, soft daylight, the size of the character against the room |
| `05-apartment-C-green-tiled-room.jpg` | Green tiled room | Cut-away walls, floor tiles, camera height, two raccoons in one room |
| `06-apartment-D-purple-gym.jpg` | Purple room in the same style as B | How the style carries to another palette, for later rooms |
| `07-raccoon-character-mood.jpg` | Raccoon mood images | Attitude: cosy, tired, shameless, lovable |

- **Apartment.** Follow 03 to 06: greens first, pale floors, simple shapes, few textures, soft even light. Where the concept board's warm night-time flat and the green references differ, the green references win.
- **Characters and interface.** Follow 01 and 02 for the interface and the tone. For the characters themselves, the approved T-pose images in `docs/refs/characters/` win: each demo raccoon is built exactly as its image. The Boss is bare brown fur, sunglasses and a double gold chain, with no hoodie. The red-hoodie raccoon on the concept boards is a separate character, The Hero, who comes after the demo.
- **Other people's games.** Images 03 to 06 are screenshots of other games. Match palette, camera, scale and prop style. Do not copy their characters, logos, interface or exact room layouts.
- **Check.** After visual work, save a screenshot in `docs/screens/` and compare it with its reference.

**01. ROOMATE final concept board**

![ROOMATE final concept board: main menu, in-flat view, choice panels, Create Your Raccoon, Your Journey](refs/01-concept-board-final.jpg)

**02. ROOMATE original visual concept**

![ROOMATE original visual concept: the raccoon cast, the fridge raid choices and the landlord](refs/02-concept-board-original.jpg)

**03. Apartment A: green tiled kitchen**

![Green tiled kitchen seen from above, with a pale checked floor and white units](refs/03-apartment-A-green-kitchen.jpg)

**04. Apartment B: green open-plan flat (main target)**

![Green panelled open-plan flat with plants, a loft and low-poly furniture](refs/04-apartment-B-green-open-plan.jpg)

**05. Apartment C: green tiled room**

![Green tiled room with cut-away walls and two raccoon characters](refs/05-apartment-C-green-tiled-room.jpg)

**06. Apartment D: purple room in the same style**

![Purple and blue gym room in the same low-poly style as apartment B](refs/06-apartment-D-purple-gym.jpg)

**07. Raccoon character mood**

![Collage of raccoon mood images: cosy, tired, shameless and lovable](refs/07-raccoon-character-mood.jpg)

## Computer roommates

Computer roommates fill empty beds so a player is never alone, and they move out when a real player takes the bed.

- **Filling.** When a house is created, every empty bed gets a computer roommate. The leaseholder can turn this off in house settings.
- **Stepping out.** When a real player picks a bed held by a computer roommate, that roommate moves out at the next phase change. Its food goes to the shared shelf and its IOUs are cancelled.
- **Same rules.** A computer roommate is a `Raccoon` with `kind: 'computer'`. A `RoommateBrain` in `packages/sim` picks its next intent, and the intent passes the same validation as a player's. It can do nothing a player cannot.
- **Behaviour.** Each phase the brain scores a short list of actions from needs, personality and the state of the house: sleep, eat, work, pay rent, do a chore, perform a move. It is deterministic from the house seed.
- **Fairness.** Each computer roommate makes at most two moves against real players per house-day, and the existing fairness limits apply. They also do chores and pay rent, at a rate set by personality.
- **Arguments.** In a confrontation the brain picks a stance from personality and evidence strength within two seconds. In a house meeting it votes on evidence strength.
- **Labelled.** The house panel marks them as "House roommate". They are never presented as real players, and they never count toward player numbers or leaderboards.
- **Authored, not generated.** Their lines come from `packages/content/lines`. No AI model runs while the game is live.
- **Cast.** Three authored roommates based on the concept board: one sneaky, one chill, one night owl. Their names come from the founder.
- **Rent.** Computer roommates count as roommates for the rent split.
- **Away players.** An away player's bed is never given to a computer roommate.

## Master prompt

Two pieces drive Claude Code: `CLAUDE.md` at the repo root, which it reads at the start of every session, and one kickoff prompt per stage.

**CLAUDE.md**

```text
# ROOMATE: Life in the Trenches

3D multiplayer browser life sim. Raccoon roommates share one flat.
Built by EBEN STUDIO for ROOMATE.

## Read first
- docs/BUILD_SPEC.md is the source of truth for scope, data models and build order. Do not invent scope.
- docs/refs/ holds the founder's visual references. docs/refs/README.md says what to take from each.
- docs/DECISIONS.md: add one dated line for every decision the spec does not cover.

## Rule one: match the founder's visuals
- Before any scene, material, interface or character work, open the images in docs/refs/ and say in two lines what you are matching.
- Apartment: the green references (03 to 06). Green walls, pale floors, chunky low-poly props, soft even daylight, fixed three-quarter camera.
- Characters and interface: the approved character sheets in docs/refs/characters/ for the raccoons, and the ROOMATE concept boards (01, 02) for interface and tone. ROOMATE launches globally: no country-specific setting, currency, slang or landmarks unless a regional pack asks for it.
- Images 03 to 06 are screenshots of other games. Match palette, camera, scale and prop style. Never copy their characters, logos, interface or exact layouts.
- After visual work, save screenshots to docs/screens/ at 390x844 and 1440x900 and compare them with the reference.

## Stack (fixed)
- pnpm workspaces monorepo, strict TypeScript everywhere.
- Client: Vite, React, three.js, @react-three/fiber v9, drei, WebGL 2 only. zustand for view state. howler for audio.
- Server: Colyseus 0.18 on Node. Client SDK: @colyseus/sdk.
- Shared: packages/sim (pure deterministic rules), packages/content (data), packages/shared (types, zod schemas, protocol).
- Later stages only: Supabase (Postgres, anonymous auth), Sentry, PostHog.
- Tests: vitest, Playwright. Assets: glTF-Transform.
- Deploy: Vercel for the client, Colyseus Cloud or a container host for the server.

## Working rules
- One milestone per session. Stop when its acceptance checks pass, report, and wait.
- The server decides everything except the local player's predicted movement.
- Game rules live in packages/sim and never import from apps/. No Math.random or Date.now in the sim.
- Tuning numbers live in packages/content, never inside system code.
- Phone first: portrait, touch targets 44 px or larger, text 14 px or larger.
- Budgets: first load under 8 MB, 30 frames per second on a mid-range 2021 Android phone, raccoon model at 12,000 triangles or fewer.
- Read a library's current docs before using its API. Pin versions.
- No secrets in the repo. Keep .env.example current.
- No WebGPU, no physics engine, no new dependency without a line in docs/DECISIONS.md.
- Computer roommates fill empty beds only, as BUILD_SPEC says. No AI model calls while the game runs.
- If an asset is missing, use the fallback (capsule raccoon, grey box) and keep going. Never block on art.

## Commands
- pnpm install
- pnpm dev      (client and server together)
- pnpm test
- pnpm build
```

**Kickoff prompt for the Stage 0 demo**

```text
You are the lead engineer on ROOMATE: Life in the Trenches, a 3D multiplayer browser game where raccoon roommates share one flat. I am the technical lead at EBEN STUDIO and I will check your work at every step.

Read these before you write anything:
1. CLAUDE.md
2. docs/BUILD_SPEC.md, these sections: Start here: the Stage 0 demo; Visual references; Stack and project setup; Repo structure; Architecture; Character system; Player controller, camera and input; Performance budgets
3. Every image in docs/refs/ (I have also attached them to this chat)

THE JOB
Build the Stage 0 demo: one public link that shows the founder (a) his raccoon walking around a room that looks like his green apartment references and (b) two phones in that same room at the same time. He decides whether to fund the full game from this demo, so how it looks matters as much as whether it works.

RULE ONE: THE VISUALS COME FIRST
- The apartment must read as the green references (03 to 06): green walls, pale floor, chunky low-poly props, soft daylight, and a fixed three-quarter camera with the near walls cut low.
- The raccoons are the three approved characters in docs/refs/characters/: boss, billpayer and freeloader. Match each one's colours, outfit and proportions. The interface follows the ROOMATE concept boards (01, 02). ROOMATE is a global game: no country-specific setting, currency, slang or landmarks.
- Images 03 to 06 are screenshots of other games. Match palette, camera, scale and prop style only. Copy nothing from them.
- Before you build the room, write a short visual target: 6 to 8 colours as hex values taken from the references, the camera angle and height, the wall and floor treatment, and a prop list. Show it to me and wait.

STEPS (stop after each one, report, and wait for my go)
1. Visual target, as above. No code.
2. Scaffold. A pnpm monorepo with apps/client, apps/server, packages/sim, packages/content and packages/shared, exactly as in Repo structure. Strict TypeScript, lint, vitest, .env.example. `pnpm dev` runs client and server together.
3. The room. The kitchen and living area of Flat 3B from a data file in packages/content, built from simple meshes in the colours of the visual target. Fridge, cooker, sink, table, sofa, TV, plants, a window and a rug. Camera and lighting as the spec says. Save screenshots at 390x844 and 1440x900 in docs/screens/, each beside the reference it matches.
4. The raccoon. CharacterRig with CapsuleRig first, then GlbRig, which loads boss.glb, billpayer.glb and freeloader.glb from apps/client/public/assets/raccoon/ when they exist. Add a character picker before joining, so each device chooses one of the three. Map its clips to idle, walk and run. Joystick on touch, WASD on desktop, tap or click to walk. Collision with walls and furniture. One reaction clip and one emotion mark on a button.
5. Two devices. A Colyseus room in apps/server. Create a room, get a 4-letter code and a link, join from a second device. The server owns positions; the client predicts its own movement and interpolates the others. Sync position, facing and animation state 10 times a second. Nameplates. Rejoin after a dropped connection.
6. The fridge. Tap it: the door opens, light spills on the floor, the raccoon reaches in. One footstep sound and one fridge sound.
7. Ship it. Client on Vercel, server on the host I name. One environment variable, VITE_SERVER_URL. A debug overlay behind ?debug=1 with frames per second, ping and players in the room.
8. Proof pack. docs/PROOF.md with the link, how to join from two phones, the screenshots beside their references, the measured load size and frame rate, and a plain list of what is real and what is a placeholder.

LEAVE OUT
Meters, events, rent, shop, saves, accounts, Supabase, Sentry, PostHog and computer roommates. They come after the founder approves the demo. Keep every file in its final folder so nothing here is thrown away.

HOW TO WORK
- Before each step, list the files you will create or change.
- Read the current docs for a library before you use its API, and pin the version.
- If the GLB is missing or broken, the capsule raccoon must still work. Never block on art.
- After any visual change, run the client, take the screenshots, look at them yourself, and fix what does not match before you report.
- Hold the budgets: under 8 MB first load, 30 frames per second on a mid-range Android phone, model at 12,000 triangles or fewer.
- Write every decision the spec does not cover in docs/DECISIONS.md.
- Ask me instead of guessing when a reference image is unclear, when a library version conflicts with the spec, or when a step would need a paid service or an API key.

Start with step 1.
```

**Every later session.** Use the session prompt template under Build order, with the milestone number.

## The product in one page

ROOMATE: Life in the Trenches is a free 3D browser game where up to four raccoons share a flat for a 30-day lease. Roommates are real players who join by invite link, code or the Room Board, and computer roommates fill any empty bed until a real player takes it.

- **Core loop.** Walk around the flat, keep Health, Hunger and Sanity up, earn cash, avoid eviction, do or dodge chores, eat or guard food, prank, split rent, send money, shop, furnish, argue and settle.
- **Roommates.** Real players first. Computer roommates fill empty beds and move out when a real player takes the bed. See Computer roommates.
- **Platform.** Mobile browser first, in portrait. Desktop second. No install, no required account, no wallet.
- **House.** One server room per house. Flat 3B has four beds: two bedrooms with two beds each. A six-bed flat arrives in Stage 3.
- **Roles.** Leaseholder (creates the house), roommates (join by link, code or Room Board), the landlord, and the computer roommates that fill empty beds.
- **Time.** Four phases per house-day, 300 seconds per day. Leases of 3, 7 or 30 days. The clock runs only while a real player is connected.
- **Chaos.** Roommate moves leave traces, victims discover them and pick a comeback. Pranks arm objects. House incidents come from the landlord and the flat.
- **Tone.** Funny, warm, family-safe. No violence and no real-money mechanics.

**Slice success test.** A new player on a phone joins from a link, sees a roommate raid the fridge, walks over, chooses, sees a reaction and a consequence, and wants to replay.

**Stage map.** Stage 1, the vertical slice, is milestones M0 to M12. Stage 2, the MVP, is M13 to M22. Stage 3, the full first game, is M23 to M29.

**Schedule.** The product is ready and live within 30 to 40 days: day 30 is the target and day 40 is the latest date. Stage 0 is days 1 to 3, Stage 1 is days 4 to 12, Stage 2 is days 13 to 24, and launch work is days 25 to 30, with days 31 to 40 held as a buffer for fixes. For launch, build M23, M24, M28 and M29. M25, M26 and M27, with the daily challenge, weekly house rule, weekly poll and raccoon cards, ship in four weekly updates in the four weeks after launch.

**Phases.** ROOMATE ships in three phases: Life in the Trenches, ROOMATE Arcade and ROOMATE Universe. This spec covers Phase 1 only. Leave two hooks for later phases. First, the `Play` verb on `console` and `table` goes through an `ArcadeSlot` interface that returns plain fun in Phase 1. Second, players, belongings and leaderboards live at account level and never depend on one house.

**Art reference.** The founder's final concept board fixes the screens: main menu, in-flat view with Health, Hunger and Sanity bars, the choice panel, Create Your Raccoon and Your Journey. Follow its layout and wording unless this spec says otherwise. The apartment itself follows the green apartment references, and the characters follow the concept boards. See Visual references.

## Stack and project setup

Use TypeScript everywhere in a pnpm monorepo. Check each version against current documentation when scaffolding, then pin it.

| Concern | Choice | Notes |
| --- | --- | --- |
| Package manager | pnpm workspaces | One lockfile |
| Language | TypeScript, strict mode | Types shared between client, server and sim |
| Client build | Vite and React | Single-page app with a PWA manifest |
| 3D | three.js, `@react-three/fiber` (stable v9 line), `@react-three/drei` | WebGL 2 renderer. Do not use the WebGPU renderer or the R3F v10 alpha |
| Client state | zustand | UI and view state only; game state comes from the connection |
| Styling | CSS modules or Tailwind | The HUD is DOM over the canvas |
| Audio | howler | Unlock audio on first tap |
| Multiplayer server | Colyseus 0.18 on Node.js LTS | Scaffold with `npm create colyseus-app@latest`; the web client SDK is `@colyseus/sdk` |
| Persistence and auth | Supabase Postgres and Supabase Auth with anonymous sign-in | The server uses the service role; clients never write game tables |
| Validation | zod | All content files and all network messages |
| Tests | vitest and Playwright | Sim unit tests and client smoke tests |
| Asset pipeline | glTF-Transform CLI | Mesh compression, KTX2 textures, resize to 1024 px |
| Hosting | Vercel for the client; Colyseus Cloud or a container host for the server | Preview deploy per pull request |
| Monitoring | Sentry and PostHog | Wrapped behind `packages/shared/telemetry` |
| CI | GitHub Actions | Typecheck, lint, test and build on every pull request |

Environment variables: `VITE_SERVER_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only), `SENTRY_DSN`, `POSTHOG_KEY`.

Sources checked on 5 December 2026: [Colyseus documentation](https://docs.colyseus.io/) for version 0.18, the scaffold command and the SDK package name.

## Repo structure

The monorepo separates the pure simulation, the content data, the client and the server.

```text
roomate/
  CLAUDE.md
  ASSETS.csv
  docs/
    BUILD_SPEC.md
    DECISIONS.md
    BACKLOG.md
    screens/             # milestone screenshots
  apps/
    client/              # Vite + React + React Three Fiber
      src/
        app/             # routes: landing, lobby, house, ending
        net/             # HouseConnection: ColyseusConnection, LocalConnection
        scene/           # Apartment, Raccoon, CameraRig, Lighting, Marks
        hud/             # Meters, Clock, Joystick, ActionButton, EventSheet, HousePanel, PhoneMenu
        audio/
        input/
        state/           # zustand stores, view state only
      public/assets/     # glb, ktx2, audio
    server/              # Colyseus
      src/
        rooms/HouseRoom.ts
        persistence/     # snapshot load and save
        matchmaking/     # invite codes, Room Board, Quick Match
  packages/
    sim/                 # pure deterministic simulation
      src/
        core/            # clock, rng, ids, state, intents
        world/           # layout, grid, pathfinding, noise, light
        systems/         # meters, needs, mood, food, chores, rent, bank, electricity, jobs, reputation, evidence, shop, furnish
        moves/           # moves, traces, discovery, comebacks, pranks, away mode, landlord
        events/          # incident director, resolver, confrontation, meeting
    content/             # apartment, objects, profiles, personalities, items, moves, pranks, incidents, events, tuning, lines
    shared/              # types, zod schemas, message protocol, telemetry
  tools/
    balance/             # headless bot leases, CSV output; bots/ and writers/ sit beside it
    assets/              # glTF-Transform scripts and pipeline README
  tests/
    e2e/                 # Playwright
```

Import rules: `sim` imports only `content` and `shared`. `client` and `server` import `sim`, `content` and `shared`. Nothing imports from `apps`.

## Architecture

One deterministic simulation owns all game rules. The server runs it, and the client only sends intents and draws state.

*(Diagram: architecture · client, server, shared sim, hosting. See the PDF copy of this spec.)*

Intents flow to the server, state flows back, and both sides run the same simulation package.

- **Simulation.** `packages/sim` exposes `createHouse(config, seed)`, `applyIntent(state, raccoonId, intent)` and `tick(state, dtMs)`. Each tick returns a list of `SimEvent` records for sound, toasts and analytics.
- **Server.** `HouseRoom` holds one `HouseState`, calls `tick` at 10 Hz, validates and applies intents, mirrors state into the Colyseus schema, and sends targeted messages such as choice prompts. It saves a snapshot at each day end, every 60 seconds, and when the last human leaves.
- **Client.** `HouseConnection` is an interface with two implementations. `ColyseusConnection` talks to the server. `LocalConnection` runs the sim in the browser for practice mode, tests and development without a server. The scene and HUD never know which one is in use.
- **Rendering.** The client interpolates remote raccoons between state updates and renders at display rate. The local player's movement is predicted and reconciled against the server.
- **Authority.** Movement is client-predicted and server-validated for speed and walls. Everything else is decided by the server.

**Intents, client to server.**

| Intent | Payload | Server checks |
| --- | --- | --- |
| `move` | Direction or target cell, sequence number | Speed, walkable cell |
| `interact` | Object id, verb, arguments | Range, verb allowed in the current state |
| `choose` | Event instance id, choice id | Sender is in the cast and the prompt is open |
| `stance` | Confrontation id, stance | Sender is a party and the window is open |
| `vote` | Motion id, value | Sender is a member and has not voted |
| `payRent` | Amount | Cash available |
| `shop` | Item id, quantity | Cash available, item exists |
| `furnish` | Spot id, item instance id or empty | Ownership and spot rights |
| `emote`, `phrase` | Id | Rate limit |
| `sleep`, `wake` | None | In bed, or asleep |
| `callMeeting` | Agenda | Cooldown |
| `moveOut` | None | Member of the house |

**More intents.** `doMove` (move id, target), `setPrank` (object id, prank id), `inspect` (object id), `comeback` (deed id, kind, suspect), `sendMoney` and `requestMoney` (recipient, amount, note), `feedMeter` (units), `work` (job id) and `practise` (object id). The server checks ownership, range, limits and cooldowns on each.

**Room lifecycle.** Create (new house, or load a snapshot by code), join (assign bed), tick, leave (mark the raccoon as away after a 60-second reconnection window), dispose when no human remains (save snapshot).

**Messages, server to client.** State patches to everyone. `prompt`, `recap` and `toast` to specific players. `simEvents` to everyone for sound and marks.

## Data models

These types live in `packages/shared` with matching zod schemas. Treat them as the starting contract and record any change in `docs/DECISIONS.md`.

**House state.**

```ts
type Id = string;
type Phase = 'morning' | 'day' | 'evening' | 'night';
type MeterKey = 'cash' | 'hunger' | 'sanity' | 'eviction';
type NeedKey = 'energy' | 'hygiene' | 'toilet';        // Health is the average of the three
type SkillKey = 'cooking' | 'cleaning' | 'charm' | 'hustle';

interface HouseState {
  stateVersion: number;
  id: Id; code: string; name: string;
  apartmentId: 'flat-3b' | 'duplex-6';
  privacy: 'invite' | 'listed';
  leaseDays: 3 | 7 | 30;
  day: number; phase: Phase; phaseMs: number;
  seed: number; rngState: number;
  leaseholderId: Id;
  beds: Record<Id, Id | null>;              // bedId -> raccoonId, null = empty
  raccoons: Record<Id, Raccoon>;            // real players and computer roommates
  landlord: { state: 'absent' | 'approaching' | 'knocking' | 'talking' | 'inspecting' | 'leaving'; returnsDay?: number };
  objects: Record<Id, ObjectState>;         // fridge, sink, bin, doors, lights, armed pranks
  food: Record<Id, FoodItem>;
  rota: RotaEntry[];
  mess: { dishes: number; bins: number; floors: number; bathroom: number }; // 0..3 each
  rentPot: { weeklyRent: number; dueDay: number; paid: Record<Id, number>; lateFee: number; log: PotEntry[] };
  meter: { units: number; feeds: { by: Id; units: number; day: number }[]; usage: Record<Id, number> };
  ledger: LedgerEntry[];
  transfers: Transfer[];
  rules: Id[];                              // active house rules, max 3
  deeds: Deed[];
  traces: Trace[];
  evidence: Evidence[];
  flags: Record<string, number | boolean>;
  activeEvents: EventInstance[];
  motion: Motion | null;                    // current house vote
  furniture: Record<Id, Id | null>;         // spotId -> item instance id
  log: HouseLogEntry[];                     // what changed, never who; feeds the recap
}

interface Raccoon {
  id: Id; playerId: Id;
  name: string; look: Look; profileId: Id; personalityId: Id; bed: Id;
  pos: { x: number; z: number }; facing: number;
  action: ActionState;                      // current atomic action and progress
  meters: Record<MeterKey, number>;
  needs: Record<NeedKey, number>;           // 0..100, higher is better
  skills: Record<SkillKey, number>;         // 0..5
  job: { id: Id; level: number } | null;
  rep: number;                              // 0..100 house reputation
  presence: 'home' | 'out' | 'away';        // out = on a shift, away = disconnected
  asleep: boolean;
  inventory: Id[];                          // item instances held in this house
  aspiration: { id: Id; progress: number; done: boolean };
  highGround: number;                       // tokens from letting things slide
  sentToday: number;                        // cash sent this house-day, for the limit
}

interface FoodItem { id: Id; defId: Id; ownerId: Id | 'shared'; shelf: Id; portions: number; freshness: number; labelled: boolean; decoy?: boolean }
interface RotaEntry { day: number; chore: 'dishes' | 'bins' | 'floors' | 'bathroom'; assignee: Id; done: boolean; tamperedBy?: Id; tamperedOnDay?: number }
interface LedgerEntry { id: Id; kind: 'iou-cash' | 'iou-meal' | 'favour' | 'chore-swap' | 'share' | 'request'; from: Id; to: Id; amount: number; reason: string; day: number; settled: boolean }
interface Transfer { id: Id; from: Id; to: Id; amount: number; note: string; day: number }
interface Deed { id: Id; moveId?: Id; prankId?: Id; actor: Id; victim?: Id; value: number; day: number; phase: Phase }
interface Trace { id: Id; kind: string; at: Id; deedId: Id; strength: 1 | 2 | 3; revealsActor: boolean; day: number; expiresDay: number; foundBy: Id[] }
interface Evidence { id: Id; kind: 'caught' | 'witness' | 'trace' | 'camera' | 'calendar-photo' | 'confession'; strength: 1 | 2 | 3; deedId: Id; heldBy: Id[]; day: number; expiresDay: number }
interface Motion { id: Id; kind: 'accuse' | 'rule' | 'kick' | 'purchase' | 'furnish' | 'renew' | 'house-head'; raisedBy: Id; target?: Id; evidence: Id[]; votes: Record<Id, 'yes' | 'no' | 'abstain'>; closesAtMs: number }
```

**Event content.**

```ts
type Predicate =
  | { fact: string; who?: string; op: '==' | '!=' | '>=' | '<=' | '>' | '<'; value: number | boolean | string }
  | { choice: Id; is: Id }
  | { flag: string; is: number | boolean }
  | { near: [string, string]; within: number }
  | { sees: [string, string] };

interface EventDef {
  id: Id; title: string; kind: 'move' | 'prank' | 'incident'; tags: string[];
  trigger: {
    on?: { move?: Id[]; prank?: Id[]; discovery?: string[] };   // move and prank events
    phases?: Phase[]; rooms?: Id[];                              // incidents
    when: Predicate[]; cooldownDays: number; weight: number;
  };
  cast: { role: string; pick: CastRule }[];                     // roles: actor, victim, answerer, everyoneHome, landlord
  beats: Beat[];                                                 // drive the landlord, visitors, objects, sound and camera only
  prompts: { role: string; atBeat: Id; timeoutMs: number; default: Id; requires?: Predicate[]; choices: ChoiceDef[] }[];
  resolve: Rule[];                                               // ordered; the first matching rule wins
  followUps?: { setFlag: string; value: number | boolean }[];
}

interface ChoiceDef {
  id: Id; label: string;
  stakes: { meter?: MeterKey; need?: NeedKey; delta?: number; text?: string }[];
  odds?: { label: 'safe' | 'risky' | 'long-shot'; factors: string[] };
  requires?: Predicate[];
}

interface Rule { when: Predicate[]; chance?: number; effects: Effect[]; next?: 'confrontation' | 'meeting' | Id; outcomeLine: Id }

type Effect =
  | { meter: MeterKey; who: string; delta: number }
  | { need: NeedKey; who: string; delta: number }
  | { rep: { who: string; delta: number } }
  | { ledger: { kind: LedgerEntry['kind']; from: string; to: string; amount: number; reason: string } }
  | { evidence: { kind: Evidence['kind']; strength: 1 | 2 | 3; giveTo: string } }
  | { removeFood: string; portions?: number }
  | { cancelMove: true }
  | { flag: string; value: number | boolean }
  | { noise: 1 | 2 | 3; at: string };

type Beat =
  | { id: Id; do: 'walk'; who: 'landlord' | 'visitor'; to: string; gait: 'walk' | 'run' }
  | { id: Id; do: 'anim'; who: 'landlord' | 'visitor'; clip: string; ms?: number }
  | { id: Id; do: 'say'; who: 'landlord' | 'visitor'; line: Id }
  | { id: Id; do: 'react'; role: string; clip: string; mark: string }   // plays on a player raccoon, never moves it
  | { id: Id; do: 'sfx'; sound: Id; at?: string }
  | { id: Id; do: 'camera'; focus: string[]; zoom: 'near' | 'mid' }
  | { id: Id; do: 'wait'; ms: number }
  | { id: Id; do: 'prompt'; role: string };
```

**Content definitions.** `ProfileDef`, `PersonalityDef`, `ItemDef`, `ObjectDef`, `FurnitureSpot`, `RuleDef` and `Tuning` follow the tables in the sections below. Every content file is validated at build time and again when the server starts.

## Apartment world spec

Flat 3B is defined as data in `packages/content/apartment/flat-3b.ts`. The client builds meshes from it and the sim builds its grid from it.

**Units.** Metres, Y up. The floor plan is 12 wide (x) by 9 deep (z). The grid cell is 0.25 m, giving 48 by 36 cells.

| Room | x range | z range | Notes |
| --- | --- | --- | --- |
| Entrance hall | 0 to 2.5 | 0 to 5 | Front door on the west wall |
| Living room | 2.5 to 8 | 0 to 5 | Open to the hall and the kitchen |
| Kitchen | 8 to 12 | 0 to 5 | Fridge on the north wall, counter along the east wall |
| Corridor | 0 to 12 | 5 to 6 | Connects the bedrooms and bathroom |
| Bedroom A | 0 to 4.5 | 6 to 9 | Beds `bed-a1`, `bed-a2` |
| Bedroom B | 4.5 to 9 | 6 to 9 | Beds `bed-b1`, `bed-b2` |
| Bathroom (Stage 2) | 9 to 12 | 6 to 9 | Door to the corridor |

**Walls.** North and west exterior walls are full height, 2.6 m. Every other wall is drawn 1.1 m high so nothing hides the characters. Collision uses the full wall footprint.

**Camera default.** Perspective, 35 degree field of view, looking north-west and 50 degrees down, 14 m from the target at mid zoom and 9 m at near zoom. Clamp the target to the flat's bounds.

**Object ids.** `door-front`, `notice-board`, `fridge`, `fridge-board`, `cooker`, `sink`, `bin`, `cupboard`, `table`, `sofa`, `tv`, `console`, `router`, `thermostat`, `meeting-bell`, `bed-a1`, `bed-a2`, `bed-b1`, `bed-b2`, `stash-a1` to `stash-b2`, `wardrobe-a`, `wardrobe-b`, `switch-hall`, `switch-living`, `switch-kitchen`, `switch-bed-a`, `switch-bed-b`, `alarm-a`, `alarm-b`, `door-bed-a`, `door-bed-b`. Each object has a type, room, cell footprint, one or more interaction points and a verb list.

**Added objects.** `meter-electric` in the hall, `mirror` in the hall until the bathroom ships, `laptop` on the table, `gas-bottle` beside the cooker and `water-heater-switch` in the corridor.

**Navigation.** A\* on the grid with 8-way movement and no corner cutting. Doors are passable cells with an open or closed state. A closed door opens for a walker and makes noise level 1.

**Noise.** `emitNoise(pos, level)`. Radius by level: 1 is 2 m, 2 is 5 m, 3 is the whole flat. Distance is path distance on the grid. Each closed door on the path halves the remaining radius.

**Light.** Each room light is on or off. An open fridge lights the kitchen. At night, a raccoon in a lit cell is visible from any cell with line of sight; in the dark, only within 3 m.

**Furniture spots.** Each room lists spots with id, position, rotation, allowed item categories and scope. Scope is `personal` (tied to a bed) or `shared`. Flat 3B has three personal spots per bed and eight shared spots.

**Greybox first.** Milestone M2 builds every room and object from boxes with flat colours. Props are swapped for GLB models later. Object ids, footprints and interaction points must not change when art is swapped.

## Character system

All raccoons implement one `CharacterRig` interface, so gameplay code never touches a model file.

```ts
interface CharacterRig {
  setLook(look: Look): void;
  setGait(gait: 'idle' | 'walk' | 'sneak' | 'run'): void;
  play(clip: ClipName, opts?: { loop?: boolean; fadeMs?: number; onDone?: () => void }): void;
  showMark(mark: MarkName, ms: number): void;          // emotion mark above the head
  say(text: string, voice: VoiceId, ms: number): void;  // speech bubble plus chitter
  setEyes(state: 'open' | 'wide' | 'squint' | 'angry' | 'closed'): void; // no-op if unsupported
  attach(slot: 'head' | 'face' | 'neck' | 'hand', itemId: string | null): void;
}
```

- **Two implementations.** `CapsuleRig` is the placeholder: capsule body, sphere head, ears, striped tail and a procedural bob. It ships in M4 and stays as the fallback and the low-quality mode. `GlbRig` loads a skinned GLB with named clips.
- **Model contract for `GlbRig`.** One GLB per body variant. At most 12,000 triangles, one material, one 1024 px texture, humanoid skeleton. Clips named exactly as in the clip list. One unit is one metre, height about 1.1 m, facing +Z, origin at the feet.
- **Asset pipeline.** This is a human step, documented in `tools/assets/README.md`. Generate the model from the approved concept art in the 3D tool. Remesh to the triangle budget. Auto-rig as a biped. Apply a motion preset for each clip name. Export GLB. Run `tools/assets/optimize`, which dedupes, prunes, resizes textures, converts to KTX2 and compresses meshes. Log the file in `ASSETS.csv`.
- **Tail.** Generated rigs will not animate a tail. Build the tail as a separate code-made striped chain attached to the hip bone with simple spring motion.
- **Eyes.** Plan A uses blend shapes if the exported model has usable ones. Plan B uses two eye quads parented to the head bone, drawn over the mask, swapping textures per state. Plan C leaves the eyes fixed and relies on marks. The Stage 0 character test decides.
- **Clip list, slice.** `idle`, `walk`, `run`, `sneak`, `sit`, `sleep`, `eat`, `reach`, `startled`, `angry`, `worried`, `happy`, `talk`, `knock`.
- **Clip list, MVP additions.** `clean`, `carry`, `wave`, `facepalm`, `laugh`, `sulk`, `write`, `hide`.
- **Animation state machine.** A locomotion layer picks idle, walk, sneak or run from speed and the sneak flag. An action layer plays a one-shot or looped clip from the sim's `ActionState`. Cross-fade is 150 ms. Remote raccoons derive locomotion from interpolated velocity.
- **Marks.** One sprite sheet: `alert`, `question`, `anger`, `sweat`, `stink`, `heart`, `zzz`, `music`, `coin`, `idea`. Marks are billboards above the head with a pop-in scale.
- **Voice.** Six to ten short chitter samples, pitch-shifted per `VoiceId`, one per word of the bubble text.
- **Looks.** `Look = { body, fur, outfit, accessories[] }`. Fur and outfit colours come from a palette-mask texture and a tint. Accessories are small meshes on bone slots.
- **Nameplates.** Name and one status icon (leaseholder, AI, away, asleep) above each raccoon, hidden during event close-ups.
- **Limit.** At most seven skinned characters on screen: six roommates and the landlord.

## Emotion system

Every raccoon has a mood and plays reactions. Both are computed in the sim and rendered through `CharacterRig`.

**Mood.** Recomputed every second. The first matching row wins.

| Priority | Condition | Mood | Lasts |
| --- | --- | --- | --- |
| 1 | Discovered a deed against them in the last 60 s | `angry` | 60 s |
| 2 | Hunger 80 or more | `hangry` | While true |
| 3 | Rent due within one day and cash below the share, or eviction 70 or more | `worried` | While true |
| 4 | Energy below 25 | `tired` | While true |
| 5 | Total mess 8 or more, or a smell cloud in the room | `disgusted` | While in the room |
| 6 | Lost a confrontation or a vote in the last 120 s | `sulking` | 120 s |
| 7 | Completed a move unseen in the last 60 s | `smug` | 60 s |
| 8 | Paid rent on time today, or won a confrontation in the last 120 s | `proud` | 120 s |
| 9 | Ate a cooked meal in the last 60 s, or sanity 80 or more | `happy` | While true |
| 10 | None of the above | `content` |  |

**How mood renders.** No new clips are needed. Mood changes posture, eyes, a looping mark, walk speed and voice pitch, and shows as a small icon on the nameplate.

| Mood | Posture | Eyes | Mark | Walk speed |
| --- | --- | --- | --- | --- |
| `content` | Neutral | open | None | x1 |
| `happy` | Bouncy | open | `sparkle` | x1.05 |
| `smug` | Chin up | squint | `music` | x1 |
| `proud` | Chest out | open | None | x1 |
| `worried` | Hunched, glancing | wide | `sweat` | x1.1 |
| `hangry` | Slouched | angry | `rumble` | x0.9 |
| `tired` | Drooping | squint | `zzz` | x0.8 |
| `angry` | Leaning forward | angry | `anger` | x1.15 |
| `disgusted` | Leaning back | squint | `stink` | x1 |
| `sulking` | Head down | closed | `raincloud` | x0.85 |

Add `sparkle`, `rumble` and `raincloud` to the mark sheet.

**Reactions.** One-shot bursts driven by `SimEvent` records: a clip, a mark and a voice sample.

| Event | Reaction |
| --- | --- |
| Found food gone | `startled`, then `angry`, mark `alert` |
| Caught in the act | `startled`, mark `sweat`, then `wave` |
| Triggered a prank | `startled`, then `laugh` for the Chill personality and `angry` for others |
| The landlord knocks | `worried`, mark `alert` |
| Ate a good meal | `happy`, mark `heart` |
| Rent paid in full | `happy`, mark `coin` |
| Cold shower | `startled` with a yelp |
| Won an argument | `happy` |
| Lost an argument | `sulk` |
| Evicted | `sulk`, then walks out carrying a box |

**Mood affects play.** `hangry` locks the calm stance. `tired` doubles the chance that a startle interrupts an action. Moods are visible to every roommate.

**Build order.** Reactions ship in M4, the mood layer in M10 and stance locks in M16.

## Player controller, camera and input

All input sources feed one `InputState`, and the controller turns it into predicted movement and `move` intents.

```ts
interface InputState {
  moveX: number; moveZ: number;      // -1..1, camera-relative
  sneak: boolean;
  actionPressed: boolean;
  pointerTarget?: { kind: 'floor'; x: number; z: number } | { kind: 'object'; id: string };
}
```

- **Sources.** Virtual joystick in the lower-left 40% of the screen. Keyboard: WASD or arrows, Shift to sneak, E to interact. Tap or click: a floor tap paths there with A\*; an object tap walks to its interaction point, then interacts.
- **Speeds.** Sneak 1.0 m/s, walk 2.2 m/s, run 3.6 m/s. Joystick tilt above 0.9 runs. The sneak button overrides.
- **Collision.** Circle of radius 0.3 m against grid cells, sliding along walls.
- **Prediction.** Apply input locally every frame. Send `move` at 10 Hz with a sequence number. Reconcile when the server position differs by more than 0.5 m, easing over 150 ms.
- **Camera rig.** Follow the local raccoon with 150 ms smoothing. Pinch or scroll toggles mid and near zoom. During an event, frame the cast at near zoom. While the event sheet is open, raise the target by 12% of the viewport height.
- **Interaction focus.** The nearest interactable within 1.2 m in a 120 degree front arc, or the tapped object. Show an outline and a label chip. The action button shows the primary verb.
- **Noise ring.** While sneaking or at night, draw a floor ring at the current noise radius: green for level 0, amber for 1, red for 2 and above.
- **Orientation.** Portrait is primary. Landscape and desktop re-flow the HUD.
- **Safe areas.** Respect `env(safe-area-inset-*)` on all HUD edges.

## Roommate moves, pranks and away mode

Chaos comes from moves that roommates make, real players first and computer roommates in empty beds, the traces those moves leave, and what the wronged player does about it.

**Moves.** A move is a verb with a deed attached, defined as data in `packages/content/moves/`.

```ts
interface MoveDef {
  id: Id; title: string;
  object: Id;                    // object type the verb appears on
  when: Predicate[];             // for example: food on another shelf, night, bathroom occupied
  durationMs: number; clip: ClipName; noise: 0 | 1 | 2 | 3;
  gain: Effect[];                // what the actor gets
  harm: Effect[];                // what the victim or the house loses, on the move or on discovery
  value: number;                 // cash value used for bills and settlements
  traces: TraceDef[];            // every move leaves at least one
  passive?: boolean;             // true for moves made by doing nothing: skipping a chore, not paying
}
interface TraceDef { kind: string; at: Id | 'actor' | 'victim-space'; strength: 1 | 2 | 3; lastsDays: number; revealsActor: boolean; cleanMs?: number }
```

**Flow of a move.**

1. The actor picks the verb. The server validates it, plays the action and applies `gain`.
2. The server writes a `Deed`, creates the traces and adds a line to the house log. The log line says what changed and never names the actor.
3. Awake roommates with line of sight get `witness` evidence at once.
4. The victim discovers a trace by using the object, inspecting it, or opening the recap. Discovery applies any delayed `harm`, plays a reaction clip and opens the comeback sheet.
5. The victim names a suspect and picks a comeback.

**Comebacks.**

| Comeback | Requires | Result |
| --- | --- | --- |
| Confront | A named suspect | Starts a confrontation. If the suspect is not home it queues until both are |
| Send a bill | A named suspect | A `request` ledger entry for the deed's value, visible to the house |
| Get even | A named suspect | For one house-day, pranks and moves against that suspect cost half the usual reputation |
| Leave a note | Nothing | A note on the fridge board, with or without a name |
| Call a house meeting | Meeting cooldown free | An `accuse` motion with the evidence held |
| Tell the landlord | Evidence strength 2 or more | Suspect eviction +10, teller reputation -10 |
| Let it slide | Nothing | Sanity +5 and one high-ground token |

A wrong suspect costs the accuser reputation 5 when the truth comes out. In a house of two the suspect is filled in.

**The first six moves, for the slice.**

| Move id | Object | Actor gains | Victim or house loses | Trace |
| --- | --- | --- | --- | --- |
| `finish-the-pot` | Fridge | Hunger -45 | Every portion of a cooked meal | Empty pot in the sink, strength 2; crumbs, strength 1 |
| `the-taster` | Fridge | Hunger -15 | One portion | Portion count, strength 1 |
| `dish-mountain` | Sink, passive | Skips 4 s of washing per meal | Dishes mess +1, sanity drain for all | Plates marked with the owner, strength 3, reveals the actor |
| `light-on` | Bedroom switch | Can read, play or practise | Room-mate's sleep gain halved | Seen directly |
| `loud-gamer` | Console at night | Fun as normal | Noise 2 and wake checks | Heard; the room is known |
| `rent-dodger` | Rent pot, passive | Keeps the cash | A short pot | Name on the pot, strength 3, reveals the actor |

**Pranks.** A prank arms an object. The next roommate other than the setter to use that object triggers it.

```ts
interface PrankDef {
  id: Id; title: string; object: Id; needsItem?: Id;
  setMs: number; noise: 0 | 1 | 2;
  onTrigger: { clip: ClipName; mark: MarkName; noise: 0 | 1 | 2 | 3; victim: Effect[]; setter: Effect[] };
  trace: TraceDef; expiresDays: number;
}
```

- One armed prank per object, and at most two armed pranks per setter.
- `Inspect` takes 2 seconds on any object. It spots and disarms a prank, and gives the inspector a trace.
- Prank effects are capped: at most sanity -8 for the victim and +5 for the setter. A prank never touches cash or eviction risk, and never takes a need below 20.

**Away mode.** A player who disconnects has 60 seconds to return. After that their raccoon walks out of the front door and is `away`.

- An away raccoon is not in the flat, takes no actions and cannot be confronted.
- Hunger, needs and sanity do not drift while away.
- Their food, bed-space, belongings and chore turns stay. Their rent share still falls due, and they can pre-pay.
- On return, the recap lists what changed to their things and to the house, without naming anyone.
- In a Listed house, a bed is released after 10 house-days away.

**Out at work.** A raccoon on a shift is `out`. The player stays connected and sees the shift screen. Hunger and needs drift at half speed.

**Fairness limits, enforced by the server.**

- A roommate's last food item cannot be taken.
- One actor can make at most three moves against the same victim per house-day.
- A new roommate's shelf is protected for one house-day.
- A trace made while the victim is away lasts until one day after they return.
- No single move or prank can cause starvation, zero cash or eviction.

**The landlord.** A scripted character: a small state machine with the states `absent`, `approaching`, `knocking`, `talking`, `inspecting` and `leaving`. It follows the rent and inspection calendar and the incident director. All its lines are authored in `packages/content/lines`, with at least three variants per key.

**Test bots.** `tools/bots` holds scripted players for tests, load tests and balance runs. They walk, eat, sleep, pay and perform listed moves. They never ship in a production build. Computer roommates are a separate, shipped feature that sends intents through the same interface. See Computer roommates.

## Interaction system

Every object type declares its verbs as data, and the server runs each verb as a timed action with a clip, a noise level and an effect.

```ts
interface VerbDef {
  id: string; label: string;
  when: Predicate[];            // phase, state, ownership, role
  durationMs: number; clip: ClipName; noise: 0 | 1 | 2 | 3;
  interruptible: boolean;
  effect: Effect[] | string;    // data effects, or the name of a sim handler
}
```

| Object | Verbs |
| --- | --- |
| Fridge | Open (shows the shelves sheet), Take own food, Take another's food, Label, Set decoy, Check camera |
| Fridge board | View calendar, Swap names (night only, 3 s, noise 1), Photograph, Pay into pot, View ledger, Leave note |
| Cooker | Cook: needs an ingredient, 8 s, makes a meal and one level of dishes |
| Sink | Wash up: 4 s per mess level |
| Bin | Take out: 5 s and a walk to the door. Balance one more |
| Bed | Sleep, Wake, Hide snack in stash |
| Front door | Go to work (day), Answer (when knocked), Collect delivery |
| Sofa, TV, console | Sit, Watch, Play (noise 2) |
| Router | Reset, Change password |
| Meeting bell | Call meeting |
| Light switch | Toggle |
| Wardrobe | Change outfit |

**Flow.** The client lists the verbs whose `when` passes. The player picks one and the client sends `interact`. The server checks range and predicates, sets the raccoon's `ActionState`, and applies the effect when the duration ends. Interruptible actions cancel on movement.

**Fridge sheet.** A bottom sheet lists every shelf. Other roommates' shelves show their items and owner names. Taking from another shelf previews the noise level and the evidence it will leave.

**Stealing food.**

| Rule | Value |
| --- | --- |
| Duration | 2 s to take a portion, then 6 s to eat it at the fridge or carry it away. The Freeloader takes in 1.5 s |
| Noise | Level 1; level 0 for the Freeloader |
| Evidence left | `crumbs`, strength 1, at the fridge for one day, unless the thief spends 2 s tidying up |
| Container foods | Also leave `container`, strength 1, in the bin |
| Seen by an awake raccoon | That raccoon gets `witness`, strength 2 |
| Interrupted in the act | The interrupter gets `caught`, strength 3 |
| Fridge camera installed | The camera owner gets `camera`, strength 3 |
| Padlocked shelf | Blocked. The Freeloader can pick it: 5 s, noise 2, 50% chance |

## Event system

Every event is one of three kinds, and all three end in the same resolver in `packages/sim/events`.

| Kind | Starts when | Who gets choices |
| --- | --- | --- |
| Move event | A victim discovers a trace, or catches the actor in the act | The victim, then the actor if confronted |
| Prank event | A victim triggers an armed prank | The victim, and the setter if identified |
| Incident | The incident director schedules it, or house state crosses a threshold | Everyone home, or whoever answers the door |

**Incident director.** At each phase start it lists the eligible incidents: trigger predicates true and cooldown passed. It picks by `weight * novelty * pacing`. Novelty is 2 for an incident this house has not seen. Pacing allows at most two incidents per day and never two high-intensity incidents in a row. Threshold incidents fire from state: bins at 3 for a full day bring pests, zero units bring a blackout, level 3 noise at night can bring a complaint.

**Instance lifecycle.** `open`, `awaiting`, `resolving`, `aftermath`, `done`. A prompt that is not answered resolves to its default choice.

**Staging.** The system never moves a player's raccoon. Beats drive only the landlord, visitors, objects, sound and camera, and can play a reaction clip on a player raccoon where it stands. A prompt with `requires` waits until its predicates hold or the window closes.

**Resolver.** It evaluates `resolve` rules in order and applies the first whose predicates match. A rule with `chance` rolls the seeded RNG, and the choice sheet shows that chance as an odds label with its factors. `next` hands over to a confrontation, a house meeting or another event.

**The live fridge raid as data.** This is the reference for a move event caught in the act.

```ts
export const fridgeRaid: EventDef = {
  id: 'fridge-raid-3am',
  title: 'The 3am Fridge Raid',
  kind: 'move',
  tags: ['night', 'food', 'stealth'],
  trigger: {
    on: { move: ['finish-the-pot', 'the-taster'] },          // a real player is raiding
    phases: ['night'],
    when: [{ fact: 'asleep', who: 'victim', op: '==', value: true }],
    cooldownDays: 0, weight: 1,
  },
  cast: [
    { role: 'actor', pick: { kind: 'mover' } },
    { role: 'victim', pick: { kind: 'ownerOfTarget' } },
  ],
  beats: [
    { id: 'b1', do: 'sfx', sound: 'floor-creak', at: 'actor' },
    { id: 'b2', do: 'prompt', role: 'victim' },              // wake prompt
    { id: 'b3', do: 'sfx', sound: 'fridge-open', at: 'fridge' },
    { id: 'b4', do: 'prompt', role: 'victim' },              // catch, ignore or join
    { id: 'b5', do: 'camera', focus: ['actor', 'victim'], zoom: 'near' },
  ],
  prompts: [
    { role: 'victim', atBeat: 'b2', timeoutMs: 10000, default: 'roll-over',
      requires: [{ fact: 'wokenByNoise', who: 'victim', op: '==', value: true }],
      choices: [
        { id: 'get-up', label: 'Get up', stakes: [{ need: 'energy', delta: -10 }] },
        { id: 'roll-over', label: 'Roll over', stakes: [{ text: 'Whatever it is can wait' }] },
      ] },
    { role: 'victim', atBeat: 'b4', timeoutMs: 15000, default: 'ignore',
      requires: [
        { near: ['victim', 'actor'], within: 2.5 }, { sees: ['victim', 'actor'] },
        { fact: 'moveInProgress', who: 'actor', op: '==', value: true },
      ],
      choices: [
        { id: 'catch', label: 'Catch them!',
          stakes: [{ text: 'Starts a confrontation' }, { text: 'Evidence: caught in the act (strong)' }],
          odds: { label: 'safe', factors: ['You saw it yourself'] } },
        { id: 'ignore', label: 'Ignore it',
          stakes: [{ meter: 'sanity', delta: -5 }, { text: 'Keep an evidence card for a house meeting' }] },
        { id: 'join', label: 'Join them',
          stakes: [{ meter: 'hunger', delta: -25 }, { text: 'The raider owes you one' }, { text: 'Tomorrow\'s meal is gone' }] },
      ] },
  ],
  resolve: [
    { when: [{ choice: 'b4', is: 'catch' }],
      effects: [
        { cancelMove: true },
        { evidence: { kind: 'caught', strength: 3, giveTo: 'victim' } },
        { noise: 2, at: 'fridge' },
      ],
      next: 'confrontation', outcomeLine: 'raid.caught' },
    { when: [{ choice: 'b4', is: 'ignore' }],
      effects: [
        { meter: 'sanity', who: 'victim', delta: -5 },
        { evidence: { kind: 'witness', strength: 2, giveTo: 'victim' } },
      ],
      outcomeLine: 'raid.ignored' },
    { when: [{ choice: 'b4', is: 'join' }],
      effects: [
        { meter: 'hunger', who: 'victim', delta: -25 },
        { meter: 'sanity', who: 'victim', delta: 5 },
        { ledger: { kind: 'favour', from: 'actor', to: 'victim', amount: 1, reason: 'Midnight feast' } },
      ],
      outcomeLine: 'raid.feast' },
    { when: [], effects: [], outcomeLine: 'raid.unseen' },   // the move completes and leaves its normal traces
  ],
  followUps: [{ setFlag: 'raid.seenOnce', value: true }],
};
```

**Authoring checklist for every event.**

- At least two choices with different trade-offs, and no choice that is always best.
- Stakes shown on every choice.
- Every move leaves at least one trace.
- Only clips from the shared clip list.
- At least three line variants per bark.
- At least one ledger, evidence, reputation or flag change that outlives the event.
- A test with two scripted players that runs every branch.

## Meters, time and economy tuning

All numbers below are starting values in `packages/content/tuning.ts`. They are balanced with the bot-lease tool, never changed inside system code.

**Time.**

| Key | Value |
| --- | --- |
| Sim tick | 100 ms |
| Phase lengths | Morning 60 s, day 75 s, evening 105 s, night 60 s |
| Night skip | When every online human is asleep, jump to morning |
| Rent days | 7, 14, 21, 28 |
| Inspection days | 15, 30 |
| Clock | Runs only while at least one human is connected |

**Starting meters.**

| Profile | Cash | Hunger | Sanity | Eviction | Wage per work day | Sanity cost of work |
| --- | --- | --- | --- | --- | --- | --- |
| Freeloader | 30 | 30 | 70 | 15 | 12 | 6 |
| Overworked Bill-Payer | 80 | 20 | 55 | 5 | 30 | 10 |
| Crypto Degenerate | Roll 10 to 120 | 25 | 60 | 10 | 18 | 6 |

**Drift and effects.**

| Key | Value |
| --- | --- |
| Hunger drift | +6 per phase |
| Hungry | At 80 or more: extra sanity -2 per phase, speed x0.8 |
| Starving | At 100 at phase end: sanity -10 |
| Sanity drift | -1 per phase, and a further -0.5 per point of total mess per phase |
| Sleep | A full night asleep: sanity +20, plus bed comfort bonus up to +10 |
| Woken at night | Sanity -8 |
| Fun | Sanity +6 per 20 s on sofa, TV or console, at most +12 per phase; x1.5 with a roommate |
| Work | Leave at day start, return at evening start |
| Chore done | Everyone sanity +3, doer reputation +4, that mess to 0 |
| Chore missed at day end | Assignee reputation -5, a `skip-chore` deed is recorded |
| Mess growth | Dishes +1 per cooked meal, bins +1 per day, floors +1 per two days; each caps at 3 |

**Food.**

| Item | Price | Hunger | Other |
| --- | --- | --- | --- |
| Snack | 2 | -10 |  |
| Noodles | 4 | -20 |  |
| Eggs | 6 | -25 | Cook for -35 |
| Meal kit | 12 | -45 cooked | Sanity +5; makes dishes |

**Rent and landlord.**

| Key | Value |
| --- | --- |
| Weekly rent, Flat 3B | 40 plus 15 per roommate, split evenly: 55, 70, 85 or 100 |
| Deposit | 10, refunded at lease end if eviction risk is below 50 |
| Paid on time | Eviction -5 |
| Unpaid share | Eviction +25 |
| Pot short when the landlord leaves | Leaseholder eviction +10; late fee of 10% of rent added next day |
| Inspection | Score is 12 minus total mess. Pass at 8 or more: everyone eviction -10. Fail: everyone +15 |
| Strike from a house vote | Eviction +15, reputation -15 |
| Noise complaint | Level 3 noise at night: 30% chance of eviction +5 for the source |

**Stealth.**

| Key | Value |
| --- | --- |
| Wake chance per noise in radius | Light sleeper 0.6, normal 0.3, heavy 0.1, earplugs 0 |
| Evidence expiry | `crumbs` and `wet-ink` one day; all others seven days |

**Health needs.** Health is the average of the three needs, each from 0 to 100 with higher better.

| Need | Start | Drift per phase | Restored by |
| --- | --- | --- | --- |
| Energy | 80 | -8, or -12 on a shift | A full night +70, a disturbed night +35, a nap +20 |
| Hygiene | 80 | -6 | Shower +60; a cold shower +30 and sanity -4 |
| Toilet | 80 | -12 | Toilet +100, if the bathroom is free |

| Health state | Effect |
| --- | --- |
| Below 40 | Sanity -2 per phase, shift pay x0.75 |
| Below 20 | Shift pay x0.5, speed x0.8 |
| Toilet at 0 | A forced dash to the bathroom. If it is occupied: sanity -15 and a public reaction |

**Rent by roommates.** Weekly rent is 40 plus 15 per roommate: 55, 70, 85 or 100, split evenly.

**Electricity.**

| Key | Value |
| --- | --- |
| Starting units | 30 |
| Drain per phase | Fridge 1, each lit room 0.25, TV or console in use 1, cooker in use 1 |
| Top-up | 1 cash per unit, sold in tens, at `meter-electric` |
| Blackout at 0 units | No lights, TV, console or cooker. Food freshness falls three times as fast |

**Jobs.**

| Job | Wage per shift at levels 1, 2, 3 | Skill needed at levels 1, 2, 3 | Shift phase |
| --- | --- | --- | --- |
| Delivery rider | 12, 18, 26 | Hustle 0, 1, 3 | Day |
| Call-centre agent | 18, 30, 40 | Charm 0, 2, 4 | Day |
| Line cook | 16, 24, 34 | Cooking 1, 2, 4 | Evening |
| Night cleaner | 14, 20, 28 | Cleaning 0, 2, 3 | Night |

The Freeloader starts as a delivery rider at level 1, the Bill-Payer as a call-centre agent at level 2, and the Degenerate as a call-centre agent at level 1. An optional 10-second tap task during the shift adds 20% pay.

**Skills.** Twenty seconds of practice gives one point. A level costs 5 points up to level 2 and 10 points after. Cooking grows by cooking meals, cleaning by doing chores, charm at the mirror and hustle at the laptop.

**Money between roommates.**

| Key | Value |
| --- | --- |
| Who can receive | Members of the sender's house only |
| Daily send limit | 50 cash per sender per house-day |
| Largest single request | 50 cash |
| New member | No sending during the first house-day in a house |
| Review flag | A single transfer above 30, or a sender at the limit three days running |

**Score.** 10 per day survived, 25 per on-time rent, final sanity, 100 minus final eviction risk, 150 for a completed aspiration, 20 per achievement, and 100 for a leaseholder who finishes with every bed held by a human.

**Balance targets.** With sensible play, each profile should survive a 30-day lease in 35% to 65% of bot runs. Adjust tuning until all three profiles sit inside that band.

## Fridge, chores calendar and rent

These three shared objects sit on and in the fridge, and they generate most roommate conflict.

**Fridge.**

- Shelves: one per bed (`shelf-a1` to `shelf-b2`) and `shelf-shared`. Capacity is four items per shelf.
- Freshness falls 10 per day for cooked food and 5 for eggs. Noodles and snacks do not spoil. Eating spoiled food costs sanity 5.
- A label marks the owner on the item. With the "Label it or lose it" rule active, unlabelled food is fair game and taking labelled food is a rule break.
- A decoy is a hot-sauce meal. Whoever eats it plays `startled`, makes noise 3 and loses sanity 5.

**Chores calendar.**

- At lease start, build a round-robin rota by bed order: one assignee per chore per day for dishes, bins and floors, and bathroom from Stage 2.
- A chore is done when its mess reaches 0 through the object's verb. The rota entry is marked automatically.
- **Swap names.** Night only, at the fridge board, 3 seconds, noise 1. It swaps the actor's name with another on a future day and sets `tamperedBy`. It creates `wet-ink` evidence at the board for one day, which shows that a day was changed but not by whom. An awake raccoon with line of sight gets `witness` evidence instead.
- **Photograph.** Once per day per raccoon. It stores the rota as `calendar-photo` evidence. Compared against a later tampered rota it proves the change, strength 3, and the house log narrows the suspects to those awake that night.

**Rent.**

- `payRent` moves cash from a raccoon to the pot at any time. A roommate who is away can pre-pay. An unpaid share stays unpaid.
- On the evening of a rent day the `rent-day-knock` event runs. Whoever answers the door chooses.

| Choice | Result |
| --- | --- |
| Pay | The pot goes to the landlord. Unpaid shares take the penalties in tuning |
| Cover the gap | The answerer pays the shortfall. An `iou-cash` entry is created from each short-payer to the answerer. The Bill-Payer earns 10% interest |
| Negotiate | Chance is 0.3 plus 0.1 per on-time rent so far, capped at 0.8, and shown. Success: two more days with no penalty. Failure: short-payers take a further +10 eviction |
| Hide | Every human must stay silent and unlit for 20 seconds. Any noise or light fails it: everyone takes +5 eviction and the landlord returns next morning. Success: the landlord returns next evening and a late fee is added |

## Shop, belongings and furnishing

The shop sells groceries, gear and furniture for in-game cash, and belongings persist on the player's account.

- **Catalogue.** `packages/content/items.ts`: `{ id, name, category, price, effect?, spotCategory?, comfort?, style? }`.
- **Ordering.** `shop` deducts cash and schedules a delivery for the start of the next phase. A knock plays at `door-front`.
- **Collecting.** Any raccoon can use `Collect delivery` and then carries the parcel. Near the buyer, the carrier can hand it over. The carrier can also take one grocery item as "tax", or keep the parcel. Both are deeds if witnessed.
- **Belongings.** Furniture, gear and cosmetics are rows in `player_items`. Placing an item in a house references the row; moving out returns it.
- **Furnish.** The `furnish` intent places an owned item in a spot. Personal spots accept only the bed's owner. Shared spots accept anyone; another roommate can object within 60 seconds, which raises a `furnish` motion decided by majority, with the leaseholder breaking ties.
- **Comfort.** Room comfort is the sum of item comfort, capped at 10. Sanity gains from fun and sleep in that room are multiplied by `1 + comfort * 0.05`.
- **Style.** House style is the sum of style points, shown on the Room Board listing.
- **Group purchase.** A `purchase` motion names an item and a price. On a yes vote the price is split evenly between the yes voters, and a `share` ledger entry is written for each. A contributor who moves out is owed half their share by the remaining contributors.
- **Starter catalogue, Stage 2.** Five groceries, seven gear items (padlock, labels, earplugs, air freshener, mousetrap, fridge camera, hot-sauce decoy) and twelve furniture or decor items.
- **Lease renewal, Stage 3.** At lease end a `renew` motion runs. A renewed house keeps its furniture and shares, clears other ledger entries, and pays 10% more rent.

* **Bank.** The phone's bank app shows balance, IOUs, open requests and the transfer history. `sendMoney` moves cash at once and writes a `Transfer`. `requestMoney` writes a `request` ledger entry the other roommate can pay, part-pay or ignore. Paying an IOU or a request settles its ledger entry. The limits are in the tuning section.
* **Electricity meter.** `feedMeter` at `meter-electric` converts coins to units and records who paid. The meter sheet shows units left, who fed it and usage by roommate. Coins only: nothing in ROOMATE is bought with real money.

## Arguments and the house meeting

Conflict resolves through two structured exchanges, a two-party confrontation and a whole-house meeting, and both end in a concrete settlement.

**Confrontation.** Both parties pick a stance at the same time within 15 seconds. The overlay shows both portraits, the evidence strength and the stance buttons.

| Accuser, accused | Give it back | Share it | Ignore them |
| --- | --- | --- | --- |
| Calm | Settlement with full payback; both reputations +3 | Settlement at half value; no hard feelings | Evidence 2 or more: caught lying, full settlement and a strike. Otherwise stand-off |
| Go off | Settlement with full payback; noise 3 | Settlement at half value; noise 3; accuser sanity -3 | Blow-up |
| Guilt-trip | Settlement with full payback; accused sanity -5 | Settlement at half value; accused sanity -3 | Stand-off; the accuser banks one high-ground token |

- **Settlement.** The wronged party picks one: cash payback at the item's value, a meal owed, a chore swap for two days, a favour owed, an apology, or let it slide. Letting it slide grants a one-use "high ground" token worth +1 evidence strength later.
- **Stand-off.** An `accuse` motion is scheduled for the next evening, or at once if it is evening.
- **Blow-up.** Both lose sanity 10 and reputation 3, noise 3 is emitted, and the noise-complaint roll applies at night.

**House meeting.** `callMeeting` has a cooldown of one per raccoon per day. Every roommate who is home gets a prompt with a Join button that walks them to the sofa. Declining, or being away, counts as abstaining.

| Step | Time | What happens |
| --- | --- | --- |
| Present | 15 s | The raiser picks up to three evidence cards, a rule to propose, or a roommate to remove |
| Answer | 15 s | The accused admits, denies, or counter-accuses with their own evidence |
| Vote | 20 s | Every member present votes yes, no or abstain. The accuser and the accused do not vote |
| Verdict |  | Majority of votes cast. With no votes or a tie, evidence of strength 3 means guilty and anything less is a stand-off |

- **Guilty.** The wronged party picks a settlement. Evidence of strength 2 or more also gives the accused a strike.
- **Not guilty.** The accuser loses reputation 5 and sanity 5.
- **Removal.** Needs a majority of all members other than the target. The target leaves with an ending.
- **House rules.** At most three active. The starting list: Quiet hours after midnight, Label it or lose it, The shared shelf is sacred, Rent in the pot by day 6, Dishes the same day, Lights off at midnight, Knock first. A witnessed rule break is an automatic strike.

## UI and HUD

The HUD is React DOM over the canvas, designed at 390 by 844 first.

**Screens.** Landing, profile and look, lobby (Start a house, Join with code, Room Board, Practice), house view, ending card, share.

**House view components.**

| Component | Behaviour |
| --- | --- |
| Clock | Day number, phase dial and time. Pulses at phase change |
| Meters | Health, Hunger and Sanity bars as on the final concept board. Cash is a number beside the clock, and eviction risk is a badge that grows. Changes float up as signed numbers |
| Joystick | Lower left, appears under the thumb |
| Action button | Lower right, labelled with the primary verb of the focused object |
| Sneak and emote buttons | Beside the action button. The emote wheel holds eight emotes and eight phrases |
| Toasts | At most three, top centre, four seconds each |
| Event sheet | Bottom sheet, at most 38% of viewport height. Title, two or three choice buttons, stake chips, odds label, timer ring |
| Fridge sheet | Shelves, items, owner labels, take and label actions, noise and evidence preview |
| Board sheet | Calendar, rent pot with a pay button, ledger, notes |
| House panel | Tabs: Roommates, Rent, Chores, Ledger, Rules. Swipe up to open |
| Phone menu | Shop, Belongings, Furnish, Settings |
| Confrontation overlay | Two portraits, evidence meter, three stance buttons, timer |
| Meeting overlay | Seats on the sofa, evidence cards, vote buttons, tally |
| Recap modal | "While you were out": up to five entries with icons |
| Connection banner | Reconnecting, offline practice, or server full |
| Browser prompt | Shown in social-app browsers when WebGL fails or the frame rate is below 20: "Open in your browser" with a copy-link button |

**Added screens and sheets.**

| Component | Behaviour |
| --- | --- |
| Main menu | Play, Create Character, Settings, Leaderboard, as on the final concept board |
| Create Your Raccoon | Name with a random-name die, style, accessories, personality |
| Your Journey | Day of the lease, aspiration progress, achievements, Health, Hunger and Sanity |
| Health detail | Tapping the Health bar shows energy, hygiene and toilet |
| Comeback sheet | Opens on discovery: what is known, a suspect picker and the comebacks |
| Move and prank picker | On an object, lists the moves and pranks available with their noise and trace preview |
| Bank sheet | Balance, send, request, IOUs, history |
| Jobs sheet | Current job, shift time, wage, skills needed for the next level |
| Shift screen | A short timer and the optional bonus task while out at work |
| Meter sheet | Units left, top-ups and usage by roommate |
| House log | What changed and when, never who |

**Rules.**

- Text at least 14 px. Touch targets at least 44 px. Contrast at least 4.5 to 1.
- Never rely on colour alone: pair it with an icon, a number or a label.
- World-space bubbles and marks must stay visible above any open sheet. Shift the camera, not the bubble.
- Respect reduced-motion settings: no camera shake, shorter transitions.
- Copy is short, warm and funny. No profanity.
- Every screen works with keyboard alone on desktop.

## Audio

Audio is driven by `SimEvent` records, so every sound has a cause in the simulation.

- **Engine.** howler with one sprite sheet for effects and separate files for music. Unlock on the first tap. Lazy-load after the first frame.
- **Position.** Volume falls with distance from the camera target, and pan follows screen x. Rooms behind a closed door are muffled by half.
- **Buses.** Master, music, effects, voice. Settings store mute and the three volumes in local storage inside a try and catch.
- **Ducking.** Music drops by 50% while an event sheet is open.
- **Music states.** `day`, `night`, `landlord`. Cross-fade over one second on a phase change or a knock.
- **Voice.** `say()` plays one chitter per word, capped at six, at the speaker's pitch.
- **Never block.** A missing sound logs a warning and plays nothing.

## Save, backend and analytics

Supabase stores players, houses and results. Only the game server writes to it.

**Tables.**

```sql
players       (id uuid pk, auth_id uuid unique, display_name text, look jsonb, personality_id text,
               cash_carry int, created_at timestamptz)
player_items  (id uuid pk, player_id uuid, item_id text, acquired_at timestamptz)
houses        (id uuid pk, code text unique, name text, privacy text, apartment_id text,
               lease_days int, day int, status text, leaseholder uuid, vibe_tags text[],
               style int, beds_free int, state jsonb, state_version int, updated_at timestamptz)
house_members (house_id uuid, player_id uuid, bed text, profile_id text,
               joined_day int, left_day int, status text, primary key (house_id, player_id))
transfers     (id uuid pk, house_id uuid, from_player uuid, to_player uuid, amount int,
               note text, flagged boolean, created_at timestamptz)
lease_results (id uuid pk, house_id uuid, player_id uuid, ending_id text, score int,
               awards text[], days int, finished_at timestamptz)
daily_scores  (day date, player_id uuid, score int, seed int, primary key (day, player_id))
reports       (id uuid pk, house_id uuid, reporter uuid, target uuid, reason text, created_at timestamptz)
```

- **Security.** Enable row-level security on every table. Clients read their own rows and a view of listed houses. All writes use the service role on the server. Add tests that an anonymous client cannot write.
- **Snapshots.** `houses.state` holds the serialised `HouseState`. Save at each day end, every 60 seconds while active, and when the last human leaves. Load on room creation. Migrate by `state_version`.
- **Accounts.** Anonymous sign-in on first visit. The session token is verified when a client joins a room. Linking an email later keeps progress across devices.
- **Invite links.** The route is `/h/<code>`. Codes are six characters from an alphabet without look-alike characters, and pass a reserved-word filter.
- **Room Board.** A view of houses where `privacy = 'listed'`, `status = 'open'` and a bed is free, ordered by recent activity. Quick Match picks the best fit by free beds and days left.
- **Reports.** A report stores the last 30 seconds of the house log for review.

**Analytics events.** `landing_view`, `play_click`, `profile_selected`, `house_created`, `invite_shared`, `invite_opened`, `house_joined`, `first_move`, `guide_step`, `phase_start`, `event_started`, `choice_made`, `confrontation_result`, `meeting_called`, `vote_cast`, `rent_paid`, `rent_missed`, `chore_done`, `item_bought`, `furniture_placed`, `lease_ended`, `share_card_created`, `session_end`, `fps_bucket`, `error`. Send no personal data and no free text.

Also track `move_done`, `trace_found`, `comeback_chosen`, `prank_set`, `prank_triggered`, `money_sent`, `money_requested`, `meter_topped_up`, `shift_worked` and `beds_filled`.

**Community data, Stage 3.**

```sql
weekly_stats  (week date, player_id uuid, house_id uuid, meals_taken int, chores_done int,
               pranks_landed int, cash_sent int, rent_on_time int, evictions int, style int,
               primary key (week, player_id, house_id))
polls         (id uuid pk, kind text, title text, opens_at timestamptz, closes_at timestamptz, status text)
poll_options  (id uuid pk, poll_id uuid, label text, player_id uuid, house_id uuid, image_url text)
votes         (poll_id uuid, voter uuid, option_id uuid, created_at timestamptz, primary key (poll_id, voter))
```

- A weekly job fills `weekly_stats` and proposes nominees for Raccoon of the Week and House of the Week. A person confirms them on the admin page.
- One vote per account per poll, enforced by the primary key. A voter needs one completed house-day.
- **Share cards.** Rendered on the client to a canvas at 1080 by 1350 and 1080 by 1920: ending card, house photo, raccoon card and weekly wrap. Export as PNG through the Web Share API where it exists, with a copy-link fallback.

## Performance budgets

Every budget is a pass or fail check at each stage gate, measured on the agreed reference phone.

| Budget | Limit |
| --- | --- |
| Initial JavaScript, gzipped | 450 KB |
| Initial total download | 8 MB |
| Time to first playable frame on 4G | 5 s |
| Frame rate | At least 30 fps on the reference mid-range Android phone; 60 fps target on recent phones |
| Draw calls | 100 |
| Triangles on screen | 150,000 |
| Per character | 12,000 triangles, one material, one 1024 px texture |
| Skinned characters on screen | 7 |
| Textures | KTX2, at most 1024 px, props atlased |
| Lights | One directional and one hemisphere light. Blob shadows only. Lamps and the fridge use emissive materials |
| Device pixel ratio | Capped at 2. Drop to 1.5, then 1, when frame time exceeds 33 ms for two seconds |
| Network per client | 3 KB per second on average |
| Server | 10 Hz tick, at most 2 ms per house tick |
| JavaScript heap on phone | 300 MB |

**Techniques.** Merge static geometry. Instance repeated props. No post-processing on the low tier. Three quality tiers chosen automatically. Pause rendering when the tab is hidden. Lazy-load audio and any model not needed for the first frame.

## Testing and definition of done

The simulation is tested without a browser, and the client is tested in practice mode without a server.

| Layer | Tool | What it covers |
| --- | --- | --- |
| Sim units | vitest | Every system. Determinism: the same seed and intents give the same state hash. Snapshot round-trip. Confrontation matrix. Director fairness |
| Balance | `tools/balance` | 1,000 bot leases per profile. Outputs survival rate, median final meters and eviction causes as CSV |
| Server | vitest with a Colyseus test room | Join, leave, reconnect, empty beds, message validation with bad input |
| End to end | Playwright | Practice-mode smoke run and a two-browser multiplayer run |
| Visual | Playwright screenshots | 390x844 and 1440x900 per milestone, saved to `docs/screens/` |
| Performance | Playwright frame sampling, then a manual run on the reference phone | Regression signal on desktop; pass or fail on the phone at stage gates |
| Load | Colyseus load-test tool | The agreed number of concurrent players before launch |

**Practice-mode smoke run.** Load, create a house, walk to the fridge, open it, eat, sleep, pay into the rent pot and answer the rent-day knock.

**Multiplayer smoke run.** Two browser contexts: one creates a house and cooks, the other joins by code and finishes the pot. The first discovers the empty pot and picks Confront, both complete the confrontation, and the ledger shows the settlement.

**Debug panel.** Available with `?debug=1` in development builds only: set day and phase, set meters, spawn an event by id, set the seed, show the grid and noise rings, add bot players.

**Definition of done for a milestone.**

- Its acceptance checks pass.
- Typecheck, lint and all tests are green.
- No console errors in a five-minute session.
- Performance budgets hold.
- `docs/DECISIONS.md` is updated and screenshots are saved.
- A pull request is open with a short summary and a list of anything deferred to `docs/BACKLOG.md`.

## Build order

Build the milestones in order. Each has acceptance checks, and the next one does not start until they pass.

**Session prompt template.**

```text
Read CLAUDE.md and docs/BUILD_SPEC.md.
Implement milestone M<n>: <name>, exactly as specified.
Before coding, list the files you will create or change and any question about the spec.
Work on branch m<n>-<slug>. Write tests first for sim code.
Stop when the acceptance checks pass. Then run typecheck, lint and tests,
save screenshots if the milestone is visual, update docs/DECISIONS.md,
open a pull request, and report what passed, what was deferred,
and anything that surprised you.
```

**Stage 1: vertical slice.**

| Milestone | Build | Acceptance checks |
| --- | --- | --- |
| M0 Repo and tooling | Monorepo, strict TypeScript, lint, vitest, Playwright, CI, Vercel preview, `.env.example`, `CLAUDE.md` | CI is green on an empty app and the preview URL loads |
| M1 Sim core | Clock and phases, seeded RNG, state, intents, meter drift, snapshot serialisation | The determinism test passes. A 30-day empty house simulates in under one second |
| M2 World greybox | Flat 3B from data, grid, A\*, noise and light functions. Client scene, camera, low walls, phase lighting | A screenshot shows every room. A path exists between any two interaction points |
| M3 Player controller | Joystick, keyboard, tap-to-move, collision, `LocalConnection`, prediction | Every room is walkable on phone and desktop with no clipping through walls |
| M4 Characters | `CharacterRig`, `CapsuleRig`, animation state machine, marks, nameplates, `GlbRig` loader behind a flag | Four capsule raccoons walk, sneak and show each mark. A test GLB plays its named clips |
| M5 Interactions | Verb system, focus and prompts. Fridge and its sheet, bed, door, sofa, TV, sink, light switches | Eating from your own shelf lowers hunger. Sleeping raises sanity. Lights toggle |
| M6 Multiplayer | `HouseRoom`, state sync, `ColyseusConnection`, create house, invite code and link, bed pick, reconnection, empty beds, rent by number of roommates | Two phones in one house see each other move. Closing and reopening a tab rejoins the same bed |
| M7 Roommate moves | Move system with deeds, traces, house log, discovery and the comeback sheet. The six slice moves. Away mode. Test bots | Each move leaves its trace, the victim gets the discovery prompt, and each comeback applies its effect |
| M8 Events | Event resolver and event sheet. The live fridge raid with the wake check. Confrontation with Give it back, Share it and Ignore them | Two scripted players run all four raid branches. Stances produce every matrix result |
| M8b Computer roommates | RoommateBrain in packages/sim. Fills empty beds and steps out when a real player takes the bed. Sleeps, eats, works, pays rent, performs the slice moves inside the fairness limits, and picks a stance in a confrontation. House roommate label. Three authored roommates | A solo player sees a computer roommate raid the fridge and can catch it. A second real player takes over that bed. Runs repeat exactly from the seed |
| M9 Economy | Cash, work, groceries from a minimal shop, rent pot, ledger with IOUs, Trial lease and ending card | A 3-day lease completes with rent paid or missed and the matching ending |
| M10 Audio and feel | Sound sprite, positional volume, music states, settings, first-run guidance, toasts, the mood layer | Every slice action has a sound. Mute persists across reloads |
| M11 Device pass | Quality tiers, pixel-ratio scaling, asset compression, social-browser prompt, Sentry, PostHog | Budgets are met on the reference phone. Errors and analytics events arrive |
| M12 Slice acceptance | Both smoke runs automated. Staging deploy. Founder checklist | The slice success test passes on a phone from an invite link |

**Stage 2: MVP.**

| Milestone | Build | Acceptance checks |
| --- | --- | --- |
| M13 Chores | Rota, mess, chore verbs, tampering, photograph, wet-ink evidence | A tampered rota is detectable for one day. Mess lowers sanity |
| M14 House meeting | Motions, meeting flow, votes, house rules, removal | An accusation with strong evidence ends in a settlement and a strike |
| M15 Landlord | Rent-day knock with four choices, the hide sequence, inspections | Each choice gives its tuning result. A noisy hide fails |
| M16 Profiles and aspirations | Three profiles, seven personalities, aspirations, the in-game chart. Health needs. Jobs, shifts, the bonus task and skills. Mood locks on stances | Each perk changes a measurable outcome. An aspiration completes. Low health lowers shift pay |
| M17 Shop and furnishing | Full shop, delivery and parcels, gear effects, belongings, furniture spots, comfort and style, group purchase. Bank with send and request. Electricity meter. Ten pranks | A lamp raises room comfort. An objection triggers a vote. A transfer over the limit is refused. A prank triggers on the next user |
| M18 Bathroom | Room, objects, chore, morning queue | The bathroom chore joins the rota |
| M19 Events to 52 | The remaining MVP moves, pranks and incidents as data | Every branch of every event passes its debug-spawn test |
| M19b Computer roommates, full set | Chores, house-meeting votes, the landlord knock, jobs, mood, and the MVP moves and pranks for computer roommates | A solo 7-day lease has at least one roommate event per house-day, and no computer roommate breaks a fairness limit |
| M20 Persistence and matching | Supabase tables, snapshots, anonymous accounts, Room Board, Quick Match, 7-day and 30-day leases | A house survives a server restart. Quick Match fills a listed bed |
| M21 Away mode and recap | Recap modal that shows changes but never culprits, share card | Returning after an absence shows what happened. The card renders |
| M22 Balance and playtest | Bot leases, tuning pass, playtest build, fixes | All profiles sit in the survival band. No critical bugs are open |

**Stage 3: full first game.**

| Milestone | Build | Acceptance checks |
| --- | --- | --- |
| M23 Scores | Server-checked scoring and leaderboards for launch. The daily challenge and weekly house rule follow in a weekly update | A modified client cannot post a score |
| M24 Endings and unlocks | All endings and 30 achievements for launch. Cosmetic unlocks, raccoon cards, the weekly wrap and the weekly poll follow in weekly updates | Each ending is reachable in a scripted run |
| M25 Admin page | Create, edit, schedule and retire events, with schema validation | A new event goes live without a deploy |
| M26 Events to 120 | 68 more events as data, in four weekly updates of seventeen | Every branch passes. No clip outside the shared list |
| M27 Bigger home | Six-bed flat, larger catalogue, lease renewal | A renewed house keeps its furniture |
| M28 Landing site | Home, Play, The House, Leaderboard and Community pages, plus a privacy page | Navigation works on a phone. Play starts the game in one tap |
| M29 Launch | Load test, backups, monitoring, runbook, handover pack | The target concurrency holds for 30 minutes. A restore from backup is tested |

M25, M26 and M27 ship after launch in four weekly updates. Every new event passes the authoring checklist.

## Event content

Content is data in four folders under `packages/content`: `moves/`, `pranks/`, `incidents/` and `events/` for the prompts and resolve rules they share.

| Milestone | Moves | Pranks | Incidents | Making-up moves | Total |
| --- | --- | --- | --- | --- | --- |
| Slice, day 12 | 6 | 0 | 1 | 0 | 7 |
| MVP and launch, day 30 to 40 | 30 | 10 | 12 | 0 | 52 |
| After four weekly updates, four weeks after launch | 74 | 16 | 20 | 10 | 120 |

**MVP moves.** The six slice moves, plus `meat-thief`, `last-cold-drink`, `burnt-pot`, `soak-and-forget`, `provisions-drain`, `delivery-tax`, `shower-marathon`, `hot-water-finisher`, `borrowed-soap`, `last-of-the-roll`, `wet-floor`, `snorer`, `serial-snoozer`, `charger-borrower`, `clothes-borrower`, `remote-hog`, `hidden-remote`, `password-change`, `send-it-tomorrow`, `meter-freeloader`, `group-buy-ghost`, `chore-skipper`, `calendar-swapper` and `bin-stacker`.

**MVP pranks.** `hot-sauce-decoy`, `salt-in-the-sugar`, `alarm-4am`, `cold-shower-switch`, `whoopee-cushion`, `remote-in-the-freezer`, `wifi-name`, `sticky-note-attack`, `fake-eviction-notice` and `slipper-split`.

**MVP incidents.** `rent-day-knock`, `nobody-home`, `surprise-inspection`, `meter-runs-out`, `blocked-sink`, `wifi-outage`, `mouse-in-the-house`, `mystery-smell`, `noise-complaint`, `wrong-parcel`, `lost-key` and `moving-out-day`.

The full catalogue of 124 candidates is the appendix of the product PRD. Save it in the repo as `docs/CATALOGUE.md` and work from it.

**Writing pipeline.** Lines live in `packages/content/lines/<id>.ts` as arrays of tagged variants. Every key needs at least three variants of twelve words or fewer. AI drafting happens outside the game: a script in `tools/writers` may propose variants into `drafts/`, and the game never loads anything from `drafts/`. A person moves approved lines into `lines/`. The Stage 3 admin page edits the same data.

## Guardrails

These are the mistakes most likely to cost the project time, safety or ownership. When unsure, stop and ask.

- Do not give computer roommates anything a player cannot do. They send the same intents through the same checks, they are labelled in the house panel, and no AI model runs for them while the game is live.
- Do not let the system move or act for a player's raccoon. Only the player does.
- Do not name the actor in the house log or the recap. Finding out is the game.
- Do not put game rules in React components or in the room class. Rules live in `packages/sim`.
- Do not use `Math.random`, `Date.now` or timers in the sim.
- Do not trust the client. No client-computed cash, items, votes, transfers or scores.
- Do not allow transfers outside a player's own house, or above the limits.
- Do not add typed chat to Listed houses.
- Do not add real-money, wallet, token, advertising or third-party tracking code.
- Do not call an AI model at runtime.
- Do not add a physics engine, a second state library or a UI component kit.
- Do not use features that need WebGPU.
- Do not block on missing art or sound. Use placeholders.
- Do not hard-code event logic. Moves, pranks and incidents are data.
- Do not write a prank that injures, humiliates beyond a laugh, or is gross beyond a bad smell.
- Do not copy text, code or assets from the existing prototype, from reference images or from any other game.
- Do not ship an asset that is not in `ASSETS.csv`.
- Do not commit secrets.
- Do not disable tests, lint rules or type checks to get a green build.
- Do not change tuning values inside system code.
- Do not store personal data beyond a display name and an anonymous id.
- Do not build Arcade or Universe features, and do not build beyond the current milestone.

## Asset lists

Everything below is needed by the end of Stage 2. Items marked slice are needed for Stage 1.

| Kind | Items |
| --- | --- |
| Character models | Slice: four raccoon looks from the final concept board. Stage 2: the Landlord |
| Code-built parts | Slice: striped spring tail, eye overlays if Plan B is chosen |
| Accessories | Slice: cap, beanie, headphones, sunglasses, chain, scarf |
| Kitchen props | Slice: fridge, cooker, sink, bin in three states, cupboard, table and chairs, dishes in three states, parcel, four food items |
| Living room props | Slice: sofa, TV, console, coffee table, router, thermostat, meeting bell, plant, rug |
| Bedroom props | Slice: four beds, two wardrobes, four bedside stashes, lamps, alarm clocks |
| Hall props | Slice: front door, two bedroom doors, notice board, shoe rack |
| Bathroom props | Stage 2: shower, toilet, basin |
| Furniture catalogue | Stage 2: twelve items across mattress, lamp, rug, plant, bean bag, TV, microwave, divider, poster, shelf, desk, curtain |
| Animation clips | Slice: `idle`, `walk`, `run`, `sneak`, `sit`, `sleep`, `eat`, `reach`, `startled`, `angry`, `worried`, `happy`, `talk`, `knock`. Stage 2: `clean`, `carry`, `wave`, `facepalm`, `laugh`, `sulk`, `write`, `hide` |
| Marks | Slice: `alert`, `question`, `anger`, `sweat`, `stink`, `heart`, `zzz`, `music`, `coin`, `idea` |
| Sound effects | Slice: footsteps on wood and tile, sneak step, floor creak, fridge open, fridge close, fridge hum, crunch, door open, door close, knock, light switch, tap, dishes, coin, alert sting, success sting, fail sting, UI tap, choice confirm, timer tick. Stage 2: scrub, bin bag, marker squeak, camera shutter, alarm clock, snore, TV murmur, game clicks, parcel thud, landlord motif |
| Voice | Slice: six to ten chitter samples |
| Music | Slice: `day` and `night` loops. Stage 2: `landlord` loop |
| Icons | Slice: four meters, four phases, verbs, evidence kinds. Stage 2: items, rules, awards |
| Fonts | One heavy rounded display face and one text face, both under open licences |

Log every file in `ASSETS.csv` with its source, licence, tool, plan, date and input.
