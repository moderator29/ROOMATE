# Decisions

One dated line per decision the spec does not cover.

- 2026-12-05 — Environment verified for cloud sessions: Node 22.23.5, pnpm 10.28.0, Playwright with bundled Chromium at /opt/pw-browsers/chromium. All hosts in docs/NETWORK.md reachable. Meshy key present as an environment variable and verified with a free balance call (3105 credits). No RAILWAY_TOKEN, so the Railway deploy may need manual connection.
- 2026-12-05 — Vercel: account reachable through the Vercel API; no ROOMATE project exists yet, so Claude Code creates and links it during prompt 02 rather than asking for manual setup.
- 2026-12-05 — The Boss is built exactly as `docs/refs/characters/boss.png`: bare brown fur, sunglasses, double gold chain, no hoodie. The red-hoodie raccoon on concept boards 01 and 02 is a different character, The Hero, scheduled after the demo. The contradicting line in BUILD_SPEC.md "Visual references" was corrected. Settled by Stainless, kickoff answer 3.
- 2026-12-05 — Character names stay role names for now (The Boss, The Bill-Payer, The Freeloader, The Landlord) and live in one data file, `packages/content/src/characters.ts`, so the founder's real names are a one-file change. Settled by Stainless, kickoff answer 4.
- 2026-12-05 — Meshy's own library animations are used for idle, walk and run. If they read poorly on the stubby raccoon proportions, they are improved in code (playback rate, blend times, squash and bounce) rather than waiting on Mixamo. Mixamo is logged in docs/IDEAS.md as an upgrade. Settled by Stainless, kickoff answer 5.
- 2026-12-05 — Reference devices: a 2021 mid-range Android (Samsung Galaxy A52 class) for the 30 fps floor, and a recent iPhone for the 60 fps target. Both approximated in Playwright with mid-tier mobile emulation. Settled by Stainless, kickoff answer 6.
- 2026-12-05 — TypeScript pinned to 5.9.3, not the newer 7.0.2, because typescript-eslint 8.74.0 supports `>=4.8.4 <6.1.0`. Upgrading TypeScript past 6 would mean dropping typed linting, which CLAUDE.md section 8 depends on.
- 2026-12-05 — Meshy pipeline per character, from the v2 API docs read on 5 December 2026: Image to 3D (`ai_model: meshy-t2.5` smart topology, `target_polycount: 10000`, `texture_model: meshy-n1`, `pose_mode: t-pose`) 15 credits, Rigging Check 1, Rigging (`biped`, `skeleton_template: mixamo`, `height_meters: 1.1`) 5, Animation with `action_ids` joining Idle (0), Casual*Walk (30) and Run_02 (14) into one GLB 9. Total 30 credits per character, 90 for the three, against a 600 budget. **Corrected 2026-12-07: this figure is stale and lanes have budgeted from it.** On 6 December the animation stage went from three clips to ten — `sit`, `lie`, `scrub`, `reach`, `stand-use`, `lean`, `eat` joined the three gaits — because the interaction catalogue names them in its `anim` field and without them every chore in the flat played as a progress ring over a standing idle. Ten actions at 3 credits each is 30, not 9, so a character carrying every clip costs **51 credits**, and `tools/meshy/make-characters.ts` has said so since that day. A character a player only \_meets* carries four clips (`idle`, `walk`, `lean`, `stand-use`) and costs **33**: a shopkeeper behind a counter never runs, never lies down and never scrubs a sink, and paying 18 credits for clips that will never play is waste. The two tiers are `full` and `met` in that file, and `CONTRACT.metClips` in `glb-contract.ts` is what the second one must contain. Spent to date: 90 on the first three at three clips, 90 more re-animating them at ten, 198 on Batch A's six at four. Budget them at 51 or 33, never 30.
- 2026-12-05 — World palette fixed and recorded in docs/VISUAL_TARGET.md: wall green `#7ba169`, wall upper `#e8ead9`, floor wood `#c49a6e`, floor pale `#ddc9a8`, trim white `#f4f2e9`, wood warm `#8a5a3b`, fabric `#cf5a44`, plant `#4f9a4a`, accent `#f0a92b`, shadow `#46503f`. Sampled from apartment reference 04. **Corrected 2026-12-06:** this line said the values were "mirrored in `packages/content/src/palette.ts` and `apps/client/src/styles/tokens.css`". They are not, and had not been for some time — `palette.ts` carries wall green `#90b082` and floor wood `#b3a498` against the CSS tokens' `#7ba169` and `#c49a6e`. Only `palette.ts` paints the 3D view; a CSS token has never reached the scene. The `palette.ts` values are the ones to read, and they sit within a few points of reference 04's own (`#99b48b`-`#a4bd95` wall, `#b8a499` floor), so the authored room really does match the reference. What did not was the render.
- 2026-12-05 — A generated rig is seated at load time by `apps/client/src/scene/normaliseCharacter.ts` rather than trusting the file to honour the model contract. It measures a skinning-aware bounding box, so a clip that moves the hips is accounted for, then scales to 1.1 m and puts the feet on the floor. This is a real correction, not a safety net: measured with `tools/meshy/glb-contract.ts`, the shipped files stand 1.443 m (boss), 1.336 m (billpayer) and 1.375 m (freeloader) with the origin at the body centre, not the feet. Meshy's `height_meters: 1.1` request is advisory and the delivered mesh ignores it. Any consumer that loads a raccoon GLB must go through `normaliseCharacter`; `tools/meshy/glb-contract.test.ts` holds the rest of the contract. Corrected 2026-12-05 after an earlier line here claimed the output already measured 1.109 m — it does not, and the claim was not reproducible with the repo's own tooling.
- 2026-12-05 — Prettier does not touch CLAUDE.md, START-HERE.md, docs/BUILD_SPEC.md, docs/NETWORK.md, docs/SOURCES.md or docs/refs/. Reformatting them produced hundreds of lines of table churn that hid real edits in review.
- 2026-12-05 — Character facing is verified from the rig, not by eye: `headfront` relative to `mixamorig:Head` gives the forward axis and the right-to-left shoulder axis cross-checks it. All three raccoons measure 0.0 deg (facing +Z) with shoulders at 89.1-89.9 deg, so no yaw correction is applied anywhere. A prompt-01 re-audit reported the models were mis-facing; that was wrong. The real fault was the proof-pack screenshots, taken while the viewer turntable was still spinning, which froze each shot at an arbitrary yaw and made "front" look like a three-quarter view. The shot test now stops the turntable before it captures, and `glb-contract.test.ts` asserts facing so a genuine regression is caught.
- 2026-12-05 — Character textures ship as WebP inside the GLB, not KTX2 as BUILD_SPEC "Performance budgets" asks, and the file carries `EXT_meshopt_compression`. WebP at 1024 px lands each raccoon at ~0.33 MB, comfortably inside budget, and decodes everywhere WebGL 2 runs with no transcoder to ship; KTX2 would need a Basis transcoder on the client for no gain at this size. Revisit if the texture budget grows or if GPU memory becomes the constraint rather than download size.
- 2026-12-05 — The Meshy spend guard counts credits from an append-only `spendLog` in `tools/meshy/runs.json`, written before each POST and never cleared. Earlier the budget was derived from per-stage records that `--force` wiped, so each forced rerun silently granted itself a fresh 600-credit allowance. Failed tasks still count, because Meshy may already have charged; a budget guard must over-estimate. Credit-spending POSTs are also no longer retried on network errors or 5xx, since a retry can pay twice for a task the server already accepted.
- 2026-12-05 — Dependencies added in prompts 01 and 02, with why. Client: `three`, `@react-three/fiber`, `@react-three/drei` (the fixed stack, CLAUDE.md section 7), `zustand` (view state), `howler` (audio with the iOS unlock the spec needs), `lucide-react` (the one icon set section 6 allows), `@colyseus/sdk` (the server's own client). Server: `@colyseus/core`, `@colyseus/ws-transport`, `express` (Colyseus 0.18's transport and HTTP host), `zod` (validating every client message, section 8). Tooling: `@gltf-transform/core|extensions|functions` and `meshoptimizer` (the asset compression the stack names), `sharp` (texture resize and the app icons), `tsx` (running the TypeScript tools), `concurrently` (one `pnpm dev` for client and server), `prettier` and `typescript-eslint` (section 8's formatting and typed linting), `vitest` and `@playwright/test` (section 9's tests). No dependency outside this list.
- 2026-12-05 — The interface is dark night chrome with a gold brand, not the cream panels `docs/VISUAL_TARGET.md` first described. The founder's ROOMATE app board (`docs/refs/brand/10-roomate-app-board.png`) settles it: `#171233` to `#2e2459` surfaces, gold `#f5b427` primary, flat category colours (violet, jade, coral) on ink-outlined cards with a hard bevel, cream `#fff6e4` for text and for in-world dialogue panels only. The full token set and component language are in `docs/VISION.md` section 2. The world palette is unchanged: the green apartment references still own everything inside the 3D view. Cream panels survive in exactly one place, the in-world dialogue box, because that is how the board draws it.
- 2026-12-05 — `docs/VISION.md` is the team brief and outranks `docs/VISUAL_TARGET.md` on the interface; `VISUAL_TARGET.md` still owns the world. Added because four agents build in parallel and needed one file that settles the brand, the art bar, the batch 1-10 world design and what Gate 1 means by "feels like a real game".
- 2026-12-05 — The Stage 0 demo builds the shells of the wider game (title, home, create, settings, leaderboard, friends, shop, stats, needs, clock, economy, events) and fills them with what Gate 1 needs. The founder's own rule is "the Clean Demo comes first", so nothing here widens the playable scope beyond one flat and four raccoons. A screen with nothing in it yet carries written copy, never "coming soon" filler, because CLAUDE.md section 6 forbids the filler and a founder demo cannot show it.
- 2026-12-05 — ROOMATE has one invented in-game currency, not a real one. Unit name **Coin** (plural Coins), internal code `RMC`, stored as an integer in minor units. It is **never written with a real currency symbol**: no `$`, no `€`, no `₦`. On screen it is a gold coin glyph followed by a compact number — `◎ 2.5K` in effect, with the glyph supplied as an icon, not a character. CLAUDE.md section 3's global rule forbids a country currency, and the founder's own boards draw a gold coin rather than a named currency. Compact formatting keeps the chip small on a 390 px phone: under 1,000 show the number; 1,000 and over show one decimal and a K; a million and over, an M. `formatCoins(minor)` in `packages/content` is the only place this is decided. The three-letter code exists so the global expansion's multi-currency work is additive rather than a migration; until then every balance is `RMC`.

- 2026-12-09 — `@supabase/supabase-js` pinned at 2.120.0 in `apps/client`, the only dependency this lane adds. The account work needs stored sessions, silent token refresh and a password-reset link that comes back into the app; hand-rolling those against the REST endpoints is a session bug waiting to be written. The browser is given the publishable key alone, and `apps/client/src/lib/database.types.ts` is a hand-trimmed copy of the project's generated types holding only the six tables and three functions the client may touch — a query against anything else does not compile. Row level security, not the type, is what keeps a player out of another player's wallet.
- 2026-12-09 — `apps/client/vite.config.ts` gains `envDir` pointing at the repository root. The repo keeps one `.env` there and Vite looks in the app folder, so every `VITE_` variable — the game server's URL and the Supabase project — was absent from local dev builds while a deploy that sets its own variables was fine. The account screens correctly reported "accounts are not set up in this build" on a machine that had the keys sitting in `.env`.
- 2026-12-09 — **The two halves of the game disagree about what a minor unit is, and the screens now say so in one place.** `packages/content/src/money.ts` sets `COIN_MINOR` to 100, so the local purse counts hundredths of a Coin. The database counts whole Coin: `economy_settings` opens a wallet at 500 and the welcome notification the same transaction writes reads "500 Coin to start", and `shop_items` runs 30 to 1500 for a coffee to a sofa. Passing a server balance through `formatCoinsFull` printed 500 as 5. Until the two are reconciled, every server amount is drawn through `formatCoin` in `apps/client/src/lib/coin.ts`, which groups the number and converts nothing, and no client-side arithmetic touches money either way. Reconciling them — seeding prices in hundredths, or setting `COIN_MINOR` to 1 — is a ledger decision and belongs to whoever owns the economy, not to a screen.
- 2026-12-09 — The shop is two shops, chosen by whether anybody is signed in: the server's stock, prices and balance for a signed-in player, the local catalogue in `packages/content` and the browser's own purse for a guest. ROOMATE stays playable without an account; an account is how a flat is kept, never a gate in front of one. The same rule puts the account screens in a card over the Den rather than on the way in.

## 2026-12-05 — The brand is ROOMATE, and so is the word for a flatmate

The game is **ROOMATE**, never "Roommate" and never "ROOMMATE". No file in the
repo spelled the title wrong, but the in-world word for the people you share
the flat with did: "Roommates (4/4)" on the board, "Invite a roommate",
"Meet the Roommates".

Decision: the in-world term is **roomate / Roomates**, spelled the way the game
is. It is the game's own word, not a typo, and it keeps the title and the
screen saying the same thing. Every player-facing string now uses it.

Internal identifiers keep the ordinary English spelling for now
(`roommatesMet`, `roommates-met`, `roommate-stack`, the CSS class names): they
are never shown to a player, and nine agents are editing those files today.
They get renamed in one sweep once the fleet is idle.

## 2026-12-05 — 22-iso-bedroom.png is off limits

`docs/refs/brand/22-iso-bedroom.png` is not a bedroom. It is a screenshot of
**Raccoo Venture®**, a registered trademark and an existing raccoon character
line, showing that company's own raccoon characters.

A raccoon game must not take its character design from another raccoon brand's
characters, and CLAUDE.md section 12 forbids it outright. The file stays where
it is, because the founder supplied it and several documents already cite the
path, but `docs/refs/README.md` now opens with a do-not-use warning and the
approved raccoons in `docs/refs/characters/` remain the only character
reference.

Related: several reference filenames describe the wrong image.
`docs/refs/VISUAL_REFERENCE_LIBRARY.md` records the real contents and is the
authority, not the filename.

## 2026-12-05 — The flat is merged by material, not drawn prop by prop

Agent A2. Every prop, wall and floor in `packages/content` is described as a
list of parts (a shape, a colour, a place). At mount the parts are baked into
world space and merged by material, so a flat holding about 650 boxes draws as
about fifty meshes. Parts that have to move — a fridge door, a washing machine
door, a television picture, a lamp — are left out of the merge and given a
named child group, and only props that carry verbs get one.

No new dependency: `mergeGeometries` ships inside three 0.187 at
`three/examples/jsm/utils/BufferGeometryUtils.js`.

Consequences: adding a prop means writing a builder, not a component; a new
colour costs a draw call, so decor reuses palette hexes; and anything that
needs to animate must be exposed as a named node rather than found by walking
the scene.

- 2026-12-05 — The simulation's seeded RNG is mulberry32 with an FNV-1a string hash for seeds, written as `packages/sim/src/core/rng.ts`. It is a value, not a global: every call takes an `RngState` and returns the next one, so the client's prediction and the server's authority roll the same numbers from the same seed and a house replays its week exactly. The eslint rule banning `Math.random` in `packages/sim` already pointed at `core/rng`; this is that file. No dependency added.
- 2026-12-05 — Sim day length: 90 real seconds per sim hour, so a whole day is 36 real minutes and the clock chip moves a sim minute every real second and a half. Fast enough that a demo session sees the light change, slow enough that an interaction has weight. In `packages/content/src/clock.ts`. This supersedes the "300 seconds per house-day" line in BUILD_SPEC, which made a day pass faster than a kettle boils.
- 2026-12-05 — All five needs run "higher is better", hunger included: a hunger of 100 is a full raccoon. BUILD_SPEC had hunger inverted against the other meters, which makes every bar, threshold and complaint read backwards. One direction for all five.
- 2026-12-05 — The founder's HUD board shows three meters (Health, Hunger, Sanity) while the simulation runs five. Health is the average of energy and hygiene; hunger and sanity pass through; social has no bar and shows up as speech and in the roommate panel. The derivation is data in `packages/content/src/needs.ts` (`HUD_METERS`) and a pure function in `packages/sim/src/needs/needs.ts` (`hudMeters`), so the three on screen can never drift from the five underneath.
- 2026-12-05 — Freelance work on the laptop is the flat's only income, at 260 Coins for two sim hours. Rent is 1,200 Coins a week against a 250-Coin starting jar, and every chore in the flat done every day still earns only 1,050 a week, so the week cannot be won by chores alone and cannot be lost by a player who works. `packages/sim/src/economy/household.test.ts` pins both ends of that balance so a later tuning change cannot quietly make the demo unwinnable.
- 2026-12-05 — The in-flat HUD is built from the shared kit in `apps/client/src/ui` (Agent A1's). `apps/client/src/hud` holds only the layout and the store-connected wrappers; the duplicate stand-ins written before that kit landed were deleted rather than kept.

## 2026-12-05 — The sky and the cutaway are shader work on the shared materials

Agent A2. Two things that would normally cost draw calls are done inside the
materials the flat already shares.

The sky behind the building is one clip-space quad with a three-stop vertical
gradient and a gentle vignette, driven by the same `TIME_OF_DAY` keys as the
sun. One mesh, no texture, no post-processing pass.

Furniture between the camera and the player is dithered away rather than
faded. Fading a prop would mean giving it its own material, and therefore its
own draw call, since the flat shares one material per colour; an ordered
dither inside the shared Lambert shader costs nothing, clears walls as
readily as wardrobes, and reads as a deliberate cutaway. The tuning is
`CUTAWAY` in `packages/content`; the uniforms are written once a frame by
`scene/lighting/Cutaway.tsx`.

Consequences: a dissolved prop still casts its shadow, because the shadow
pass uses three's own depth material; and any future material for the flat
must be created through `materialFor`, or it will not take part in either.

## 2026-12-05 — Room codes are four consonants, and the server mints them

Agent A4. A flat is shared by a code a player can read down a phone line, so
the alphabet is `BCDFGHJKLMNPRSTVWXZ`: consonants only, which means no code can
spell a word in any language that uses vowels, and I, O, Q and Y are dropped as
look-alikes for 1, 0 and each other. Four letters give 130,321 codes, which is
far more than one demo needs and short enough to say out loud. A deny list
catches the handful of consonant clusters that still read badly.

The policy lives in `packages/shared/src/roomCode.ts` so the server can refuse
a code it would never have issued: without that check a client could reach the
matchmaker directly and open rooms under codes of its own choosing, including
ones it could then guess. Minting uses the platform's cryptographic random
source on both sides, never `Math.random`.

## 2026-12-05 — Every sound is generated, not downloaded

Agent A4. The plan was Kenney's CC0 packs. The download was refused (403, and
the retry was blocked), and the rule is "no licence, no download", so all nine
sounds are synthesised instead by `tools/audio/make-sounds.ts`: footsteps in
two gaits, the fridge opening and closing, the emote pop, the button tap, the
success chime, the error thud and a soft room tone. They are deterministic
(same input, same bytes), owned by ROOMATE, 92 KB in total, and logged in
`ASSETS.csv`. If a nicer CC0 set becomes reachable later, the sound bus takes
files by id and nothing else has to change.

## 2026-12-05 — The server ships as a Dockerfile, the client as static files

Agent A4. The game server holds websockets, so it is a long-lived Node process
on Railway, built from `apps/server/Dockerfile` (multi-stage, Node 22, pnpm
workspace aware) with `railway.json` for the health check and restart policy.
The client is static output on Vercel with `vercel.json`. The two meet through
one variable, `VITE_SERVER_URL`, baked into the client at build time, and one
server-side `ALLOWED_ORIGINS` allowlist that the websocket upgrade checks. No
new dependency: the Dockerfile uses the same pnpm and tsc the repository
already uses.

## 2026-12-05 — The protocol carries every interaction verb and the clock's own phases

Agent A4, at A3's request. `interactIntentSchema` took `open | close | use`,
which is all Flat 3B's doors and appliances need, but the interaction
catalogue in `packages/content` has twenty-six verbs, and a sheet action has to
round-trip. `INTERACT_VERBS` in `packages/shared/src/protocol.ts` now lists all
of them, and `simEventSchema`'s clock phase says `afternoon` where it used to
say `day`, matching the sim clock. The list is spelled out rather than imported
from `packages/content`, because the wire contract must not change shape when
content data does; the comment on it says where its twin lives. The server
still refuses a verb the object does not offer, so widening the schema widens
nothing a player can do.

## 2026-12-05 — One copy system: `SHELL_COPY` and `t()`, and the orphan is gone

Agent A1, at the lead's steer. The repository had two sets of player-facing
strings. `packages/content/src/copy.ts` (`SHELL_COPY` plus `t(id)`) is wired
into every screen and the HUD. `packages/content/src/copy/` — fourteen files,
roughly 480 written lines across brand, screens, empty states, errors,
loading, interactions, needs, speech, events, quests, onboarding and day-end —
was never exported from the package index, so nothing in the app, the server
or the sim imported a word of it. Two systems is worse than either, and dead
code breaks CLAUDE.md section 8.

`SHELL_COPY` and `t()` win, because they are proven in use and already carry
the stable ids a localisation layer will need. The good writing came across
before the folder went:

- The speech lines merged into `packages/content/src/speech.ts`, the live
  source the sim reads: eleven lines that the flat did not already have.
- The eight loading lines are now `boot.line.1` to `boot.line.8`, rotating
  under the boot bar, which is the first time the app has used them.
- Three empty states took the warmer second line.
- The brand, pitch, store and invite copy is not player-facing inside the
  game, so it moved to `docs/STORE_COPY.md` rather than becoming unused ids.
  When invites are built it comes back as `invite.*`.

Everything else was a weaker duplicate of a string the app already shows, so
`packages/content/src/copy/` was deleted. There is now exactly one place a
player-facing string lives, and `t()` is the only way a screen gets one.

## 2026-12-05 — Room warmth is painted, not lit

Agent A2. The flat has one sun and one hemisphere, and that is the whole
light budget. A room that should feel cooler than the one next door gets
`warmth: 'warm' | 'cool'` in the apartment data, which picks the colour of
anything painted in it: the pools under its lamps and window, and a faint
wash over its floor. The kitchen, bathroom, laundry nook and balcony are
cool; everywhere people sit is warm.

Nobody should add a second fill light to solve this. Adding one costs every
merged mesh in the flat a second lighting pass, which is the budget the merge
exists to protect.

The night city behind the flat is drawn in the backdrop shader from `SKYLINE`
in `packages/content`, matching the shell's `NightCity`: two rows of flat
roof silhouettes that darken the sky behind them, dissolve into haze towards
the bottom of the frame, parallax a few pixels against the camera and light
their windows as the sun goes down. It is part of the same quad as the sky,
so the whole backdrop is still one draw call.

## 2026-12-05 — The household AI: utility scoring, a grid, and no purse

`packages/sim/src/ai` decides what the three roommates do. Four choices worth
not re-litigating:

**Utility scoring, not a behaviour tree,** as `docs/technical/AI_SIMULATION.md`
argues. Each goal scores `need pressure × schedule bias × personality weight ×
mood × feasibility − switching cost`, and the choice is made among the top
three with the seeded RNG so three raccoons in one state do not do one thing.
Scores are raised to `AI.pickSharpness` first: at a plain weighting the
second-best option wins far too often, and a seven-hour sleep is an expensive
coin toss.

**A baked navigation grid with breadth-first search, not hand-authored
waypoints.** The design document names the grid as the first thing to cut, and
in a flat this small it is right about the cost. It is wrong about the risk:
the flat is being redressed daily, and a graph of hand-placed coordinates goes
stale the moment a sofa moves. The grid is sampled from the same `isWalkable`
the player's collision uses, so it cannot disagree with the walls. One
`Uint8Array` of 48×36 cells, baked once per apartment and cached.

**The grid is sampled at the full collision radius.** Sampling wider opens
doorways that furniture has narrowed, which only moves the failure from the
search to the wall.

**Roommates never touch the household purse and never count as the player's
chores.** They tidy, cook, sleep and clear the washing up, which moves
cleanliness and clears a mess, but `applyAgentInteractionToHousehold` applies
nothing else. Letting them earn would have the rent quest win itself while the
player watches television.

A chair now gives back one point of energy per fifteen minutes rather than
five. For a player that is noise; for a roommate left alone it was a perpetual
energy machine, and the flat never went to bed.

---

## 2026-12-05 — The character stage (A2)

**The raccoon stands in a studio, painted in two shaders, not in a post
pass.** The character test is the founder's gate, so the stage behind him is
a graded sweep with a centre of light, and the floor under him carries a pool
of light and a two-lobe contact shadow and then runs out of alpha before it
runs out of geometry. Both are one mesh each with a raw `ShaderMaterial`, on
the same clip-space-quad machinery the sky behind the flat uses
(`scene/lighting/screenQuad.ts`, now shared by both). No post-processing pass
and no second render target: on a mid-range Android either would cost more
than everything else on the screen put together.

**The drei `ContactShadows` under him is gone.** It rendered the model a
second time into a depth target every frame and then painted a dark green
smudge that was invisible against a dark panel. The shadow is now part of the
ground shader: no second pass, and it can be tuned to tighten at the toes and
spread away.

**Metal gets a 64×32 environment we generate ourselves, not an HDRI.** Gold
with nothing to reflect renders black. An HDRI would be a download, a licence
line and a megabyte on a phone; the stage writes an equirectangular texture
from the sweep's own colours with one warm lobe where the rim light stands and
blurs it once through `PMREMGenerator` at load. No new dependency.

**Fur, gold and glass are sorted per pixel out of one baked texture.** Every
generated raccoon is a single mesh with a single material, so the chain and
the sunglasses were being shaded as fur. Roughness and metalness are now
derived in the shader from the baked colour. The rule is per character
(`STAGE_MATERIAL.wearsGold`, `wearsShades`): brown fur is dark orange and sits
in gold's hue band, the Freeloader's T-shirt is yellow cloth, and the
Bill-Payer's trousers are the same near-black as a lens. Three materials with
one `onBeforeCompile` need `customProgramCacheKey`, or three uses one shader.

**The generated idle clip is damped, not replaced.** The Meshy "relaxed idle"
turns the hips through 350 degrees, so once a cycle the raccoon had his back
to the camera. The hips and the chest are slerped back towards the pose the
file was authored in each frame, keeping `STAGE_IDLE.bodyTurn` of what the
clip did. Decomposing the rotation into Euler angles and scaling the yaw was
tried first and is wrong: the hips carry a large baked rotation and the
decomposition goes singular exactly when the clip swings hardest.

**The turntable rocks, it does not spin.** A full turn would make the four
angle buttons on the character test meaningless and would hide his face half
the time. It swings `STAGE_SHOW.turntableRadians` either side of whatever
angle the screen asked for.

**Three characters, three stances, no new animation.** A handful of bones are
bent off the shared clip every frame (`STAGE_POSES`), so the clip still
breathes and swings underneath and only the silhouette changes. Three more
generated clips would have been credits, three more downloads and three more
things to keep in step.

**The title's backdrop is a baked still of the real flat.** The cartoon
skyline is gone from the full-screen variant. It is a 35 KB WebP rendered from
the actual apartment scene (`?room&hours=19&distance=17&focus=5.2,3.4`),
softened and warmed. It is baked and not live on purpose: the title already
runs a WebGL canvas for the raccoon in front of it, and a second context
behind him would put the whole flat's draw calls on the first screen a phone
ever paints. Rebake it when the flat changes.

**The cutaway tube is a cone, and thin geometry leaves the dither behind.** A
straight tube from the camera to the player's chest misses what sits below
the line of sight, so it now widens towards the camera
(`CUTAWAY.nearFlare`). Leaves keep no ghost and skip the floor ease
(`CUTAWAY.leafSolid`), because a half-dithered leaf reads as holes punched in
the mesh rather than as a cutaway.

**Bedroom B and the laundry nook were sealed, and the furniture moved.**
Baked at the real body radius, no route of a raccoon's width existed into
either. Bedroom B: the wardrobe stood shoulder to shoulder with the bed
across the room's only opening, and is now against the south wall. Laundry:
the nook is 2 m by 1 m and the walls take a third of that, so the old machine
filled it corner to corner; it is now an under-counter size in the west
corner, and the shower moved half a metre down the bathroom so the way
through is a doorway's width. `packages/sim/src/ai/reachability.test.ts`
fails if any room is ever sealed again. The body radius was deliberately not
touched: it is shared by everything that moves.

**5 December 2026 — depth comes from light, not from a heavier edge.**
`--shadow-card` was a hard bevel alone, which reads as a sticker with a black
bar under it. It is now bevel plus a soft ambient blur, and the scale gained
`--shadow-ambient`, `--shadow-press` (inset, for controls that sink),
`--sheen` (the moulded top light) and `--focus-ring`. This is the founder's
note about heavy edges made systematic, and it is deliberately the opposite
of removing the ink outlines: those are the app board's own language and they
are what separates a bright control from the bright 3D flat behind it. We
softened depth, not edges. No contrast ratio documented in `tokens.css` was
changed; `Button`'s `danger` fill moved from `--c-coral` to `--c-coral-fill`,
which the token comments already name as the value where cream text clears
4.5:1 (4.93, against 3.57 before).

**Hover is gated behind `@media (hover: hover)`.** On a phone a tapped
control kept its hover state until something else was touched, so the last
thing you pressed looked permanently live. ROOMATE is touch first; hover is
a desktop affordance and now only exists where there is a pointer.

**The verb sheet lists everything in reach, not the nearest object.**
`interactablesInRange` always returned every object within reach, and the
sheet used only the first. Standing at the fridge, the cooker, counter, sink,
cupboard and kettle were all an arm's length away and invisible. The sheet
now groups by object, nearest first. This is why every kind that offers a
verb must also have an entry in `OBJECT_LABEL`: a group without a name
renders as a list that lost its heading, and a test enforces it.

**A kind may claim each verb only once.** `findInteraction` resolves a
(kind, verb) pair, so a second entry claiming the same pair is unreachable
for ever. With 28 interactions that was obvious by eye; with 76 it is not,
so `interactions.test.ts` enforces it. The practical effect is good: the
fridge reads open / raid / eat / check / tidy rather than five shades of
eat, and the player is never offered the same idea twice.

## 6 Dec 2026 — the deployed build carries no source maps

`vite.config.ts` has always built maps with `sourcemap: 'hidden'`, so a browser
never asks for one. They still landed in `dist`, though, which meant every
deploy shipped 8.2 MB of readable source that anyone could fetch by guessing a
filename, for a 12 MB upload instead of 3.7 MB. Nothing consumes those maps
yet: Sentry is a later stage.

So `pnpm build:web` is now the single command that produces a deployable tree.
It runs `pnpm build` and then deletes `dist/**/*.map`. `vercel.json` calls it,
and so does the demo zip, so what is tested locally is byte-for-byte what the
host serves. Keep `sourcemap: 'hidden'` in the Vite config: the maps are still
written locally for stack traces, and when Sentry arrives it uploads them from
there instead of the public host.

## 6 Dec 2026 — the raccoon's facing is a constant, not a measurement

The founder sent a screenshot of the title with The Boss turned about fifty
degrees off camera. The cause was not the angle: it was `measureTurnOffset`.

That function sampled the hips' heading on the frame the model was seated,
_after_ the mixer had run, and froze the result as a permanent offset. The
generated idle clip swings the hips through roughly 350 degrees, so what it
actually measured was wherever the clip happened to be on frame three. A
sweep of twelve angles rendered the same value facing camera on one run and
facing the back wall on the next.

It was also measuring the wrong thing. The stabiliser in `applyPose` pulls the
spine 97% of the way back to the rest pose every frame, so the settled body
direction is already a constant of the file — it does not need measuring at
all, and subtracting the clip's current deviation from it only added noise.

So `measureTurnOffset`, `flattestAxis` and `headingOf` are gone, and both the
stage and the world rig now add `STAGE_FACING[characterId]` directly. With the
turntable frozen, a sweep from -0.1 to 0.4 radians put square-to-camera at
exactly 0, which is what `STAGE_FACING` already held: the constant was right
all along and the measurement was overwriting it. Repeated renders of the same
value are now identical, which they were not before.

`CharacterRig` had papered over the same bug by winding the mixer to a fixed
0.2 s before measuring. That made it repeatable but still wrong, and it is
gone too.

The turntable drops from 0.24 to 0.16 radians. The rock is there so a product
shot has life, but at 0.24 he spent part of each cycle 14 degrees off square,
which is where "not looking at me" starts. At 0.16 he reads as facing the
player throughout.

## 6 Dec 2026 — saying hello is a button, not a distance

The opening quest, "Meet the Roommates", is the first thing the game asks a
new player to do, and it went through three broken versions in one day.

First the counter behind it was never incremented at all: the quest read
`roommatesMet` and nothing ever wrote it. Then proximity wrote it — and the
flat's four spawn points sit within a metre of each other, because the
entrance hall is the one place the apartment data guarantees is clear, so the
quest finished before the player had taken a step. Then a hysteresis gate
fixed that: a roommate could only be met once he had been more than
`greetMetres` away, so the spawn huddle introduced nobody.

That third version is the one worth writing down, because it passed its unit
tests, passed an integration test against the real household AI, and still
failed in the browser. Driving the real flat and logging the distances the sim
itself sees, the player reached **7cm** from a roommate and the quest did not
move. The closest approach _while that roommate already counted as "apart"_
was **2.09m**, just outside the 2.0m radius. The rule needed an approach,
separate, approach-again sequence. Over ten sim hours of wandering that
happens on its own; in the thirty seconds a founder spends in the demo it does
not.

So greeting is no longer inferred. `greetablesInRange` answers one question —
who could you say hello to from where you are standing — and the HUD puts the
nearest one on a jade button above the gold action button, named. Pressing it
is the greeting.

This is better than a tuned radius for three reasons. Nothing happens without
the player, so the quest can no longer complete itself and no hysteresis gate
is needed to say so — `farFrom` and the `apart` set are gone. The quest copy
becomes literally true: it asks the player to say hello, and the player says
it. And it matches the rest of the flat — everything else you do here is a
verb on a button, and a roommate should not be the one thing that happens to
you.

Be precise about what that does and does not fix, because an earlier draft of
this entry overclaimed and a reviewer caught it. The spawn huddle can still
finish the quest: everyone starts within a metre of the front door, so both
roommates are on the button at second zero and two taps complete it before
the player has walked anywhere. What has changed is that the two taps are
his. The huddle itself is a separate open problem, recorded in `docs/TODO.md`
and with a recommended fix in `docs/IDEAS.md` — start each roommate at their
own bed — which is not taken here because it changes the first ten seconds
the founder sees.

One consequence worth writing down: a sleeping roommate is not offered, since
standing over an unconscious raccoon and having him greet you brightly tells
a player that nobody is really in there. That makes the opening quest depend
on the cast's sleep schedule, and the Freeloader is in bed at nine, when the
demo starts. The rule is right; the schedule needs to meet it.

The cost is one more button in the thumb zone. It goes above the action
button in the same grid, as a night pill with a jade icon, so a person never
hides the kettle and never looks like one.

It was a filled jade pill first, which was wrong twice over. Cream on
`--c-jade` is 3.14:1 where this project holds itself to 4.5, and `tokens.css`
already says so — `--c-jade` is an accent for a dark surface and
`--c-jade-fill` is the one that carries cream text. It also read as bolted
on: the concept board keeps exactly one saturated fill, gold, for the primary
control, and distinguishes its social actions with a coloured icon on a dark
pill. Two filled pills stacked at the same size in one corner is two
primaries, and the newer one was the muddier. On a night surface the label
measures 12.93 and the jade icon 4.11, over the 3.0 a non-text element needs,
with each jade token doing the job the palette gives it.

## 6 Dec 2026 — the server mints room codes, and only opens houses under its own

**Decided:** `POST /rooms` is the only way a house comes into being. The
server mints the code there, holds a short-lived reservation for it, and
`HouseRoom.onCreate` refuses any code it cannot claim. The browser no longer
mints codes, and the client opens a flat by asking for one and walking in by
room id rather than calling `joinOrCreate`.

**Why:** the per-address create limit on `POST /rooms` was guarding a door
that was not the only door. A client can reach Colyseus's matchmaker
directly, and `joinOrCreate` with any well-formed code made a house under it.
Measured against the running server: eight varied codes in eight requests
produced eight live houses, and the limit was never consulted. The room cap
bounds that at 250 houses, each ticking a simulation at 20 Hz, after which
real players are told the building is full. One script, one second.

Verified after the change on the same server: the same eight requests
produce nought houses, a host opens exactly one flat, a friend still joins it
by code, the lookup still answers, and the per-address limit still bites at
twenty creates a minute.

**The cost:** opening a flat is two round trips instead of one, and the
client needs the server reachable over HTTP as well as WebSocket — it already
did, for the code lookup. A second server process would mint codes its
neighbour would refuse, so going multi-process means moving the reservation
into Colyseus's presence store. That is recorded in `docs/TODO.md`.

**Also decided:** one house per attempt is held in a ref, not a `useMemo`.
StrictMode re-runs a memo in development, which was harmless for the pure
mint this replaced and not harmless for a POST: measured, the host opened two
flats and abandoned one for the server to dispose. A ref survives the
double-mount.

## 6 Dec 2026 — the installed game is not locked to portrait

`manifest.webmanifest` asked for `"orientation": "portrait"`. A web app
manifest has one orientation for every device, so that setting does not say
"portrait first on phones" — it says "portrait only, on a tablet as well".
CLAUDE.md section 3 requires iPad landscape at 1180x820 to work well and to
use the extra room, and the layouts for it exist and are tested at that size.
An installed copy on an Android tablet would never have reached them.

Decision: `"orientation": "any"`. Portrait stays the design target for
phones, where it is the first size every change is built and tested at; the
manifest simply stops forbidding the landscape layouts we already ship.

The trade, stated plainly: an installed copy on a _phone_ may now be rotated
into landscape, roughly 844x390, where the wide breakpoint applies in a short
window. That is untidy; a tablet that can never leave portrait is a
requirement broken.

**Neither state could be verified here.** Installed-PWA orientation is a
device behaviour and this container has no device. This needs ten seconds on
a real tablet and a real phone before launch, and it is in `docs/TODO.md` as
such.

## 2026-12-06 — The day starts at two in the afternoon, and saying hello reaches three metres

Three changes, one problem: the first thing ROOMATE asks a player to do could
not be done.

**The start hour moves from 09:00 to 14:00** (`CLOCK.startHour`). The opening
quest is "Meet the Roomates", greeting is a verb the player presses, and a
sleeping raccoon is deliberately not greetable. The Freeloader sleeps until
noon. At a nine o'clock start the quest was therefore impossible for the
first twenty real minutes of a session — longer than any demo. Two in the
afternoon is the first hour all three are awake and the first hour the
Freeloader is up and doing nothing, which is exactly who he is.

What was tried first and rejected: giving the Freeloader a short morning
band so he is up at nine. It broke two tests in `packages/sim`
(`agents.test.ts` "keeps the three on their own hours" and `schedule.test.ts`
"keeps the three roommates on different hours"), because the cast's hours are
deliberately staggered and the morning is the Bill-Payer's. The schedule was
right; the start hour was wrong.

The consequence, and it is a real one: **nobody now sees Flat 3B in the
morning light at the start of a session.** A session begins in flat
afternoon sun, reaches dusk after about six real minutes and night after
twelve. The morning only arrives if a player stays through a whole day. If
the founder wants the first frame to be morning, the fix is the Freeloader's
schedule plus the two sim tests, not this line.

Ten sim hours are left before the day turns, which is twelve to fifteen real
minutes of play — unchanged by the frame-rate work below, because the day is
real-time driven and was never frame-count driven.

**Greet reach moves from 2.0 m to 3.0 m** (`INTERACT.greetMetres`). At two
metres a roommate crossing the room put the Say Hello button on screen for
about a second, which is not a button, it is a reflex test. Measured in the
browser at three metres, both greetings land 2.4 s and 4.5 s after spawn.

**The quest target moves from 3 to 2** (`quests.ts`, `meet-the-roommates`).
The flat holds three raccoons and the player is one of them, so three was
unreachable by exactly one. The condition line says "the other two" now, so
the number on screen and the number in the data agree.

All three are proved by `tests/e2e/opening-quest.spec.ts`, which presses the
real button in a real browser.

## 2026-12-06 — Shop items change the simulation, and the rules live in the sim

Owning a thing did nothing: the shop took coins and the inventory counted
tins. Three consumables now have effects — noodles fill hunger, coffee gives
energy back and a little sanity, the biscuit tin is mostly comfort — and the
decision is where each piece lives.

The numbers are in `packages/content` (`SHOP_ITEMS[].use`), the rule is in
`packages/sim` (`items/useItem.ts`), and neither knows about React. The rule
refuses three things on purpose: nothing held, a keepsake rather than a
consumable, and a need that is already full — spending your last pot of
noodles for no change is the kind of thing a player does not forgive.

They are used **in the flat**, from the pause sheet, not from the Inventory
screen in the shell. A need only exists while a day is running, so a Use
button in the shell could only delete the item; the Inventory now says what
each thing fills and where it is used instead. The effects are deliberately
smaller than the flat's own interactions, so the shop is a convenience and
never the efficient way to live.

The intent goes through `GameApi` like every other intent, and the flat
answers through the store (`GameState.itemUse`) rather than returning a
value, so a server-backed implementation needs no new shape.

## 2026-12-06 — The per-frame clamp is a stall guard, not a speed limit

`localGame`'s loop has always driven the sim with real elapsed seconds, so a
ROOMATE day is 36 real minutes at any frame rate above the clamp. The clamp
itself was `1/10` of a second and was doing two jobs: guarding against a tab
that had been hidden for ten minutes handing the sim a 600-second step, and,
accidentally, capping the clock below 10 fps.

Split in two. The loop resets its stopwatch on `visibilitychange`, so coming
back from a hidden tab costs nothing, and the clamp moves to
`CLOCK.maxFrameSeconds` (0.25 s) as a stall guard only. Time past the clamp
in one frame is dropped and never replayed, so below about four frames a
second the clock still runs slow — a chosen trade, written where the number
is. Our floor is 30 fps, where a frame is 33 ms and nothing is clamped.

Measured in this container under software rendering, at about 8 fps: before,
92.5 real seconds advanced the clock 46 sim minutes (75% of the 61.7 it
should be); after, 92.2 real seconds advanced it 61 sim minutes (99.3% of
61.4). `packages/sim/src/clock/stepper.test.ts` is the guard: the same wall
clock at 60 fps and at 30 fps must land on the same hour.

## 2026-12-06 — The coin chip goes to the shop, and now says so

The trailing button on the coin chip was a plus labelled "Get more coins".
It opens the shop, and the shop only spends coins — its own empty state says
the shelves are bare until Season 1. So the control promised something it
could not do, twice over, and Lane B flagged it twice.

Coins are earned in the flat: chores pay, and the day's recap pays out a cut.
Adding a second earn path reachable from the home screen would have meant
either a stub or a new economy, and the economy is settled. So the chip tells
the truth instead: the plus is now the shop's own mark, and the label is
`coins.shop.open`, "Open the shop". `copy.ts` also carries
`coins.earn.where` — "Coins come from chores in the flat" — for the screen
that wants to say where they do come from.

## 2026-12-06 — A need bar changes at the simulation's own thresholds

The bar used to throb below 20%, a number that existed only in the component
and matched nothing. The simulation already has two edges in
`NEEDS`: `complainBelow` (25), where the raccoon starts complaining, and
`criticalBelow` (10), where the need costs sanity every hour. The bar now
reads those, so what the player sees changes exactly when the game starts
charging them.

Three signals, on purpose, because one is not enough: colour (amber, then
red), a warning mark beside the label, and a slow breath. High contrast
flattens the colour, a colour-blind eye loses it, and reduced motion removes
the breath — in each case two signals are left. A screen reader gets the word
instead: "Hunger, low".

Crossing a line also plays `needLow` once, a soft two-note fall, a fifth
lower at the critical edge, with a tick of haptic. Once per crossing, never
on the way back up, never on a loop: an alarm that repeats is an alarm
players learn to mute.

## 2026-12-06 — The day's ending sounds like the day

The recap played `feedback('goal')` on arrival whatever had happened, so a
day graded D got the same celebration as one graded S. A flourish over a
failed day reads as mockery.

`audio/dayGrade.ts` picks the sound from the grade: `dayGood`, three notes
walking up, for S, A and B, lifting slightly with the grade; `daySoft`, the
same shape walked down, lower and quieter, for C and D. Neither is a buzzer —
the flat is still standing, and the recap's own copy already carries the
judgement.

## 6 Dec 2026 — the nearest object is marked by the room, not by a third label

The nearest interactable had three marks on it at once: the ring `FocusRing`
lays on the floor around it, the gold action button in the thumb corner
naming both its verb and its name, and a gold pip over its head from
`WorldTagLayer`. The pip was the third telling of one sentence — and because
the nearest object is usually the floor the raccoon is standing on, it landed
on the character. At 360 and 820 wide the pip for "the rug" sat squarely over
The Boss's head: the one character on screen, covered by a tag for the floor
under his feet.

Decision: `WorldTagLayer` draws everything in reach _except_ the nearest. The
ring says which object, the button says what will happen to it, and the pips
say what else is there. `nearby` arrives sorted, so this is `slice(1, …)`.

Two things not to redo. The pips are distinguished by opacity and never by
scale: an earlier version set `transform: scale(0.82)` in the stylesheet and
it never once applied, because `TagProjector` writes `style.transform` on the
same element every frame to place it and an inline style beats a class rule —
and scaling was the wrong answer regardless, because §6 sets 44px as the
floor for a touch target and 0.82 of 44 is 36. And the de-clutter clearances
belong to the pip, not to a label: they were 110 x 34 from when a tag was a
120px pill with words in it, which treated two objects 60px apart as
overlapping and lifted the second 68px off the thing it pointed at. They are
`WORLD_TAGS.clearX/clearY` in content now, with `maxPips` and the emote
height beside them.

## 6 Dec 2026 — 503 means the building is full, and nothing else does

`HouseRoom.onCreate` refuses at `MAX_ROOMS`, and it has to: it is the only
check that sees two simultaneous creates. But its throw reached `POST /rooms`
as an ordinary failure and went out as a 500, which `houseRefused` in the
client renders as "the house server did not answer. Check your connection" —
so at a full building every player was told their own network was broken and
offered a Retry that could not work.

Decision: the create route checks the cap itself and answers 503, which the
client already maps to "the building is full". The room keeps its check as the
backstop for the race. Code exhaustion after eight collisions, which used to
answer 503, now answers 500: those words are spoken for, and the two are not
the same event. `MAX_ROOMS` is exported from `HouseRoom.ts` so one number
serves both checks.

Verified by patching a build's cap to two: the third create answered 503 with
the true message and `/health` still reported two rooms.

## 6 Dec 2026 — a host's Retry rejoins their flat instead of opening another

`rememberRoomInUrl` writes the room code with `history.replaceState`, which
moves the address bar and nothing in React, so `NetProvider`'s `code` prop
stays null for the host for as long as they play. Retry bumped `attempt`,
which asked the server for a _new_ flat and walked the host into it, leaving
the friend alone in the first one.

Decision: the provider remembers the code the server reported and a retry
rejoins it by the same path a friend's join takes, including the lookup that
tells "gone" from "full". A `roomNotFound` failure forgets the code, so a
flat that really has been disposed costs one more press rather than looping
on a dead door. The host rejoins as an ordinary member, not as host, which is
correct: the friend standing in the flat has been there the whole time.

## 6 Dec 2026 — the dev-only screens are a tool, not dead code

`apps/client/src/ui/gallery/` is not in `vite.config.ts`'s `input` map, is not
routed and is not asserted by any test, which makes it look like dead code
under §8. It is not: it is the component gallery, reachable only under `vite
dev`, and it is where flourishes are reviewed frame by frame without driving
the whole game to reach them. The same is true of the `?room=`, `?recap=`,
`?error=` and `?play=` query routes in `App.tsx`, each gated on
`import.meta.env.DEV`.

Decision: they stay, and they stay out of the build. Written down because a
reviewer has now flagged the gallery as dead code once, and because the
gating is what keeps it honest — none of it ships, so none of it is a screen
a player can reach.

## 6 Dec 2026 — four pictures, chosen from the object's id

Every `picture` in the flat drew the same two bands, a pale sky over a dark
hill, scaled to whatever the wall gave it. Two of them hang a pace apart in
the living room, which is the one place a player stands and looks, and the
same picture twice does not read as a choice.

Decision: four canvases in `scene/props/kinds/walls.ts`, chosen by hashing
the object's id, so a wall always hangs the same picture and nothing depends
on render order or on `Math.random`. Each is bands and blocks stated as
fractions of the mount, in colours the flat already pays a draw call for, so
the merge is untouched. With four ids and four canvases the living room's two
differ; the bedroom's repeats the living room's, which no camera sees at
once.

## 2026-12-06 — One gold per screen in the flat, and the wheel is not a house

The action wheel's centre button carried the **House** icon, which is the
icon for going home and sits six pills away from a tab called Home. It also
made a second saturated gold circle next to the gold contextual action pill,
against the 5 Dec decision that a screen has one primary.

The icon is now `Sparkles` — "what can I do here" — and the centre takes a
new `centreTone="night"` on `RadialMenu`, which keeps the shape, the bevel
and the press travel and gives up the colour. The gold stays on the action
pill, because that is the thing the game is asking for: it changes with
where the raccoon is standing, and the wheel is a menu of other verbs.
`centreTone` defaults to gold, so no other caller changes.

## 2026-12-06 — The projector publishes, the interface reads

The off-screen arrows found out where a roommate was by running
`document.querySelector` for the nameplate and a regular expression over its
inline `transform`, once per roommate per frame. Measured in the flat over
three seconds: **58 `plate-` queries across 29 frames, two a frame, forever**.
Worse than the cost, it was silent: change how `TagProjector` writes that
string and the arrows stop, with nothing thrown and nothing logged.

`apps/client/src/overlay/placements.ts` is now the one number the two ends
share — the projector has the camera and already works it out, the interface
owns the elements, and `overlay/` belongs to neither. A reader gets null
rather than a stale point, because an element that has gone is not an
element at 0,0. One mutable record per id, reused every frame, so sixty
frames a second allocate nothing. After the change the same measurement
reads **0**.

## 2026-12-06 — The in-flat tab bar keeps its place and gains its gap

A reviewer found the bottom tab bar cut off at iPad landscape and desktop
and asked whether a horizontal strip is wrong at those sizes. It is not: the
bar is only ever drawn at 1000px and wider, it is where the founder's HUD
board puts it, and at 1180px it has 830px of clear room between the thumb
stick and the action cluster.

The bug was `bottom: 0`. Portrait never showed it because the bar is not
drawn at portrait widths at all, so the row had only ever been seen in
landscape, where `--safe-bottom` is zero and the panel ran flush into the
window: no bottom corners, and each pill's chunky under-edge clipped. It now
sits at `calc(var(--safe-bottom) + var(--s-3))`. Measured before and after at
both sizes: 0px below the bar, then 12px.

## 2026-12-06 — One display locale, named once

Numbers, percentages and lists are formatted through
`packages/content/src/numbers.ts`, which exports `DISPLAY_LOCALE = 'en'`
and `formatNumber`, `formatPercent` and `formatList` over `Intl`. Nothing
else in the client names a locale, and `money.ts` reads it from there
instead of passing `'en'` itself.

This is a decision, not a placeholder: ROOMATE launches globally, and the
thing that breaks in another language is never the paragraph a translator
can see — it is `3 of 4`, `${value}%` and `a, b and c`, which are English
punctuation wearing a number's clothes. One constant means the day the
second language arrives there is one line to change and a scan
(`screens/copyCoverage.test.ts`) that fails if anyone adds a second.

## 2026-12-06 — A failed save is told to the player, once

Three save failures used to happen in silence: storage refused outright
(private mode, a locked-down phone, a full disk), a stored file that no
longer parses, and a week where some days read and some do not. The game
kept playing, which is right. The player was never told, which is not:
they would have found out tomorrow, by its absence.

`state/saveHealth.ts` collects the issue from whichever store hit it, and
`screens/parts/SaveNotice.tsx` says it once per session in one friendly
line — "This browser is blocking saves. Tonight will not be kept.", "Your
old save could not be read. This one starts fresh.", "Some days of your
week could not be read, so they went." Nothing is blocked and nothing is
retried behind their back: a save problem is a fact about this session,
and the player decides what to do with it.

## 2026-12-06 — A refused flat says which of the three things went wrong

The house server can refuse to open a flat for three different reasons,
and until today two of them reached the player as the third. 429 is the
per-address create limit. 503 is a full building. 403 is the server not
recognising the page's address at all — `ALLOWED_ORIGINS` unset, stale,
or missing the domain we just deployed to.

Only 429 and 503 had words. 403 fell through to "The house server did
not answer. Check your connection." with a Retry button. That is a
deployment mistake, presented to every player as their own broken wifi,
offering them an action that can never work. It now has its own
sentence, and `canRetry` is false, because no amount of pressing mends
an environment variable.

The full building had a second way of arriving as the same wrong
sentence. The route's cap check is racy on purpose and the room's
`onCreate` is the backstop; the backstop threw a plain `Error`, which
came out of the route's catch as 500. It is a typed `BuildingFull` now,
and the catch maps it to 503. Honest note: the race could not be
reproduced — twelve creates fired in one tick against a cap of two gave
two 200s and ten 503s both with the fix and with it patched out. This is
insurance against a path that has been read and not seen.

## 2026-12-06 — The network harness is not part of the game

`/net.html` is the two-browser end-to-end test's driver. Its own header
calls it a stand-in for the start screen. It was in the production build
input, so it shipped with the game: a developer page, with hand-typed
strings and no finish, on the live site for anyone with the URL.

`build:web` — the command Vercel runs — now sets `ROOMATE_HARNESS=off`
and the page is left out. A plain `pnpm build` still includes it, so the
suite can drive a real production build locally. The deployed output is
3.9 MB with one HTML file in it.

The cost is that the locally tested production build is not byte-identical
to the deployed one. It differs by one page that the game never links to.

## 2026-12-06 — The flat was rendered a fifth darker than the palette it was painted with

Measured, not guessed. Modal colours on lit surfaces: the pale upper wall
came out `#93957f` (luma 146) and the cap rail `#a6a78d` (164) against
reference 04's wall greens `#99b48b` to `#a4bd95` (167-177).

The first reading of this was that the palette itself was too dark, and
it was wrong. It came from measuring `apps/client/src/styles/tokens.css`,
which an older decision line claimed mirrored the scene palette. It does
not, and nothing in the 3D view has ever read a CSS token. The file that
paints the room is `packages/content/src/palette.ts`, and its
`wallGreen` `#90b082` (161) and `floorWood` `#b3a498` (167) sit within a
few points of 04's own. The room was painted to match the reference and
then rendered too dark to show it. The stale line has been corrected
where it sits.

So this was a render bug, not a palette question, and it is fixed rather
than deferred: `LIGHTING.exposure` 1.08 to 1.4. Tuned by rendering the
flat at 1.08, 1.25, 1.40 and 1.55 and measuring the same surfaces each
time — at 1.4 the cap rail reads 186 and the pale wall 166, inside the
band 04 occupies; at 1.55 the floor goes chalky and the greens lose their
warmth. Looked at, not only measured.

The sun, fill and contact shadow are deliberately untouched. Raising them
(fill 1.45, sun 1.35, shadow 0.30) was tried first and measured at a 3.5
per cent lift across every surface, which is not what a fifth of a stop
looks like, so it was thrown away.

This changes every frame of the game. It is the one change tonight that
the founder should look at first, and it is one number to put back.

Renderer exposure now lives at `LIGHTING.exposure` in `packages/content`
rather than as a bare const in `HouseScene`, because §8 puts tuning
numbers there and its old comment already said so.

## 2026-12-06 — The world is addressed as a path, and a district is grown from a seed

A new package, `packages/world`: pure, no I/O, no three.js, and no imports
from `apps/`. It depends on `packages/sim` for one thing only, the seeded
mulberry32 RNG, because a district has to grow identically on every device
or two players are not standing on the same pavement. `packages/content` is
a dev dependency, for the tests, and never a runtime one — content may not
import the world, or the two make a cycle, so the seed city's data declares
its ids as plain strings and `worldGraphFrom` validates them on the way in.
No third-party dependency was added.

Three decisions inside it worth recording, because they will look arbitrary
later.

**The address is nine levels and the depth decides the kind.** `world →
country → city → district → block → building → floor → unit → room`, written
as a slash path. `parentOf` is a string operation; there is no lookup table
and no registry to keep in step. The alternative, a four-field `PlaceKey` as
`01-ARCHITECTURE.md` proposes, is this with five levels left out, and the
founder's directive asks for the deeper hierarchy.

**A district is data, not art.** Four kilobytes of description — a grid, lot
sizes, a weighted building mix, a palette, landmarks and dressing densities —
grow 119 buildings. Measured: 21 draw calls, about 40,000 triangles, four
geometries, zero textures and zero downloaded bytes, because the kit is
procedural boxes built at runtime exactly as the flat's props are. Hand-placed
art could not hold the 8 MB first load with a city in it, let alone a world.

**Level of detail runs on the block grid with hysteresis, not per building.**
A cell's instance buffers are rebuilt only when it changes tier. Without the
hysteresis a player standing on a tier boundary rebuilds a block every frame,
which is the stall the whole design exists to avoid.

Trade-off accepted: the generated street is honest low-poly massing, and a
building has no interior until the `floor` level is built out. A façade with
no door that opens is exactly what the directive forbids, so the market hall
is the first interior and the rest of the street is scenery until it has a
loop of its own.

---

## 2026-12-06 — our own words, and the model layer under the Jar

**We name everything ourselves, and no comment names another game.** The
reference screenshots are for feeling, camera, density and flow. A label that
appears on a reference and then on ours is a bug. `docs/world/NAMING.md` holds
the lexicon — the Jar, Send, Ask, the Stash, the Trail, Papers, the Den,
Mileposts, Lights Out — and the three rules behind it. The one comment that
credited another game as the source of a feature is gone, and so is the one
named national dish in the base catalogue, which belongs to a country pack.

**There is no top-up and there never will be.** The references all sell
currency for real money. Nothing in ROOMATE costs real money, so there is no
screen that sells coins, and `wallet.ts`, `banking.ts` and `shop.ts` each say
so in their own header where someone editing one file will see it.

**Papers are keys, not trophies.** Every document unlocks something a player
cannot otherwise do, has a fee in Coins, and most lapse. The references' set
is one country's real agencies; ours are inventions with no nationality, and
a test fails the build on a real country, agency or currency.

**A wallet screen gets its views from the ledger, never its own copy of the
truth.** `economy/history.ts` derives every filter, group and total on
demand, so the strip above the list cannot disagree with the balance beside
it. A test asserts the ledger's net equals the balance.

**Sending coins is guarded, and the guard that matters is the lookalike
check.** A handle one or two characters from somebody the player has dealt
with before is the oldest trick there is, and the check is two string
comparisons. Refusals stop; everything softer asks a second time with the
reason on the button.

**A level is a square curve, not a table.** `XP_BASE * (n-1)^2`. One formula,
nothing to keep in step with itself, and a test walks twenty levels in both
directions.

Trade-off accepted: all of the above is model only. None of it is on screen
yet, which is honest — the screens are another lane's, and a model with 118
tests behind it is a better thing to hand them than a half-built screen.

## 2026-12-06 — the money screens (Lane E)

**One balance, and the Trail explains it.** `profile.coinsMinor` was already
what the coin chip, the shop and the day recap read. Rather than put a second
balance beside it, `apps/client/src/state/jar.ts` holds the ledger and
reconciles: anything that moved the purse without going through the Jar — a
purchase, a chore wage, the rent — is written into the Trail as one line, so
the history can never disagree with the number above it. `reconcile` is pure
and tested, and the movement itself is `credit` and `debit` from the
simulation, so a difference that cannot be written leaves the wallet alone.

**The daily send cap is applied in the Send screen, at commit time.**
`reviewSend` is advisory: nothing downstream of it refuses a transfer for
being over the day's cap. The screen therefore asks the guard twice — once per
keystroke, to decide what it says, and once more immediately before the coins
move, to decide whether they move at all. When the server owns transfers this
belongs there too; until then this is the only gate and the code says so.

**A send to another player keeps only the sender's half.** `transfer` needs
both wallets and the client holds one. The other side is opened fresh and
discarded, so conservation, the refusals and the ledger entry are all still the
simulation's; what is missing is the recipient's copy, which is the server's to
hold. No screen moves coins by hand.

**The Jar's day comes from three places, latest wins.** The live clock only
runs inside the flat, so outside it the day is the one after the last finished
recap — and a ledger holding an entry written on day four is itself evidence
that it is at least day four. That last rule is what lets a save be seeded for
a test or a screenshot without also seeding a week of recaps.

## 2026-12-06 — the Den (Lane F)

**One progression curve, and it is the simulation's.** The client persisted
`level` and `xp` against a flat `XP_PER_LEVEL = 1000` while
`packages/sim/src/profile/progress.ts` held a tested square curve. Two curves
that can disagree is a bug waiting for the first screen that reads the other
one, so the stored `level` is gone: experience is the only thing saved, and
`levelFor(xp)` answers every question about levels. A save written by an older
build keeps its experience and has its level recomputed, which is the whole
migration. `XP_PER_LEVEL` is deleted, and `HomeScreen`, `ProfileScreen` and
the save-file tests read `levelBar(xp)`.

**Nothing awarded experience, so the end of a day does.** The curve existed
and no code ever called `addXp`, which left the level ring at zero for ever.
A finished day pays its own score as experience, once, in the same place the
day is closed — so the number comes from the simulation's reading of the day
rather than from a new rule invented for the profile.

**Light is a token swap, and day is the flat's daylight rather than paper.**
`styles/theme.css` moves the surface, edge and accent tokens under
`html[data-theme='day']` and nothing else: no component has a second
stylesheet or a second class. It is a warm green daylight, not a white
interface, because `--c-cream` is both the page's text and the on-colour of
every gold and jade fill in the kit; inverting it would have left cream text
on cream fills across ninety-nine call sites. A true light interface needs a
semantic text token through the kit first, which is logged in IDEAS.md.

**"Follow the flat" reads the sim clock, never the device.** Evening and
night are dark, because that is when the lamps go on in Flat 3B. A device
that went dark at its own sunset would disagree with the room on screen.

**A choice row opens a picker sheet, not a segmented control.** Four options
and a label like "Decide for me" cannot fit across 390 pixels without
dropping under the 14px floor. The sheet is already a side panel from 768px
up, so the tablet layout comes free.

**A row the game cannot answer for yet is not drawn.** `DEN` holds rows for
screens other lanes own (the Jar, the Trail, Papers) and for features that do
not exist (the den book, signing out). They stay in the tree and are listed in
`NOT_YET` in `screens/den/denBindings.ts` with the reason; the screen renders
neither a dead row nor a "coming soon". A test fails if a row is in neither
list, so one cannot be added to the tree and quietly ignored.

**Lights Out waits for the flat's own recap card.** Both land when a sim day
turns, and two cards at once on a 390px screen is one too many, so Lights Out
renders only once the recap has been dismissed. Whether the two should be one
card is a founder-visible call and is in IDEAS.md rather than taken here.

---

## 2026-12-06 — Lane J: the map, and travel that moves the player

**The map's four levels come from the parent's kind, not from a level field.**
A view is the inside of one place, so a country's inside is the World view, a
city's is the City view, a district's or a block's is the District view, and a
building's, floor's or unit's is the Building view. One drawing, four
questions, and `levels()` lists only the levels whose parents exist — so an
empty view cannot be reached. This is the mapping
`docs/contracts/MAP-READ-CONTRACT.md` specifies, implemented as written.

**A level opens at the broader of the kinds it covers, at the player's own
address.** The District level opens on the district they are standing in, not
on their block; the Building level on their building, not inside their flat.
A level always answers the same question and the way inwards is the same tap
everywhere.

**A view is framed by what is inside it, not by the parent's footprint.** The
flat's rooms are measured from zero while a city's districts are hundreds of
metres from the origin; framing by the children's bounding box lets one SVG
draw both without the source having to agree a convention first. The origin
travels with the view as `PlanView.origin`, which the contract does not have
to change for.

**Travel to a place with no interior lands at its door.** The market hall is a
real building with a real doorstep and no inside yet. `travelTarget` in
`packages/sim/src/travel/` walks out from the destination until it finds a
place the game can draw, summing the offsets, so the player arrives on the
street outside the hall rather than inside geometry that does not exist. No
case per building, and no pin that opens nothing.

**The fare is taken on departure and there is no cancelling after it.** A
journey you can step out of halfway makes the fare and the clock optional.
Before departure, cancelling is free and the sheet says so; after it, the
screen offers no button that would pretend otherwise.

**A journey spends every minute it was priced at, and plays out faster than
it costs.** `TRAVEL_PLAYBACK` in `packages/content` runs the wait at 0.4 real
seconds a sim minute, against the flat's 1.5, so a cab across Market Row is
under three seconds of watching and still four minutes off the clock.

**The cab's distance floor drops from 150 m to 60 m.** Market Row is 236 m
across, so at 150 m the cab was never offered anywhere in the world that
exists and the only priced journey in the game was unreachable. At 60 m it is
offered across the district and is the poor deal the fare table always
intended — the flag fall plus a four minute wait loses to walking, and both
numbers are on screen before the player chooses. Nobody is offered a cab
from the kitchen to the hall.

**A city is not a destination; the places inside it are.** Travel needs a
place the renderer can mount, and a country or a city is a frame round what
is in it. Those offer "Look inside" and never "Go here", and a test asserts
that every open place is one or the other, so a dead tile cannot appear.

**The second city and the two surveyed districts are `listed`, with a line
saying what they are and when they open.** That is the mechanism the world
directive names for a world larger than the built part. They are drawn,
dimmed, named, and never offered as somewhere to go.

## 2026-12-06 — the living city (Lane L)

**The middle tier holds no state, and that is what makes promotion seamless.**
A citizen's position is a pure function of the citizen and the clock: the day
is a ring of spans, each bounded by two stations and two sim minutes, and
`poseInSpan` walks the span's polyline. Nothing is integrated, so nothing
drifts, and asking where somebody is costs the same whether they were asked
about last frame or never before. That is why a person crossing from the far
tier to the middle tier cannot pop: there is no "spawn" to do. The near tier
is the only tier that accumulates, and when it is dropped the person eases
back onto the routine's own line over `CROWD.rejoinSeconds`.

**The far tier is a count, not cheap people.** No position is computed for
anybody past the middle radius. The tier test uses a circle that holds the
whole span — a few operations and no polyline walk — so a district twice this
size costs the same per distant citizen as this one does. What the far tier
produces is `flows`: how many people are moving along each pavement ring,
which is the honest version of "the next street over is busy".

**The crowd is not the flat's decision loop, and could not be.** `decide.ts`
scores `ObjectDef`s out of an `ApartmentDef` against the interaction
catalogue; a pavement has none of those. What is shared is shared properly
rather than copied: the need-pressure curve comes from `decide.ts`, the
relationships from `memory.ts`, the wrapping-window rule from `schedule.ts`
(now `coversWrapping`, which `bandCovers` also calls), movement arithmetic
from `core/movement.ts`, and the generator and clock from the same places the
household uses. A street's goals — queue, sit, talk, carry on — are scored
and picked with `pickWeighted`, exactly as a roommate's are.

**The density curve is a cap and a shape, not a spawner.** Roles decide who
wants to be out; `CROWD_DENSITY_BY_HOUR` decides how many of them the street
holds. The roll is taken once per walk, on the hour they set off, so nobody
vanishes mid-pavement; and once an hour for somebody standing at a stall or a
bench, so a market that is busy at noon is quiet at four. The only place a
person can appear without walking in is a door or a stall counter, which is
where people appear from.

**Weather is colour, contrast and headcount.** Bright, overcast and rain
scale the hour's own sun and hemisphere and tint the sky and the fog; they do
not replace the palette, and there is no filter over the screen. Rain is
read as half the crowd walking faster, which costs nothing and says more than
particles would. The day's weather is rolled from the district seed and the
day number, so two players get the same sky without a message about it.

**`Pedestrians.tsx` was deleted rather than left beside the crowd.** It was
Lane D's honest placeholder — walkers with no routine, no needs and nothing
to do — and the rule against dead code is a rule. Its one good idea, one
instanced mesh for the lot of them, is still here four times over.

**The lamps add no light.** Seventy-odd point lights would cost more than the
whole district does. A glowing head and an additive pool with the fade in the
vertex colour's alpha read the same from the game's camera, cost two draw
calls and keep the district's texture count at zero.

---

## 2026-12-06 — The larder: food that keeps, cooks and feeds (Lane N)

**The kitchen holds owned lines, not a second inventory.** Everything in the
Shelf and the Chiller is an `OwnedItem` from `packages/sim/src/items/owned.ts`
with `place: 'stored'`, created by `acquire` and taken away by `release`. The
one fact the four `ItemPlace` values cannot carry — which cupboard — sits
beside the lines, keyed by line id. What is **not** shared today is the
container: `apps/client/src/state/things.ts` belongs to another lane this
week and offers no way to take a `stored` line back out, which cooking has to
do, so the kitchen keeps its own `Inventory` and shopping leaves the bag
through the bag's own `useUp`. The seam that would merge them is one
`consume(lineId, count)` on the things store; it is in `docs/TODO.md`.

**Shopping does not stack in the kitchen.** Two bags of tomatoes bought three
days apart are two lines, because they go off three days apart and a merged
line would have to pick one of the two days and lie about the other. In the
bag they still stack, which is the bag's rule and right there.

**Spoilage is a function of sim days and of where a thing is now.** Age is
`day - acquiredDay`; life is the food's own `keepsDays` times the cupboard's
`keepFactor` (the Chiller buys three times). Moving a wilting thing into the
cold therefore saves it, and moving a chilled thing out puts it straight into
trouble. That is a deliberate simplification — no history of where a thing
has been is kept — and it reads the way a player expects a fridge to work.

**Every food gets a whole day of warning.** Turning starts at three quarters
of a food's life _or_ its last whole day, whichever comes first. Without the
second half, anything that keeps two days skipped the warning entirely: three
quarters of two is a day and a half, and a warning that only exists between
integer days is one nobody ever sees.

**A thing is one thing.** There is no half a bag of rice: a unit is put away
whole, cooked whole or eaten whole. `portions` was tried and dropped — it
made one unit mean two different quantities in the cupboard and in the pot,
and every price in the economy had to be read twice to know which.

**Recipes ask for kinds of food, never for named dishes.** "Something starchy,
two vegetables and a flavour" is a Pot of plenty whether the starch is rice,
yam or yesterday's bread. It reads the same in every country, which is
`docs/world/NAMING.md`'s rule; it means a market run is never wasted; and it
is what lets a recipe say what it is short of in words a player can shop with.

**A meal's id carries its grade.** `meal-pot-of-plenty-fine`. Two bowls of the
same pot stack; a good pot and a plain one do not, because they are not the
same dinner. It keeps meals inside the one ownership model with no second
shape to maintain.

**Cooking badly gives a worse meal, never a failure screen.** A hot recipe on
a cold counter still produces dinner — a plain one. Something on the turn
still cooks and caps the grade at good. The one hard refusal is spoiled food,
which is why the warning comes before the loss rather than after it.

**Slots are filled tightest-first.** Found by driving the screen, not by
reading the code: spring onions are both a vegetable and a flavour, and
use-it-first spent the last bunch on the vegetable slot, leaving the flavour
slot reporting a kitchen short of something it was standing in. Slots are now
ordered by how little slack each has, and within a slot the least versatile
food goes in first. Not a full assignment solver, and it does not need to be:
a recipe has four slots at most.

**Hunger bites through the needs model's own channel.** `stepNeeds` already
takes `rateScale` and `gainPerHour`, and a critical need already drags sanity.
`hungerStrain` fills those in rather than adding a third mechanism, so an
empty stomach simply makes energy, hygiene and company drain faster and mood
sag. Nothing new was bolted on.

**`?larder=cooker` is a dev harness, as `?recap` is.** Cooking needs the
raccoon standing at the cooker, read off the same list of things in reach that
the flat's action button uses. A sim day is thirty-six real minutes and the
flat's loop is another lane's file this week, so the query stands in while the
flat is not running. It draws nothing a player can see.

**The food economy, in numbers.** Hunger falls 5.5 a sim hour, so a day costs
132 hunger points. A Pot of plenty is 68 Coins of ingredients and four
portions at 38 each: about **59 Coins a day** to eat cooked, against **171 a
day** of rent. Buying it hot is roughly four times the price per point, and
eating ingredients raw is worse than either. The 250 a player starts on is
about four days of food and no rent, which is why the week has to be worked.
Two tests in `packages/sim/src/larder/larder.test.ts` hold those ratios, so a
retune that stops the loop biting fails the build rather than passing quietly.

## 2026-12-06 — work, and the half of the economy that was missing (Lane M)

**Work pays between 160 and 260 a shift, because rent is 1200 a week.** The
numbers were chosen against the only figure that matters: a lease week. Five
shifts, on time, done competently, is 970; one odd job a day is 140; the
flat's own chore money at one chore a day is 735. In: 1845 against an
opening balance of 250, a permit at 180 and a rent of 1200, which leaves 715. The same week with nothing done in the flat leaves 1180 against a rent
of 1200 — twenty Coins short, covered by one more odd job. A week that
ignores work entirely cannot pay at all. All four cases are
`packages/sim/src/work/week.test.ts`, with the arithmetic written into the
expectations, so a retune that breaks the week fails with the number it
broke.

**Odd jobs ask for no paperwork, and `OddJobDef` has no field for it.** The
floor under the economy cannot be gated by somebody adding a line to a
table. Four a day is 110 to 130, which is 840 in a week: enough to eat on,
never enough for rent. That is the shape a floor should have.

**A shift is called on the hour, every hour it runs.** Lateness needed a
moment to be late against, and a single opening time made the rest of the
window meaningless. Turn up within ten minutes of the hour and you are on
time; up to forty-five and you are late and paid seven tenths; after that
this hour's call has gone and the next is on the hour. A site with no next
hour today is the one way a shift is missed outright.

**Pay is resolved from the job's own data, server-side, and never travels on
a client message.** The client sends how late it was and which answers were
given; `payForShift` says what that was worth. A client that reports its own
earnings is a client that pays itself.

**A wage is rounded to a whole Coin.** Three shares multiplied together land
off a whole Coin often — 210 at seven tenths and six fifths is 176.4 — and
every price in the game is a whole Coin, so the remainder would arrive as
part of a Coin the player can never see or spend. `wholeCoins` rounds the
final figure only, so the payslip adds up to exactly what the Jar gains.

**The Roster is one at a time, and losing it is the cost of missing it.** It
pays 90 a day for being on the books and lifts its own site's shift by a
sixth. A missed day is docked 40 and said out loud; the third miss ends it.
Two standing jobs paying daily with no attendance between them would be a
wage for being asleep.

**The Jar gained an `earn(amount, note, at)` action.** Wages used to arrive
the long way round: something moved the purse and `reconcile` later wrote
the difference into the Trail as "Earned in the flat" — the wrong sentence
for a shift at the market hall, and one line for two shifts on the same day.
`earn` credits the wallet through `credit` and moves the purse in the same
call, so the Trail reads "Hall porter at Market hall". Work only ever moves
coins _in_, so it cannot touch the daily send cap.

**Work's words live in `packages/content/src/work/copy.ts`, not in
`copy.ts`.** A whole system arrived at once and its sentences belong beside
the data they describe, so a tuning change and the line explaining it move
together. The mechanism is the shell's — an id, a line, `{placeholders}` —
so the two tables merge into one translation file the day the game is
translated, with no screen changing.

**`?work=<job>&clock=<day>:<hour>:<minute>` is a development harness.** Time
only runs inside the flat and travel is another screen, so a work board
opened from the shell is at home at midnight with every shift shut. The flag
puts the raccoon at a job's address and sets the clock. Development builds
only, like the scene's own focus and zoom flags.

---

## 2026-12-06 — Lane I: traffic, and a ride with a price on it

**The quote is the price, and the factor never leaves the deciding side.** A
fare is made in `packages/sim/src/transit/fare.ts` from the route data and
the sim clock: flag fall, distance by the hundred metres, the hour's band
factor in basis points, rounded to a whole Coin, never below the minimum.
The screen shows that figure, and `boardRide` debits `quote.fareMinor` —
the same object — through `economy/wallet.ts`'s `debit`. There is no second
sum anywhere, and no price travels on a message from a client. Tested three
ways: a long trip, a short trip, and the same trip in three hours with
three different factors.

**The fare is paid getting in, not getting out.** A meter that settles at the
end is a number the player has not agreed to. Paying on boarding means the
figure on the card and the figure in the ledger are the same figure, and a
ride that is skipped or watched costs exactly the same.

**Three ways out, and walking is the floor.** The Flag is one vehicle, door
to door, priced by distance, with a busy-hour factor. The Loop is shared, a
fixed ring of seven kerbs with a readable timetable, one flat fare, and
slower. Walking is free, always offered, never refused — every refusal in
this lane names it as the way forward.

**A lane is a ring, and a crossing has a priority.** Each street gets two
lanes and each lane is closed, so spacing is one piece of arithmetic and a
vehicle leaving one end returns at the other. Where two lanes cross, right
of way is the lane's own priority (its length, so the through-streets are
the main roads), fixed rather than decided as two vehicles close — a rule
that changes while they are closing makes both brake too late. A vehicle
already in the box clears it and yields to nobody, which is what stops two
vehicles waiting for each other. Measured over five minutes of traffic: the
closest two bodies came was 2.74 m, and no pair ever overlapped.

**Traffic is three draw calls.** A body box, a cabin box and four wheels,
instanced, so the whole fleet costs three draw calls whatever its size.
Market Row with fourteen vehicles on it measured 23 draw calls against the
street's budget of 40, with the district's own 21 inside that number.

**The Kerb prices at the hour a day starts, until the clock has run.** The
sim clock only ticks inside the flat; before it has ever run it reads
midnight on day one, which would have priced a first journey at the late
factor for no reason the player could see. `kerbMinute` falls back to
`CLOCK.startHour`, which is exactly what the flat will say when they walk in.

**Transit's words live in `packages/content/src/transit/copy.ts`.** The same
mechanism as the shell's table — an id, a line, `{placeholders}` — beside the
data they describe, as work's copy already does. Singular lines are separate
ids (`kerb.wait.flag.one`), because "1 seconds" is not English and building a
plural in a screen is not translatable.

**Names are ours: the Kerb, a Flag, the Loop, and seven invented stops.** No
real operator, network, carrier or landmark is named, and the lexicon in
`docs/world/NAMING.md` gains them.

---

## 2026-12-07 — Life beyond the flat is one system: a Spell

The founder asked for six things: illness and the clinic, nights out,
neighbour rows, being taken in and questioned, being away for a while and
having to rebuild, and school. Six systems would have been six half
features and no game, so they are one.

**A Spell is a stretch of life that takes a raccoon out of the ordinary.**
Every one of the six is the same shape: a raccoon leaves ordinary life for
a while, something is at stake, sim days pass, coins and needs and bonds
move, the other roommates feel the absence, and the raccoon comes back
changed. So that is what was built, once, in
`packages/content/src/life/types.ts` and `packages/sim/src/life`.

A Spell is a stack of **stages**. A stage runs for a number of sim days,
bends the needs while it runs (`needRate` and `needGain`, in exactly the
shape `stepNeeds` already takes), says whether the raccoon is out of the
flat, and hands on — to another stage, or to an **ending**. What it hands
on to can depend on **care**: the points the flat put in by looking after
them. Anyone can take an **action** on a Spell; an action is data with its
own stage list, its own price, its own need deltas and its own bond.

A seventh kind of trouble is therefore a data file, not a subsystem.

**Two chapters are drawn end to end, four are laid in.** Illness and the
Mend is the involuntary one; a night out at the Tin Lantern is the chosen
one. Between them they exercise every part of the framework — risk-driven
onset and quoted onset, care that changes the ending, a stage away from
the flat and a stage at home, a bill and a ticket price. The neighbour row,
the Watchhouse, a stretch away and the Night Class are written as data
against the same framework and carry `drawn: false`, so `drawnSpells()`
leaves them out and no screen can offer a button with nothing behind it —
the Den's rule. Each carries `owedBy`, naming who owns the gap.

**Nothing happens without warning and without a way to act.** Illness is
never a dice roll: `illnessRisk` is a weighted sum of four things already
on the player's own HUD — going hungry, not washing, never sleeping, and a
flat nobody cleans — and it hands back every cause it counted so the screen
can name them. One neglected need can never reach the warning line: the
heaviest weight is 0.30 against a warning at 0.45. It takes two kinds of
neglect. The roll is only taken when a sim day turns, so an afternoon of
bad decisions can still be fixed by bedtime. A night out quotes its total,
line by line, on the button that buys it.

**The money, against the economy that already exists.** Rent is 1,200 every
seven days, a tenant starts with 250, and a sensibly worked week brings in
about 1,845 — so a day of work is worth about 264 and the weekly surplus
after rent is about 645.

- A remedy, taken while it is still a sniffle, is **60**.
- Walking into the Mend is **420**: seven times the remedy, which is the
  whole lesson, and a third of a rent.
- Being carried in is **560** plus two days of work missed, about **1,088**
  all told. That is more than half a rent and less than a week's wage: it
  hurts, and two weeks of surplus clears it. It is not a dead end.
- A night out is **100** alone, **175** with one roommate, **250** with
  both: the door per head, a round for everybody who came, and one ride
  home. The biggest possible night, with a second round bought, is 340 —
  still inside one week's surplus. A careful raccoon goes out weekly.

**A price is resolved from the definition and never travels on a client
message.** `actOnSpell` reads `costMinor` off the action and `quoteNight`
builds the quote out of `LIFE.night`. The client says "I did this" and how
many roommates came; what it cost is worked out from the data. The only
figure that goes the other way is what is in the purse, and all that can do
is get a player refused for something they could afford.

To be exact about what is true today, because the rest of this entry is
precise and this part was not: there is **no server path for a Spell yet**.
The purse, the Spell and the bonds all live in `localStorage` and the
browser applies the deltas, the same as the rest of the shell. So the
guarantee above is a property of _where the number comes from_, which holds,
and not yet of _who computes it_, which does not. The standing rule — a
venue, fare or pay multiplier is resolved server-side from its own data and
never travels on a client message — is satisfied in shape and owed in
substance. When the multiplayer seam reaches money, a Spell's prices move
behind it unchanged, because they are already read from the definition
rather than sent.

**The others feel it.** `burdenOf` turns the days a raccoon is away into
their share of the rent — `ECONOMY.rentAmount / rentEveryDays / 3`, about
57 a day — and the chores nobody is doing. Looking after somebody moves the
bond for the raccoon who turned up; a whole Spell with nobody helping takes
bond off everybody. That is the flat share, as a rule rather than a mood.

**Everything is ours and country-neutral.** The Mend is a room on the Row
with a kettle. The Tin Lantern is a room over a shop with one good song.
The Watchhouse is a bench and a cup of tea. No real force, agency, clinic,
school, club, brand or place is named, nothing is topical, and
`packages/content/src/life/life.test.ts` fails the build on a currency
symbol, a pictograph or a line over twelve words — in the Spell data and in
the copy table alike.

**The lexicon gains:** _a Spell_, _Life_ (the screen), _looking after_,
_the Mend_, _the Tin Lantern_, _the Watchhouse_, _the Night Class_.

## 7 Dec 2026 — one cupboard, not two: the kitchen gives up its own lines

The larder shipped holding its own container of `OwnedItem` lines, for one
honest reason: `apps/client/src/state/things.ts` could put a line _into_
`stored` and had no way to take one back out, and cooking has to. That made
two inventories where the brief asked for one, and it was written down as a
debt rather than hidden.

`consume(lineId, count?)` landed (`363b921`), so the debt is paid for
groceries. **A cupboard is now the bag's own lines.** Anything edible that
the bag holds as `stored` _is_ in the kitchen, however it got there —
including a line put away from the Bag screen, which the kitchen adopts into
the cupboard its shelf suggests rather than leaving invisible. Putting
shopping away is `things.putAway`, so a line keeps its id, the day it was
bought and what was paid for it, instead of being destroyed in the bag and
recreated in the cupboard with a fresh date. Cooking, eating and binning are
`things.consume`, which is `release` underneath: what was paid is pro-rated
with the things taken and the line disappears at nought.

The kitchen's own save therefore holds **one fact about a grocery**: which
cupboard it is in, which is the one thing the four `ItemPlace` values cannot
carry. The key moved to `roomate.larder.v2`, because v2 is a different kind
of save rather than a bigger one, and a v1 file is left where it is.

**The one thing still held: a pot that has just been cooked.** The bag can
buy a line, sell one, move one and spend one, but it cannot mint one for
something that was _made_; `buy` and `buyAt` both want a price and debit
coins, and a meal is not for sale at any price. So a cooked pot waits in the
larder save under a **negative line id**, where it can never collide with or
be mistaken for one of the bag's, and every other rule about it — the
cupboard it sits in, the two days it keeps, what a bowl does to hunger — is
the same code path as a tomato. One call on the bag, something like
`receive(itemId, count, { place, paidMinor, stack })`, and the last of the
kitchen's own lines goes too. That ask is in `docs/TODO.md`.

Worth recording that **not one of the 42 unit tests changed.** The rules in
`packages/sim/src/larder/` take a `Larder` and never knew where its lines
came from, which is what made the collapse a change to one file. The
end-to-end spec did change, in its plumbing only: it reads the two saves and
joins them, because a player sees one cupboard and so should the test.

Also from this round's audit: `binLine` was answering "there is none of that
in the kitchen" for food that is in the kitchen and perfectly good. Still
good and not there are different situations and now have different lines —
`LARDER_REFUSAL.stillGood`, "That is still good. Eat it, do not bin it."

### Later the same day — two rules the first pass left implicit

A fresh review found both, and both are decisions rather than repairs, so
they belong here.

**An unpayable bill is covered by the flat, and it costs you.** Being
carried into the Mend bills 560, and a raccoon who has just missed two days
of work may not have it. The purse used to clamp at zero and the rest
quietly vanished, which is the one outcome that must never happen: coins
that disappear unrecorded break the economy every other lane is balanced
against. So `splitBill` pays what the purse holds, the flat finds the rest,
the ending card says so and names the figure, and every roommate's bond
drops by 4 — less than looking after somebody is worth, so a flat that
nursed you through it still ends the week ahead. Nobody is left with a debt
they cannot see, and no coin is unaccounted for.

**A Spell runs whether or not its screen is open.** `useLifeInStep` is
mounted in the shell's router, not on the Life screen. An illness can only
begin when a sim day turns inside the flat, so a tick that only ran while a
player was looking at the Life screen meant illness could never start at
all. The screen is a window onto a Spell; it is not where one lives.

**A stage's need tables are applied as drift.** `spellNeedDrift` turns a
stage's `needRate` and `needGain` into the difference the Spell is
responsible for over a stretch of sim hours, and the store applies it as
deltas. Only the difference, so it never double-counts the ordinary decay
the needs model already does, and capped at a day so a save reopened a week
later does not empty every meter in one step. The tables were inert before
this — a feature that read as finished and did nothing.

## 2026-12-07 — Lane H: the building

**One portal mechanism for every way out.** A door, a flight of stairs, a
lift ride and a step into the street are one `PortalDef` with a different
`kind`, a different number of seconds and a different sound. The
destination decides where you come out, never the portal, and
`counterpartOf` refines it so you step out of a lift at the lift doors
rather than in the middle of a landing. Kept from the earlier agent's
untracked work, because it is the right shape: a new kind of crossing is
data, not code.

**The lift's floor plate is world data, not screen copy.** `LIFT_COPY` and
the three "this floor does not open" lines live in
`packages/content/src/building/lift.ts` next to the floors they belong to,
not in `packages/content/src/copy.ts`. A floor's reason is a fact about the
building — the landlord keeps the key, the carpet went in a skip — and it
has to stay true when the building changes.

**A clock on the third-floor landing, not a sign.** The shared `sign`
builder paints a fixed slogan in gold capitals. That is filler text on a
screen a player can see, which CLAUDE.md §6 forbids, so the landing carries
a clock instead.

**One line per floor in the lift panel.** Six two-line rows pushed the
ground floor button off the bottom of a 390x844 phone — the one button a
player most wants. The reason a floor is shut is what you are told when you
press it, so it moved into a banner above the plate and the pressed row is
outlined.

**Lift indicator columns run along -x.** The plate faces the room, and a
raccoon facing it is facing -z, so their left hand is world +x. Laid out
the other way the 3 over the doors came out as its own mirror image.

**Beat 4 of FEEL.md §5 — the camera inside the car — is not reachable with
the camera rig as it stands.** The closest stop on the ladder frames 3.4 m
of room from 6.4 m back; `clampDistance` holds the lens above
`CAMERA_FEEL.clearHeight`, 2.95 m, which at the portrait pitch of 36
degrees is a floor of about 3.3 m of distance however far a player pinches
in. A lift car is 1.7 m wide and 2.3 m tall: the lens would have to sit
about 1.2 m back and 2.1 m up. Seeing the raccoon standing in the car with
the doors closing on him is reachable today, with the car's near walls cut
the way the flat's are. Putting the camera in with him needs a ladder stop
below `character` and a `clearHeight` that is per-place instead of one
constant — both in `packages/content/src/palette.ts` and
`apps/client/src/scene/camera*`, which belong to the camera lane this
round.

## 2026-12-07 — Lane K, the retail street

**A shop block is its own shopfront's lot, not a slab at its anchor.**
`SHOP_ANCHORS` is a wish the street generator honours loosely, so the five
shop blocks declared as 44 by 34 at their anchors overlapped each other and
the map drew shops through shops. `SHOP_LOTS` in
`packages/content/src/city/places.ts` holds the measured rectangles, and
`packages/world/src/shopLots.test.ts` fails if the generator ever moves a
shopfront out of the lot declared for it, or if two lots touch. The anchors
are untouched, because the landmark layout and the bus stops read them.

**A venue finds its shopfront by address, never by `venue.ref`.** A
building's ref names whatever system trades there, and the market hall's
already belonged to the market's own rules — matching on it left the market
with no counter on the street at all. Only a landmark carries a place and one
landmark is one building, so a place names one building; the same test holds
that.

**A venue may declare staples.** A shelf rule is a price band and a band can
miss a staple: the market's twenty cheapest pantry lines held the milk but
not the eggs, the cheese or the butter, which sent a raccoon across the
district for one pot of food. Staples are still catalogue ids, still priced
by the venue's multiplier, and they come first on the counter.

**The market keeper stands at the end of his stall, and the market gets no
counter of ours.** The market lane already draws stall tables across the
front of the hall. Drawing a second counter, canopy and board on top of them
stacked two shops in one place and buried the keeper under a tabletop.

**`?at=<venue>` is a developer instrument, gated on `import.meta.env.DEV`.**
The proof pack needs six shopfronts, a counter and an interior at five sizes,
and each is a walk software rendering takes minutes over. The walking and the
buying are still proved on the keys in `tests/e2e/venues.spec.ts`.

**Second Thread trades mornings only, 08:00 to 13:00.** A session starts at
14:00, so there is one shut shop on the street from the first minute: hours
are taught by walking into them, not by a tooltip.

## 2026-12-07 — Lane P, the body meets the world

**`interactAt` is where you stand beside a thing; `restAt` is where you are
on it.** One optional additive field on `ObjectDef`, a list of `RestAnchor`
(x, z, `surfaceY`, facing, `sit` or `lie`). Every sit, nap and night's sleep
used to walk to the standing point and play a sitting pose on the carpet
0.8 m in front of the sofa, because that is the only spot the data had. A
chair and a stool derive a single seat from their own footprint when nothing
is authored; everything else offers nowhere to sit and falls back to the
standing point exactly as before. `packages/sim/src/interact/rest.ts` owns
the geometry, `REST` in `packages/content/src/interactions.ts` the numbers.

**A claim on an object has a capacity, and a claim on the whole object is
exclusive.** A 2.2 m sofa carries two sitters, so seats are keyed `sofa#0`
and `sofa#1`; a lie-down takes the plain `sofa` key and nobody joins it.
Without that last rule a roommate sat down on top of a sleeping one.

**Lying down stops the energy drain.** `REST.drain.lie = 0`. A raccoon used
to burn energy at the full rate through an eight-hour night and be handed it
all back on waking, which pinned all three at zero energy all day and made
every decision a critical-energy decision. Sitting is deliberately not
discounted: the sofa's thin margin is what sends a roommate to bed instead
of sitting up all night.

**A sleep outside your own hours is a kip, not a night.**
`AI.daytimeSleepMinutes = 120`. The full 420-minute block at noon was most
of a day in bed, which is the "sleeping mostly" the founder watched.

**Social is damped in the small hours.** A sit scores on company and company
was awake, so the Boss sat on the sofa from half eight until dawn. The two
night bands in `roommates.ts` now damp `social` to 0.5.

**A raccoon wedged in a corner takes the step with the most room.**
`clearingStep` in `packages/sim/src/world/collision.ts`, a fixed eight-point
compass, chosen deterministically. Before it, a roommate wedged on a chair's
inside corner stood still for the 25-minute walk timeout and blacklisted his
own bed for the rest of the day.

**Idle life is chosen in the sim and drawn in the rig.** `gestureFor` picks
from the house seed, the raccoon's id and the slot of the sim clock, so two
clients agree without sending a byte; `GESTURE_POSES` bends a handful of
bones off whatever clip is playing. No new animation data and no draw call.

**A ring belongs to a wait, not to a beat.** `INTERACTION_TIMING
.ringAboveMinutes`: under about two sim seconds an action shows what it is
doing and no progress ring at all. The founder circled the ring on a
half-second action and said the game felt like it was buffering.

## 2026-12-08: the city has people in it, and they are built like us

**The world's background population is not all raccoons.** The founder, with
eleven references: _"not only raccoon that are character create high end
characters many different kind and things they do … boy men women dogs etc
… would be around the game roommates neighbours"_. The cast a player picks
stays raccoon. The city around them does not.

**They are built from our own body system.** A townsperson is the same rig,
the same proportions, the same shader and the same clip set as a raccoon,
with a different head and a different outfit. Nothing is imported at another
fidelity and nothing is modelled to another scale. Put a realistic human
beside a stylised raccoon and the game reads as two products; keep one body
system and it reads as one world with more than one kind of neighbour.

**Dogs and other animals use the same rule**, on a four-legged variant of
the same rig. A dog is a prop that walks, not a new art pipeline.

**Looks are a screen with parts and swatches**, not two sliders. The pattern
is a scrolling item grid, a live preview, and a named list of recolourable
parts — `docs/refs/city/25-build-mode-catalogue-swatches.jpg`. Clothes,
glasses and hats hang off the wear sockets that already exist.

**Still open, and his to settle:** the street camera. Two of the eleven are
shot from head height behind the character with a hotbar of verbs along the
bottom, which is not the fixed three-quarter CLAUDE.md §5 fixes for the
apartment. §5 is about the flat. Whether the street keeps that camera or
drops behind the shoulder is a decision, not an implementation detail, so it
is not being made in a lane.

## 2026-12-08: the game is played sideways

**ROOMATE is a landscape game.** The founder: _"make it that the game need
to be played side way like you know football games now ? Those kind of
games that's the best experiences so screens flows etc and nav's or buttons
or flow would be in edges or areas"_.

`CLAUDE.md` §3 is rewritten. It said portrait-first since the project
started; it now says landscape-first, and the two other places in that file
that counted five viewports now count four. The founder wrote §3 and the
founder has changed it, so this is not a lane overriding the rulebook.

**What it costs, stated plainly so nobody is surprised later.** Every
screen in `apps/client/src/screens` was laid out for a phone 390 wide and
844 tall. It is now 844 wide and **390 tall**. A bottom sheet that took
half a portrait screen takes all of a landscape one. The usable height is
less than half what every panel was designed against. This is not a CSS
sweep; most screens need a different layout, not a smaller one.

**The rules that follow from it:**

- Controls live on the **edges**. Movement bottom left, actions bottom
  right, status along the top. The middle belongs to the game and nothing
  sits on top of it.
- Panels slide in from a **side**, never up from the bottom, because a
  bottom sheet eats the horizon on a short screen.
- Held upright, the game shows a **rotate card** in its own art, animated
  and friendly, that leaves the moment the phone turns. Portrait is not a
  layout we maintain; it is a prompt we show.
- The notch is on a **side** in landscape, so the left and right safe-area
  insets are the ones that matter, not the top.

**Portrait 390x844 stays in the screenshot set** for exactly one purpose:
proving the rotate card appears. It is never again a layout target.

## 2026-12-08: orientation is a setting, and the camera is a menu

Two asks from the founder, one of which the web will not fully grant.

### Camera views are a player setting

_"there should be settings for camera views flows etc many options to
select and it reflect in the game"_. A new **Camera** panel in Settings,
sitting with Sound, Display and Feel. The options change the live game the
moment they are picked — no reload, no "applies next time". The camera
ladder in `scene/cameraLadder.ts` and `CAMERA_ZOOM` in `packages/content`
already carry stops and framing; a view is a named preset over them, held
in content as tuning, never as numbers inside a component.

**This also settles the street-camera question** that was left open this
afternoon. It is not one camera or the other. It is a choice the player
makes, with a sensible default, and the default is ours to pick.

### Orientation: landscape by default, portrait by choice

_"don't make the game open when click the link only if the phone is turned
horizontal … or when click it turns by itself … also make option in
settings easy to access that if you turned it like you typing it would be
able to play or instead just leave the normal side as default"_.

So: **landscape is the default and portrait is an opt-in**, reachable from
the rotate card itself as well as from Settings, because a player who wants
it is holding the phone upright at that moment and should not have to turn
it sideways to find the switch.

This walks back part of last night's entry. Portrait is no longer only a
prompt; it is a supported layout again, and we maintain both. That is more
work, and it is the founder's call knowingly made.

### What the web will not do, stated plainly

**An iPhone cannot be made to rotate by a web page.** Checked tonight
rather than remembered: Safari on iOS does not implement
`screen.orientation.lock()` — it gained the orientation interface, angle,
type and change event in 16.4 and not the lock — and it ignores the
manifest's `orientation` member. Locking elsewhere also requires full
screen, which iOS only partly supports. CSS-rotating the whole page is not
a substitute: it breaks touch coordinates and the on-screen keyboard.

So the honest behaviour, by platform:

- **Installed to the home screen on Android**: the manifest asks for
  landscape and gets it. Opens sideways.
- **Android in a browser tab**: lock landscape on the first tap, when we
  enter full screen on that gesture.
- **iPhone, any browser, link or installed**: no lock is possible. The
  rotate card is the answer, and it is the reason the card has to be good
  — on the most likely phone our player owns, it _is_ the opening screen.

Nobody should promise the founder an iPhone that turns itself. It does not
exist on the web today.

## 2026-12-08: mood and sanity are two different things

A decision made now rather than discovered later, because the next person
to touch either of them would have merged them.

**What is there today, verified:** `packages/sim/src/ai/agents.ts` gives
every AI flatmate `mood: { valence }`, seeded from `def.baselineMood`,
drifting back to that baseline each hour, knocked down when somebody holds
a grievance against them. `ai/decide.ts:91` has `moodMultiplier(goal,
valence)` — a flat mood weights comfort up and duty down — summed into
every decision they make. **The player has five needs and no valence.**

So the flatmates have an inner life and the person playing does not.

**Sanity is a need. Mood is a weather.** They are not the same and must
not be merged:

- **Sanity** sags on its own at 1.8 an hour and is dragged down by every
  other need in its critical band. It is a _consequence of neglect_. It
  goes up by looking after yourself. It is on the needs bar.
- **Mood** drifts back to a personality's baseline, moves on what
  _happens_ — a conversation that went well, a shift that went badly, a
  prank that landed — and weights which goals look attractive. It is not a
  need, it does not belong on the needs bar, and **you do not fix it by
  eating**.

The test that tells them apart: _you can have a bad morning in a good
week, and a good morning in a bad one._ If mood and sanity are one number,
neither sentence is expressible and the game loses most of its texture.

**The player's valence is one field**, the same drift, baseline taken from
the personality already chosen at character creation. Everything else is
reading it.

**Mood copies the contract `life/risk.ts` already sets**: never a dice
roll; a weighted sum of what is actually on screen; returns every cause so
the interface can name them. A player must always be able to ask why.

**One more thing it fixes.** `work/shifts.ts` qualifies a shift on papers
and level and never asks whether the raccoon slept — so `VISION.md` §3.7's
own example sentence is false in code today. The fix does **not** touch the
pay: pay is server-resolved by standing ruling, and docking a tired player
punishes them twice for one mistake. It changes the _beats_ — fewer
answers at the low band, the easy one pre-selected, a different line
afterwards.

**Written down before it is built**, because this pillar touches the sim,
the rig, the copy, the work screen and the phone. Five places is five
different mood systems if nobody writes the spec first.

- 2026-12-08 — The founder's six further areas of life (hospital and sickness, nightlife, neighbour disputes, police and custody, prison, school and university) are **assessed and deliberately not scheduled**, on his own instruction to protect the current scope and delivery milestones. The assessment is `docs/LIFE-EVENTS.md` and the entries are in `docs/IDEAS.md`. The finding that matters: his requirement that these be interactive experiences rather than text notifications is a statement about our architecture, not about content. `HouseEventDef` in `packages/content/src/events.ts` is a title, a line, choices with outcome strings and numeric effects — it has no place, no cast, no duration and no beats — so any of the six written as events would ship as a card with buttons while appearing to follow the brief. The places half is largely built (the world graph, `Venue` with hours and a keeper, `Mouth`/`Landing` arrivals, travel, interaction targets, crowd routines), and a hospital, station, school or club is the same shape as a shop we have already built. What is missing is a **scene** primitive (an event with a place, a cast, ordered beats and a duration), **health** as a state distinct from the five needs, and **absence** (a character who exists but is elsewhere for days with their chores undone, which is where his own arrest example gets its weight). No gate grows and no task moves because of this. Two constraints recorded for whenever it is opened: the civic system must be invented like the Coin, because police and prison are the most country-specific things on the list and `packages/world/src/neutrality.test.ts` fails the build over country-specific content; and the tone stays comic and warm — an arrest is embarrassing, expensive and leaves the washing up to somebody else, never grim or graphic.
- 2026-12-08 — **The game registers a service worker, and it is hand-written.** `CLAUDE.md` §3 asks for the game to be installable. The manifest and the icons were already shipped, which is everything an iPhone needs for Add to Home Screen; Chrome on Android also wants a registered service worker with a fetch handler before it will offer to install a site, so without one the manifest was read and the install prompt never came. `apps/client/public/sw.js` is ~130 lines of plain JavaScript with no build step and **no new dependency** — a PWA plugin would have pulled Workbox in for a file this size, and §7 is explicit that nothing new arrives without a reason. It is deliberately conservative: navigations are network-first, so an installed copy can never pin an old `index.html`; only files Vite itself hashed are cache-first, because their names _are_ their versions; the shell is cached on install so a cold start offline shows our boot screen rather than the browser's error page. **Corrected the same day, after the re-audit:** this entry first said "forty lines" (it is 129) and that `/assets/` and `/fonts/` were cache-first because they are hashed. They are not. Vite writes its hashed output flat into `/assets/`, but `public/` is copied through verbatim, and ours lands in `/assets/audio/`, `/assets/raccoon/` and `/assets/backdrops/` with hand-written names — plus ten hand-named woff2s in `/fonts/`. Cache-first on those meant a replaced sound, model or font would never reach a returning player until `CACHE` was bumped by hand, which nothing automated or tested. The rule is now `isHashedBuildAsset()`: inside `/assets/` with no second slash, which is exactly what Vite names and nothing that we name. Everything else is network-first with the cached copy as the offline fallback. It is registered only in a production build (`apps/client/src/platform/registerServiceWorker.ts`): a worker in front of the dev server caches module graphs Vite is still rewriting. Bump `CACHE` in `sw.js` when the shell list changes.
- 2026-12-08 — **Clothing is a cut and a colour, not a model; and the raccoon has legs.** The wearables sheet (`docs/refs/props/sheet-11-wearables.png`) has fifteen garments on it. Thirteen were already in `packages/content/src/catalogue/wardrobe.ts` as sellable items and **none of them had a shape**: `WornItems.tsx` drew seven shop accessories and a brown 8 cm block for everything else, so a player who bought a puffer coat wore a wooden cube. Three things were decided fixing that. **(1) A garment names a _cut_, not a mesh.** `packages/content/src/garments.ts` gives each item one of fifteen cuts and two hexes out of `palette.ts`; `apps/client/src/scene/garmentShapes.ts` owns the primitives. Forty-odd catalogue garments are dressed by fifteen shapes, because a cardigan is a jumper in another wool. Content still holds no three.js. **(2) Primitives are merged by colour before they are mounted.** Three.js batches on a geometry _and_ a material, so a tee of a body, two sleeves, two cuffs, a collar and a hem is six draw calls however well the colours are shared. `mergeGeometries` (already in `three/examples`, no new dependency) fuses them once at module scope into one buffer per colour, so a garment is one batch, or two when it has a trim. The accessories were merged the same way, which is where the budget for the clothing came from. **(3) Only what changes the silhouette casts a shadow.** The flat renders a shadow map and every casting mesh is drawn twice; a chain or a cuff casts inside the raccoon's own shadow. Body and legs cast; head, face, neck, hands and feet do not. Measured: the richest outfit the game could draw before was five slots and **+22 draw calls**; seven slots including a top and trousers now cost **+16**. **A `legs` slot was added** to `WearSlot`, because thirty-one garments including every pair of trousers were filed under `body` and a raccoon could not wear a tee and jeans at once. The eight leg garments moved; dungarees, the boiler suit and pyjamas stayed on `body`, being one garment. `rubber-apron` gained a `wearSlot` rather than a second apron being written, and `hi-vis-vest` is the one genuinely new item. **No print on any garment, ever** — the sheet has none, and a knitted band, a reflective stripe and a side stripe are shapes, not prints.

## 2026-12-09: the phrasebook-only rule is lifted — typed lines, voice notes and live voice, with a floor

**What changed.** Until today players could only talk in phrasebook ids
(`packages/shared/src/protocol.ts` said "There is no free-text message in
this protocol, deliberately"). The founder lifted that on 9 December 2026:
"that chat button to chat users and people you playing with can also send
voice note and once sent it would talk inside the game", and the same day
asked for live voice with the people near you ("turn on the speaker and they
can talk to the player they are on the game together, like the people that
are in the same area"). The phrasebook stays, as the quick lines in the chat
sheet, and is the one channel no setting turns off.

**Why it needed a floor.** `docs/FEEL.md` §12: open messaging between
strangers needs one, and nothing ships there without it. The phrasebook
_was_ the floor; these are the guards that replace it. All of them are on
the server (`apps/server/src/rooms/chat.ts`, `HouseRoom.ts`), because a floor
a client can lift is not one.

- **Scope.** Text, voice notes and live-voice signalling only reach people
  in the same flat. Delivery walks the Colyseus room's own client list one
  by one; a signal names one player and is dropped unless they are in this
  room. Proven against a real server with two flats side by side
  (`chatRoom.test.ts`), and the test fails when delivery is pointed at
  every room's clients.
- **Shape.** zod at the edge: a line is 1–80 characters; a voice note is
  0.3–10 s, ≤ 48 KB, in WebM, Ogg or MP4, uploaded in ≤ 3 KB pieces (the
  websocket's 4 KB frame limit is kept, not raised); a WebRTC signal is
  ≤ 3,600 characters. A clip's bytes must open like the container it
  claims (magic bytes), and its pieces must arrive in one 15 s window with
  no repeats and no more bytes than promised.
- **Words.** A line is tidied (control, format and invisible characters
  out, space folded) and refused, not masked, if it carries a web address,
  an email or a phone number (personal details stay home), or a word from
  `packages/content/src/social/chatFilter.ts` — folded against stand-in
  digits, doubled letters and spaced-out letters. The list is a first
  floor, said so in the file, and `docs/IDEAS.md` has replacing it.
- **Rate.** Typed: 1.2 s apart, at most 6 per 20 s. Voice notes: 4 s apart,
  at most 4 a minute. Signals ride the room's existing 40-a-second
  allowance and flood kick. All in `CHAT_GUARD`.
- **Consent.** Mute (one tap from any bubble or history line) stops
  everything both ways, quick lines included — the quick lines used to be
  broadcast past a mute, and now are not. Three switches in the sheet's
  Safety tab: hear typed lines, hear voice notes, live voice at all. The
  server stops what is switched off before it leaves, so a clip never
  reaches a device that said no. The Den's reach setting applies too.
  Live voice is off until the microphone is tapped, every session.
- **Reports.** A report mutes first, then records the reason and the
  reported player's last five typed lines in memory (bounded), so a reader
  sees what was said. A new reason, "Said something unkind".
- **Retention.** Voice notes are relayed and dropped; the receiving client
  plays from memory once and revokes the URL. Live voice is peer to peer —
  the server carries only the signalling and never the sound.

**Live voice transport.** WebRTC, one connection per pair while either has
a mic on; the lower session id offers; the mic is swapped with
`replaceTrack`, so a tap never renegotiates. Public STUN only for now.
**A TURN relay (an account and a secret) is needed for players behind
strict NATs**; `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` are in
`.env.example` and the server hands them to clients when set.

**No new runtime dependency.** MediaRecorder, getUserMedia, WebRTC and Web
Audio are browser APIs. `@colyseus/sdk` (already the client's, same pinned
0.18.10) was added to `apps/server` _devDependencies_ only, so the room
tests can join a real room with the SDK the game ships.

- 2026-12-09 — **Every raccoon carries the same ten clips; Meshy budget raised to 1100 lifetime credits.** The founder, verbatim: "Use more credits to do this that you think is okay okay ?! Don't waste it and make sure all the characters have same movements flow etc in the entire game okay ?" The met tier (four clips) is retired. The six met-tier raccoons (cook, meterreader, server, rider, caretaker, shopkeeper) were given only the six actions they lacked (`run`, `sit`, `lie`, `scrub`, `reach`, `eat`), on their existing rig tasks before Meshy's three-day rig expiry, at 6 x 3 = 18 credits each (108). `tools/meshy/extend-clips.ts` merges the new clips onto the four-clip raw by joint name (`merge-clips.ts`) and re-optimises, so nothing already paid for is bought twice. Then the ten roster raccoons (banker, cryptodegen, gymbro, influencer, landlord, musician, nightowl, nurse, student, techbro) on the full tier at 51 each, the nurse first as a pilot because the roster crops stand arms-down rather than in a T-pose. Prices re-read 9 December: mesh 15, rig check 1, rig 5, 3 per action, at most 10 actions a request. Free balance read before spending: 2727. Spent before: 378; estimate 108 + 510 = 618 more, 996 in all, under the new `CREDIT_BUDGET` of 1100 in `tools/meshy/plan.ts`. `glb-contract.test.ts` now asks all ten clips of every model.
- 2026-12-09 — **The Boss remade without the chain, and the roster done at 1047 of 1100 credits.** The founder ruled the gold chain an accessory, not his fur, so `boss` was remade once with `--force` from `docs/refs/characters/boss-nochain.png` (the approved T-pose with the chain painted out) on the full ten-clip tier: 51 credits. The nine roster raccoons after the nurse pilot all came through first time at 51 each (459). Lifetime spend is now 1047 against the 1100 cap, read from the append-only `spendLog`; nothing was retried. Every one of the twenty models carries the same ten clips and passes `glb-contract.test.ts` (10.4k triangles, 0.55-0.62 MB each). The six city raccoons (landlord, student, influencer, musician, techbro, banker) have models now but stay unplayable until the founder says otherwise: who is in the picker is his call.
- 2026-12-10 — **Meshy credits: standing authorisation to raise the cap by 500 whenever it is hit.** The founder, verbatim: "use Meshy api for anything you think when cap is hit anytime and it's needed put more 500 new one you get to use okay you get so you never block but make use of them well and wroth it and it smart clean way that won't cost us much you get what I mean ?! Very clean well!" So a lane no longer stops to ask when the budget runs out: raise `CREDIT_BUDGET` in `tools/meshy/plan.ts` by 500, note the raise here with what it bought, and carry on. Spend is at 1047 of 1100 as of 9 December, so the next raise takes it to 1600. The conditions he attached are part of the authorisation and are binding: no waste, nothing bought twice, and the cheapest route that gets the result. In practice that means the existing habits stay — read the free balance first, re-read prices before a batch, merge new clips onto an existing paid rig with `merge-clips.ts` rather than re-rigging, pilot one model before committing a batch of ten, and never retry a failure without knowing why it failed. The append-only `spendLog` remains the record; an estimate goes in this file before a batch and the actual after it.
- 2026-12-10 — **The character spin: approved, with rarity that buys distinctiveness rather than power.** The founder ruled on every point in `docs/design/SPIN.md`. You do not pick your character; the game deals you one, free, and you can re-spin later. **Rarity buys distinctiveness, not advantage** — his words, "the rarity stuffs you're right". So The Boss is rare because he is the most wanted and being him is its own trap (rich, and resented by a flat that expects him to pay), not because he is stronger. Every character is winnable and every one has a named thing that is harder about being them; that test is binding on anyone adding a character. **The draw is provably fair, not merely promised fair**: the server commits to a hashed secret before the spin, the player's own device contributes to the draw, the secret is revealed after, and anyone can recompute the result. The odds are published in plain words on the spin screen, and the outcome is decided and committed before a frame of animation plays, because an animation that appears to decide would break `docs/FEEL.md` §10. His words: "we do our absolute best on code to make it clean that can't be rigged". **Money never buys a random outcome**: random is always free, and payment always buys the exact named character chosen. A paid draw with a random outcome is a loot box, which several countries restrict and the app stores regulate by published odds, and this game launches globally. Re-spinning stays free and costs the standing built with that flat, because bonds belong to the raccoon who made them. The reveal is framed as a tenancy rather than a wheel of faces, which reads as a casino: an advert for a room, keys, a door, and you are the one standing there.
- 2026-12-10 — **"Coming soon" on the paid picker: the founder overrules `CLAUDE.md` §6 for this one screen.** §6 bans the phrase as filler in any screen a player can see. Asked directly whether he wanted his literal wording, he said the characters are view only and "the feature that users can select their character that's the paid should show coming soon and some interesting teaser story mode of each of it very important". So the phrase is used, deliberately and in one place only, and it is not filler: the feature is real, it is priced, and the screen carries a teaser for each character's own story beside it. The §6 ban stands everywhere else, and this line is the record of the exception so nobody later "fixes" it back.
- 2026-12-10 — **"Slow is smooth. Smooth is fast." is the game's slogan, and it has to mean something in play.** The founder's words: "The philosophy is not to make the game slow. It is to make thoughtful play rewarding." So it is a design test before it is a line of type: a player who plans — pays rent before the reminder, fills the fridge before the shift, leaves earlier than they need to — must come out ahead of one who reacts, and must do so through the rules in `packages/sim`, not through a tip on a loading screen. The chaos stays. He was explicit that the game must "remain chaotic, funny, unpredictable, social and entertaining", and that the slogan must not appear on every screen, "that would make it feel repetitive and cheap". It goes on loading screens, in a few contextual messages, in rent and planning copy, and in the brand; it does not go in the HUD.
- 2026-12-10 — **Purple and gold is the interface, and it comes from the 10 December boards, not from the old concept board.** Recorded earlier today with the wrong justification: it cited `docs/refs/01-concept-board-final.jpg` as proof the palette was not new. He then ruled that board, and the whole numbered reference set, out — "this one is the old dated stuffs". The conclusion stands on its own feet, because the identity boards he sent the same day are deep purple, gold and cream throughout; the citation does not. Deep purple is surface and depth, gold is the one important action and anything earned, cream is readable content. Supporting colours are chosen for status, needs and categories, and nothing else is introduced. **Purple and gold is the interface. It is not the flat.** Nobody restyles the apartment to match a menu.
- 2026-12-10 — **The founder's chat outranks every file in this repository, including `CLAUDE.md`.** His words: "be following things I'm sending in chat be it prompt and images refs and stuffs to follow don't read from any md or anything okay update everything and agents everything so you guys know the clean directive." The order of authority is now written into `CLAUDE.md` §1 as rule 0: his most recent chat, then `CLAUDE.md`, then everything else. A document in `docs/` is a record of a decision he made, never a reason to ignore what he has since said; when the two disagree, the file is corrected the same day. `docs/CURRENT-DIRECTION.md` is the one page that says what is live and what is superseded, and `CLAUDE.md` §5 now points there instead of at the numbered boards. The old references stay in the repository as history, because what we decided and why is worth keeping, but nothing new is matched to them.
- 2026-12-10 — **The flat's interior has no current reference, and nobody invents one.** The green boards 03 to 06 governed the apartment's walls, floors, prop style and daylight, and they are superseded with everything else in the numbered set. Nothing he has sent since shows an interior. So the flat keeps the look it has until he rules, and in particular it does not drift purple because the interface is purple. Raised with him; it is the only open question in the current reference set.
- 2026-12-10 — **Barefoot is the default and footwear is never an automatic category.** The founder: "ROOMATE characters should normally appear without shoes or slippers … Do not add a generic footwear customisation category that changes this established direction." Shoes exist as a deliberate, equippable exception for a particular outfit or character; nothing puts them on a raccoon on its own, and no default outfit includes them.
- 2026-12-10 — **An accessory is a 3D object on the raccoon or it does not ship.** "We do not want accessories that merely appear as icons in a menu." A cap sits on the head, a chain follows the neck and chest, a bag's strap crosses the body, glasses sit around the eyes without cutting into the muzzle, and all of it survives walking, running, turning and sitting. The character creator and the in-game wardrobe read from **one** equipment model: buying in a shop, equipping in the creator and wearing it in the street are the same record, and it survives a reload. A selectable icon with nothing behind it is a bug, not a placeholder.
- 2026-12-10 — **Prove the attachment pipeline on three items before producing a hundred.** His order, from the customisation directive: "Do not generate hundreds of assets before proving that the attachment system works." One cap, one pair of glasses, one backpack, each through the whole route — socket, metadata, equip, animate, save, reload — before any batch, and before any Meshy spend on wearables.
- 2026-12-10 — **First-visit discovery rewards are per player, per location, and granted once.** Not "the first player to find it", and not Market Row alone: every player gets their own first-visit reward at every eligible destination, recorded persistently so leaving and returning, or refreshing the page, pays nothing a second time. The reward is configuration in `packages/content`, not a number written into a location.
- 2026-12-10 — **Two agents at most, and the names stay.** The founder on 10 December: "you get only 2 agent Max with you and queue works to them organize it all all hands on deck clean works clean push". The earlier "exactly 3 agents" is superseded. The twelve destination names in his screenshot — Flat 3B, Market Row, Fairlight Square, Market Hall, Nail and Bucket, Number 14, Second Thread, The Late Shelf, The Long Night, The Long Room, The Mend, The Short Lease — are established and are not renamed, re-themed or quietly dropped.
- 2026-12-10 — **The two "screenshots" of the live build are redrawings of it, not photographs of it.** Worth recording because it nearly sent a lane after a bug that does not exist. The founder sent two upright images that read as his deployed game, one with `roomate-ten.vercel.app` in the browser bar, both showing emoji doing the work of icons. The client source contains **no emoji at all** — one arrow, in a comment in `scene/cameraView.ts`, and nothing else — and `screens/pause/` imports its marks from Lucide throughout. What gave it away: a housemate labelled "The Deloader", which is a garbled "Freeloader", and headings ("Everywhere you can go", "Who lives here") that exist in our repository only as _comments_ above the real components. So these are ChatGPT redrawings made from a screenshot of our build. They are useful as direction and they are filed as such; they are not evidence about what ships. The rule that follows: an image is treated as a reference until a grep or a run of the real screen says otherwise. `CLAUDE.md` §6's emoji ban stands, and as of today the client does not break it.
- 2026-12-10 — **Humour is a system with a memory, not a bag of jokes.** The founder's directive is explicit that comedy must not be "hardcoded separately into every screen": one engine, where a line is chosen because it fits the context — the place, the character's personality, the relationship, the time of day, what the player has been doing, what has already been said. Every line carries a cooldown and a history so nobody hears it twice in a row. It lives in `packages/content` with the rest of the writing, and it reads game state; it never writes it.
- 2026-12-10 — **A joke may never fake a game event, and may never cover a number.** His words: "The player should never receive a notification saying they earned money unless the transaction really happened," and "The joke must never disguise the actual amount being charged." So the humour layer is strictly downstream of the economy: it can comment on a payment, it cannot announce one, and a funny line never replaces the figure, the confirmation or the record. This is the one place where the comedy brief has a hard edge, and it is the reason the engine reads state rather than owning it.
- 2026-12-10 — **Comedy needs contrast, so not everything is a joke.** "Do not make every interaction a joke. Allow ordinary moments, sincere relationships and peaceful gameplay too." A quiet morning is a design requirement, not a gap in the content. The same goes for the slogan: it earns its place by being true in the rules, and a game that repeats it at every turn has stopped meaning it.
- 2026-12-10 — **What the humour never does.** From his own list, and binding on every line anyone writes: no humour at the expense of protected characteristics, no offensive stereotypes, no cruelty or humiliation, no forced slang, no meme that will date, and no two characters who sound the same. Everything is written to survive translation, because this game launches globally. A personality is a way of speaking and behaving, not a costume: two dramatic roommates must not produce the same scene as a tidy one and a careless one.
- 2026-12-10 — **The reference games he named are studied, never named in the repo.** His comedy directive names seven games as references for household chaos, daily dialogue, physical comedy, systemic humour and a world that is busy beyond the player. `CLAUDE.md` §5 and `tools/guards/naming.test.ts` already forbid writing those names into any file, so they are described by what they do and not by who they are. Four more were added to the guard's list on the strength of this directive, and the guard was checked by probe: a file naming one of them fails the build.
- 2026-12-10 — **The street stops being nine raccoons: four townsfolk and a dog, bought with the first 500-credit raise (cap now 1600, spend 1302).** The founder: _"I want the street to be filled with raccoons dogs Townsend people etc"_. Two of his own earlier rulings had quietly cancelled each other. On **8 December** he ruled that the city fills with other kinds built from _our_ body system — "a different head on the same rig", never imported, never at another fidelity. On **9 December** he threw out the box figure the crowd was made of ("All the characters are just Steve … they are not raccoons") and every passer-by became one of the cast's real GLB models. After that there was no shared head mesh left to swap, so `CROWD_KINDS` went on saying three quarters of the street was not a raccoon while every model the renderer could cast was one: the data said city, the screen said cast. **The 8 December promise is kept a different way: the same pipeline at the same fidelity.** Four townsfolk and a dog were cut from his own sheet `docs/refs/sheets/batch-2B-townsfolk.png` (the review of 9 December passed it twenty of twenty, and it is not part of the numbered reference set he superseded) by `tools/meshy/crop-townsfolk.ts`, then built by the same `make-characters.ts` run that built the twenty raccoons — same generator, same 10,000-triangle budget, same Mixamo rig, same ten clips, same optimiser, same flat Lambert in the scene. They come out at 10.3k–10.5k triangles and 0.51–0.53 MB each, pass the same `glb-contract.test.ts`, and are served from `/assets/city/` because they are not raccoons. **Cost: 255 credits** (5 x 51, nothing retried, one piloted before the other four), taking lifetime spend from 1047 to 1302 and the cap from 1100 to 1600 under his standing authorisation of the same day. **It costs the far tier no draw call**: a species is more models in the one baked atlas and the one instanced call, and the near tier was already one call per nearby person. Species is now decided in `crowdCasting.ts` from the kind weights (a quarter raccoon, two thirds townsfolk, one in twelve a dog) and the model within the species from the person's role; the named keepers behind the counters stay the raccoons they were.
- 2026-12-11 — **The dog is held back: the sheet draws it on four legs and the pipeline rigs bipeds.** The founder asked for dogs by name — _"I want the street to be filled with raccoons dogs Townsend people etc"_ — and `docs/world/places.json` gives five of its regulars to them: a bartender, a trainer, an attendant, a grounds worker and a server, all jobs done standing up. So an upright dog is wanted and is correct. What was built is not one. `docs/refs/characters/townsfolk/dog.png`, the crop the sheet gave us, is **a dog standing on four legs**, and `tools/meshy/make-characters.ts` rigs every character with `animation_type: 'biped'` on the Mixamo skeleton. The generator folded a quadruped upright onto a two-legged rig, and the result is a shapeless brown mass with no muzzle, no ears and no silhouette: it is the largest thing in `docs/screens/street/day-market-stalls-844x390.jpg` as of this morning, standing in the middle of the road, and it is exactly what `CLAUDE.md` §6 means by looking AI-made. The contract test caught the symptom rather than the cause — the shoulder axis came out 8.6° off square against a 5° tolerance, while the four townsfolk from the same run came out within 0.7° — and that failure was the only red in the suite. **So the dog leaves the roster and the four townsfolk stay.** Removed from `CrowdSpecies`, `CROWD_KINDS`, `CROWD_MODEL_IDS`, `CROWD_MODEL_SPECIES`, `CROWD_MODEL_DIR` and the casting's species list; the dog's weight of 10 went to the commonest townsperson (44 to 54) so the directed mix is unchanged and the cast stays at roughly a quarter of the pavement. `crowd.test.ts` now holds the gate open in the other direction: it fails if a dog is re-added as a kind or a model id, so it can only come back as a species with a model behind it. **Nothing is regenerated and nothing is deleted.** Re-running the same crop through the same rig would buy the same mesh twice, which his standing Meshy authorisation forbids; the two GLBs and the crop stay on disk, unreferenced and undownloaded, for the day there is an upright dog to cut from a sheet. **What is needed from the founder: one upright dog on a character sheet**, drawn standing on two legs and dressed like the townsfolk beside it, and it goes through the same pipeline for 51 credits. The five regulars in `places.json` wait for it.
- 2026-12-11 — **Story mode's sound starts with the one thing the simulation has to carry: every beat names the scene it passes through.** The founder, 11 December: _"Don't forget sounds and story mode in all areas and flow."_ `docs/design/STORY-SOUND.md` had been written on 10 December and held — _"ready, not wired"_ — because it was waiting on his big brief, and the brief has landed. Its first requirement is also its smallest: one field on a leg. The rule it serves is his own, and it is the reason story mode is not a cutscene: **story mode never mutes the city.** It lays a new layer over the world's own bed and the bed follows the walk **beat by beat rather than journey by journey**, so the ear hears the Row end and the square open up. A journey that reported one scene throughout would be a cutscene with music over it, which is the thing he ruled out, and nothing else in the codebase would have noticed. So `StoryLeg`, `StoryBeat` and `StoryMark` in `packages/sim/src/travel/story.ts` now all carry an `AmbientScene`, required rather than optional — an optional one would hold the previous beat's bed over a leg, and the place the player is standing in is the one place that must always be right. The sim stays pure: it handles ids, shares and minutes, and still has no words and no sounds in it. **The words and the shares are content** (`CLAUDE.md` §8): `packages/content/src/journey/legs.ts` holds four routes — out to the market, home again, out to the square, out to a venue at night — grounded in the world that exists rather than a city that does not (Number 14 on the north block, the Row, the market hall, Lampside, Fairlight Square). Coming home is **not** the outbound walk reversed, deliberately: you are carrying something, the light has moved, and the last beat is a door rather than a threshold; a mirrored route would make the fifth round trip of a day read as one long corridor. Two guards are new and both bite under mutation: a route whose legs all name one scene fails, and so does a line over twelve words, a line with an emoji, a line saying "coming soon", copy no leg uses, and a leg with no line. **Still his to decide, and it is the open question `STORY-SOUND.md` ends on:** one score cue per district, or one per journey type? The doc recommends per district. Writing the routes as journey types makes per journey type the cheaper fit now, and it may be the funnier one — the walk home from the square could have its own exhausted little theme — but the recommendation is not mine to overturn. **Nothing has been downloaded yet.** The accents, the surface footsteps and the first district cue come from CC0 sources in `docs/SOURCES.md`, licence checked on the page every time and every file logged in `ASSETS.csv`, and the pilot is one cue before a set of them.
- 2026-12-11 — **The floating raccoons do not exist, and the measurement that invented them was mine.** Worth recording in full, because the wrong fact reached two lanes and got written into a file before it was caught. Looking at the re-rendered street shots I saw what read as crowd raccoons lying on their sides in mid-air, measured the shipped GLBs with `getBounds` from @gltf-transform, found `townsfolk-slim.glb` at 1.96 m wide by 0.42 m tall, and concluded that these rigs author their bind pose lying down — so a figure drawn before the mixer posed it would appear horizontal and over-scaled. That was handed to a lane as established fact and put in a second lane's brief. **It is false.** `getBounds` reports the _geometry_ box and ignores the skin's inverse bind matrices; read the same file the way three.js draws it, with `SkinnedMesh.getVertexPosition`, and every bind pose in the project is a **standing T-pose** — all 19 near files and all 13 far files, bind height equal to idle height within 5%. A figure stuck in its bind pose would stand with its arms out, never lie down, so no ordering race could produce what I thought I saw. The lane then drove the real client under Playwright at all four sizes, day and night, and sampled roughly ten thousand visible figures: worst spine tilt 18° where lying is 90°, worst arm angle 46° where a T-pose is 85 to 90°, every foot within 3 cm of the pavement, every height inside the intended band. It isolated the exact figure from the screenshot — a shopkeeper, identified by matching its texture colourway — hid every other mesh and photographed it alone: upright, feet down, spine 7° off vertical. **The composition was the defect, not the pose** (A-071): a crowd raccoon standing a metre from the lens under a steep overhead camera, head and tail filling the frame, torso hidden behind the player. Two lessons, both already rules we have: a measurement is not a fact until it is taken with the instrument the renderer uses, and "I looked at a screenshot and saw X" is a hypothesis to test, not a finding to brief — the same mistake in kind as treating the 10 December redrawings as screenshots. What the session cost was real and the finding it produced is real too, along with two latent hazards nobody was looking for (A-072, A-073).
- 2026-12-11 — **Every face in the interface is a render of the real model, taken offline from the GLBs we already own.** Master-prompt item 1, and `docs/AUDIT-2026-12-10-MASTER-PROMPT.md` §7 called it the cheapest big win on the list: `ui/RaccoonMark.tsx` drew a flat vector raccoon from two colours — a fur and an accent — wherever a face belonged, which is precisely the founder's complaint that the game shows a sticker where the character should be. Nineteen approved, rigged, textured GLBs were already on disk, so no art was commissioned and **no Meshy credits were spent**. `pnpm portraits` drives a developer page, `apps/client/portrait.html`, through every one of them with Playwright and writes two PNGs each: a head-and-shoulders square at 192 px and a full figure at 384x557, which is the 1:1.45 box every body-variant call site already draws. **One camera and one light rig for all nineteen**, borrowed rather than reinvented — `STAGE_LIGHTS`, `createStudioEnvironment`, `tuneCharacterMaterials`, `resolvePose`/`applyPose` and `measureNormalisation`, the same code the live stage uses — so a portrait and the raccoon standing beside it on the creator are lit the same. **It is deterministic**: the idle clip is sampled at twenty-four fixed times, the tallest sample is the frame that is rendered, and two consecutive runs are byte-identical, so a diff in a committed PNG means a model changed. A new raccoon needs one command and no second list, because the page reports the cast from `characters.ts`. **The drawing stays, as the loading state and the fallback** (`FlatRaccoon`, `CLAUDE.md` §6): the portrait is a file on the network, and a hole where a face goes is worse than a drawing of one. **The 1.3 MB of PNGs is not first-load weight**: nothing imports them, they sit in `public/`, and each is fetched by the `<img>` that needs it — 15 kB on Home, about 360 kB on the creator, which is the one screen that shows all nineteen and which also loads a 600 kB GLB. The dev page is not in the production build's inputs, exactly as `net.html`, `world.html` and `transit.html` are not. **Two traps are written up in `src/portrait/main.ts` for whoever renders a model next**: `Box3.setFromObject` reads the geometry box, which is the unposed mesh and, on these files, a different scale (the Bill-Payer's geometry box is 1.60 units where his posed skin is 1.11); and `SkinnedMesh.computeBoundingBox` already carries the wrapper's scale in its answer, so applying the wrapper's matrix to it counts the scale twice — that one put eight of the nineteen at 2.3 m instead of 1.6 and shrank them into the middle of their tile.
- 2026-12-11 — **Story mode is told over the seconds the player watches, not the sim minutes the journey costs.** `packages/sim/src/travel/story.ts` deals a journey's span out across its legs, and the obvious span to hand it was the plan's minutes. On this map that is wrong, and wrong in a way that would have shipped looking fine: a walk from Number 14 to Fairlight Square is **0.6 sim minutes**, so four of its five stretches round to nought and every journey in the game tells one beat. The player is not watching 0.6 minutes, though — `TRAVEL_PLAYBACK.minRealSeconds` holds the playback on screen for four and a half real seconds whatever the distance, and that is the thing the story has to fill. The same discovery is already written up a package away, in `transit/fares.ts`: the per-minute factor there "had never once been used" because every ride in the district took the floor. So the hook hands `planStory` the playback seconds. The clock is untouched either way — `land()` spends the plan's minutes however fast the playback ran — and the sim stays unit-agnostic, which it already was. The second half of the same problem: four and a half seconds divided by five stretches is 0.9 seconds a line, which nobody finishes reading. `STORY_BEAT.shortestSeconds` in content is the floor, and the telling is cut to fit it, so a district walk is three stretches and a longer trip would be more.
- 2026-12-11 — **The background thought Fairlight Square was indoors.** `sceneOf` in `apps/client/src/audio/ambientLife.ts` decided "is the player inside?" by asking whether the place id sits under the district. Every block on the Row does: `block-a` through `block-i` and `fairlight-square` are all addresses under `market-row/`. So standing in the middle of the square, on the hospital forecourt or outside any shop played the **flat's room tone** and none of the street's own air. Only the blocks that happen to hold a venue escaped, and they escaped on the line above rather than on their merits, which is why nobody had noticed. Indoors is now Number 14 and nothing else. The block is not the building either: `block-a` is the pavement the building stands on, and a pavement is the street. Found while writing story mode, which needs the same function to decide where a beat sounds like; pinned with a test over all four outdoor blocks.
- 2026-12-11 — **Every screen's back arrow is written down once, and Escape is bound to it.** The 10 December audit asked for "an audited sweep: Escape on desktop, and a written list of every screen with its correct return context," and said plainly what it was: "That is a test, not a rebuild." Twenty-seven screens each named their own destination in their own JSX — not wrong anywhere in particular, wrong as a whole, because nobody could read the shape of the game's navigation without opening twenty-seven files and no test could notice a screen coming back to the wrong place. `apps/client/src/state/returnTo.ts` is now the one table; the screens call `back()` with nothing and the router asks the table. Four properties are enforced rather than hoped for: every screen drawing a `SubHeader` is covered (found by reading the screens, not by a hand-kept list, so next week's screen is covered the day it is written), no screen returns to itself, following the returns from anywhere reaches Home without going round in a circle, and nowhere is more than three presses from Home — the last one is not a style rule but a phone rule, since a screen four deep is a screen a player gets lost in. **The table is a fallback, not the route**: when the player pressed something to get there, `back()` still pops the entry the router pushed and returns them where they actually came from, which no table can know. The e2e proves exactly that — Escape out of the Bag goes to the Shop, because that is where that player came from, while the table says Home.
- 2026-12-11 — **Escape is the back paddle for a keyboard, and it stands down for three things.** `CLAUDE.md` §3: touch is the main input and desktop adds keyboard on top. Every screen below Home has carried a back paddle for weeks with no key bound to it, so a desktop player reached for Escape, got nothing, and reached for the browser's own Back — the one control that can take them out of the game. It now calls the same `back()` the paddle calls, so there is one behaviour and one table answering for both. It does nothing over an open sheet or modal, nothing while the player is typing (Escape in a text field is how you abandon what you are writing, and a screen that jumped out from under a half-typed message would be worse than no key at all), and nothing on a screen with no back arrow, because a key that does what no button does is a control nobody can discover. The sheet case needed `apps/client/src/ui/dismissStack.ts`: two `window` listeners for one key, and `stopImmediatePropagation` cannot settle it because it only silences listeners added _after_ the one that calls it — and the router's is added first, before any sheet exists. So the dialogs say out loud that they are open and the screen's Escape stands down while any of them is. A counter, not a flag, because a sheet can open a modal over itself.
- 2026-12-11 — **The main menu is ranked, not coloured, and the slogan is brand rather than banter.** Home drew four rows in gold, violet, jade and coral — four equal weights in four colours, which is exactly the look `CLAUDE.md` §6 names: a generic web app where everything is emphasised, so nothing is, and the player's eye has to read all four rows to find the one that starts the game. The founder's menu board of 10 December does the opposite, and `docs/refs/identity/README.md` says in as many words what we take from it: "card weights, gold for the one important action." So there is one gold row, half again the height of the rest, and everything under it is the same purple. Nothing was deleted to get there — `MenuRow` still carries all four tones and the kit gallery still shows them. The slogan, **Slow is smooth. Smooth is fast.**, is now printed under the wordmark where the board puts it, and taken _out_ of the humour table, where it had been one street line of forty: a slogan delivered as a passing quip is worth less than it cost, and the same README says it "is now the game's own". It is not drawn on a phone held sideways — tried, and on 390 px of height it still held its share of the row, squeezed "Flat 3B is still standing" onto three lines and pushed the hotbar off the bottom of the screen. §3 says redesign rather than shrink, so on a short screen the game signs itself on the title screen instead, where the wordmark has room to be the wordmark.
- 2026-12-11 — Saved outfits are a note, not a possession. An outfit is a record of which slots held which item ids, stored under `roomate.outfits.v1`; the clothes stay exactly what they were, lines in `things`. Putting one on is a set of moves through `useThings`, planned by `planOutfit` in `packages/sim/src/wardrobe/outfit.ts`, which is the same set of moves a player could make by hand. Two consequences on purpose. A note can name something you have since sold, so wearing it puts on what you still own, leaves the rest of the slots bare and names the gap in words — a missing hat never becomes another hat, because a screen that substitutes is a screen that lies. And forgetting an outfit never touches the clothes.
- 2026-12-11 — Four outfits, and the drawer is a drawer. A phone held sideways gives the wardrobe's right-hand panel about 330 px, which the slot row and one rail already fill, so the outfits are one more chip at the end of the row rather than a band of their own: a ninth chip costs no height at all, and a wardrobe with the saved looks at the end of it is how a real one reads. Four is what fits that row of cards at the 44 px touch target with their names readable; a fifth starts a scroll on a screen CLAUDE.md §3 says must not scroll. `OUTFIT_TUNING.most` and the words that say "all four" are checked against each other by a test, so raising one without the other cannot ship.
- 2026-12-11 — The sound of putting an outfit on is the clothes, not the button. `cloth` plays only when `planOutfit` actually moved something; a tap that changes nothing is silent. This is not an exception to the 9 December rule that controls make no sound — it is that rule: the raccoon changing is a world event, and the game already speaks it with `zip`/`cloth` through `verbVoice`.
- 2026-12-11 — **A place now says what it is for, and the purpose is read off data we already held.** Audit §4: the destinations wore near-identical marks, the list read as a list rather than a city, and nothing told a player what a place was for before they paid the fare. Nothing underneath was rebuilt — the destinations, the fares and the times were already real. `packages/content/src/city/purpose.ts` works a purpose out in three steps, narrowest first: the place's own id for the three that carry it nowhere else (the hospital, the pavilion, the square), then the kind of venue trading there, then the kind of address. Eleven purposes, each with a label, a line of what you can do there, a mark id and a category. **The marks were identical for a reason worth writing down**: the plan tinted a place by its _level_, and every shop on Market Row is a `building`, so eight different shops were one colour by construction. They are tinted by purpose now (`--c-purpose-*`), and each row carries its own Lucide glyph on that tint. The filter above the list is drawn only where a view holds more than one kind, and an **area** — a city, a district, a block — is given neither a chip nor a "what you can do" line: its own line already says what it is, and a chip reading "Area" nine rows deep is the filler §6 bans. The row's wide layout is a `@container panel` query rather than a media query, because the Map is a `split` screen and on a tablet its 1180 px viewport is a 450 px column: the width-only query fired there and crushed the text to one word a line.
- 2026-12-11 — **A discovery reward is a real transaction or it is not announced, and the once-only rule lives in two separate records.** The build of the 10 December ruling above. The rules are pure, in `packages/sim/src/world/discovery.ts`: no clock, no randomness, no coins moved. The amounts are configuration, in `packages/content/src/city/discovery.ts`, by purpose — nought for home and for an area, 20 to 40 for the rest, scaled so the whole city found once is a fraction of a week's rent. The record keeps **two** lists, and keeping them apart is the point: `seen` is every place reached, which is what the map means by "Been here", and `rewarded` is every place actually paid for, which is the once-only rule and the only thing that may stand in for it. So the order is: ask the simulation what may be granted, put it through `useJar.earn` — the one call that credits the wallet, writes the Trail line and moves the purse together — and keep the record **only if that succeeded**. A refused payment leaves the visit remembered, the reward unclaimed and the player told nothing; there is no path that announces money without a ledger entry behind it, and the arrival card draws the entry's own amount rather than the amount that was hoped for. Proven end to end by comparing the announced figure with the purse in the browser's own storage, and by mutation: a store that announced the claim without the transaction survived the first suite and is now killed by a test that stages the Jar refusing.

## 14 December 2026: the founder's reset, and the decisions he handed over

He said, in the main session: "from the phone HUD to the dog reference and any big decisions please think of the best way that help the platform". These are those decisions. Each one is explained to him in plain words in chat the same day.

- **14 Dec · The main session's chat is the authority.** `CLAUDE.md` §0 rewritten. Every prompt he sent is kept word for word in `docs/refs/chat-prompts/`. His own security and money rules are kept because he set them.
- **14 Dec · Seven agents.** Five build lanes, one bugs lane, one recommendations lane. Each works in its own git worktree so seven people never type into one file at once; the coordinator reviews, re-audits and merges into the working branch. Nothing goes to `main`.
- **14 Dec · D-001, the small-phone HUD: take the collapsible card (C-087).** The status bars become one small chip at top left that opens with a tap, and the movement stick is drawn only where the thumb lands. That frees the screen without removing a single feature. Target: the interface covers less than 15% of a 780x360 phone.
- **14 Dec · D-003, email: Resend, as the SMTP server behind Supabase Auth.** Host `smtp.resend.com`, port 465, user `resend`, password a Resend API key, sending from a domain verified in Resend. The key goes in the Supabase dashboard by him, or through the secure credential form, never in chat or the repo.
- **14 Dec · A-069, the dog: a real dog on four legs, not a dog-person.** The ChatGPT page he sent (a roommate's dog that chews shoes, steals food and barks at night) is a pet, like the cat. A biped rig cannot make a good four-legged animal, so the dog and the cat come from a CC0 animated animal pack (Quaternius first, licence checked per file), at zero Meshy credits. The five dog "regulars" in `places.json` become townsfolk.
- **14 Dec · D-002, clothing: wearables on sockets, not a Meshy model per outfit.** Hats, glasses, bags, scarves, chains and garment cuts hang on body sockets and follow the bones. Meshy is spent only on hero pieces that code geometry cannot make well.
- **14 Dec · D-004, Coin: x100 minor units everywhere**, the database included, because the client and the sim already count that way and a rounding bug in money is the worst bug there is.
- **14 Dec · D-006 to D-009, the four visual recommendations: all yes.** A flat toon pass on fur to match the props; a warm sun, contact shadows and kerb and paving texture on the street; the three-quarter street camera; lighter in-game panels with purple kept for menus.
- **14 Dec · D-012:** door numbers and lift buttons stay. Numerals are wayfinding in every country.
- **14 Dec · D-013, faces:** built in-house as swappable face decals on the approved heads (eyes, brows, mouth), not waiting on a sheet.
- **14 Dec · D-014, Meshy past the cap:** he allows 500 more whenever the cap is hit. First spends: animation clips that fix stiff movement (walk and run variants, start, stop, turn, sit on a chair, talk), then young versions of the cast. Every spend logged with its reason before it is made.
- **14 Dec · D-015:** "roomates" in body copy is a typo. The brand is ROOMATE.
- **14 Dec · D-016:** the old Profile and Settings screens retire into the Den.
- **14 Dec · D-017, the city plan:** approved by the coordinator, and it now includes the airport and a school, both built complete with their real-life flows.
- **14 Dec · The paid character picker:** his own wording, "Coming soon", with the price shown. His chat outranks the old filler rule.
- **14 Dec · Character size:** every character a little smaller (about 0.88 of today), adults varied between 0.9 and 1.05 of that, and young versions at about 0.72 with child proportions (bigger head, shorter limbs). Crowds keep personal space: no clumps, a cap on how many stand in one spot.
- **14 Dec · Movement:** the stiffness is fixed in two layers. Procedural (hips that sway, a spine that counters the hips, arms whose swing follows speed, a head that stays level, lean into turns, feet that do not slide) and better clips (Meshy animation library where it pays).

## 14 December 2026, afternoon: the world expansion directive

His prompt and benchmark: `docs/refs/chat-prompts/2026-12-14-world-expansion-camera-admin-copilot.md`, `docs/refs/benchmark/2026-12-14/`.

- **14 Dec · Homes follow the character, the roommate idea stays.** The look of the world is no longer "one shared flat". Each playable character starts in a home that fits who they are and what they earn: The Boss in a large duplex with a pool and garage, The Freeloader in a small room, others in studios, flats, bungalows and family homes. Roommates still share a home; the comedy of sharing is the game. Homes can be upgraded and furnished over time.
- **14 Dec · Varied streets.** No street of one repeated house. A modular house system with real variants: modern bungalows of several designs, duplexes, apartment blocks, older houses, gated estates, penthouses. Every interior furnished to a style, with working fans, AC, wall-mounted and standing TVs, laptops.
- **14 Dec · A world, not a country.** Several regions with their own climate: a warm coastal city with a beach, a snowy winter region, a temperate home city. Travel between them by flight, train, bus or taxi, with no visas. Weather is simulated per region: sun, heat, cloud, sudden rain, storms, snow that settles.
- **14 Dec · Eight lanes.** He asked for one agent dedicated to story mode. The seven lanes keep going and an eighth, story mode, joins. Story mode for travel moves from Lane 5 to the story lane.
- **14 Dec · Cars from public CC0 sources** (Kenney, Quaternius, Poly Pizza CC0 items, each licence checked on its own page), and original designs. Never a real badge or logo.
- **14 Dec · Camera modes:** first-person eye view, third-person follow, close, wide, elevated, overhead with floor cutaway, orbit, photo. Saved per player. Touch: drag to look, pinch to zoom.
- **14 Dec · Movement speeds:** slow walk, walk, brisk walk, jog, run; joystick pressure sets the pace on touch, Shift and Ctrl on keyboard. Animation always matches ground speed.
- **14 Dec · The AI copilot needs a model provider key.** It is designed now and built once he provides a key through the secure form. The game works fully without it.
- **14 Dec · School and airport designs ruled** (Lane 7, `docs/design/SCHOOL.md`, `docs/design/AIRPORT.md`). He asked for a real school with a gate, gateman, enrolment and exams, and a full airport journey with no visa. So:
  - (a) the Night Class becomes Ringtail Academy's evening timetable (NAMING.md updated);
  - (b) the student card is issued on enrolment, and Ringtail Academy Registry issues it;
  - (c) boarding a flight needs only the resident card ("it's a world", no visa). The travel document becomes an optional Flyer card for online check-in and fast track;
  - (d) a snowy region, Whitepine in the Northlands, joins the map, with Saltmere as the warm coast, so winter and summer both exist.
- **14 Dec · Homes design ruled** (Lane 7, `docs/design/HOMES.md`). He asked for homes that follow the character, from small rooms to a pool duplex, without losing the roommate idea. So:
  - (a) the Freeloader, Gym Bro and Rider move from Flat 3B to Number 9, a shared house, and the roommate comedy goes with them;
  - (b) `ECONOMY.rentAmount` and `startBalance` become per-home values in a new homes content table;
  - (c) Lane 2 gives Flat 3B its devices first: a working fan and AC are added, nothing is restyled.
- **14 Dec · Streets design ruled** (Lane 7, `docs/design/STREETS.md`). He asked for varied streets, with bungalows and duplexes of different designs. So:
  - (a) named landmarks (the school gate, the airport, hotels, shop fronts) carry their invented names in letters, because he asked for the school's name on its gate. Generic street signs stay pictograms and numerals. Every name is invented and global.
  - (b) Riverside has five districts joined by a Ring Road: Market Row (kept as it is), Larkhill, the Old Lanes, Hillcrest and Tower Quay.
- **14 Dec · Weather design ruled** (Lane 7, `docs/design/WEATHER.md`). He asked for snow, summer, sudden rain and strong sun, felt in the scene and in the characters. The old crowd.ts rule "palette and density, never particles" is retired. Palette and density stay as the base layer, and rain, snow and lightning particles go on top, each cut back by device tier. The existing three weathers become aliases inside the wider eleven, and day one stays clear.
- **14 Dec · Vehicles design ruled** (Lane 7, `docs/design/VEHICLES.md`). He asked for cool cars from public sources, plus police, ambulance and fire vehicles, with enter, drive and park flows. So:
  - (a) the four hero cars (coupe, supercar, sports four-by-four, convertible) are designed in house. If Meshy is used for a body, only Lane 3 spends it, logged before the spend. Every other car is CC0, with the licence checked on its own page. No real badge or logo.
  - (b) fuel and charging are a light running cost. Charging at home goes on the home bill.
  - (c) no traffic fines in this version: a horn and a humour line instead.
- **14 Dec evening · Re-split for the frontend transformation.** He asked to move related work to lanes with similar work and free two lanes for his new prompt. The freed lanes are **Lane 5**, which becomes Frontend transformation and keeps the compact HUD it was already building, and **Lane 7**, which becomes People at work, interiors and costumes once HOTELS.md is done. Weather moves to Lane 2. Lane 7's remaining design files move to the lanes that will build them. Interiors move from Lane 2 to Lane 7. The prompt's "two-agent structure" maps onto these eight lanes: World and Gameplay is Lanes 1, 2, 3 and 7; Frontend and Experience is Lanes 4 and 5; story is Lane 8; bugs, support and admin are Lane 6. Details are in `docs/LANES.md`, "Re-split".
- **14 Dec evening · Rooms are separated by full-height walls with doors**, never low dividers, in every interior except Flat 3B until he rules on it.
- **14 Dec evening · Messaging is an inbox first**: every conversation is listed, tapping one opens the direct message, and group chats have invites.
- **14 Dec · Hotels design ruled** (`docs/design/HOTELS.md`). The lift becomes a shared building part with a simple controller, built by Lane 2. Number 14's curtain move switches to it once it is built. Hotels are built by Lane 1, as LANES.md queues them.

## 14 December 2026: story missions (Lane 8)

- **The story is a line, not a board.** One mission is offered at a time, in chapter order, from a pill in the HUD's top-left column. Free roam is never locked by it.
- **The world reports, the sim decides.** Every way of getting somewhere (a door, a counter in reach, on foot to a doorstep or the square, a journey) is reported as the same `arrived` event; talking to a roommate and buying at a counter are reported the same way. Nothing on screen ticks an objective. If the objective asks for the place the raccoon already stands in, it counts at once, so nobody walks away and back to prove it.
- **Money moves before it is named.** A reward is earned through the Jar and claimed in the save before the card says "+10 to the Jar"; a priced option (Mirek's tab) is checked with `canChoose`, then debited through the Jar, then reported. A reward a closed tab left owed is paid the next time the game is up.
- **Story trust is real trust.** The story keeps its running total per roommate in its save and hands it to the flat's roommates on mount (they are rebuilt each session), then each new nudge as the difference.
- **Scenes never trap.** One tap per line, Skip per scene, a decision can be put off with "Not yet" and comes back from the pill.
- **One card in the flat's card column (14 Dec, late night).** The quest card and the story pill stacked came to 21.2% of an 844x390 screen against the 19% ruling. They now share one slot. A story mission the player started takes it. Otherwise the house's quest has it. With no quest, the story's offer or its "picks up at" pill shows. The street HUD has no quest card, so every chapter's offer is always on the street.
  - Why: the founder's "one thing on screen at a time". The rent and chores quests are the game's spine and are not hidden by an offer. A mission in progress is what the player is doing right now, so it outranks them.

- **14 Dec · Cast costumes** (`docs/design/CAST-COSTUMES.md`). Approved looks stay as they are. A work costume is a second outfit worn only on shift. Small work pieces (hard hat, hi-vis, apron, tabard, lanyard, tool belt, white coat) are wearables on sockets, built now by Lane 7. Full costumes wait for the founder's art, as he asked to design them. Barefoot stays the default; safety boots are worn only on the building site, and the Night Nurse wears clogs on shift. The Night Nurse keeps her home in Flat 3C and works the night shift at the Mend. Lettering and maker marks on clothes are removed (the Meter Man's chest, the Influencer's hat label, the swoosh-shaped trainer mark).
- **14 Dec 17:00 · The quality bar** (`docs/QUALITY-BAR.md`). He set a high-fidelity third-person city game as the visual bar for the whole game, while keeping our identity. This overrides GRAPHICS.md wherever they disagree: the look moves from flat colours to PBR materials, real light, post-processing by device tier, dense and ordered streets, and no void anywhere. Raccoons, humour, the global setting and invented names stay. The first load stays small, and high-resolution textures stream in after it. Graphics-pipeline work (lighting, post-processing, materials, skyline) is Lane 2's first job.
- **14 Dec 17:25 · Context themes replace one cream-and-gold look.** He asked for real-world UI with colour that changes through the experience. Tokens gain a theme layer keyed by place and activity: hospital, airport, night, market, forest, beach, snow, phone, home. Each tints surfaces, accents and choice lists, and the brand base stays underneath. Gold is only the primary action and anything earned. Lane 5 builds the theme layer in the design system, and every lane uses it.
- **14 Dec 19:00 · Neutral interface base.** The master directive asks for a black, charcoal and white UI with the world supplying the colour. This supersedes the purple-surface and gold-accent rule. Place colour from the 17:25 theme layer stays as the accent layer only. Gold is kept for things earned; purple is kept in the logo and loading identity only. The identity boards in `docs/refs/identity/` are superseded for UI surfaces.
- **14 Dec 19:00 · The ground is a hero asset.** Asphalt, paving, kerbs, drains, road paint and plazas are built and textured first, as part of Lane 2's pipeline work.
- **14 Dec 19:00 · A recommendations agent again.** The directive asks for a recommendations agent whose active queue is reset to the new standard. Lane 7 stays on people at work and interiors, so a ninth lane, **Lane 9 (recommendations and research)**, is started. It writes docs only: it archives superseded ideas, reviews the research library in the prompt, and keeps a ranked queue. Lanes 1–8 keep their roles; the directive's "seven agents" maps onto them.
- **14 Dec 20:30 · Lane 7 · Furniture collides by rule, not by flag.** The founder walked through furniture. Instead of fixing each entry, the sim treats every floor-standing furniture kind as solid (`packages/content/src/apartment/footprint.ts`). The one exception is a piece on someone's interaction point, like the chair under a desk, because a raccoon is meant to stand there. A new interior cannot forget its colliders.
- **14 Dec 20:30 · Lane 7 · Every interior stands in its building.** Each interior is given a storey and a landmark on the Row (`INTERIOR_SETTINGS`). The client draws the storeys below, the street and the block opposite, and haze. The camera never sees a void. This is a cheap stand-in, built from boxes in one merged draw per surface, until Lane 2's exteriors can be drawn round an interior.
- **14 Dec 19:40 · Render foundation approved** (Lane 9 R-01, `docs/RESEARCH.md`). The founder's quality bar requires these, so:
  - The 5 December "no HDRI" ruling is reversed for the world: CC0 HDRIs from Poly Haven, for day, overcast, sunset and night.
  - KTX2 is adopted for world textures, streamed after first load.
  - `postprocessing` and `n8ao` may be added by Lane 2, pinned and with a bundle-size note, used only on mid and high tiers.
  - The draw-call budget is re-measured per tier by a cost harness, not assumed.
  - Quaternius assets are used only from packs whose own page says CC0. The paid tier waits for the founder.
  - Hero cars may use Meshy (Lane 3 spends, within the +500 allowance, logged first).
- **14 Dec 20:00 · Riverside has seven districts.** The five from STREETS.md (Market Row, Larkhill, the Old Lanes, Hillcrest, Tower Quay) plus Lampside (nightlife) and The Green (park, lake and courts), joined by the Ring Road. Lampside and The Green are established names and are kept; nothing is renamed. `docs/design/DISTRICT-KITS.md` is the per-district visual spec, and Lane 2 turns it into a typed `districtKit` table. Health signs never use a cross: the red cross is a protected emblem.

## 14 December 2026, night: high-gen architecture, brands, twelve lanes

The founder: `docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorg.md`. The full plan: `docs/BUILD-FLOW.md`.

- **The ROOMATE architecture is modern, as in his image 2.**
  - What: flat roofs with parapets; cream or timber-look cladding over a charcoal stone base; large black-framed glazing; glass balconies; hedges, lawns, driveways and garages.
  - Why: he named the image "how the roomate architecture should look". A pitched-roof cosy house is the strongest life-sim signal we have.
- **Real heights.**
  - What: storeys of 3.0, 3.5 and 4.5 m; houses of 2 to 3 storeys; blocks of 4 to 12; towers of 20 to 60. A skyline from every street, with cheap stand-ins far away.
  - Why: he asked for buildings and roofs to "look high". Short buildings read as toy-like.
- **Characters read smaller through the camera and true scale, never by squashing the approved models.**
  - What: the default follow camera holds the player at about a fifth of the screen height on a phone in landscape. One scale table, `content/world/scale.ts`.
  - Why: the T-poses are preserved. The look he wants is a figure in a large world.
- **The interface: design system v2, smaller.**
  - What: controls are 36 to 40 px to the eye in 44 px touch areas; icons are 18 px; text stays 14 px or larger; the HUD takes under 10% of 780x360.
  - Why: he said containers, buttons and icons should be smaller. The touch and text floors in `CLAUDE.md` still hold.
- **Brands are original.**
  - What: real chains are inspiration for the category only. Each brand gets its own name, a mark we draw, colours, a menu with honest prices, staff and a uniform.
  - Why: he asked for brand shops and restaurants "and make name". No real logo or trade dress, the same rule as always.
- **No screenshots to the founder until the new frontend system is done, first page to last.**
  - What: the lanes and the coordinator keep shooting and reviewing internally.
  - Why: his order, so that he sees the finished level, not steps on the way.
- **Flat 3B gets the interior upgrade.**
  - What: the earlier hold on its look ends.
  - Why: he asked for every inside to be upgraded to high end.
- **Twelve lanes.**
  - What: Lane 10 architecture, Lane 11 commerce and brands, Lane 12 vehicles, traffic and parking. Vehicles leave Lane 1, building exteriors and shops leave Lane 2, and fans and AC go to Lane 7.
  - Why: he asked for more agents, organised deeply. These three are the largest bodies of work. Each is now a lane of its own, with its own folders, so no two lanes edit the same files.
- **Sleep and the speckle come before anything new in Lane 3.**
  - What: Lane 3 fixes these two first.
  - Why: he has reported sleep three times. The ward photo shows the Boss standing on a bed.
- **Lane 6, 14 December night: five staff roles, checked in the database.**
  - What: super administrator, administrator, moderator, support and community manager. Three functions decide everything: `staff_role_can` (actions), `staff_role_handles` (which tickets) and `staff_role_manages` (who may grant what). Only a super administrator makes an administrator, and the last super administrator cannot be removed. The design is in `docs/design/ADMIN.md`.
  - Why: the master directive, §19, names these roles and asks for clear responsibility boundaries, so no moderator gets administrator access.
- **Lane 6: the cutaway leaves nothing drawn across the raccoon.**
  - What: within the last quarter of the line from the camera to him, a solid surface cuts a clean hole, with no ghost of dots. Nearer the camera the ghost stays. The numbers are `CUTAWAY.clearFrom` and `CUTAWAY.clearBy`.
  - Why: the founder's photo, `inside-wardrobe.png`. Collision held, but the ghost of the wardrobe drawn over him read as him standing inside it.
- **Lane 6: a verb that contradicts what he wears is hidden, not refused.**
  - What: feet verbs carry a `feet` rule. "Slippers On" is offered barefoot or in socks. From shoes or sandals it becomes "Swap Shoes" or "Swap Sandals". It is not offered at all in slippers. Each character's own footwear is recorded from the rendered portraits.
  - Why: a need gate is temporary and worth explaining. Offering to put on slippers he already wears is just a wrong option.
- **Lane 6: the flat's day is saved.**
  - What: the clock, the household and the needs are saved together under `roomate.flat.v1`. They are resumed from that save on reload, and from the running day when the flat is rebuilt.
  - Why: R-21. A reload skipped rent, and a closed screen reset the jar and the needs.

## 14 December 2026, night: Lane 4 phone rulings

- **The phone is a neutral graphite device.**
  - What: near-black and charcoal surfaces, off-white bubbles for the player's own lines, white for the primary action with black ink; place colour may tint accents through the phone's own variables, never its surfaces. No gold in the phone except money earned.
  - Why: the 19:00 ruling (neutral base, gold only for things earned, no yellow brand accent).
- **A group is either roommates or players, never both.**
  - What: cast groups live on the phone; player groups live on the server for as long as the room does.
  - Why: the cast answers from the phone's own reply books, players through the server. Mixing them would mean a cast line the other players never see, which is a lie about the group.
- **"Good night" is not a slur.**
  - What: the chat floor's folded stem matched "night". An allowlist of night words now passes; tests prove "good night" and "Nightmare of a day" get through.
  - Why: a group called "Pizza night" was refused as unkind. The floor must not punish ordinary words.
- **A reply counts as read.**
  - What: when a player answers, the sender's earlier messages turn to read even if the read mark was lost on the way.
  - Why: an answer is proof they saw it, and a lost mark should not leave the sender guessing.

**The streak is kept by the database, called from the browser (14 December, night).**
`keep_streak_day()` reads the database's own clock, so the day is never the
client's; the browser sends only its time zone offset, saved once and changeable
once a week. It is called with the player's own token when a game day in the
flat ends, the same trust path as `send_coin`, rather than through the game
server, which holds no service key. Known gap, recorded on purpose: a signed-in
player could call it directly and keep a day without finishing one. The payout
is bounded (each milestone once, by primary key). Closing it means granting the
function to the service role only and calling it from the game server, which
needs the founder's service key. The streak's rules live twice (sim and SQL)
and `packages/sim/src/streak/daily.test.ts` fails if they drift.

**The clock chip stands down while the phone is open.** At tablet size the
phone sheet half-covered it; the phone carries its own hour and purse, so the
HUD shows one of them, never both.

## 14 December 2026, night: Lane 9's review of the build flow (R-26 to R-34)

- **R-26. The 28% resting-framing floor is retired.**
  - What: `CAMERA_READABILITY.minRestingFraction` and the 28 to 34% band in `cameraLadder.test.ts` change to the new framing, about a fifth of the screen height. Lane 3 does it with the scale table. Lane 3 decides whether the raccoon's 1.6 m height changes; the doors grow to 2.2 m either way.
  - Why: the founder's ruling that characters read smaller outranks the old floor.
- **R-27. First load stays under 8 MB.**
  - What: the first load carries the opening, the flat and its street. Every other district streams in behind the travel transition. Lane 6 adds a test on the first-load size.
  - Why: HDRIs and PBR textures would break the budget in `CLAUDE.md` §9.
- **R-28. One asset intake script.**
  - What: it simplifies, writes LODs, compresses to KTX2 and meshopt, logs the asset in `ASSETS.csv` and checks the licence. Every imported model goes through it. Lane 2 owns it.
  - Why: the CC0 models we found run from 20,000 to millions of triangles.
- **R-29. EZ-Tree (MIT licence) is allowed as an offline tree generator.**
  - What: it runs at build time only and is never shipped. We commit its output as compressed glTF, with impostors for far trees. Hedges are added. Lane 2 owns it.
  - Why: the tree crowns today are 20-faced balls. The references live on their trees and hedges.
- **R-30. A fourth skyline band, from 260 m to about 1,500 m.**
  - What: cheap tower stand-ins fill it. Lane 10 builds them and Lane 2 sets the band.
  - Why: ruling 2 wants a skyline from every street.
- **R-31. The seam between buildings and shops.**
  - What: `content/building/kit.ts` (Lane 10) has a shopfront slot. Lane 11 fills it with the shopfront and the interior. Neither lane edits the other's files.
  - Why: two new lanes meet at every ground floor.
- **R-32. Every outdoor hand-back is shot by day and by night.**
  - What: the night form of each Phase 1 piece (lighting, signs, lit windows) is part of Phase 1.
  - Why: so Phase 2 places are not built twice.
- **R-33. One pipeline for brand marks.**
  - What: each mark goes from one vector to a day and night sign atlas, and to flat versions for the interface, receipts and uniforms. Lane 11 owns it.
  - Why: one mark has to look right in every place it appears.
- **R-34. Board crops are saved, one per category.**
  - What: the board is cut into one image per category in `docs/refs/benchmark/2026-12-14-high-gen/`. Everyday neighbourhood streets now points at `ref-neighbourhood-evening.jpg`.
  - Why: the old pointer showed the same street as the architecture reference.

## 14 December 2026, late night: eighteen lanes, new districts, the research links

The founder: `docs/refs/chat-prompts/2026-12-14-next-gen-research-links-more-agents.md`, images in `docs/refs/benchmark/2026-12-14-next-gen/`.

- **Six more lanes, 13 to 18.**
  - Lane 13: nightlife.
  - Lane 14: rail and transit.
  - Lane 15: map and navigation.
  - Lane 16: sound.
  - Lane 17: city life.
  - Lane 18: recreation.

  Why: he asked for more agents and new areas. Each of these is a body of work no lane could finish alongside its own. Moving it out also lightens Lanes 1, 3, 5, 11 and 12. The pasted directive speaks of two agents in one place and seven in another. The current team covers every responsibility it lists, recorded in `docs/BUILD-FLOW.md`.

- **One destination registry.**
  - What: the world and the map read the same registry (`content/destinations.ts`). Lane 15 owns it.
  - Why: directive §18. Two lists of places must never disagree.
- **New districts.**
  - What: an airport district, a gated villa estate, a nightlife quarter, a pedestrian retail street and a waterfront. Existing district names stay, Number 14 included.
  - Why: his eight images. The directive preserves the existing places.
- **The links are studied, not imported.**
  - What: the Epic City Sample and anything on Fab are licensed for Unreal Engine use. We learn their construction (modular districts, procedural layout, traffic, crowds, lighting) and build our own in three.js. The Unity Shibuya pack is paid. Lane 9 reports its price, licence and value, and nothing is bought without the founder's word.
  - Why: licences, and the rule on spending money.
- **A shared machine rule.**
  - What: every heavy command runs through `tools/dev/heavy.sh`, two at a time, and dev servers run only to shoot.
  - Why: eleven lanes already fill 12 of 15 GB, and E2E browsers were crashing.

## 14 December 2026: Lane 10, the building kit v1

- **Buildings are data plus one pure assembler.**
  - What: a building is a `BuildingDesign` in `packages/content/src/building/` (volumes of storeys, per-bay facade modules, a roof with rooftop items, a lot, ramps and bay runs). `assembleBuilding` in `packages/world/src/building/` turns it into parts at a tier (near, mid, far) and into records: doors, parking slots, shopfront slots (R-31), floor shells and colliders.
  - Why: the server and the client read the same doors and colliders. A new building is a data file, not new drawing code. Storey heights: 3.0 m residential, 3.5 m office, 4.5 m shop.
- **One draw call per family, for every kit building in view.**
  - What: parts are baked into per-family buffers once per building and tier, then merged across buildings. Fifteen families: four textured facade sets, plain, metal, steel, glass, interior, hedge, foliage, lawn, paint, lamp, water, far.
  - Why: a street of twelve houses, a block, a tower and a car park cost about 20 kit draw calls before shadows. Instancing would need one mesh per module shape; merging needs none.
- **Windows are cut, not painted.** Each opening has reveals, a frame set back, glass with real reflections, and an interior-mapped room behind it, lit at night by its own hours. Only the far tier paints a window grid, in the shader.
- **Facade maps are CC0 Poly Haven sets, baked to 512 px WebP** by `pnpm textures:building` (about 400 KB). They move to KTX2 when Lane 2's pipeline lands. No new dependency: the bake uses sharp, which was already in the repository.
- **Rooftop items are not ground colliders.** The volume under them already is.
- **Until Lane 3 publishes `scale.ts`:** door 2.2 m, ceiling 2.8 m, wall 0.3 m (matching `surround.ts`), held in `OPENING` in `kit.ts`.

## 2026-12-14 — Lying down is staged by the rig, not taken from the clip (Lane 3)

Meshy's `lie` clip (Sleep_Normally) is a kneeling sleep: played on its own, the body measures about 7 degrees from upright, which is the founder's "standing on the bed" and "sleep makes him kneel". No Meshy library action lies flat on the back, so the rig does it. `apps/client/src/scene/restFit.ts` `lieStage` walks the character to the bedside, sits him on the edge with the `sit` clip, then tips the whole body back about the feet to flat (the `tipper` group, a rotation about X) with the `idle` clip, head on the pillow; getting up runs the same stages in reverse. The timings and shares are tuning in `REST` (`packages/content/src/interactions.ts`). A character whose first frame is already on a bed starts lying, so a ward patient is never seen standing up there. Sitting drops the hips onto the cushion by a share of the character's height (`REST.sitHipShare`, measured from the Boss's rig), so a 0.9 m young raccoon and a 1.05 m adult both sit on the seat and not above or inside it.

## 2026-12-14 — Characters fade only when they block the player, and fade with alpha (Lane 3)

The near fade used `alphaHash`, which dithers into dots at phone resolution: the founder's "speckle". It also faded every character near the camera, whether or not it hid anything. `apps/client/src/scene/nearFade.ts` now fades a character only when it stands on the camera-to-player line (within `NEAR_FADE.occludeRadius`), to `NEAR_FADE.occludedOpacity` with a 180 ms ease, as plain transparency; a character the camera is inside is hidden outright. Everyone else stays solid.

## 2026-12-14 — One scale table, doors at 2.2 m (Lane 3, to agree with Lane 10)

`packages/content/src/world/scale.ts` is the one place a door, a ceiling, a counter, a seat, a step, a storey and a raccoon's height are read from. The world is built at true scale for a real adult (storeys 3.0, 3.5 and 4.5 m as BUILD-FLOW ruling 2 sets them; clear ceilings 2.6, 2.9 and 3.8; doors 2.2 by 0.9, entrance doors 2.4; counter 0.92, table 0.75, seat 0.45, bar 1.05, bed 0.55; stairs 0.17 by 0.28; kerb 0.14) and the raccoons stand in it at their own heights (1.408 m for build 1, 1.27 to 1.48 for adults, 1.01 young). That is how the characters read smaller without a single approved model being squashed. Flat 3B's front door and the door head in its walls now read `SCALE.door.height`. Lane 10's `content/building/kit.ts` and Lane 7's interior kit are asked to read the same table; any number they need that is not in it is added here, not written locally.

## 2026-12-14 — The street camera: low, behind, a fifth of the screen; the 28% floor is retired (Lane 3)

BUILD-FLOW ruling 3 and IDEAS R-26. Out of doors the game rests on `CAMERA_STREET` (`palette.ts`): vertical field of view 47 degrees, pitch 12, distance 8 m, the aim lifted 0.7 m to his shoulders, and a bearing that swings lazily (900 ms) to sit behind him while he walks away from or across the camera, and holds while he walks towards it, so the stick's "down" cannot send him and the camera round in circles. The raccoon is 19.8% of the screen height at every playing size (the share depends only on distance, pitch and lens). A pinch out lifts from that view onto the ladder's building stop with distance, pitch, lens and aim eased together, so there is no cut. `CAMERA_READABILITY.minRestingFraction` (0.28), `restingRung` and the 28–34% band in `cameraLadder.test.ts` are gone: the founder's 9 December "still too small" is superseded by his 14 December "characters look smaller", and the later word wins. Indoors keeps the house camera for now, because the flat's walls are cut for one bearing; the interior row of the camera table is part of the camera-modes item. The Settings views' `followsFacing` flag no longer decides anything out of doors; the camera-modes item replaces those views.

## 2026-12-14 — Other lanes direct the camera through a store (Lane 3)

`apps/client/src/scene/cameraDirector.ts`: `directShot({ yaw, distance?, pitch?, fov?, at?, cut })` and `releaseShot()`, read by `CameraRig` every frame. A shot replaces only the values it names; its distance still goes through the rig's clamps, so no shot can put the lens inside a wall. Lane 8's story scenes (low frame behind the player, cut to a doorstep) use it without editing `scene/`. Auto-walk and arrival placement are movement, not camera, and come with the movement item.

## 14 December 2026, late night: Lane 16, sound (`docs/design/SOUND.md` §12)

- **D-S1. No single tune under all of play.**
  - What: the calm play bed becomes the home's own radio, heard at home only. Out of doors the city is the music, and in venues the music comes from their speakers. The menu theme stays.
  - Why: the directive's §15, "do not play the same ambient loop everywhere". A score that follows the player everywhere covers up the place sound this lane exists to make.
- **D-S2. Story mode's score is one short cue per district.**
  - What: settles the question `STORY-SOUND.md` §5 had left with the founder.
  - Why: he handed big decisions to us on 14 December, and per district was the recommendation. One journey cue would be learned in three trips.
- **D-S3. The listener stands at the raccoon's head and faces the way the camera faces.**
  - Why: a listener at the camera would let the overhead and wide views silence the street. Facing the camera keeps left and right matching the screen.
- **D-S4. Announcements are a chime and a subtitle chip, never a voice.**
  - Why: the game is global, and a voice has to speak some language. The subtitle text can be translated.
- **D-S5. Sounds ship as Opus in WebM with an MP3 fallback, normalised to a loudness target per class.**
  - What: ffmpeg in the intake tool, howler in the client. No new dependency.
  - Why: Opus cuts the bytes by about a third at the same quality, which helps keep the first-street pack under 1.2 MB of the 8 MB first load. Recording each file's exact sample length makes MP3 loops seamless.

## 14 December 2026, late night: Lane 16, the sound engine (item 2)

- **D-S6. The engine plays through Web Audio directly, on Howler's own context.**
  - What: beds, emitters, music and the scattered life are AudioBufferSource voices on a bus graph the engine builds on `Howler.ctx`; Howler keeps the one-shots with no place (footsteps under the raccoon, an object's voice) and the unlock. Howler's auto-suspend is turned off, because it only counts Howler's own sounds and would put the city to sleep after 30 s without a footstep.
  - Why: a voice cap, a loop that resumes in phase, a panner per emitter and ramps instead of timers all need the nodes; Howler hides them. No new dependency.
- **D-S7. The world bus keeps the saved key `sfx`.**
  - What: SOUND.md §4 renames the effects channel to `world`; the saved setting and the profile field keep their old names (`sfx`, `soundVolume`), and only the engine calls the bus `world`.
  - Why: a saved slider carries over with no migration, and Lane 5's Settings screen keeps working untouched.
- **D-S8. Ambience and voices are cut by the sound switch, each with its own slider.**
  - What: two new profile settings, `ambienceVolume` (0.8) and `voiceVolume` (1). The Den's sound switch cuts effects, ambience and voices; the music switch cuts music only.
  - Why: the city's air is sound, not music. Before this, turning the tune off also silenced the city.
- **D-S9. The life next door is heard only through a portal opened wide.**
  - What: an interior plays its district's beds through the walls, but the district's scattered life (a car, a coin, a stall call) only plays when that zone is heard at half level or more, which means standing in an open doorway or on the balcony.
  - Why: a coin landing through a wall reads as a sound the player made, and the HUD test that no control makes a money sound must stay true indoors.
- **D-S10. The voice tier comes from the screen and the pointer until Lane 2 publishes device tiers.**
  - What: a coarse pointer on a short screen is a phone (20 voices), a coarse pointer or a short screen is a tablet (28), anything else desktop (40).
  - Why: `perf/AdaptiveQuality.tsx` steps the pixel ratio but names no device tier.

- **D-S11. The first club music is ours, synthesised, until a composer's stems replace it.**
  - What: The Deep End (house, 124 BPM, A minor) and Thin Air (downtempo, 96 BPM, D minor), four eight-bar stems each, rendered by `tools/audio/club-stems.ts` from sine and noise. No sample, no real track, artist or genre trademark. A bar-synced set switches stems and the crowd cheers when the drums return.
  - Why: the directive allows only original or properly licensed music, and no CC0 club stems were checked on their pages yet. Ours is cleared by construction; Lane 29 or a composer can replace the files under the same ids.
- **D-S12. Night is its own bed, handed over, not the day turned down.**
  - What: the street bed ends at 22:00 (Lampside 20:00) and the night bed (`tone-night-city`, the lamps' hum, the side streets' still air) starts an hour before, each fading over half a sim hour. A far siren is the night's scattered life.
  - Why: the founder, 14 December: night-time must have its own beds per district.

- **D-S13. The walla follows the people near the ear, not the hour.**
  - What: `CrowdEar` counts the crowd within 25 m twice a second; 20 people is a full street. The market murmur is that share squared; other feet, stall calls and laughter are spaced out and quietened on a quiet street and stop when nobody is about. Traffic keeps following the hour.
  - Why: the founder's "neat streets, not crowded" ruling. A street drawn with five people must not sound like a hundred.

## 14 December 2026, late night: Lane 13, nightlife

- **The nightlife quarter is Lampside.** What: Lantern Parade (the neon boulevard) and
  Late Lane (the club street) meet at a chamfered corner. Why: Lampside is already
  listed as the district of "clubs, bars and late buses" and has a district card in
  `docs/design/DISTRICT-KITS.md`; a second nightlife district would split the night.
- **Five venues, two of them from the brand bible.** What: The Deep End and Half
  Measures keep Lane 11's data; Thin Air (rooftop), Loud Neighbours (live music) and
  Small Hours (late food) are new, written in Lane 11's `Brand` shape and offered to
  the bible. Why: one source per brand.
- **The Deep End is a club in old public baths.** What: the drained pool is the dance
  floor, the DJ plays from the high-board platform. Why: one memorable identity per
  venue, and nothing a real club owns.
- **Entry rules are checkable and fair.** What: door price or ticket, capacity, group
  cap, last entry, a dress rule (`any`, `no-sleepwear`, `smart`) read from worn tags,
  and "too wobbly" from needs. No age gate: the game has none. Barefoot is never a
  reason to refuse (barefoot by default).
- **Tickets are a server intent like buying a vehicle.** What: `buyTicket` sends an
  event id and a request id only; the server builds tonight's programme, reads the
  price from content and debits through the wallet; a repeated request id moves no
  money. Why: the client never sends a price, and a ticket is announced only after the
  transaction succeeded.
- **A scoped bloom, with no new dependency.** What: the quarter uses three's own
  `UnrealBloomPass` on mid and high tiers, emissives only, at half resolution. Why:
  the research asks for bloom on signs, there is no post pipeline yet, and Lane 2
  absorbs this when theirs lands.

## 14 December 2026, late night: Lane 18, recreation (`docs/design/ACTIVITIES.md`)

- **Activities are paid at the door, before the first beat.** What: the price is read
  from content, the wallet debits it, and only then is the session marked paid; an
  unpaid session never starts, never moves a need, never pays a prize. Why: a venue
  charges on the way in, unlike the Mend's bill, and the money rule says nothing is
  announced before the transaction succeeds.
- **Nothing completes at once: every activity is a run of beats.** What: each beat is
  sim minutes at one prop with one Lane 3 clip; needs move across the beats, and
  leaving early keeps what was earned and forfeits the finish bonus. Why: the
  founder's "do not use an instant-complete action".
- **Grades are seeded, and skill helps.** What: rough, decent or great from the save's
  seeded generator plus 0.08 per skill level; five skills (fitness, ball, bowling,
  reflex, sky). A house prize never exceeds what the door took. Why: deterministic
  for the server later, and never a money machine.
- **The jump is its own pure phase machine, tandem first.** What: briefing, kit-up,
  board, climb, door, freefall, canopy, landed, stepped in fixed 0.05 s ticks so any
  frame rate lands in the same place; the automatic opener always fires; a flare in
  the window lands soft; distance from the target grades it. A tandem's practice
  opens the solo jump. Why: the founder's "an actual experience ... not a button".
- **Lane 18's rooftop events are community events, never a bar.** Thin Air stays Lane
  13's. Why: one owner per venue.
- **Free things stay free.** The Green and the beach cost nothing; five-a-side is a
  share of the pitch hire. Why: The Green's card, "free things to do when the jar is
  empty".

## 14 December 2026, late night: Lane 22, people at work (`docs/design/CAST-AT-WORK.md`)

- **A rota is data and where somebody is is a pure function of it and the clock.**
  What: `content/atwork/` holds workplaces, posts and rotas; `sim/atwork/` answers
  who is where, in what, at a minute, and audits a whole week. Why: the same nurse
  must be on the same ward at the same minute on every device and on the server,
  and a person nobody is looking at must cost nothing.
- **A shift belongs to the day it starts, and the week is Lane 13's.** What: move-in
  day is a Friday (`NIGHT_WEEK`), read through `WORK_WEEK`. Why: one week in the
  game; the club's door must be staffed on the night its programme says.
- **The Mend never shuts.** What: fourteen staff, nurses on twelve-hour shifts four
  on and three off; the Night Nurse runs the night desk Monday to Thursday. Why:
  the founder asked for the hospital lady to be in the hospital, and a hospital
  with nobody at three in the morning reads as a set.
- **Safety boots are worn by everybody on the building site.** What: the crew, the
  foreman, the Boss on his visits and the night patrol. Why: the ruling of
  14 December puts boots "on the building site and nowhere else"; it names the
  place, not a role. Clogs stay the Night Nurse's alone.
  **Confirmed by the main coordinator, 14 December late night:** boots on Plot
  Seven only (crew, foreman, the Boss on site visits, the site patrol). Barefoot
  stays the default everywhere else.
- **Staff share approved models at their own builds.** What: as the Mend already
  did (its doctor is the Bill-Payer's model), and the audit fails two staff on one
  model at one build in one workplace at once. Why: no new models are needed to
  staff the city, and two of one model never read as one.
- **Nobody at work is placed on a lie anchor or on furniture.** What: a post is a
  staff spot, a seat's sit anchor, a round or a counter; a test fails any staff
  spot or round stop inside a floor object. Why: the founder's photo of a raccoon
  standing on a ward bed.

## 14 December 2026, late night: Lane 23, the budget harness and the first-load test

- **Scene budgets per tier and kind live in `packages/content/src/perf/budgets.ts`.**
  - What: draw calls, triangles, texture memory, geometry memory and script heap for `outdoor` and `interior` scenes at low, mid and high. Mid is the gate tier: outdoor 150 calls, 300,000 triangles, 150 MB textures; interior 120 calls, 220,000 triangles, 110 MB. Main-thread time per frame is reported and flagged above 12 ms on the measuring machine, never failed.
  - Why: the 40-call street of `docs/FEEL.md` predates the high-gen look; the 19:40 ruling says the budget is re-measured per tier, not assumed. The numbers come from `docs/BUILD_SPEC.md` (heap, first load, script), `docs/RESEARCH.md` (texture memory, 150k to 250k street triangles on mid) and `docs/design/NIGHTLIFE.md` (140 and 120 calls). Raising one is a new dated line here.
- **Draw calls and triangles count every pass of the frame** (the probe turns `renderer.info.autoReset` off while it samples). Shadow maps count toward texture memory; the framebuffer is listed apart because it follows the screen.
- **The scene harness measures the dev server.** The `?at=` instrument that stands a raccoon in a place is dev-only (`placeStore.ts`), and walking there under software rendering takes minutes. Draw calls, triangles and memory are the same in both builds; script time and heap read higher in dev, and `docs/perf/BUDGETS.md` says so.
- **The first load is a cold session, measured, not summed from files.** The production build under `vite preview`, a fresh Chromium with an empty cache and service workers blocked, one tab: title, character studio, the flat. Each file is counted once, as a compressing host serves it (brotli for text, the file itself for media). Over 8 MB fails. The first screen's script (450 KB) is reported, not failed, until the title stops preloading the game chunks.
- **CI gains a "Performance budgets" job.** The first load gates. The two CI scenes are measured and uploaded but do not fail the job yet, because Market Row was over its triangle budget on the day the harness landed; the step becomes a gate when the street's LOD work brings it under.
- **`docs/perf/` is left out of Prettier.** It is written by the tools on every run; Prettier's reflow would make `format:check` fail after each measurement.
- **Vehicle budgets, for the vehicle collection programme** (`packages/content/src/perf/vehicleBudgets.ts`, shown in `docs/perf/BUDGETS.md` "Vehicles").
  - What: every vehicle ships as hero (showroom and the player's own, interior included), LOD0, LOD1, LOD2 and an instanced stand-in per class. Mid tier, a car is 50,000 / 10,000 / 3,000 / 600 triangles with 8 / 4 / 2 / 1 materials and 2048 / 1024 / 512 px / shared atlas; motorcycles, scooters, bicycles and large vehicles have their own rows. Bands end at 25 / 60 / 150 m on mid (15 / 40 / 100 low, 35 / 90 / 220 high), with a cap on how many vehicles draw at each level. Traffic in one street view: 90,000 triangles, 20 draw calls, 40 MB of vehicle textures. The showroom: 60 calls, 160,000 triangles, 96 MB, up to two heroes for Compare. Paint is a material colour, never a texture.
  - Why: the founder asked that vehicles look good up close and at street distance, and that distant traffic not cost what an inspected vehicle costs. These replace the 6,000-triangle near car of `docs/design/VEHICLES.md` §4, which predates the close inspection he asked for; LOD1, LOD2 and the stand-ins pay for the richer hero and LOD0. A unit test holds the mid tier's worst traffic mix inside the traffic budget.

- **The asset intake (R-28) is `pnpm asset:intake`, with `pnpm asset:check` beside it.** Interface: `docs/design/ASSET-INTAKE.md`; budgets by kind: `packages/content/src/perf/assetBudgets.ts`.
  - What: licence check, clean, simplify per level to the kind's triangle budget, join (named nodes kept), resize, KTX2, meshopt, then `ASSETS.csv` rows and a `CREDITS.md` line for CC-BY. Nothing is written if a level misses its budget. Accepted licences: CC0-1.0, CC-BY-4.0, CC-BY-3.0, ROOMATE-owned.
  - Why: R-28, and Lane 34's Asset Gallery shares the script, so the contract is written down before anyone imports.
- **New dev dependency: `ktx2-encoder` 0.5.1 (MIT), pinned.** It wraps the Basis Universal encoder (Apache-2.0) as WebAssembly, so KTX2 is made in Node without a native `toktx` binary, which this machine and a CI runner do not have. Build time only; nothing of it ships. 0.5.1 is from October 2025.
- **KTX2 per slot:** colour maps ETC1S in sRGB, normal maps UASTC with Zstandard in linear space (ETC1S blocks show on normals), data maps ETC1S linear. Mipmaps always.
- **The Basis transcoder is served from `/basis/`**, copied unchanged from three 0.187.0, not from a CDN, so no player request leaves for a third party. It is fetched only when a KTX2 texture loads, so it costs the first load nothing today. A unit test fails when three is upgraded and the copy is not.

- **Every character has two far levels, and the approved model is never rewritten** (Lane 23, item 2).
  - What: `pnpm asset:character-lods` writes `lod/<id>.lod1.glb` (about 4,850 triangles) and `lod/<id>.lod2.glb` (about 2,450), 512 px KTX2 (ETC1S), no clips, for all 23 character models. At run time (`apps/client/src/perf/characterLod.ts`) they are bound to the raccoon's own bones and wear copies of his own tuned materials, so clips, poses, tint and shading are his. They are fetched only when a raccoon first stands past the LOD1 band, and nothing waits for them, so the flat fetches none and no raccoon pops in. Bands (`content/perf/lodBands.ts`): mid 9 m and 24 m with 1.5 m hysteresis.
  - Why: quality first. LOD0 stays the shipped file, so identity cannot drift (`docs/screens/perf/character-lods/`, every model beside its approved sheet). LOD2 was first written at 1,500 triangles and showed texture smears up close; 2,500 removes them, and it only shows past 24 m. KTX2 at LOD0 was tried and rejected: ETC1S visibly blocked the Nurse's badge and scrubs, and UASTC kept the look but added about 1 MB per raccoon to the download.
- **The district is culled by 60 m tile** (`apps/client/src/perf/tiles.ts`, `DISTRICT_TILE_M`). Each batch becomes one instanced mesh per tile with its own bounding sphere, so tiles out of view are not drawn. It costs about 35 more draw calls on Market Row (68 of 150) and saves about a third of its triangles. Culling only removes what is outside the frame, so it cannot pop.
- **The budget harness settles for 20 s by default**, so far levels fetched on demand have arrived before the sample.

## 14 December 2026, late night: Lane 24, the AI copilot (`docs/design/COPILOT.md`)

- **The copilot is Nosy, the neighbour who knows everything.**
  - What: a voice in the margin with Lucide `Ear` as its mark, no body in the world, written in the game's own short dry voice. Never "AI", never an emoji.
  - Why: the founder asked that it feel native and never a pasted chatbot. A nosy neighbour is a life joke the game already tells, so the helper reads as part of the world.
- **It lives in the top-right status cluster and opens a side sheet from the right.**
  - Why: `CLAUDE.md` §3 puts status on the top edge and keeps the action rail and the middle free; a right sheet of 320 px leaves 62% of an 844 px phone to the game.
- **The knowledge layer is pure and lives in `packages/sim/src/copilot/`, its words in `packages/content/src/copilot/`.**
  - What: question in, answer out: lines, cards, citations and proposals. It reuses `purposeOfPlace`, `shiftStanding`, `canTakeShift` and `nextRentDay`, so Nosy and the game never disagree.
  - Why: the founder's rule that it must not invent a place, a purchase or a balance is only checkable if every answer is a pure function of real data. Deterministic word matching keeps it testable; a model may later only rephrase it.
- **Places are read through one `PlaceSource` interface.**
  - What: `seedPlaceSource` over `SEED_PLACES` today; Lane 15's registry plugs in when it merges.
  - Why: the coordinator's instruction, and the registry is still being built on cloud A.
- **Proposals, never actions.** Each action is typed `looking` or `consequential` in content; a consequential proposal can only be built with `confirm: 'required'`. Nosy has no route of its own to the server.
- **No model SDK now.** The provider interface comes in item 4 with a knowledge-only default. No dependency is added until a key exists, and then it is logged here first.

## 14 December 2026, late night: three machines, twenty-four lanes

- **Work runs on three machines.**
  - What: the main session runs Lanes 1 to 12. Cloud A runs Lanes 13, 14, 15, 19, 20 and 21 on `claude/cloud-a-city`. Cloud B runs Lanes 16, 17, 18, 22, 23 and 24 on `claude/cloud-b-life`. The main coordinator merges both cloud branches into `claude/audit-2026-12-09`.
  - Why: the founder approved more machines ("get the extra session and split it"). One machine (4 CPUs, 15 GB) could not carry 18 lanes. Each cloud session costs about as much usage as the main session.
- **Six more lanes, 19 to 24.**
  - What: vehicle design, the mall, roads and street construction, people at work and costumes, performance and the asset pipeline, and the AI copilot.
  - Why: each one was the heaviest remaining part of an overloaded lane (12, 11, 2, 7, 2 and 6, and 6). The founder asked for more agents.
- **Rail headways are 15 to 30 sim minutes.**
  - What: Lane 14's proposal is approved.
  - Why: a sim minute is 1.5 real seconds, so that is a train every 22 to 45 real seconds. That leaves room for the 32-second platform sequence.

## 14 December 2026, late night: Cloud C, five more lanes, the identity system

- **Why.** The founder sent sixteen architecture and interiors images and asked for more agents, a ROOMATE identity system for every icon, button and flow, story mode on the new flows, and more sounds with where and when each plays.
- **Cloud C** runs Lanes 25–29 on `claude/cloud-c-identity-homes`, under `docs/CLOUD-SESSIONS.md`.
- **Moves.** Icons, buttons and motion go from Lane 5 to Lane 25 (Lane 5 keeps the screens). Homes other than Flat 3B go from Lane 7 to Lane 26. Hotels go from Lane 1 to Lane 27. Planting and EZ-Tree go from Lane 2 to Lane 28. The sound catalogue and sourcing go to Lane 29; Lane 16 keeps the engine.
- **Story mode** (Lane 8) adopts Lane 25's parts as they land.
- **References** are studied, never copied; the galleries are not downloaded into the game.

## 14 December 2026, late night: vehicle collection, residential showcase

- **Vehicles run on existing lanes, as he asked: no new agents.** The owners are Lane 19 (collection, sourcing, fictional makers, pipeline), Lane 12 (gameplay), Lane 3 (raccoon on board), Lane 25 with Lane 5 (showroom and cards), Lane 23 (budgets) and Lane 11 (dealerships). Details are in `docs/LANES.md` "The vehicle collection programme".
- **Proof before scale.** One car, one superbike and one scooter must work in the running game before the collection expands.
- **Sourcing.** Paid models are shortlisted with price and licence, and wait for his word. Marketplace licences are checked one by one; "downloadable" is not a licence.
- **Residential showcase first:** five complete homes (bungalow, duplex estate, luxury compound, high-rise, penthouse) before the world expands. Owners: Lanes 26, 10, 28, 21.
- **Real makers in his images** (and one screenshot from another studio's game) are quality references only, kept under `docs/refs/`.

## 14 December 2026, late night: Lane 12's vehicle set

- **The base fleet is designed and built in house, as data.**
  - What: every kind is a design sheet in `packages/content/src/vehicle/bodies.ts` (side profile, plan, window line, pillars, lamps, trim), lofted on the device into one smooth body with real glass, lamp lenses, an interior and arches cut from the flank. No downloaded models in the base set.
  - Why: the CC0 sources the brief names could not be used. kenney.nl and poly.pizza refuse this machine (HTTP 403). Quaternius's Cars Pack is CC0, but its models are flat-shaded toys with lettering, one shaped like a real muscle car, and FBX or Blend only, with no converter here. Below the bar either way. Lofting costs the first load no bytes, gives every kind its own silhouette, and makes a design change a data change.
- **The fleet is five draws whatever the mix.**
  - What: body, glass, lamps and wheels are each one `BatchedMesh` (three.js 0.187), plus one instanced shadow quad. Each vehicle has a near and a far shell by distance, and lamp state goes in the per-instance colour.
  - Why: a street of forty moving and a hundred parked vehicles has to cost the same few draws on a phone. No new dependency.
- **A coupe and a city bus join the catalogue.**
  - What: the coupe is on sale. The city bus is a service vehicle that drives Lane 14's routes.
  - Why: the founder's luxury tier and his buses on routes.
- **The vehicle data shape, version 1.**
  - What: `packages/content/src/vehicle/shape.ts` and `docs/design/VEHICLE-DATA-SHAPE.md`. Dimensions, plus wheel, seat, entry (door) and light anchors, in one vehicle space (+Z nose, +X left, origin on the road under the middle), with `checkVehicleShape`.
  - Why: Lane 19 builds the makers and heroes to Lane 12's shape, and asked for it early. The driver sits on the left; the passenger doors of a bus are on the right, the kerb side.
- **Hero cars.** A Meshy hero body is requested through the coordinator for Lane 3, not spent by Lane 12.

## 14 December 2026, night: Lane 10, the residential showcase exteriors

- **Five homes, five silhouettes.** Bungalows are one storey and long (a slab under a deep frame, an L under thin overhangs, a pavilion under a deep roof). The family duplexes are the image-2 street. The luxury compound is the Boss's duplex behind white walls and a gate. The apartment tower is a stone podium, a balconied concrete shaft and a glass penthouse under a deep frame. Unit tests check the heights differ.
  - Why: the founder's "I do not want generic buildings… repetitive houses". Each differs in massing, roofline, material and entrance.
- **Every building publishes slots for the lanes that finish it.** Floor shells and doors (Lanes 26 and 7), planting slots for beds, tree pits, hedges and roof planters (Lane 28), lot access mouths for drives and paths (Lane 21), shopfront slots (Lane 11). The kit draws a stand-in in each and never edits their files.
- **Records are the same at every level of detail.** The far tier draws no lot, but it still records the lot's colliders, slots and ways in. The server reads the far tier.

## 14 December 2026, late night: the box office's calendar (Lane 13)

- **The flat's room keeps its own sim calendar for ticket sales.** _Superseded the same
  night by Lane 6's room calendar (below): the box office now reads `calendarAt`, and
  `roomSimClock` is gone._ What stays from this entry: the programme's seed is the flat's
  code (`seedFromString(code)`), so every player in the flat sees the same acts.
- **A headline night sells out only in its last three sim hours (coordinator ruling).**
  - What: `NIGHT_TICKETS.headlineBoost` is 1.043, so the city's purchases reach the
    whole allocation about three sim hours before the doors, not twelve. Held by
    `night.test.ts` ("only in the last three sim hours") and `nightTickets.test.ts`
    ("sells the move-in Friday headline night that afternoon").
  - Why: the player's first night out must be buyable. "The city got there first"
    stays, for the player who leaves it to the last minute.

## 14 December 2026, late night: the room owns the calendar (Lane 6)

- **A room's sim calendar is anchored once and read from real time, never stepped.**
  - What: `packages/sim/src/clock/calendar.ts` — `openCalendar(openedAtMs, start?)` and
    `calendarAt(calendar, nowMs)`. `HouseRoom` opens one when the room opens (move-in day,
    the content's start hour) and reads it for the box office and every ledger line it
    stamps (vehicles used to be stamped day 0). It is published as `state.calendar`
    (`day`, whole `minuteOfDay`), written only when the minute moves. `roomSimClock` is
    gone; `nightTickets.ts` takes the clock it is handed.
  - Why: a clock a client reports can be wound back. Reading anchor plus elapsed time means
    a slow or skipped tick cannot lose or gain a minute, and real time that runs backwards
    cannot rewind the day.
  - Not yet: the calendar starts again when a room is recreated, and the client in a shared
    flat still shows its own flat clock. Making the shared flat's HUD follow
    `state.calendar`, and resuming a room from the host's saved day, are the next steps.

## 14 December 2026, late night: Lane 14, rail and transit (`docs/design/TRAIN.md`)

- **14 Dec · Tailway headways are 15 to 30 sim minutes (approved by the Cloud A coordinator on the founder's delegation).**
  - What: buses every 15 to 30 sim minutes, the Copper Line, the Moss Line and the Glide every 20, the River Ferry every 30; the Saltmere Express every 120 and the Saltmere Ferry three times a day.
  - Why: a timetable a player can read and actually catch; few vehicles to simulate and draw (seventeen in service across the whole network at the busiest minute, measured); and still frequent at game speed, because a sim minute is 1.5 real seconds, so a 20-minute headway is a train every 30 real seconds.
- **14 Dec · The platform show is tuned per mode so it fits inside the headway.**
  - What: the 32-second show in `TRAIN.md` §6.3 was longer than a 20-minute headway (30 real seconds). The metro and the Glide now play 25.5 seconds (arrive 6, doors 1.5, board 10, close 2, leave 6) with up to 3 seconds of held doors; buses 19.5 with 2; the River Ferry 42 with 3; the Express keeps 32.4. A test reads every platform: show plus held doors never exceeds the headway in real seconds.
  - Why: the rule that a train is never shown while the one before it is still there outranks a round number.
- **14 Dec · Timetable minutes are whole.** Arrivals and departures are rounded up to the whole sim minute at every stop, so a board, a ticket and a gate never disagree about a fraction of a minute.

## 14 December 2026, late night: Lane 29, the sound catalogue (`docs/design/SOUND-CATALOGUE.md`)

- **14 Dec · The catalogue is content data keyed by the sound names.**
  - What: `SOUND_CATALOGUE` in `packages/content/src/sound/` has one entry per name in `AUDIO_LEVELS` (kind, bus, when, where, how often, source, `reward`). Tests hold it to the files on disk and to the licence in each `ASSETS.csv` row.
  - Why: a list in a document drifts the day after it is written; a typed table that fails the build cannot.
- **14 Dec · Every district gets a distinct night bed; the day bed hands over rather than turning down.**
  - What: Market Row's night is its own recording (`toneRowNight`), Fairlight Square's too (`toneSquareNight`). Across 20:00–22:30 the night bed rises and the day bed drops to 35 % of itself (`NIGHT_BED`), and the reverse at dawn.
  - Why: the ruling of 14 December, "not the day bed played quieter". The floor keeps far traffic alive so the city never goes dead silent.
- **14 Dec · Barefoot pads are the default footstep; shoes only when worn.**
  - What: `FOOTSTEP_SOUND.barefoot` for six surfaces (board, rug, tile, stone, tarmac, grass), cut from CC0 barefoot recordings. The shoe recordings stay for when Lane 3 / Lane 6 hand over the footwear state.
  - Why: barefoot by default is the founder's rule; the old steps were shoes on every floor.
- **14 Dec · The Settings volume preview: silent while dragging, one world sample on release (Cloud C coordinator ruling).**
  - What: the master and effects sliders play nothing while the thumb moves. When the slider is let go (pointer up, or an arrow key released), one knock at the door plays at the level it settled on. The separate "Test sound" button is removed. `Slider` gains an optional `onRelease`.
  - Why: a control must stay silent (the founder, 9 December), and a coin means money moved, so the preview is a world sound and never the coin. Ruled by the Cloud C coordinator on 14 December, to be passed to the main coordinator.
- **14 Dec · No new dependency.** The library is built with ffmpeg and curl from `tools/audio/import-library.ts`; the client still plays through howler.

## 14 December 2026, late night: Lane 18, the sports centre on a stand-in

- **Activities run on a marked stand-in until Lane 27's place lands.** What:
  `content/activity/standIn.ts` lays the gym and pool anchors out in a plain hall in
  the exact shape Lane 27 provides (approach spot, use spot and facing, seat height).
  Swapping in the real place is a data change. Why: the coordinator's ruling that
  leisure places are Lane 27's, and a stand-in lets the stations be judged now.
- **A citizen's set is timed on the equipment, not on the walk.** What: harness
  gym-goers advance their beat clock only while exercising, so no station is skipped
  for being far away. The player's own session keeps the sim's rule (a beat that ran
  out on the walk is skipped). Why: citizens should look like people training.
- **Until Lane 3's lie fix, nobody lies down in the gym or pool.** What: benches use
  a seated stand-in and swimmers wade shoulder-deep. Why: the rig's lie pose still
  stands upright on a bed; a raccoon standing on a weight bench fails the gate.

## 14 December 2026, late night: Lane 24b, Nosy's engine on the Anthropic API

The founder: "the ai copilot we would use Claude Anthropic api would add it to vercel so build the engine very well".

- **Dependency: `@anthropic-ai/sdk` 1.20.0, exact, in `packages/copilot` only.**
  - Why: the official SDK for the model the founder named, with typed tool use, streaming and typed errors; 1.x sends the current API version. It lives in a server-only package, and `tools/guards/copilot-secrets.test.ts` fails the build if the client, any package bundled into it, or a built chunk names the SDK or the key.
- **Model: `claude-haiku-5-5`, effort `low`, 1,024 output tokens, in `COPILOT_ENGINE_TUNING`.**
  - Why: Nosy says three short lines about facts the game already found. That needs the fastest, cheapest tier (about a fortieth of the top tier's price per token), not depth. It is a content value, so moving to `claude-sonnet-5-5` is a one-line change if answers read thin. Adaptive thinking stays on (the API default); `low` effort keeps it brief.
- **The route is a Vercel function, `api/copilot.ts`, over `packages/copilot`.**
  - Why: he asked for it on Vercel, the client already deploys there, and the same origin means no CORS and no new address in the client. The function imports the engine's built output, so the Node runtime runs plain JavaScript; `pnpm build:vercel` builds it after the client.
- **The model only rephrases and chooses.** The knowledge layer answers first, every time. The model gets that answer as grounding and five read-only tools (`find_place`, `wallet_balance`, `rent_status`, `jobs_available`, `controls_help`), each answering through the knowledge layer or the destination registry. It answers with a `reply` tool holding lines plus card and action references. Cards and actions are rebuilt from the grounding; any reference, figure or capitalised name the game did not give throws the whole model answer away for the knowledge layer's.
  - Why: his rule that Nosy never invents a place, price or purchase is only checkable if the model cannot add a fact. A wrong answer costs the player nothing: they get the local answer.
- **No tool acts.** There is no pay, buy, send, book or travel tool; a consequential action is only ever a proposal with `confirm: 'required'`, carried from the knowledge layer, and the client's confirm card plus the game's own intent are the only way it happens. The client checks again that an action's kind matches content before drawing it.
- **The stream carries checked lines only.** Server-sent events: `status` (asking, looking), each `line` after it passed the checks, then exactly one `answer`. Raw model tokens never reach the player, because a line can only be shown once it is known to be true.
- **Limits in content, kept in memory per instance, with the Console spend limit as the ceiling.** Six model questions a minute and sixty a day per player, thirty and six hundred requests per address, forty thousand tokens a day per player, three million for everyone.
  - Why: Vercel instances do not share memory, so a shared store would be a new paid service. The numbers are small enough that the worst case across a few instances is still cheap, and the Console spend limit is absolute.
- **Kill switch and usage view for the admin panel are database rows, role-checked in Postgres** (`20261214190000_roomate_copilot_controls.sql`): `staff_set_copilot_model` (administrator and above, reason required, audit-logged), `staff_copilot_usage` (administrator and above, logged), `copilot_model_enabled()` for the route. The route writes usage with the anon key plus a server secret whose hash only the owner stores, so a browser cannot forge usage rows. An unreachable database reads as "off".
  - Why: `docs/design/ADMIN.md` §4 asks for exactly these; the staff roles already live in Postgres, so the check sits beside them and the admin screen needs no new server.
- **The key is `ANTHROPIC_API_KEY`, not `COPILOT_API_KEY`** as `COPILOT.md` §9 first said. It is the SDK's own name, which is what the founder will find in the Console and in Vercel's docs. `COPILOT.md` is corrected.

## 14 December 2026, late night: Lane 19, vehicle design and the collection

- **Six fictional makers (superseded the same night, see below).**
  - What: Lane 19 first drew six makers of its own (`vehicle/makers.ts`).
  - Why: the founder asked for "a coherent fictional manufacturer and vehicle identity system". Lane 11's brand bible landed with its own list at the same time.
- **One list of makers: Lane 11's brand bible. Lane 19 keeps their looks.**
  - What: the makers are `packages/content/src/brands/makers.ts` (Pebble, Everyway, Wrenmoor, Ironvale, Halcyra, Arrowmere, Kestrava, Nippa, Hushride, Gravelle, Longstroke, Sabrecut), with their names, tiers, segments, badges and dealerships. Lane 19's `packages/content/src/vehicle/makerLooks.ts` adds one look per maker, keyed by the same ids: light signature, grille, wheel style, rim, caliper and trim finishes, paints, cabin colours, badge finish and size, plate and upholstery. The clearcoat tier comes from the bible's market tier. Lane 19's six names (Solenne, Torvane, Ironbark, Oriel, Ostler, Kavra) are retired before any player saw them; Nocturne and Ledger are now Halcyra models (`halcyra-nocturne`, `halcyra-ledger`). The no-real-name test now checks the bible's maker names, every paint name and every model name.
  - Why: the coordinator's ruling: one brand bible and one mark pipeline, never two lists. A badge on a car is the same mark as on the dealership's totem and the key fob.
- **The vehicle pivot is the body's middle on the road, not the rear axle.**
  - What: +Z forward, +X the vehicle's left, y = 0 the road; `rearAxleZ` is given for steering. `docs/design/VEHICLE-CONTRACT.md` §1.
  - Why: the sim already places a vehicle by its middle (`fleet.ts`, `driving.ts`); the rear-axle pivot in `VEHICLES.md` §4.4 would have moved every existing car.
- **Near-LOD budget 16,000 triangles for a car.**
  - What: `near` ≤ 16,000 inside 14 m, `mid` ≤ 4,000 to 45 m, `far` ≤ 800 (`VEHICLE_LOD`). Motorbikes 8,000 / 2,000 / 300; bicycles 4,000 / 1,000 / 150.
  - Why: the near model is drawn for one to three vehicles at once (the player's, the showroom's) and needs wheels, lamps and an interior that hold up close. The mid level that fills a street is under the 6,000 `VEHICLES.md` set, so a street costs less than before.
- **No real grille shapes.** Halcyra's grille is a field of small crescents, not a diamond mesh or vertical slats, which identify real makers.
- **The maker identity kit dresses any contract model.** `dressVehicle(root, makerId, …)` swaps materials named by the contract and lays the maker's light signature, badge (the bible's mark, metal plus enamel inlay) and plate on named anchor empties. Lane 30 sources models; Lane 19 owns how a maker looks on them.

## 14 December 2026, late night: the mall's storey (Lane 20)

- **Quay Galleria runs 5.5 m floor to floor on every level.** BUILD-FLOW ruling 2
  sets 4.5 m for a shop ground floor; that is a street shop. Lane 9's study
  (`docs/research/library/mall-interior.md`) puts malls at 5 to 6 m, and both of the
  founder's mall references (`ref-mall-atrium-skylight.jpg`,
  `ref-mall-gallery-boutiques.jpg`) are visibly taller. The mall keeps 4.5 m as the
  floor and takes 5.5 m as its size. The number is `MALL_STOREY.height` in
  `packages/content/src/mall/tuning.ts`; escalator runs and lift stops follow it.
- **Floor reflections come from one cube probe captured at load**, not a planar
  reflector, so the mall costs one extra six-sided render once and nothing per frame.
  A planar reflector on the atrium floor stays a high-tier option for Lane 23.

## 14 December 2026, late night: Lane 22, costumes drawn and buildings that work

- **Kit is fitted to the body, not held in front of it.** What: vests, aprons, coats and gowns are curved panels round each raccoon's measured trunk, with a 12% clearance over its own clothes; belts are round; boots stretch evenly within 0.85 to 1.3. Why: flat panels read as signs, and the open stretch made belts into ovals and boots into slabs (`kitStretch.test.ts`).
- **One new cut, the court gown.** What: closed, A-line, knee length; the judge's has a white collar band. No wig, no crest. Why: the doctor's open coat in black read as a waistcoat, not a gown.
- **Safety boots stay scoped to Plot Seven.** What: crew, foreman, the Boss's site visits and the site patrol; barefoot everywhere else (coordinator, 14 December). A test fails boots on any rota line away from Plot Seven.
- **Every building works: towers and the mall are staffed by the hour.** What: Ledger House has reception on weekdays, lobby security round the clock and its floors filling 07:30 to 18:30; the mall has two security and two cleaners on the floor whenever it trades, an information desk, and a loading-bay porter. Why: the founder's ruling, "all malls ... and skyscrapers with stuffs"; held by the week-long rota audit.

## 14 December 2026, late night: Cloud D, Lanes 30–34, assets, copilot on Claude

- **Lane 30 takes the vehicle programme** from Lane 19, on the founder's word ("should be done by new agent").
- **Lanes 31 and 32 build 17 of the 21 new recommendations** (80%, as he asked). The four left out depend on places not yet built.
- **Free assets first, primitives last** for prominent objects. Lane 33 sources, Lane 34 builds the Asset Gallery, and only the main coordinator approves. Nothing paid is bought and no account is opened without his word.
- **The copilot's model is Claude through the Anthropic API**; he adds `ANTHROPIC_API_KEY` in Vercel himself.
- **Story mode is skippable.**

## 14 December 2026, late night: Lane 30, the vehicle collection programme

- **L30-1. A model plays as a kind.**
  - What: `packages/content/src/vehicle/collection.ts` holds the models a player buys (maker, name, segment, paints, anchors); each names the gameplay kind it drives as (`playsAs`). Until the garage record carries a model id, one model stands for a kind.
  - Why: the sim, the wallet and the garage are tested and working on kinds. The founder's directive says not to replace working systems; adding a model must change nothing in `packages/sim`.
- **L30-2. One runtime shape, and the mesh's source is one field.**
  - What: every hero vehicle is a `BuiltVehicle` from `apps/client/src/world/vehicles/`, posed only through `poseVehicle`. A model's `source` is `stand-in` or `glb`; `adoptVehicle` turns a glb that follows the contract's node names into the same shape and reports what it could not find.
  - Why: the main coordinator ruled that sourced, approved meshes replace procedural ones. The street, the seat and the showroom are written once, against the seam, and a swap touches no consumer.
- **L30-3. The first proof runs on our own stand-in models.**
  - What: a saloon for Halcyra, a superbike for Sabrecut and a retro scooter for Nippa, each drawn to its maker's design language, each inside Lane 23's budgets.
  - Why: every Sketchfab download needs the founder's account, and the superbike and scooter slots have no approved candidate yet. The founder's step 5 (purchase, ride, park in the running game) could be proved now; waiting would have proved nothing.
- **L30-4. Lane 23's vehicle budget file is the only budget table.**
  - What: `packages/content/src/perf/vehicleBudgets.ts`. Lane 19's 16,000/4,000/800 and Lane 30's own first two-wheel figures are withdrawn; the tests import the file.
  - Why: two tables is one too many. Approved by the main coordinator.
- **L30-5. The contract continues in its own file until the branches meet.**
  - What: `docs/design/VEHICLE-CONTRACT-LANE30.md` extends Lane 19's `VEHICLE-CONTRACT.md` under the same section numbers; Lane 30 does not edit Lane 19's file.
  - Why: the draft arrives through the main coordinator's merge. Two edits of one new file on two machines is a conflict nobody needs.
- **L30-6. A real maker's design is rejected however good the mesh.**
  - What: candidates named by their creators as real vehicles (a 1976 scooter, a German hatchback, a 1989 road bicycle) are marked Rejected in the batch; ones that only resemble a type are flagged for the main coordinator to judge.
  - Why: the founder's directive §3 and the standing rule of no real brands or likenesses.

## 14 December 2026, late night: Lane 25, the identity system (`docs/design/IDENTITY.md`)

- **One icon family through one module.** Every icon goes through `apps/client/src/ui/icons/`: Lucide on the 24 grid, sizes snapped to 14/18/22/28/40/64/96, one optical stroke table, `data-icon="family"` on every svg. A call site's own stroke is ignored. Why: the client had eleven icon sizes and six stroke weights; the founder asked for one identity across every icon. No new dependency.
- **One control family in one sheet** (`ui/family.module.css`): primary gold, secondary, ghost, danger, calm, icon key, chip, skip; 36–40 px faces, 44 px touch through `::after`; rest, hover, pressed, disabled, focus and loading. `Button`, `IconButton` and `Chip` compose it with their public APIs unchanged. The 9 December ink-outlined key with a solid lip is retired. Why: "new clean looks", design system v2 sizes, the neutral base of 19:00.
- **Gold stays the one primary action** on a screen (the lane brief and the 17:25 entry), plus anything earned. A selected chip is off-white, not gold.
- **Motion language:** press 90, state 140, enter 260, exit 180, flow 520, reveal 460 ms (760 until 23 December); arrivals decelerate, departures accelerate and are shorter. Code reads the tokens (`ui/motion.ts`), never copies.
- **A change to or from the game world is a hand-over under a veil**, never a cut: the old screen stays under the veil until it is opaque, so there is never a second WebGL context. The world then appears behind a reveal veil that matches the loading card and lifts once the canvas has painted two frames.
- **Night:** the HUDs write the sim phase to `html[data-hour]`; identity tokens go deeper, cooler and more see-through for evening and night, so the night world and the interface read as one look.
- **Hand-styled buttons are a ratchet.** 102 raw `<button>` elements remain in screens; a guard lets the number fall, never rise, as Lane 5 composes the family into each screen.
  \

## 14 December 2026, late night: Lane 19, vehicle design and the collection

- **Six fictional makers.**
  - What: Solenne (luxury and executive), Torvane (sports and super), Ironbark (4x4 and pickups), Oriel (family, compact, hatch), Ostler (vans, buses, service fleets), Kavra (motorbikes and scooters). Each has a mark drawn as polygons, a light signature, a grille, a wheel style, paints and cabin colours (`packages/content/src/vehicle/makers.ts`).
  - Why: the founder asked for "a coherent fictional manufacturer and vehicle identity system". A test forbids any real maker or model name, whole or in part; it already caught one paint name.
- **The vehicle pivot is the body's middle on the road, not the rear axle.**
  - What: +Z forward, +X the vehicle's left, y = 0 the road; `rearAxleZ` is given for steering. `docs/design/VEHICLE-CONTRACT.md` §1.
  - Why: the sim already places a vehicle by its middle (`fleet.ts`, `driving.ts`); the rear-axle pivot in `VEHICLES.md` §4.4 would have moved every existing car.
- **Near-LOD budget 16,000 triangles for a car.**
  - What: `near` ≤ 16,000 inside 14 m, `mid` ≤ 4,000 to 45 m, `far` ≤ 800 (`VEHICLE_LOD`). Motorbikes 8,000 / 2,000 / 300; bicycles 4,000 / 1,000 / 150.
  - Why: the near model is drawn for one to three vehicles at once (the player's, the showroom's) and needs wheels, lamps and an interior that hold up close. The mid level that fills a street is under the 6,000 `VEHICLES.md` set, so a street costs less than before.
- **No real grille shapes.** Solenne's grille is a field of small crescents (its own mark repeated), not a diamond mesh or vertical slats, which identify real makers.

## 14 December 2026, late night: Lane 15, the map (`docs/design/MAP.md`)

- **The map is a navigation product drawn from the world's own data.**
  - What: one drawing at four levels (city, district, street, destination), chosen by how many metres are in view, so pinching walks through them and the level buttons are shortcuts. Streets and footprints come from the generated district, districts from the place tree, transport lines from the Tailway's tracks.
  - Why: directive §9 and §18. A map painted separately from the world is the second list he forbade.
- **The map's controls live in one swappable file until Lane 25's land.**
  - What: `map/ui/controls.tsx` draws the icon button, button and chip to v2's sizes and states. No screen in `map/ui` draws a control of its own.
  - Why: Lane 25 owns icons, buttons and motion, and neither its parts nor Lane 5's v2 are on any branch yet. One file to swap is the cheapest honest path.
- **Kerbs and stations are on the map and under Transport, not at the top of "Nearby".**
  - What: the nearby list leads with places to go; stops show on the map, in search and under the Transport filter.
  - Why: the kerb outside the door is always nearest, and a list that opens on two bus kerbs hides what the player came for.
- **Every registry record carries a category.**
  - What: one of the eight filters, or `area` for a city or a district only. `registryProblems` fails otherwise.
  - Why: the map and the copilot (Lane 24) file places by this one field.

## 14 December 2026, late night: Lane 11, the brand bible and the mark pipeline

The founder: `docs/refs/chat-prompts/2026-12-14-high-gen-architecture-brands-reorganisation.md` and `2026-12-14-next-gen-research-links-more-agents.md` (§2, §8, §12). The data is `packages/content/src/brands/`, the page is `docs/world/BRANDS.md`.

- **L11-1. A brand is data, in one typed and zod-checked shape.**
  - What: name, category, tagline, packaging, interior, mark, palette, signage, format, district, hours, staff, uniform, and what it sells as a menu, shelves or services. 47 brands: 40 new ones and the Row's 7.
  - Why: the brief asks for a catalogue that keeps one identity in every place. A schema test fails the build on a broken rule (word limits, whole Coins, marks in their box, sign contrast).
- **L11-2. Menu lines are bought through the one purchase path.**
  - What: `buyable()` falls back to a brand's menu line after shop and catalogue items, so `buyItem` and the one wallet sell a Crumbcoat box exactly like a loaf.
  - Why: no second till, no second price list, and a save file only ever holds ids the game knows.
- **L11-3. Shops sell slices of the one catalogue.**
  - What: a shop brand declares `ShelfRule`s and a price multiplier, the way venues do. It never keeps a list of its own.
  - Why: two shops of one category differ by which end of the shelf they buy from and by price, which is what a player can feel.
- **L11-4. The Row's seven shops keep their names and hours.**
  - What: The Late Shelf, The Green Crate, Second Thread, Nail and Bucket, Market Hall, The Long Room and The Short Lease are on the brand standard. Their hours are read from their venue.
  - Why: players already know them, and a sign that disagrees with the door is a bug.
- **L11-5. Uniforms are wearables on sockets, never shoes.**
  - Why: D-002 and barefoot by default (tested).
- **L11-6. Dealers split by size.**
  - What: The Short Lease sells small wheels (bicycle to hatchback), Keyturn Motors the car floor.
  - Takes effect with Lane 12's vehicle work.
- **L11-7. Sign letters stand at 3:1 or better against the face.**
  - Why: WCAG contrast, tested on every brand, so a sign is readable from the street on a phone.
- **L11-8. R-33 is implemented as pure SVG strings in content.**
  - What: `brands/pipeline.ts` makes, from each mark's one shape list, the full-colour mark, the day and night sign face (night follows `signage.light`), the district sign atlas, and three flat marks (interface in `currentColor`, receipt in black, uniform in its trim) drawn through an SVG mask so a cut stays a cut.
  - Why: the client paints these to textures at run time, so there are no downloaded bytes (R-27), and no version can drift from another.
- **L11-9. Competing names in the big categories.**
  - What: coffee, burgers and fashion get a second brand (Slow Pour, Hotplate, Off The Rail), joining the pairs that already existed. A shoe shop (Toe Room), a street kiosk (Pocket Stop) and a hotel (The Overnight) are added. A test keeps two names in each contested category.
  - Why: the next-gen brief, §8 and §12.
- **L11-10. The retail street is called Linden Walk for now.**
  - What: the district id `linden-walk`, with a fill plan in `docs/design/RETAIL-STREET.md`.
  - Why: brands need an address now. Lane 2 lays the street out and may rename it; that is a one-word change.
- **L11-11. Clubs, bars and activities are built by their new lanes.**
  - What: The Deep End and Half Measures go to Lane 13. The cinema's showings, the arcade and the gym's workouts are Lane 18's activities. Their brand identity stays in the bible and is supplied through the coordinator.
  - Why: the eighteen-lane split. One brand catalogue keeps one identity.
- **L11-12. The convenience store is Still Open, and Small Hours is Lane 13's late-food counter.**
  - What: Lane 13 had already merged a late-food venue called Small Hours in Lampside. The bible's 24-hour convenience store, not yet merged, takes the name Still Open (id `still-open`), with the same mark, palette and tagline.
  - Why: one name, one place. Renaming the unmerged one moves nothing a player or another lane already holds. Lane 13's three new venues (Thin Air, Loud Neighbours, Small Hours) are entered in the bible from its data (`brands/night.ts`), and a test holds all five of its venues equal to their bible entries.
- **L11-13. Every brand front has a frame finish.**
  - What: `signage.finish`, one of nine materials, on all 50 brands. Shopfront modules read it for the portal, soffit and fascia.
  - Why: the 14 December architecture references (`ref-mall-atrium-skylight`, `ref-retail-street-towers-dusk`). Each unit there is known at a glance by its frame. Tested for variety.
- **L11-14. The vehicle market has twelve makers of our own.**
  - What: seven car makers (Pebble and Everyway affordable, Wrenmoor and Ironvale middle, Halcyra and Arrowmere premium, Kestrava extreme) and five for two wheels (Nippa affordable, Hushride and Gravelle middle, Longstroke premium, Sabrecut extreme), in `brands/makers.ts`. Affordable and middle makers sell through Keyturn Motors and The Short Lease; premium and extreme makers have showrooms of their own. A tier factor on a kind's list price keeps the rungs apart.
  - Why: the founder's vehicle directive, §3. Lane 19 names and designs models against one list, so a badge, a grille and a showroom always agree.
- **L11-15. Every mark reads at 24 px and from 30 m (14 December night).**
  - What: no mark has more than half its shapes thinner than 5 units of 128; bold shapes span at least 66; no ring is thinner than 5. The ten brands the creative review named have no hairline at all. Ember Wing's mark is now its own idea, a heat dial with the needle hard over into the red.
  - Why: the creative director's review of the brand board. A sign is read across a street and a mark on a receipt is 24 px. Held by `pipeline.test.ts` ("marks read at 24 px and from 30 m").
- **L11-16. A sign's name never falls under 3:1 against its own face, day or night.**
  - What: `signColours(brand, time)` in the pipeline picks the letters and ground; if the brand's pair falls under `SIGN_CONTRAST_FLOOR`, the letters fall back to the best of paper, ink, white or black. Tested for every brand, both times.
  - Why: The Ninth Course and The Long Room vanished on their dark night faces.
- **L11-17. No brand pairs charcoal with gold.**
  - What: Ember Wing moved to ember reds and orange, Coalyard's accent to a warm orange, Half Measures' secondary to amber (mirrored in `nightlife/venues.ts`, Lane 13's). Tested in `brands.test.ts`.
  - Why: charcoal and gold is the interface's own pairing (Lane 25's note); a brand wearing it reads as a button.
- **L11-18. Ordering at a brand counter is one intent the server settles.**
  - What: `orderAtCounter` carries brand id, line id, count and a request id, never a price. The server checks it with zod, runs the pure rule in `sim/commerce/counterOrder.ts` (menu, count, opening hours, funds) on the flat's wallet, and answers `counterServed` or `counterRefused`. A repeated request id is served once. The client announces nothing (no till sound, no toast) until the answer for its own request id arrives. Solo, the same rule runs against the profile purse.
  - Why: the brief, "never announce a purchase before the transaction settles", and CLAUDE.md §8 (the client sends intents, never results).
- **L11-19. Lane 11 builds against its own unit slot until Lane 10's and Lane 20's arrive.**
  - What: `content/commerce/slots.ts` (`UnitSlot`: brand, position, width, depth, height, facing, sign zone) is the seam Glasswharf, Forkyard and the showrooms use. When Lane 10's shopfront slot and Lane 20's 45 mall units land, the slot is mapped onto theirs, not the other way round.
  - Why: neither had published when the work started; waiting would have idled the lane.
- **L11-20. Glasswharf is a district reached by journey, and fittings are one object kind.**
  - What: Glasswharf, Keyturn Motors and The Short Lease showroom are places reached from the map (`LEFT_BY_JOURNEY`), not yet streets on Lane 2's plan; Forkyard is up the lift from the plaza. Counters, fronts and plinths are `brand-fitting` objects: collision only, drawn by `world/commerce/` from the slots.
  - Why: one kind serves every brand; the street plot belongs to Lane 2 and Lane 10.
- **L11-21. The mall's units are let by Lane 11's list, by trade.**
  - What: `content/commerce/mallTenants.ts` maps Lane 20's unit ids to brands; a brand trades only from a unit built for its kind (`UNIT_TRADES`), one unit each, the cinema across two; a unit with no brand of its kind stays unlet. `letMallUnits()` fills the slots and never overrides one the mall let itself.
  - Why: the mall publishes units by kind and names no brand; the bible is Lane 11's.
- **L11-22. Venues read their identity from the brand bible.**
  - What: each Row venue names its brand (`brandId`) and takes its name, line and opening hours from it; the counter panel shows the brand's hours, open to close. Market Row stalls now read as Market Hall.
  - Why: parity §7 (`docs/design/BACKEND-FRONTEND-PARITY.md`): nothing read the bible yet.

## 14 December 2026, late night: Lane 17, crowd spacing (`docs/design/CITY-LIFE.md` §10)

- **L17-1. Two kept gaps, not one preferred gap and a body.** 1.5 m between two people standing still; 0.8 m when either is walking, queuing, seated or a keeper. Why: 1.5 m between every walker would push the evening's pavements into the road, and the old floor of one body (0.52 m) is what let standing people stand half a metre apart. Both are enforced last, not eased.
- **L17-2. A place has posts and a cap; past the cap, people are inside.** Arrivals stand at posts along the frontage either side of the door, 2.8 m apart, at most 4 at a stall or a green, 3 at a shop door, and clear of every other station's posts. Why: the jam was nineteen routines ending on one point, which no gap setting can fix. Inside is where those people would be.
- **L17-3. Kerb pauses form short lines back along the way they came** (1.6 m steps, six deep). A window-shopper or early arrival with no room steps inside; a kerb waiter stays.
- **L17-4. Spacing is measured on the real Market Row, in `packages/world`.** The test lives beside `crowdGround.test.ts` because only the world package can build the real district; the rules stay in `packages/sim`.
- **L17-5. Neat streets, not crowded (the founder, 14 December).** `CROWD.population` 600 → 210, smaller post caps, kerb lines and queues. A street view holds one or two people on average and at most fourteen at the busiest stall at six; busy moments are local and short. The bound is a test (`crowdSpacing.test.ts`), so the street cannot fill up again unnoticed.

## 14 December 2026, late night: Lane 27, leisure (`docs/design/LEISURE.md`)

- **L27-1. The city hotel is The Overnight, from Lane 11's bible.** The bible already named the game's hotel brand. The hotel built on Market Row is its house: name, plum-brass-cream palette, mark, night price (150) and menu are read from `brands/rivals.ts`, never retyped, and `leisure/overnight.test.ts` holds them equal. The name "The Lantern" from HOTELS.md §4 retires for this building. Why: one brand, one identity, the coordinator's ruling.
- **L27-2. It stands on the Row's north street until Tower Quay is walkable.** A twelve-storey landmark on a lot widened to 18 m, facing south like the Mend, so the camera sees its front. Why: Tower Quay has no walkable district yet; the data moves with the building.
- **L27-3. Three floors built, every stop on the plate.** The lobby, the ninth floor with room 904, and the roof; the other ten stops are on the lift plate and say why they are shut. Why: HOTELS.md §4's rule that a hotel's floors repeat, and the lift must not lie about the building.
- **L27-4. A long lift ride is capped at 3.6 s** (`LIFT_MAX_SECONDS` in `building/timing.ts`). Why: the car speeds up on long runs (HOTELS.md §6), and the building test's four-second ceiling on any wait. Number 14 is unchanged.
- **L27-5. People in a place are the sim's call, drawn by `PlacePeople`.** `fillPlace` (`packages/sim/src/stay/occupancy.ts`) applies staff lead, seat first and a cap per area by the hour; the result is an ordinary `PlaceCrowdDef`. Swimmers are the one shape `PlacePeople` lacks and are drawn beside it. Why: no second crowd system.
- **L27-6. The roof is a park round a pool.** Planting on every edge, a lawn, a stepped deck, loungers, a pergola bar, changing cabins (his note and `ref-tower-lobby-rooftop-pool.jpg`). The pool and roof-park pieces are one builder per kind in `scene/props/kinds/leisure.ts`, so Lane 31's W-06 and W-11 kits and Lane 33's assets replace them line by line.
- **L27-7. Check-in and bar orders are server intents with no price on the wire** (`stayCheckIn`, `barOrder`, zod in `packages/shared/src/protocol.ts`; decided in `apps/server/src/rooms/hotelDesk.ts`). Offline, the client runs the same sim rules on the profile purse, as the garage and the Mend do.
  \

> > > > > > > 35f271cd4c20e9e74ab01becdfee2bfa77ae07a0

## 14 December 2026, late night: Lane 28, landscape and planting

- **L28-1. Trees are built procedurally in house for now; EZ-Tree waits.**
  - What: every species is generated in the client at start-up from its numbers in `content/landscape/species.ts` (limbs, leaf-cluster cards, whorls, spline palms, frond cards), with a foliage atlas painted by a deterministic software painter. No dependency is added. R-29's EZ-Tree pass stays allowed for hero near-tier trees later, through Lane 23's intake.
  - Why: zero bytes on the 8 MB first load, one shared atlas so every species shares one material, and no CC0 palm light enough exists (the brief's own note). EZ-Tree needs an offline build step and intake that are not on this branch yet.
- **L28-2. All planting draws in four calls: a BatchedMesh for near and mid, instanced impostors, shadows and containers.**
  - What: three.js's own `BatchedMesh` (no new dependency) holds every species' two geometries; a plant changes tier by changing its geometry id. Far trees are photographed once on the device into an impostor atlas.
  - Why: the street's budget is 40 calls and it already spends about 30; instanced meshes per species would have cost two or three dozen.
- **L28-3. The layout keeps deciding where; the library decides what.**
  - What: Lane 2's `dressing` still rolls tree and planter points; `districtPlanting` grows a species there, fits it to the walls (lean away, then prune) or drops it. The kit draws no tree and no planter shrub any more.
  - Why: the founder's "avoid objects intersecting buildings or roads". On Market Row this drops 39 trees that stood within a door's clear circle, 13 on crossing landings and the courtyard trees that stood inside the backs of buildings.
- **L28-4. Real heights for trees.** Street trees 7.5 to 10 m, garden trees 4 to 7.5 m, palms 3.4 to 10.5 m, against a 1.6 m townsperson and 3 m storeys. The old 6.4 m cap in `streetProps.test.ts` is replaced by a check on the library's street palette (2.4 to 8 times a townsperson).
- **L28-7. Trees block at the trunk, not the crown.** Trunks, hedges and street-level planters are boxes in the existing obstacle path; a player walks under a canopy and past a grass tuft. Why: the coordinator's colliders note, and a crown-sized box would wall off every pavement.
- **L28-8. Blossom is an accent.** On a street at most one tree in six flowers; blossom cards were halved. Why: the gate note that flowering trees read noisy and over-pink.
- **L28-9. A street tree slides along its kerb rather than being lost.** A pit that lands on a door or a crossing moves up to 4.5 m along the kerb to a clear spot (Market Row keeps 136 of its 143 kerb trees; it kept 79 before). Why: the gate note that the player's own camera barely showed a tree.
- **L28-6. Neat streets.** Street, residential, median, verge, plaza and front-garden planting keeps an exact rhythm; only parks, forest and estate grounds scatter. Why: the founder's "make it organized neat street", 14 December. Tested.
- **L28-5. A temperate city may plant windmill palms in tubs and pool gardens.** They are hardy in temperate climates; date palms stay on the warm coast and no palm grows in the snowy north (tested).

- **14 Dec 19:30 · How the neutral base is applied** (Lane 5, `docs/design/DESIGN-SYSTEM.md` §3–4). (a) The token values change, not their names: `--c-night*` become charcoal and near-black, `--c-cream` off-white, `--c-cream-soft` grey, and `--c-gold` (the one important key) becomes off-white, so every lane's stylesheet follows with no edit and no merge conflict. (b) Real gold is a new `--c-earned`, used only for coins, grades, milestones and the jar. (c) Purple is `--c-identity-*`, used only by the wordmark and the boot screen. (d) The context theme layer tints `--theme-accent` only; the plates, type and choice lists are neutral in every place, and the per-place choice styles (clinic, till, board) are withdrawn.
- **14 Dec · The compact HUD** (Lane 5). Needs and roster fold into one status chip that opens a card; the quest is one slim line; Play together is an icon key; the journey link lives in the status card; the stick is drawn under the thumb; roommate choices dock on the right edge, never over characters; one key (or H) hides every button but itself and pause. Budget: under 15% of 780x360, held by `tests/e2e/hud-layout.spec.ts`.
- **14 Dec night · Design system v2, how it is built** (Lane 5, `docs/design/DESIGN-SYSTEM.md` §1a). A control is drawn at `--key` (40 px, 36 on a short screen) and its 44 px touch area is an invisible `reach` margin (a positioned pseudo-element) rather than padding, so the drawn key is honestly smaller and the target is not. The global `button` floor is `--key`; a hand-written button that is pressed composes `reach`. Every Lucide icon inside a control is set to 18 px with one stroke by one rule in `global.css`. The HUD budget is 10% of every playing size, measured in `tests/e2e/hud-layout.spec.ts`, which also counts the reach when it checks 44 px.

- **14 December 2026, Lane 5 — one bindings table, a HUD slot for Nosy, Nosy's switches in the Den.** Every keyboard and touch binding is one row in `packages/content/src/controls/bindings.ts`; code asks `matchesControl(id, event)` instead of comparing keys, so help, Nosy and the Den read the same table. Nosy's key goes in a named HUD slot (`apps/client/src/hud/hudSlots.ts`) the copilot lane fills, so the HUD's size budget stays Lane 5's and the key's content stays Lane 24's. Nosy's privacy switches are profile settings with COPILOT.md's defaults; the Den draws them only while Nosy is in the game, and leaves out Smarter answers (no model key) and Clear history (the history is in Lane 24's sheet) until they can do something. Why: a switch for a helper the player has never met, or a slider that moves nothing, is a dead control.

## 14 December 2026, late night: Help, admin and the copilot switch (Lane 6)

- **The copilot switch is Lane 24b's** (`copilot_config`, `staff_set_copilot_model`,
  `staff_copilot_usage`), because Nosy's server engine already reads and writes it. Lane 6's
  own switch (`copilot_settings`) was withdrawn before it was ever applied, and the staff
  page's Nosy tab runs on Lane 24b's functions. Usage is per anonymous player key, so the
  tab shows counts against the daily model limit, never a name or a question.
- **Read marks for staff replies are this device's** (`roomate.help.v1`), cleared by the
  wipe. A server column would cost a write per glance for a dot; the tickets themselves
  are on the server.
- **Builds carry their commit** (`VITE_BUILD_ID`, the short `VERCEL_GIT_COMMIT_SHA`, else
  `local`), so a ticket says which build it came from.
- **The admin screen is a lazy chunk.** Players never download it; the server refuses
  every staff call regardless of what the client draws.

## 14 December 2026, late night: Lane 34, the Asset Gallery's register and tools

- **The register is a file, and the tools are the only writers.** `assets/gallery/register.json`
  is validated by `packages/shared/src/assetRegister.ts` (not exported from the package index:
  the game and the server never load it). Lanes add candidates through `assets/gallery/inbox/`
  and `pnpm assets:ingest`; statuses move through `pnpm assets:status`. Reason: five lanes feed
  it, and a rule kept in a tool and a guard cannot be skipped by a hand edit.
- **Only `main-coordinator` approves, and the build enforces it.** Approved, Assigned,
  Integrated and Tested and verified need `decision.approvedBy` to be `main-coordinator`;
  `tools/guards/asset-register.test.ts` fails otherwise. This is a process control, not
  authentication: anyone can type the name, and the history line records that they did.
- **A conditional approval is not a status.** The main coordinator's "approve, on conditions"
  is `decision.verdict: "conditional-approve"` with `decision.conditions`, and the status stays
  Shortlisted. The intake refuses it by name. Reason: the pipeline's Approved must keep meaning
  "may enter the game".
- **The gallery page ships in no build.** `apps/client/assets.html` is not in the Vite input
  map and its data is served by a plugin with `apply: 'serve'`, the same way the other
  developer pages are kept out (6 December ruling). Checked on a production build.
- **No new dependency.** Previews use Playwright, three and sharp; facts use glTF-Transform.
  KTX2 encoding, the official glTF validator and Draco reading in Node each need one, and are
  left to Lane 23's intake script or a later dated line.
- **The intake's optimiser is Lane 23's.** `tools/assets/intake.ts` is the gate, the hand-over
  and the bookkeeping only (main coordinator's order, 14 December).

## 14 December 2026, late night: Lane 29, district nights and crowd walla

- **14 Dec · Walla follows the crowd's own share, three tiers, outdoors and in.**
  - What: sparse, busy and packed walla beds, each a separate CC0 recording, cross-faded on the crowd share the crowd on screen is drawn from (`WALLA_TIERS`); rooms take three quarters of the street's share. Lane 17 can report its real count with `reportCrowdShare`.
  - Why: the ear should hear what the eye sees, and one murmur at every density gives the loop away. Sparse recordings are low-passed hard so no word is understood (global game, D-S4's spirit).
- **14 Dec · District nights are keyed by district id, not by scene.**
  - What: `DISTRICT_NIGHT_BED` maps each district's slug to its own night recording; the hook plays the one under the player.
  - Why: only Market Row is a scene today. Keyed this way, Larkhill or Lampside are heard at night the day Lane 2 opens them, with no further wiring.
- **14 Dec · Footsteps take Lane 6's five footwear kinds.**
  - What: `FOOTSTEP_SOUND` is keyed by `StepFootwear` ('none', 'socks', 'slippers', 'sandals', 'shoes'), the same literals as Lane 6's `Footwear`, named apart so both live in `@roomate/content`.
  - Why: one model of the feet, owned by Lane 6; the sound follows it rather than keeping its own.

## 14 December 2026, late night: Lane 10, the shared vertical kit

- **One lift machine, in the sim.** `packages/sim/src/lift/machine.ts` is the only lift state machine: pure, stepped by `dt` with no clock, collective control (a moving car keeps its direction while anyone ahead wants it, stops for same-way hall calls and all car calls), a trapezoid speed profile so a car never overshoots, chime before it comes level, doors that never move with the car. Why: the founder's "Every building works" ruling names one shared system; the sim is where deterministic rules live, so the server and every client agree where a car is. Lane 20's mall machine folds into it.
- **The kit draws what is fixed; the client moves what moves.** Shafts, landing walls, frames, call buttons, displays, stairs, escalators and lobbies are kit parts; cars and door leaves are `LiftShafts` on the client. The kit records every shaft (`LiftShaft`) and incline (`Incline`) at every tier. Why: merged static geometry stays one draw per material; only the cars animate.
- **Geometry only where it is seen.** A lift landing, a stair flight or an escalator is drawn on open storeys (a lobby behind clear glass, parking decks, glazed stair cores), in glass shafts and on open stairs; behind painted rooms only its records are written. A storey listed in a lobby's `levels` is drawn as real space: no interior-mapped rooms on it. Why: a 27-storey core drawn in full is thousands of triangles nobody sees.
- **A bank runs through volumes.** `LiftBankDef.through` lets a tower's lifts start in its podium lobby; levels then count from the lowest storey. Why: real towers have one shaft from the lobby to the top, not a lift per volume.
- **Tern House is the first tower on the kit.** Seventeen floors of flats over a lobby on Tower Quay, two lifts, a stair core, Studio 12A on stop 12 (`TERN_HOUSE_STUDIO_FLOOR`). Placement is Lane 2's.

- **Six fictional makers.**
  - What: Solenne (luxury and executive), Torvane (sports and super), Ironbark (4x4 and pickups), Oriel (family, compact, hatch), Ostler (vans, buses, service fleets), Kavra (motorbikes and scooters). Each has a mark drawn as polygons, a light signature, a grille, a wheel style, paints and cabin colours (`packages/content/src/vehicle/makers.ts`).
  - Why: the founder asked for "a coherent fictional manufacturer and vehicle identity system". A test forbids any real maker or model name, whole or in part; it already caught one paint name.
- **No real grille shapes.** Solenne's grille is a field of small crescents (its own mark repeated), not a diamond mesh or vertical slats, which identify real makers.
  \

## 14 December 2026, late night: Lane 21, roads

- **The road kit generates its textures at load until approved CC0 sets arrive.**
  - What: asphalt, paving, granite, tactile and grass maps (albedo, roughness, normal) are built from the numbers in `content/road/surface.ts`, seeded, behind one hook (`setRoadMaterialSet`) that takes Lane 2's KTX2 sets.
  - Why: no third-party asset may be imported without the main coordinator's approval, and the first load stays under 8 MB. Generated maps cost 0 bytes to download and look the same on every device.
- **Lamps light the road through shared uniforms, not scene lights.**
  - What: the 24 nearest lamps and signal heads (8 on the low tier) reach the road's materials as view-space points; the shader lights a pool on the ground and a longer specular glint for wet reflections, with three's own physical BRDF.
  - Why: thirty point lights would multiply every material's cost; this costs no draw calls and gives the rainy references' long reflections.
- **Traffic signals are a pure function of time** (`sim/road/signal.ts`), so the heads on poles and Lane 12's cars call the same function and cannot disagree.
- **The kit paints for traffic on the left**, as the Row's traffic already drives; `DRIVE_SIDE` is the switch and Lane 12 owns it.
- No new dependency.

## 14 December 2026, night: Lane 12 — keep right, one taxi fare, one signal clock, neat streets

- **Traffic keeps to the right** (`DRIVE_SIDE = 'right'` in `content/road/classes.ts`). Why: the vehicles are built with the driver on the left (Lane 12's `vehicle/shape.ts`, Lane 19's designs `driverSide: 'left'`) and bus doors at the right-hand kerb; most of the world drives on the right; and the game has no country. The Row's lanes (`world/transit/lanes.ts`) keep right, and the road kit's cross-sections are mirrored by `sided()`; `world/road/layout.ts` finds the centre line and the kerb-side turn arrow from `DRIVE_SIDE` instead of assuming the left. Supersedes the line above that says the kit paints for the left.
- **One taxi fare**: `taxiFareMinor(distanceM, minute?)` in `packages/sim/src/transit/fare.ts`. The Kerb's Flag and the map's cab (`packages/world/src/travel.ts`) both call it; `TRAVEL_MODES` cab's own fare numbers are zero.
- **One signal clock**: traffic asks Lane 21's `signalAt` what the heads show (`sim/transit/signals.ts` only finds the junctions and names them `junction:x:z`), with `signalSeconds(day, minute)` of the sim clock, so a car stops on the red a pole shows. A slow nose just over its line on a light that is not green holds there, short of the other street's lanes.
- **Neat streets** (founder, 14 December): moving traffic peaks at 24 vehicles on the Row, not 40; parked cars 8 per 100 m of kerb, on an even pitch with no nudge, each facing the way the traffic beside it runs.
- **14 Dec evening · The street's render pipeline, as built (Lane 2).** Tiers `low`/`mid`/`high` live in `packages/content/src/graphics.ts`; Settings' graphics choice picks one, and `auto` draws a small touch screen at `mid` and anything else at `high`. Out of doors the district batches are `MeshStandardMaterial`, lit by a fitted soft shadow map that follows the player (mid, high), a CC0 Poly Haven sky through PMREM at low strength (the sky image carries its own sun and at half strength flattened every shadow), AgX tone mapping, and height fog patched into three's exponential fog chunks. The post stack (`postprocessing` 6.39.6, `n8ao` 2.1.1, both pinned) runs on mid (bloom, grade, vignette, SMAA) and high (plus N8AO at half resolution). Surfaces are three CC0 ambientCG sets baked to 512 px KTX2 by `tools/textures/bake-surfaces.ts` with **`ktx2-encoder` 0.6.0 (MIT), a dev dependency only** — the KTX-Software binaries are not reachable from this machine — and streamed 1.2 s after the street mounts (about 1.3 MB; the 1.4 MB sky likewise). Ground wetness is one shared uniform: a little by day, damp at night, soaked in rain. Night adds 4 (mid) or 8 (high) real point lights that ride to the lamps nearest the player. The skyline is one instanced mesh of seeded towers round every district edge. Draw calls now count every pass when the post stack runs.

## 14 December 2026, late night: the style rule for photoreal bases (main coordinator)

The main coordinator's ruling, word for word:

> photoreal CC0 bases are allowed only through a ROOMATE material pass: simplified roughness, palette moved onto the world palette, no scanned grime or dirt maps, edges softened, so they sit beside the raccoons as one world (GRAPHICS.md rule one: a quality upgrade, never an art-style replacement). An asset is not 'in game' until its material-pass shot beside a raccoon passes the main coordinator.

How it is recorded: every such candidate is a conditional approval in the register
(`decision.verdict: "conditional-approve"`, status Shortlisted) whose `decision.conditions`
carry the material pass and Lane 23's budgets. The intake refuses a conditional approval, so
nothing reaches the game before the real approval.

## 14 December 2026, late night: candidate models are a cache, not in git (main coordinator)

- **Ruling:** "69 MB of gallery in git is too much. Lane 34: keep only LICENCE.md, facts.json
  and the webp previews in git; move preview glbs out (gitignored cache, re-fetchable from the
  source URL in facts.json) and in the same push delete the ones already added. Target the
  gallery folder under 15 MB."
- **Done as:** models, archives and HDR files under `assets/gallery/candidates/` are
  gitignored and were removed from the index; `pnpm assets:fetch <id> | --all | --missing`
  refills them from the source page the register records. Only Poly Haven's public API and
  public GitHub repositories are fetched; a candidate that is paid or needs an account is
  refused. The guard fails if a model is committed there or the folder passes 15 MB.
- **What the register now requires** for a candidate with a file: its `LICENCE.md` and
  `facts.json` in `assets/gallery/candidates/<id>/`, not the file itself.
- **Not literal:** the previews Lane 30 captured are `.jpg`, not `.webp`; they stay as they
  are and count toward the 15 MB.
- **The intake is Lane 23's.** `pnpm assets:intake <id>` is the gate and the register update
  around `pnpm asset:intake` (`docs/design/ASSET-INTAKE.md`), which writes `ASSETS.csv` and
  `CREDITS.md` itself. The gallery's own ledger code was removed so there is one writer.

## 14 December 2026, late night: Lane 29 on Lane 16's engine (one system)

- **14 Dec · Lane 29's placements are data on Lane 16's engine, not a second driver.**
  - What: the district nights, wind, walla, AC and thunder are beds and scatters in `SOUND_ZONES`; the six districts beyond the Row are zones of their own; appliances are zone emitters built from each room's objects; brand-venue loops are `venue` zone beds opened by an input (`venue.<sound>`) that `useVenueSound` sets for the venue's brand category; crossings play on the audio clock through the engine's `playCentred`, from Lane 29's cue data; Fairlight Square registers three emitters (two area boxes and the fountain). The interim drivers `useOutdoorTone`, `bedDriver`, `ApplianceTone`, `crowdShare` and `crossingCues` are removed.
  - Engine additions, kept small: `BedDrive` gains `walla-sparse`, `walla-busy` and `walla-packed`; `ZoneBed` gains `phase: 'day' | 'night'` (the night hand-over) and `share` (walla in a fuller room). `zoneOf` maps `riverside/<district>` to its zone.
  - Why: the main coordinator's terms, 14 December: Lane 16's engine is the base, and Lane 29's files and placements plug into it.
- **14 Dec · lift-ding.mp3 is Lane 16's synthesised bell.** Lane 29's Freesound take (119448) is dropped, so the file and its `ASSETS.csv` row are one, logged once as owned by ROOMATE.
- **14 Dec · Walla sits mostly sparse on the street (the founder's "neat streets, not crowded").** `WALLA_TIERS`: at the street's busiest share (0.9) the bed is about half sparse and a fifth murmur, with no packed; a venue scales the share by 1.2.

## 14 December 2026, late night: Lane 28, landscape and planting

- **L28-1. Trees are built procedurally in house for now; EZ-Tree waits.**
  - What: every species is generated in the client at start-up from its numbers in `content/landscape/species.ts` (limbs, leaf-cluster cards, whorls, spline palms, frond cards), with a foliage atlas painted by a deterministic software painter. No dependency is added. R-29's EZ-Tree pass stays allowed for hero near-tier trees later, through Lane 23's intake.
  - Why: zero bytes on the 8 MB first load, one shared atlas so every species shares one material, and no CC0 palm light enough exists (the brief's own note). EZ-Tree needs an offline build step and intake that are not on this branch yet.
- **L28-2. All planting draws in four calls: a BatchedMesh for near and mid, instanced impostors, shadows and containers.**
  - What: three.js's own `BatchedMesh` (no new dependency) holds every species' two geometries; a plant changes tier by changing its geometry id. Far trees are photographed once on the device into an impostor atlas.
  - Why: the street's budget is 40 calls and it already spends about 30; instanced meshes per species would have cost two or three dozen.
- **L28-3. The layout keeps deciding where; the library decides what.**
  - What: Lane 2's `dressing` still rolls tree and planter points; `districtPlanting` grows a species there, fits it to the walls (lean away, then prune) or drops it. The kit draws no tree and no planter shrub any more.
  - Why: the founder's "avoid objects intersecting buildings or roads". On Market Row this drops 39 trees that stood within a door's clear circle, 13 on crossing landings and the courtyard trees that stood inside the backs of buildings.
- **L28-4. Real heights for trees.** Street trees 7.5 to 10 m, garden trees 4 to 7.5 m, palms 3.4 to 10.5 m, against a 1.6 m townsperson and 3 m storeys. The old 6.4 m cap in `streetProps.test.ts` is replaced by a check on the library's street palette (2.4 to 8 times a townsperson).
- **L28-6. Neat streets.** Street, residential, median, verge, plaza and front-garden planting keeps an exact rhythm; only parks, forest and estate grounds scatter. Why: the founder's "make it organized neat street", 14 December. Tested.
- **L28-5. A temperate city may plant windmill palms in tubs and pool gardens.** They are hardy in temperate climates; date palms stay on the warm coast and no palm grows in the snowy north (tested).

## 14 December late night: the cat and the character spin go ahead (main coordinator, on delegation)

Lane 9's parity walk (`docs/design/BACKEND-FRONTEND-PARITY.md`) found both built in the sim and content with no owner, waiting on a ruling. Both come from the founder's own words, and he has delegated big decisions, so:

- **The cat (`docs/design/PET.md`) goes ahead.** Tuesday, the Freeloader's cat in Flat 3B. Model and animations: Lane 3 (the only lane that spends Meshy, logged first), a real small cat that moves like one, at the approved raccoons' quality. Behaviour and surfaces (where it is, what it does, the mess on the household's numbers): Lane 3 with Lane 7 for its spots in the flat. No needs panel, no talking.
- **The character spin (`docs/design/SPIN.md`) goes ahead.** One free spin per account, decided and stored on the server so it cannot be rigged (Lane 6 for the database rule and server check), a re-spin the player can ask for later on the same server rule, and the gallery where any character can be viewed and turned but not picked. Picking your own is shown as not available yet: no price, no purchase flow, until the founder rules on money. Screens: Cloud E Lane 35 on the new look.

## 14 December late night: asset gallery, lamps, collection, object kinds (main coordinator, on delegation)

- **The asset gallery stays neutral charcoal.** It is a developer tool behind a dev-only page, and charcoal is the neutral interface base anyway. It never ships in the production build.
- **Lamp materials count.** Head and tail lamps count against a vehicle's material figure. The modeller folds them into the body's one emissive atlas, so a near-tier car stays at 4 materials. Why: the figure exists to bound draw calls, and a separate lamp material is a separate call.
- **A player-facing "your things" collection goes ahead.** It shows owned vehicles, wearables and furniture, read from the server's records only (nothing shown as owned before the server settles). It lives in the phone, not as a new top-level screen. Screens: Cloud E Lane 35. Why: the founder asked for a frontend that shows everything the backend holds, and ownership already exists in the sim.
- **No new object kinds outside Lane 7.** Lane 7's `ObjectKind` union stays the one list. Lane 31's thresholds, pools, roof decks and estate gates go in as Lane 7 kinds, added by Lane 7 from Lane 31's interfaces. Why: one owner per closed list, the same rule as the maker list.
- **Gallery files are not merged until assets/gallery is under 15 MB.** Candidate glbs live in a gitignored cache that can be fetched again. History cannot be shrunk later.

## 14 December 2026, late night: Lane 18, the jump in normal play

- **The drop zone's desk stands in Riverside International's landside hall.** What:
  `ACTIVITY_DESKS` puts it against the west wall, and `?at=airport-skydive` (one line
  in `world/venue/stands.ts`) lands a raccoon at it for the screenshot pass. Why: the
  jump flies from Lane 1's airfield, and the airport is the one airfield place in play.
- **On a tandem the instructor flies.** What: `tandemAssist` steers for the ring and
  flares at the bottom of the window whenever the student does not. Why: a first jump
  should land near the ring; the student who wants to steer still can.
- **The jump is its own full-screen scene over the game.** What: the experience opens
  at the booked slot, above the HUD, with the caption and altimeter along the top,
  steering under the left thumb and the one button the moment asks for under the
  right. Why: the founder's "proper start, animation, camera, descent and landing".

## 14 December late night: life screens over the world, one coin (main coordinator, on delegation)

- **No life screen is a full black page.** Every life screen (shop, bag, larder, jar, work, map and the others) is a side sheet over the dimmed, live game world on phone and tablet. On desktop it may be wider, but the world still shows. Why: the founder's frontend brief says the game world should remain visible. Lane 9's critique (`docs/research/2026-12-14-critique-lane36-lane25.md`, A-1).
- **One coin icon: the crown coin in the gold disc.** The small crown coin and the ring-and-link icon are retired everywhere. Why: three coin icons read as three currencies, and money is earned, so it is gold (critique A-4).

## 14 December 2026, late night: the spin on the server, the staff page, the cloud save (Lane 6)

- **The spin is decided in Postgres** (`20261215020000_roomate_character_spin.sql`, local
  only until the founder approves applying it). Commit and reveal as `SPIN.md` §3: the
  secret is drawn and hashed on `spin_begin`, a pending spin returns the same commitment
  however often it is asked (nothing to grind), the device's seed joins the draw on
  `spin_reveal`, and the secret comes back with the answer. The pool and arithmetic are
  the same as `packages/sim/src/spin/draw.ts`, held by a shared test vector.
- **A re-spin is free and waits seven days** after the last reveal. The standing it costs
  in the flat is the client's to take (bonds are local); the wait is what the server can
  hold, so nobody rerolls to The Boss in ten minutes.
- **`profiles.character_id` is written only by the spin.** The player's update on
  `profiles` keeps name, handle, personality and last-seen; a signed-in raccoon in a room is
  drawn as the character the server dealt, whatever the client claimed.
- **The staff panel is its own page, `/admin.html`**, not a route in the game: the player's
  bundle carries none of it (`BACKEND-FRONTEND-PARITY.md` §7). It ships with the site;
  the database refuses every staff call a role may not make.
- **The cloud save never picks between two saves on its own.** Writes are
  compare-and-swap on the row's `updated_at` (set by the database); a save another device
  made since is a conflict the player resolves, seeing level and day of both.

## 14 December late night: which purse the top bar shows (main coordinator, on delegation)

- **The top bar's coin shows your own purse.** Out in the world, the coin chip shows what the player can spend: their own purse, labelled "yours" at every size. The shared flat purse (household balance, rent) shows in the Jar and on rent screens, labelled "house". Why: the top bar showed 250 (house) while the ticket desk charged 1.3K (yours), so the numbers looked wrong. You spend your own coins at a desk.
- **Every spend goes through the Jar.** Tickets, bills and every other spend call `useJar.spend`. It moves the purse and writes one Trail entry together, and nothing is granted unless the spend succeeds. No throwaway wallets.
- **Guests keep a purse in the browser** (the 9 December shop ruling stands). A signed-in player's purse is settled by the server. In both cases a purchase or reward shows only after the spend or credit has returned success, never before.
- **The interior kit (Lane 7, 14 December night).**
  - What: interiors on the kit set `style`. Every room-to-room wall is a full-height partition with a doorway. The camera cuts only the walls in front of the player's room, to a 0.16 m lip, and draws ceilings over the rooms behind. Floors are generated PBR textures. Windows are black-framed `glazing` that cuts through to the real outside. API: `docs/design/INTERIOR-KIT.md`.
  - Why: the founder's high-gen ruling. Low dividers and flat colour read as a life-sim (his photo of the ward, 14 December).
- **Comfort is a sim rule.**
  - What: the hour's heat plus the room's warmth, minus powered fans and AC in the room, makes a room comfortable, stuffy or hot. Stuffy and hot drain energy and sanity a little faster. The numbers are in `content/interior/comfort.ts`.
  - Why: fans and AC moved to Lane 7 with "the comfort logic". A fan has to do something, or it is set dressing.
- **Material swap keyed on colour.**
  - What: `Scenery` draws every part as `swap[colour] ?? colour`. The swap for an interior is its style's swap with the interior's own on top (`apps/client/src/scene/props/swap.ts`). So every PROPS and KIT_COLOURS hex is unique, held by a test. Seven shared pairs were nudged apart by a step the eye cannot see.
  - Why: Cloud C's homes each need their own look from the same builders. Two unrelated things on one hex would recolour together. It costs Flat 3B seven more material batches (49 to 56).
- **TVs are on by default.**
  - What: a TV plays its programme unless `powered: false`.
  - Why: a placed TV that is a blank slab reads as broken. Every home lane hit it.

## 14 December late night: Lane 3 — beds, the indoor frame, any interior, PARITY §7

- **The duvet is draped, not a box.**
  - What: once he lies flat, the rig reads his body's vertices and keeps the highest point under each cell of a grid. The duvet is that grid plus clearance, softened from above, so it is never lower than what it covers. It tucks into the mattress at the sides and the foot, and has a turned-back sheet with a rolled edge at the chest. It is read again for three seconds, so a moving paw stays under. Code: `apps/client/src/scene/duvet.ts`; tuning: `REST.cover`.
  - Why: the box read as a block with paws through its lid (coordinator review of the Mend and Flat 3B shots). A modelled duvet cannot fit every body and every bed; a drape over the real pose does.
- **Indoors, the frame is the room.**
  - What: the house camera slides its aim back from an outside wall along the screen's axes until the floor it sees is the room's. It slides at most 60% of the half-frame, so the raccoon never leaves the screen. A room too small to fill the frame is centred. Code: `apps/client/src/scene/roomFrame.ts`.
  - Why: a raccoon in bed by the outside wall had the building's facade and windows filling the left third of the frame.
- **The local game plays any interior.**
  - What: `createLocalGame` takes the place's `interior`. The sim's AI, routing and interaction take any `InteriorDef`, not only the flat's `ApartmentDef`.
  - Why: sit, sleep and cook must work in every home (Tern House 12A, hotel room 904), not only Flat 3B.
- **PARITY §7: schedule, navigate, staging.**
  - What:
    - `ai/schedule.ts` and `ai/navigate.ts` are in use. They decide when and by which route the roommates move.
    - The roommate sheet now shows "where is X": what each roommate is doing and the room they are in.
    - `ai/staging.ts` (watcher ring, pair anchors) is not used in play yet. It is kept on purpose for pair talk and group beats, and is queued with Lane 3.
  - Why: the parity audit listed all three as hidden.

## 14 December 2026, late night: Lane 15, journeys on the map

- **One taxi fare: the Flag's.**
  - What: the map's taxi is priced by `HAIL_FARE` through `sim/transit`'s `quoteFlag`, the same table and time-of-day bands the Kerb already charges. The map's old `TRAVEL_MODES` cab is no longer offered by the map (the Go sheet keeps it until Lane 15's Q9).
  - Why: the coordinator asked for one fare source, the content value the vehicle and transit lanes already use. Two taxis with two prices for one trip is the mismatch the founder would notice first.
- **One distance and time for a walk, everywhere on the map.**
  - What: the list, the place panel and the confirm step all measure a walk with `navigation`'s street route at the travel table's walking speed (`map/ways.ts` `walkTo`). Public transport options are exactly what `planJourneys` returns, with its own walks to and from the stations.
  - Why: the confirm step said "under 1 min" while the panel said 80 m from a different calculation.
- **A map journey is paid through the sim wallet.**
  - What: `travelStore.departOn` checks the journey can start, then pays with the Jar's `spend` (the sim `debit`, which writes a Trail line), and only then sets off. A refused debit leaves the player where they are, with the reason.
  - Why: the money rule: nothing moves, and nothing is announced, without a real transaction.

## 14 December late night: the primary key and shot files (main coordinator)

- **The primary key is off-white everywhere,** the title and wordmark screens included. Gold is only for the wordmark's own letterforms and for things earned. A gold primary key, a gold coin-pill border and a gold shop key all go. Why: this follows the neutral ruling of 19:00 and holds it on the screens that were still drawing gold.
- **Screenshots are committed as JPEG or WebP, at most 1280 wide, replacing in place.** Every shot spec writes them that way. Why: tonight's hand-backs brought 93 MB, 85 MB and 15 MB of PNG. I converted them on merge, but the repository's history cannot be shrunk later.
- **14 Dec · Story cues are written by us and played on CC0 instrument samples (D-S2).** Seven short loops, one per district, each its own instrument, key and tempo (`tools/audio/make-cues.ts`), rendered from Meta Open Sound's CC0 piano and guitars. Why: SOUND.md §10 wants original music; a CC0 music loop off a sample site cannot be checked for resemblance without a listen, and notes we wrote can.
- **14 Dec · Engines are three families, chosen per vehicle kind.** Car, motorbike and bus (`ENGINE_SETS`, `ENGINE_OF_KIND`); a bicycle has none. The idle and drive loops are ambience-channel emitters, as the sound set's rule keeps loops off the effects channel.

## 14 December 2026, late night: the gallery's preview policy (Cloud D coordinator)

- **Shortlisted or decided** candidates keep four studio views and a close view at 800 px
  `.webp`, 90 kB for the set. **Discovered-only** candidates keep one three-quarter view at
  480 px, 15 kB. Reason: the gallery must stay under 15 MB in git and pictures were most of it.
- Enforced by `pnpm assets:diet` and by the register guard, per candidate and in total.
  `pnpm assets:preview` writes the five views inside the budget, including the booth's own
  close view, so a separate close-crop tool is not needed.
- Applied on the day: 119 candidates re-encoded or pruned, Lane 30's viewer captures
  included; the folder went from 12.2 MB to 6.5 MB in git.

## 14 December 2026, late night: the first night out is always buyable (Lane 13)

- **The city never buys the players' share: `NIGHT_TICKETS.playerReserve` (6% of every
  allocation).**
  - What: `ticketsSoldToCity` caps the city's share at `1 - playerReserve`, so a night sells
    out only when players have bought the reserve. Supersedes the "last three sim hours"
    entry above for headline nights.
  - Why: the phone's Tonight card answered "Sold out" on day 1. Cause: the headline boost
    let the city's curve reach the whole allocation in a headline night's last three sim
    hours, and day 1's ticketed night (Big Room, 20:00) is a headline night, so a player
    opening the phone after 17:00 on move-in day found it gone. Held by
    `night.test.ts` ("lets a player on move-in day buy every ticketed night, at any hour
    before its doors").
- **L17-6. One system for where people stand: `posts.ts`.** Lane 3's squash (c5135414) added `stationCap.ts` for the same jam, with its own measurement on Market Row at 13:00 (ten within three metres of the coffee stall, sixteen in one 8 m square, 85 of 283 with four others within three metres). Crowds are Lane 17's, so the two are folded into one: posts keep their cap per kind, frontage line and kerb lines, and take `stationCap`'s reach limit (`CROWD.posts.reachMetres`, 16 m). `stationCap.ts` and `CROWD.stationCap` are removed; Lane 3 does not extend it (main coordinator, 14 December).

## 2026-12-14 (night): "Play upright" and the coin label on short screens

- **"Play upright" lasts one session.** It is a way out for someone who can't turn the phone right now, not a setting to keep. The next visit asks to be turned again.
- **On screens 360 px tall or less, the coin chip shows the crown coin mark without the word "Yours".** "Yours" stays in the accessible label. The HUD has to stay under 10% of the screen at 780x360, and the word cost the margin.

## 2026-12-14 (night): down to three agents (founder's order)

The founder's words: "stop all other session … push all works to working branch then put all works back here and then push down to only 3 agents … all other sessions unfinished works should be brought back to this session … keep going with 3 sessions."

- **Stopped:** Clouds A to E and every local lane. Each commits what it has, unfinished work included, and pushes it. The main session merges all of it into `claude/audit-2026-12-09`.
- **Unfinished queues:** every lane's leftover items move into `docs/TODO.md` under the three agents below. Nothing is dropped.
- **The three agents:**
  1. **World.** Buildings and interiors (the architecture and interior kits), the seafront station, the sea, sky and ground (the coastal-rail directive), roads, vehicles, places, the mall and nightlife scenes, and how the characters look in the world.
  2. **Screens.** The welcome flow from boot to title, sign-in, creation and arrival, plus the HUD, the phone, story mode, the menus and settings, and every screen on the new look.
  3. **Systems and fixes.** The sim and server, crowds and placement, sound, tickets and the economy, Nosy, the performance budgets, and bugs.
- **Main session:** merges, checks, reviews screenshots and gives final creative approval, as before.
- **Why three:** the weekly usage limit ran out in one day with 30+ lanes. With three, the work keeps moving all week.

## 14 December late night: in-play desk sheets (Lane 1)

- **The check-in desk stays on the kit's `Sheet`, not `ScreenSheet`.**
  - What: `Sheet` is already a right-edge side sheet from 768 px up, so every landscape size gets one, over the live world.
  - Why: `ScreenSheet` is the page frame for screens below Home, and it draws its own world backdrop. A desk you walk up to in play must keep the real scene, its people and the clock running behind it.
    \

- **14 Dec late night · Districts on Cloud A's road kit wiring; four more crowd stops (Lane 2).** Cloud A's `DistrictView.tsx` (road kit from `road/districtNetwork.ts`, signals, `DISTRICT_ROAD_LIGHT` pools) is kept as the one path; Lane 2's parallel `RoadGround.tsx` and `world/district/roadNetwork.ts` are deleted, and its duplicate CC0 relief pass on the road materials is removed because `road/roadAssets.ts` streams the approved sets. Lane 2 adds back only the weather's `wetness` into `RoadKit` (without it the kit reset the road to dry on mount) and the surround plane out past the skyline. For Lane 17, `StopKind` gains `cafe`, `transport`, `browse` and `photo`, found by `crowdGround.ts` in real things (terrace stools, open Tailway stops, shop windows, the fountain, halls and towers), each with a capacity in `CROWD.posts.capacity`. Why: one road path, one crowd cap system, no second texture copy.

## 14 December 2026, night: world notices make a sound (Lane 6)

- **Rent coming into view and rent due today play `world-notice`**
  (`apps/client/src/audio/worldNotices.ts`), from the game state crossing the line, never
  from a button. Only a single day passing counts: a save restoring jumps several days at
  once and is the game loading, not the world talking.

## 14 December 2026, late night: Lane 24b, shared limits and the eval set

- **Per-player limits are counted in the database when it is set up.** `copilot_take_question` checks and counts a player's minute, day and token allowance in one locked row, so every Vercel copy sees the same count. If the database cannot be asked, the copy counts in its own memory.
  - Why: the founder's cost caps must hold however many copies run, without a new paid service; Supabase is already in the stack. The fallback means an outage never lifts the limits.
- **An eval set guards the checker, in CI, with the model faked.** 46 questions in players' words, graded on rules (real citations, confirm on anything consequential, private money stays private, no invented names or figures) rather than wording. A faithful fake must be answered by the model at least 95% of the time; a lying fake must be caught every time.
  - Why: a checker that is too loose lets an invention through; one that is too strict quietly throws good answers away. The eval caught the second: shop answers were capped below what the knowledge layer itself offers.
- **The engine reads places through `registryPlaceSource`**, the source Lane 24's sheet draws cards with, so every place the server cites is one the sheet can draw.

- **L17-7. One placement rule for rooms and streets** (main coordinator approved CITY-LIFE §12, 14 December). `seatFirst`, `standAt` and `hasRoom` in `packages/sim/src/ai/place/placement.ts`, read from `PEOPLE_PLACEMENT` (`indoor`, `outdoor`) in `packages/content/src/life/placement.ts`. `crowdPlan.ts` is now an adapter that only knows interiors; the street's posts use the outdoor row for how close another line's post may be. `CROWD_SPACING` and `CROWD.posts.clearShare` are retired. The name is `PEOPLE_PLACEMENT` because `PLACEMENT` already names the furniture grid.

- **No paid assets for now; free only** (founder, 14 December night: "I don't have any money use free ones for now"). The five paid packs in `docs/design/ASSET-FOUNDER-LIST.md` are parked, not bought. Vehicles stay built in code; free assets come only from sources that need no account (CC0 sites such as Poly Haven, Kenney, Quaternius, ambientCG), each logged in `ASSETS.csv`. Sketchfab models wait until the founder decides whether to make a free ROOMATE account himself; we never sign up for him and never automate downloads from a signed-in site.
  - Why: his word, and the game must not depend on a purchase. Nothing on the street is blocked: every vehicle and prop already has a code-built version.

## 14 December 2026, night: Systems, merging Cloud C onto integration

- **Every icon goes through `ui/icons`.** What: the shell, map and nightlife icon doors now re-export Lane 25's family, and every screen that imported `lucide-react` directly imports the family. Why: one icon set at one grid and stroke (CLAUDE.md §6); the doors were built to make this a one-line move.
- **Sound: Lane 16's rules, Lane 29's recordings.** What: a bed's gain is gain × drive × phase × input × window × wind band × people band, with `share` scaling the people near the ear for a room's walla. Lane 29's walla drives and tier table, its own footstep table and `toneWind` are gone; its pads fill `STEPS`, which gains `tarmac` so the road and the pavement still sound apart; `ac-hum` is the sourced recording under the synthesised id. Why: the standing rulings (D-S13, Lane 16's round 4 feet rule).
- **A home built ahead of its district is open.** What: the registry lists everything in a listed district except a place whose own status is open. Only Lane 26's three showcase homes are such places today. Why: Studio 12A, the Glasshouse and Number 4 are playable before Tower Quay and Larkhill are built, and the Go sheet must offer them; the districts themselves stay listed.
- **One builder per prop kind.** What: `pool`, `lounger` and `parasol` draw with Lane 27's builders; Lane 2's copies are removed. Why: the same kind drawn two ways in two homes is two looks for one object.

- **Comedy is the identity of ROOMATE** (founder, 14 December night: the 130-scenario comedy library, `docs/refs/chat-prompts/2026-12-14-comedy-chaos-scenario-library.md`). Built as one engine, the **bit**, designed in `docs/design/COMEDY.md`: a staged scene with a want, a catch, a five-way choice (own it, excuse, blame, bolt, make amends), reactions picked per personality from who is in the room, a real ripple (needs, the real ledger, landlord patience, relationships) and a flat memory that brings it back on later days. Built in four waves; Wave 1 is the kitchen at 3am and the flat's own week. All three agents put it first after their in-flight job.
  - Why: his words, "we want ROOMATE to be remembered for its humour", "not a collection of static dialogue cards". A bit is staged in 3D first; words come second.
- **The Boss Lady moves into Flat 3B; the Boss stays.** Two self-appointed heads of one flat is the library's best comedy engine, and "Who appointed you?" lands hardest aimed at him. She is built from our raccoon body with the wardrobe system (glasses on a chain, cardigan, clipboard, whistle) until a sheet he approves goes through Meshy (one model, inside the standing raise, logged first). The approved T-poses are untouched.
- **The dog belongs to the Freeloader** (the library's "irresponsible owner"). A-069 stands: a real dog on four legs. If no CC0 animated dog can be had without an account, World builds one in code.
- **Comedy guardrails.** A bit may cause a real economy event, never announce one that did not happen. Crime is always caught and never pays: slapstick, no weapons, no real-world method, police polite. Jokes about the situation, never about what men or women are like. Built to survive translation.

- **Characters smaller again: 0.82 of the ruler, 1.31 m** (founder, 14 December night: "reduce the size of the characters … its too big i keep saying this"). `CHARACTER_SIZE.everyone` 0.88 → 0.82, which is the city's median townsperson the street props were already sized to, so the flat and the street now share one person height. The resting room framing band in `cameraLadder.test.ts` comes down from 28–34% to 22–30% of the screen (now 26.5% on a phone). Counters, seats and stalls still pass their checks against the shortest person. The approved models are scaled whole, never squashed.
  - Why it still looked big at 0.88: the room camera held him at 28% or more on purpose, and people standing between the camera and the player loom huge in the foreground (A-071). World owns both: the near-camera fade for anyone between lens and player, and the room framing.

- **Unreal Engine: we take its look, not the engine** (founder, 15 December: "make use of it … make this game feel unreal really high visuals"). ROOMATE stays on three.js (§7 stack). Unreal does not run in a browser on its own: the way to put it on the web is Pixel Streaming, a cloud GPU per player billed by the hour, which is the wrong cost shape for a global free game, and a rewrite of everything built. So World builds Unreal's lighting techniques in our own renderer, per quality tier and within GRAPHICS.md §0 (a quality upgrade, never a new art style): soft shadows, bounce light from probes or lightmaps, a colour grade per time of day, height fog, window light shafts, reflections on polished and wet floors, surface detail in the materials, wind on foliage, and depth of field only in the catch cam and on the welcome screen. **Megascans** (Epic's scanned library, now mostly free on Fab under a licence that allows any engine) is useful only as a source for surface textures, and needs a free Epic account the founder makes himself. Photoreal scanned props would fight the art direction, so they are not used as models.

- **Real furniture from public sources in every interior, now; doors that open by themselves; no code-built dog** (founder, 15 December, angry: "all currents looks should be off in any form … pull all sources … make use of high furnitures … near any door should open by itself … all rooms should have doors … don't build dogs in code"). The cause was ours: the asset gallery had shortlisted about a hundred CC0 pieces and they waited on the main coordinator's approval, behind a "material pass" condition, while every home still drew code-built furniture. 74 Poly Haven CC0 pieces were approved the same hour, and the material pass moves to intake. World swaps the furniture in every interior (Flat 3B, the showcase homes, The Overnight, the Mend, the mall), puts a door on every room that opens as anyone walks up, and makes every home a full house. The dog is Quaternius's CC0 Shiba Inu or Husky (glTF, animated) from its public download. The 13 December line that offered a code-built dog as a fallback is withdrawn.

- **A fourth agent, CITY, for skyscrapers, malls, shops and roads** (founder, 15 December: "No skyscrapers … malls shops etc the road too … pull anything useable … use meshy … the surroundings need to meet the founder level"). His earlier "three agents" is relaxed by one, for speed, because the city is the gap he sees first and one agent cannot do it alongside the interiors. CITY studies every reference he sent (the quality-bar videos first), writes `docs/design/CITY-LEVEL.md`, and builds downtown: towers and a skyline, podium shops with lit original signage, real paving, palms, lamps and road markings, day and golden-hour skies, night neon and wet reflections, then the mall and the other districts. Sources: approved Poly Haven CC0, Quaternius Downtown City MegaKit and Modular Streets (CC0), the procedural generator upgraded, and Meshy from our own prompts only, up to 300 credits before checking in, every spend logged first. WORLD keeps interiors, doors, camera and lighting.
- **Account passwords are never used.** On 15 December the founder pasted his Fab login in chat. It was not used or stored, and he was asked to change it. Fab has no download API, so its free items are downloaded by a person. Sketchfab is reached through its official API with a token he pastes into the secure credential form, never into chat.

## 15 December 2026, 01:00 UTC: furniture after World's first real-furniture pass (main coordinator)

- **Merged:** 36 Poly Haven pieces draw fifteen furniture kinds; doorways get leaves that open on approach. Gate checked by the coordinator on the phone shot `docs/screens/furniture/flat-living-phone.jpg`.
- **Verdict on that shot: not founder level yet, not shown to him.** The coffee table, cabinets and plants read as real. The code-built sofa (orange, broken folds), the plastic-white dining set, and the floating cut-wall stubs pull the room back to the old look.
- **Sofa: Meshy, from our own prompt.** Every Poly Haven sofa is a period piece and the flat is a modern city flat, so neither the chesterfield nor a carved sofa is accepted. KayKit is rejected for interiors: pastel toy pieces beside PBR models read as two games. World generates a modern low fabric sofa, a modern dining table with four chairs, and a modern floor lamp through Meshy from prompts we write, logged in the spend log before each call, at most 80 credits for the set.
- **Cut walls:** the wall stubs left by the cutaway are capped and darkened so they read as a section, not as loose white beams.
- **Doors must read on screen** before the door work counts as done: a contrasting leaf, and leaves hung in corridor walls even when the cutaway lowers them (a leaf at lowered height is fine).

## 15 December 2026: Systems, the comedy engine

- **The Boss Lady sleeps on `bed-b`'s side until World adds her room.** Flat 3B has two bedrooms; her bed is a bias, not a claim. She is in `FLATMATES` (the household's four) but not in `ROOMMATES` (the ones drawn) until she has a model, so no bit stages an actor the client cannot draw. Personality `bossy` ("In charge"). Barefoot by default, glasses on a chain.
  - Why: the founder's fourth flatmate, without inventing a room or a model ahead of World.
- **A bit buys only through the real purse.** A ripple names a catalogue id (`fridge-lock` is new in the shop), never a sum; the room runs it through `buyItem` at the catalogue's price, and a receipt chip appears only for a purchase the purse accepted. A roommate has no purse on the server, so a roommate's purchase is not made.
  - Why: the money guardrail: a joke may cause a real economy event, never announce one that did not happen.
- **The client answers a bit with a run id and one of ten answers.** The server checks the run is live, the sender is its chooser and the bit offers the answer. A roommate chooser answers in character at once; a player who lets `choiceTimeoutMinutes` pass is answered in character.
- **The dog is Biscuit, the Freeloader's** (`packages/content/src/pet/dog.ts`), data side only; the body is World's CC0 dog (see above).

## 15 December 2026, 01:15 UTC: a fifth agent, MALL (main coordinator)

- The founder asked for the mall to be modern inside, with staff, people everywhere and many, many shops (`docs/refs/chat-prompts/2026-12-15-mall-full-of-life.md`). The mall shell exists (`apps/client/src/world/mall/`, `packages/content/src/mall/`), but it is empty: no people, no staff, and bare units.
- Both World (interior furniture and doors) and City (the downtown skyline) are mid-job. So a fifth agent, **MALL**, owns the mall inside and out until it is full: staff on the rota, shopper crowds, fitted shops, a food court, kiosks, signage and sound.
- Free sources only (approved Poly Haven, CC0 packs through the gallery). Meshy only for hero pieces, at most 150 credits, logged first. People use the existing raccoon cast and crowd system, scaled to the 0.82 size.
- **Online, the server holds the flat a bit reads** (`packages/sim/src/comedy/hold.ts`), with the solo game's rules: dirt per occupant-hour, a real larder stocked on move-in, a bin that fills with living and goes out on bin day, and routines for the flatmates nobody plays, read off their own schedules (asleep in the sleep band, a meal at the start of each meal band, tidying in tidy bands). Rent and the jar stay the players': the server never charges or announces money it did not move, but the rent day itself is critical and no bit fires on it. A player's own needs live on their device; the server keeps only what bits did to them. A "delivery is due" when anybody in the flat ordered food at a counter today.
  - Why: every Wave 1 bit must be able to fire online from real state, not a guess.
- **A lock a player buys goes on the fridge and stays.** It is a fitting, not a scar: the midnight raid becomes `the-combination` (a new bit, kept apart from Wave 1's seventeen) until the lock comes off. Only a purchase the purse accepted fits anything.
- **The wrong-bedroom bit asks for a tired culprit, not an exhausted one** (energy below 50, was 30). The Freeloader's real night (up until two after a day awake) leaves him in the forties; at 30 the bit could never fire from a real flat.

## CITY (Agent 4), 15 December 2026

- **Downtown is towers on a podium, out of the data** (founder: "No skyscrapers … malls shops etc the road too"). Each street block grows a tower from its core, set back 7 m behind every street edge so the shops become its podium (`packages/world/src/district/towers.ts`, rule `TOWER_RULES.downtown`). A ring of 240 skyscrapers, 40 to 235 m, replaces the haze boxes past the district. Seeded on its own stream, so no shop, lot or lamp moved. Reason: `ref-retail-street-towers-dusk.jpg` and `ref-tower-podium-skybridge.jpg` in one rule, and the generator keeps every district reproducible from a few kilobytes.
- **The street wall is redrawn, not the kit patched.** Every ordinary (non-landmark) shophouse, tenement and tower on a lot becomes a 5 m shopfront podium with a glass canopy, a painted facade climbing 4 to 20 storeys, and a coping (`district/frontage.ts`, `STREET_WALL`). Same footprint, door and obstacles. Landmarks (Number 14, the Mend, the Overnight, the shops with interiors) keep their hand-made fronts. Reason: the three-storey cream boxes were the "small town" he rejected, and the kit's box-per-window approach cannot reach forty storeys within the draw-call budget.
- **Facades are painted in code, five families, one draw call each** (`apps/client/src/world/city/facadeMaps.ts`): curtain glass, stone, residential with balcony rails, dark glass with fins, and the shopfront with a lit shop interior behind the glass. Each family paints colour, roughness and metalness (glass mirrors the sky), a relief normal (frames and fins catch the sun) and lit rooms for night. About 21 MB of GPU texture, generated, nothing downloaded. Reason: real depth and night light at a cost a phone carries; one material per family keeps the whole city to seven draw calls.
- **Every name on the street is from the brand bible** (`city/CitySigns.tsx`): a fascia over each redrawn shop and a name on all four faces of each downtown tower crown, through the bible's own `signSvg` and `signAtlas`, one draw call, the night atlas after dark. No real brands.
- **The sky backdrop is three approved Poly Haven panoramas** (wide-street-01 by day, the-sky-is-on-fire at golden hour, rooftop-night at dusk), cut to 2k WebP (78 to 125 KB), fetched when the street opens, never on first load (`city/CitySky.tsx`). The light stays OutdoorLight's and SkyLight's.
- **Street haze halved** (`HEIGHT_FOG.density` 0.0035 to 0.0017, a lighting-file change kept to one number). At the old density a tower two blocks away was a grey ghost; the references have clear air with haze only on the far skyline.
- **The dev-only street camera aims a little above the horizon** (`render/StreetLevelView.tsx`, look height 1.1 to 3.4 m), as the founder's own frames do. A player never reaches this camera; it is the proof vantage.

## 15 December 2026, 02:00 UTC: the homes from outside, a sixth agent HOMES (main coordinator)

- The founder sent two references for how the roommates' homes and apartments look from outside (`docs/refs/chat-prompts/2026-12-15-homes-outside-and-airport.md`): a modern duplex row and a leafy suburban street. He asked for a third look made from the best of both.
- **The third look, ruled: "Leafy Modern".**
  - The architecture comes from the duplex row: cream timber-clad upper boxes over dark stone or brick ground floors, black-framed big windows, glass balconies, flat roofs with a thin dark parapet.
  - The street comes from the suburb: mature trees in full leaf with dappled shade, grass verges, pavements with stone kerbs, clipped hedges, driveways with cars, street signs, lamps and a few poles.
  - Variety along the street: some houses get pitched-roof cousins in the same cladding, and colour accents (a timber door, a warm render) stop it reading as a copy-paste row.
  - Apartment blocks use the same palette at four to eight storeys, with balconies.
- **A sixth agent, HOMES**, owns the residential streets and home and apartment exteriors, plus how people go up and down inside homes.
  - Every home with more than one floor gets a stair.
  - Apartment blocks over three storeys get a lift.
  - No house gets a lift unless its design calls for one (the Boss's duplex may).
- World keeps interiors: complete clean walls, a door on every doorway, rooms that flow.
- City keeps downtown.
- Mall keeps the mall.

## 15 December 2026, 02:10 UTC: the airport is below the bar; MALL takes it next (main coordinator)

- Fresh shots of the current build are in `docs/screens/airport/now-{hall,security,gate}-*.jpg`.
- **Verdict: alive but plain.** The queues, seated travellers and staff are there. But the floor is a flat tile grid, the counters are boxes, there is no ceiling, no aircraft at the windows, flat lighting, and the departure boards and signage are barely visible.
- **Ruled:** once the mall is full, the MALL agent takes the airport, since it is the same kind of job (a big modern public interior with crowds and staff). It gets:
  - polished stone and reflective floors;
  - a high ceiling with skylights and linear lights;
  - real check-in desks with screens and baggage belts;
  - lit departure boards;
  - aircraft at the gate windows;
  - shops and a café airside;
  - the same quality bar as the mall.

## 15 December 2026, 02:25 UTC: the skyscrapers are rebuilt; district atlas; a seventh agent DISTRICTS (main coordinator)

The founder sent 15 references and a recording (`docs/refs/chat-prompts/2026-12-15-city-life-districts.md`) and said the skyscraper looks very bad. He is right: the towers are flat grey slabs with painted windows.

- **Towers, ruled (CITY).**
  - No flat slab remains anywhere in view.
  - Glass curtain walls with real mullions and spandrels, reflecting a sky environment map.
  - Every tower a distinct silhouette: setbacks, chamfers, a diagonal-grid hero tower (ref 08), stone-and-glass towers with crowns (ref 12).
  - Podium roof gardens and lit lobbies.
  - Atmospheric depth: far towers fade into the sky, never into grey.
  - Until a tower meets this, it is hidden, not shown.
- **"Countries vibes", ruled.** The founder's chat outranks the global-game rule in CLAUDE.md §5 here, so districts may carry the feel of different parts of the world. Still never a real flag, country name, landmark, brand, real script or currency: the vibe comes from architecture, climate, planting, transport and light.
- **The district atlas.** Each district is unique and complete:
  1. **Downtown (CITY):** the tower rebuild; a boulevard with a planted median and stone-and-glass towers (12); a rain-and-neon market street with string lights and a lit gate (01); a bright crossing street with dense vertical signage, a yellow box junction, railings, palms and buses (10); a tower amenity deck with an infinity pool and a marble lobby (08).
  2. **Leafy Modern homes (HOMES):** as ruled at 02:00. Plus a sculpted villa street at dusk (11), a tropical villa estate with courtyard pools (04), a longhouse villa (09), and a community clubhouse with a pool, playground and roundabout (05).
  3. **Coastal tram town (DISTRICTS):** a seaside road with a tram line, level crossings with signals, poles and wires, low apartment blocks, and a seaside station (02, 16).
  4. **Station quarter (DISTRICTS):** a raised station platform with a canopy, boards, vending machines and benches (13).
  5. **Lakeside resort (DISTRICTS):** glass terraces, a pool deck, a lake and pine forest (06).
  6. **Podium park (DISTRICTS):** a pool deck over amphitheatre steps, winding paths, dense planting and fire pits, ringed by offices (03).
  7. **Interiors (WORLD):** apartments to refs 07, 14 and 15: warm minimal, oak, concrete, cream textiles, big garden windows, pendant lights.
- **A seventh agent, DISTRICTS**, builds atlas items 3 to 6. It reuses the existing coast, sea, rail and transit code. Systems' lane14-rail stays the rail rules; the look of the rail belongs to DISTRICTS.

## 15 December 2026: Screens, the identity guard

- **`own`: the family's states on a button's own skin.** What: a state-only member in `ui/family.module.css` (focus ring, press scale, disabled face, motion; nothing visual at rest). 38 buttons in 20 classes that wear a skin of their own (the phone's, seats on a seat map, pause cards, the jump keys) compose it, which brings "buttons outside the family" from 67 to 29 under a cap of 36 that was not raised. Why: composing the full `control` look and cancelling it with local values loses in dev, because Vite inlines a copy of every composed family rule into each composing sheet, so which rule wins depends on load order. A member with no visual properties cannot repaint anything. Moving one of these onto a full member (control, row, chip) is a look change for its screen, done with shots.

## 15 December 2026: Screens, comedy on screen in interface v2

- **The v2 tokens live once, in `styles/identity.css` (`--v2-*`).** These are a near-black ink with a purple tint (`#0e0b16`) at 70%, a 22 px blur, cream lines at 12% and 24%, cream text at 66% for the soft line, gold only as the accent, and a 14 px panel radius with a 10 px row radius. They follow VISUAL-REBOOT §2.6. Every v2 surface (comedy now, then welcome and the HUD) reads them, so the look is tuned in one place.
- **v2 body text uses the system face (`system-ui` and the platform stack); no new font file.** It is thin and crisp at 14 px on every phone, and it costs no download against the 8 MB first-load budget. The brand face (`--font-display`) stays for titles only: in the comedy layer, the bit's title and the nickname pills.
- **The comedy layer draws its own v2 plate instead of composing the kit's glass.** In development each sheet that composes a surface carries its own copy of it, and a later copy repainted the override (the `:where()` sweep is still queued). Its buttons compose the family's state-only `own`, so they keep the family's press, focus and disabled behaviour.
- **The presenter is `apps/client/src/comedy/`.** `stage.ts` plays the `ComedyStage` parts that `state/comedy.ts` (Systems) receives, in order and on time, and answers through `useComedy().answer`. It owns only what is drawn: say, catchCam, sting, choice and chip. Bodies, props and faces in the same list are World's. A line goes through the HUD's own speech layer, so a joke and an ordinary line share one bubble. The HUD steps back during the catch and the choice, and comes back as it was.
- **Dev-only harness `?comedy=<bit>&pace=1..5`.** It casts a real Wave 1 bit through the real engine. `pace` stretches the beats and what the player reads (lines, chips, the Clip it offer), so a review shot on a slow machine lands inside its moment. It is off in production builds (`import.meta.env.DEV`).

## 15 December 2026, 02:55 UTC: an eighth agent, AIRPORT; the welcome flow to Screens (main coordinator)

- The founder asked for the airport to come alive now: aircraft, live boards, ground vehicles, a rail link, everything (`docs/refs/chat-prompts/2026-12-15-airport-alive-and-whole-game.md`). MALL is mid-way through the mall, and waiting would cost hours.
- So the airport moves from MALL to a new eighth agent, **AIRPORT**, inside and out. This goes above the seven-lane guideline in CLAUDE.md §2, because the founder's chat outranks it (§0).
- Live boards are driven by the sim's flight timetable (packages/content airport and booking data). A board never shows a static image.
- The welcome screens and onboarding flow: SCREENS takes a full high-gen pass after the first comedy piece. It runs in the new city look, with no "Sims" toy feel.

## 15 December 2026, 03:10 UTC: the visual reboot (main coordinator)

- `docs/design/VISUAL-REBOOT.md` is binding for every agent. It diagnoses why the game still reads as a dollhouse sim (camera, flat colour, toy palette, ambient light, cut walls, sparse sets, code-built props, cartoon HUD) and sets the rules that change all eight together.
- **Camera:**
  - Outdoors: a third-person chase camera with orbit and zoom. The high view is kept for the map only.
  - Indoors: a lower camera; walls near the camera fade, never cut to stubs; ceilings visible.
- **HUD v2:** thin, translucent, minimal; the identity boards' logo, gold and cream kept. The founder's chat outranks the chunky-panel rule in CLAUDE.md §6 here.
- **Proposed dependencies** (each MIT, to be added by SYSTEMS with this line as the record):
  - `@takram/three-atmosphere` (physical sky and aerial perspective);
  - `@takram/three-clouds` (volumetric clouds, desktop and tablet);
  - `realism-effects` (SSR and temporal reprojection);
  - `three-custom-shader-material` (wetness, dirt and decals on PBR).
    Pin exact versions and check three 0.187 compatibility before adding.

## 15 December 2026, 03:30 UTC: the districts kit and the coastal tram town (DISTRICTS agent)

- **One districts harness replaces the coast harness.** `/districts.html?district=…&view=street|game|above|…` loads one `DistrictModule` lazily (`apps/client/src/world/districts/`). `coast.html` now points at it. The old `coast/CoastHarness.tsx`, `CoastStandIn.tsx`, `Backdrop.tsx` and `coast/main.tsx` are removed. Why: every district needs the same shots, tiers and light, and a district must load only when it is visited.
- **District surfaces are nine CC0 Poly Haven sets** (`DISTRICT_SURFACES`, all approved gallery items), baked to 1024 WebP colour, normal and ORM by `pnpm textures:districts`, 3.8 MB in total, fetched only when a district is visited. They are box-projected in world space with macro noise, so a wall or road never shows a repeating tile and no surface is flat colour (HIGH-GEN-UPGRADE).
- **The districts use their own sea (`DistrictSea`) and light (`DistrictLight`)** instead of Lane 38's ocean and coast light. Lane 38's ocean drew as a beige wash under the phone renderer, and its 90–900 m fog flattened the frame. The district light is a harder sun with a weaker fill and far fog (VISUAL-REBOOT §1 cause 4). Its shadow box follows the point where the view meets the ground.
- **`render/PostStack.tsx`: the composer multisamples (4).** Without it, alpha-to-coverage foliage and fences sparkle white and crowd models drop out behind the post pass. This is a shared file, so the change is flagged to the coordinator.
- **The tram livery is an invented sea-green and cream with a gold line**, generic to any seaside line and copied from no operator. The fleet numbers and the destination blind are wordless shapes.
- **Landforms carry a `beach` flag.** Hills that rise from the land get no sand rim.

## 15 December 2026, 04:20 UTC: four more districts on the shared kit (DISTRICTS agent)

- **`districts/StreetBlocks.tsx` builds every lined street.** Each lot is a body with a shop front (lit glass, a fascia, a wordless sign, an awning), windows by bay on every face, balconies, air-conditioners, blade signs and a flat or tiled roof. It is merged per material at about fifteen draw calls a street. The station quarter and Palm Corner use it, and it is there for any district.
- **Shop signs carry no script.** `signTexture` draws pictograms and rows of rounded blocks where a name would be. The station's name board is the only lettering, and it is an invented name ("Kestrel Rise") in the game's type.
- **The station quarter reuses the network's own trains** (`rail/Train.tsx`, Moss Line timetable). Systems still owns the rules; this is only how the platform looks.
- **Parked cars come from Lane 19's builder** (`districts/KerbCars.tsx`), with a fixed pick of designs and paints.
- **`sea/SkyDome.tsx` (Lane 38's file): stars are now points.** Each star had lit its whole cell, which drew squares in the dusk sky. Each one is now a small soft point at a jittered spot. This is a shared file, so it is flagged.

## 2026-12-15: The shared render foundation (Systems)

- **Where it lives.** One client module, `apps/client/src/render/foundation/`, with its tuning in `packages/content/src/render/look.ts`. Every scene uses it (`docs/design/RENDER-FOUNDATION.md`). Each district and hour gets one look, so a street, a lobby and a room at the same hour agree about the light.
- **Sky light.** Seven approved Poly Haven HDRIs, 1k on every device, about 1.5 MB each and streamed after first load. PMREM already makes a 1k sky smooth for light and reflections, so 2k only costs bytes.
- **Grade.** A 32³ lookup table baked on the CPU from six numbers (lift, gain, gamma, contrast, saturation, temperature) and rebaked in place as the hour moves. It is stored as bytes, because float textures do not filter linearly on many phones. There are no LUT image files to source or license.
- **Materials.** PBR sets are baked from approved ambientCG sources to WebP at 1k (phones) and 2k (desktop), with occlusion, roughness and metalness packed into one ORM map. KTX2 can be added to the ladder later without changing callers.
- **Getting materials in.** `tools/assets/fetch-ambientcg.ts` only registers candidates, as `discovered`. `tools/render/bake-pbr.ts` and `tools/render/fetch-hdri.ts` refuse anything the register does not show as approved.

## 15 December: Meshy repo budget 1600 to 2100, for the ref-16 interior set (World)

- **The repo cap in `tools/meshy/plan.ts` is raised from 1600 to 2100**, under the founder's standing rule (+500 whenever the cap is hit, spent only where it is worth it). The coordinator's order of 15 December allowed up to 150 credits for Flat 3B's ref-16 rebuild after the founder rejected the living room.
- **What it bought:** the ref-16 set, ten models at 15 credits each, every call logged in `tools/meshy/runs.json` before it was made: boucle sofa and armchair, round coffee table, dark kitchen unit, ring pendant, rattan chair, tan dining chair, upholstered bed, and a dark sink unit and graphite washer to replace the code-built ones (both are sim devices, so only their look changes).
- **The code-built clothes horse leaves Flat 3B.** It was not a sim device and no ref-16 room has one; the other homes keep theirs.

## 15 December 2026, 03:45 — ambientCG interior set ruled; Meshy cap raised; Flat 3B not yet at ref 16

- **ambientCG (CC0) set for ref 16, ruled by the main coordinator after looking at every preview.** Approved and assigned to World: WoodFloor051 (light oak), WoodFloor064 (warm oak, bedrooms), Plaster001, PaintedPlaster017, Concrete034 (microcement), WoodSiding008 (slat wall), Fabric086 (cream weave), Marble012 (white), Marble016 (dark counters), Travertine009 (stone floors). Rejected: WoodFloor070, Planks037A, Plaster007, WoodSiding005, 009, 013, Fabric084, 085, 087, Onyx015 — each off the ref 16 palette or rustic, reasons in the register. Why: ref 16 is light oak, warm plaster, slatted timber, cream upholstery and dark stone; anything else is noise.
- **Meshy budget cap raised from 1600 to 2100 credits** in `tools/meshy/plan.ts` under the founder's standing allowance of a further 500 whenever the cap is hit. 1665 spent. World's ref-16 furniture set (195 credits in two logged runs) is what crossed it.
- **Flat 3B checkpoint is a first pass, not a pass.** The furniture and floors are now real, but the view is still a high roofless dollhouse. Per VISUAL-REBOOT §3 it is not sent to the founder as finished until the interior camera, ceilings, downlights, LED strips, a big black-framed window and the HDRI and grade are in.

## CITY (Agent 4), 15 December 2026: the tower rebuild, step 1

- **Towers are curtain walls and stone-and-glass, never punched-window boxes** (`TowerFacadeDef.skin`). Curtain skins paint mullions, a spandrel band per floor and per-panel tilt in the normal map so the mirrored sky breaks into panels; stone-and-glass stands real stone piers and floor ledges out of the wall as geometry, because a normal map cannot cast a shadow or catch the sun on an edge. The street wall above the shops takes the same skins. Reason: the founder's "that stupid skyscraper is looking bad very bad" and refs 01, 05, 08, 12.
- **Silhouettes:** chamfered plans (45% of towers), setbacks, a diagrid hero (the district's tallest; braces are geometry), and seven crowns (spire, lantern, art-deco steps, lit band, fins, plant room, mast) with lit tops. Near towers get a double-height lit lobby; podium and street-wall roofs get gardens.
- **Glass mirrors the city, not only the sky:** one cube camera at the district's middle photographs the city once per sky change (`city/cityReflection.ts`), PMREM-blurred, as the towers' env map. Six renders once, never per frame.
- **Stone takes 40% of the sky fill glass gets** (`CITY_SKY.stoneFill`), and the curtain AO channel darkens glass beside piers and under slabs: the street is lit from every side (hemisphere, ambient and IBL), so evenly lit stone reads flat. The shared light set-up is Systems'; this touches only the city's own materials.
- **Aerial perspective** fades towers past 90 m toward the cleaned panorama's horizon colour (`CITY_SKY.haze`), up to 42% at 560 m: never toward grey.
- **Sky panoramas cleaned below a sky line** (numpy/PIL, noted in ASSETS.csv): the photographed street, trees and a lamp post no longer show through gaps between towers.
- **Proof vantages** stand on the carriageway's centre line (`street:<id>:<t>:<deg>`, dev-only, `venue/stands.ts`) and are tested two metres clear of furniture; the HUD clock now shows the held hour.

## 2026-12-15: The visual-reboot libraries, checked against three 0.187 (Systems)

Each library is pinned exactly in `apps/client/package.json` and was checked in `/render.html` on three 0.187 before it went in.

- **@takram/three-atmosphere 0.19.1 (MIT): added.** It gives a physical sky and aerial perspective by hour, and its peer range is three >= 0.170.
  - Used through its plain classes (`AerialPerspectiveEffect`, `PrecomputedTexturesGenerator`) as one effect at the head of `PostStack` (`usePhysicalSky`).
  - The game's own sun drives it, from the game clock. The world sits at a neutral mid latitude, with no place named.
  - The scattering tables are built on the GPU in idle moments, so nothing is downloaded. The library's prebuilt tables would be about 4 MB.
  - Mid and high tiers only. The low tier keeps the HDRI backdrop.
- **@takram/three-geospatial 0.9.1 (MIT): added.** It is the atmosphere's own dependency, and we import its globe frame (`Ellipsoid`, `Geodetic`) directly, so it is pinned as a direct dependency.
- **@takram/three-clouds 0.7.6 (MIT): added, desktop and tablet only.** It is the high tier and never a phone (`onPhone()`).
  - Its textures are the library's procedural ones, and its jitter noise is made in code. It never fetches the library's default textures from GitHub, and it never uses the STBN file, whose licence we have not cleared.
- **three-custom-shader-material 6.4.0 (MIT): added.** It patches a standard material in place, so PBR maps and `wearPbr` still apply.
  - Its first use is wet ground (`wetSurface.ts`): darker, glossier, with world-space puddles that reflect the PMREM sky.
  - The indoor camera's wall fade does not use it. That fade chains onto the `onBeforeCompile` patch the cutaway already puts on wall materials, so the two patches never fight over the same hook.
- **realism-effects 1.1.2: rejected.** It imports `WebGLMultipleRenderTargets`, which three removed in r172, so it does not load on 0.187. It has had no release since May 2023.
  - SSR on wet roads, floors and glass is replaced by the wet-surface material reflecting the PMREM HDRI. That is the cubemap path the visual reboot already gave phones, and now every device uses it.
  - A planar reflector (drei `MeshReflectorMaterial`, already a dependency) remains an option for one hero floor on desktop, if a scene asks for it.
- **@react-three/postprocessing: not added.** It is an optional peer of the takram packages, and we use their plain classes.

## 15 December 2026, 03:30 UTC: MALL's choices while filling the mall (MALL)

- **The mall's own tenants live outside the brand bible.** Toys, phones, jewellery, sports, sweets and phone cases are `MALL_TENANTS` in `packages/content/src/mall/tenants.ts`, read through `mallTenantById`. Adding them to `BRANDS` would break the bible's two-per-category rule for categories only the mall uses.
- **`CrowdPerson.floorY` (optional).** The shared crowd renderer draws a person on their own floor, so one crowd covers all four mall levels and the escalators. Places that leave it out are unchanged.
- **Real models are drawn instanced from the gallery.** `MallDressing.tsx` lifts a named part out of an approved file and draws one instanced mesh per material, so ninety-six chairs cost two draw calls. Shop fits stand models through `Fitter.model`, so a fit and its furniture stay in one place.
- **Mall surfaces are streamed on entry.** The terrazzo (ambientCG Terrazzo013, approved) and the street's plaster set replace the drawn textures once they arrive, so the first load is untouched.

### 15 December 2026, MALL second pass

- **Towers are curtain walls and stone-and-glass, never punched-window boxes** (`TowerFacadeDef.skin`). Curtain skins paint mullions, a spandrel band per floor and per-panel tilt in the normal map so the mirrored sky breaks into panels; stone-and-glass stands real stone piers and floor ledges out of the wall as geometry, because a normal map cannot cast a shadow or catch the sun on an edge. The street wall above the shops takes the same skins. Reason: the founder's "that stupid skyscraper is looking bad very bad" and refs 01, 05, 08, 12.
- **Silhouettes:** chamfered plans (45% of towers), setbacks, a diagrid hero (the district's tallest; braces are geometry), and seven crowns (spire, lantern, art-deco steps, lit band, fins, plant room, mast) with lit tops. Near towers get a double-height lit lobby; podium and street-wall roofs get gardens.
- **Glass mirrors the city, not only the sky:** one cube camera at the district's middle photographs the city once per sky change (`city/cityReflection.ts`), PMREM-blurred, as the towers' env map. Six renders once, never per frame.
- **Stone takes 40% of the sky fill glass gets** (`CITY_SKY.stoneFill`), and the curtain AO channel darkens glass beside piers and under slabs: the street is lit from every side (hemisphere, ambient and IBL), so evenly lit stone reads flat. The shared light set-up is Systems'; this touches only the city's own materials.
- **Aerial perspective** fades towers past 90 m toward the cleaned panorama's horizon colour (`CITY_SKY.haze`), up to 42% at 560 m: never toward grey.
- **Sky panoramas cleaned below a sky line** (numpy/PIL, noted in ASSETS.csv): the photographed street, trees and a lamp post no longer show through gaps between towers.
- **Proof vantages** stand on the carriageway's centre line (`street:<id>:<t>:<deg>`, dev-only, `venue/stands.ts`) and are tested two metres clear of furniture; the HUD clock now shows the held hour.

## 2026-12-15: Day-in-the-flat clips for seven of the cast, on a re-rig from the shipped model (Systems)

- **What:** look-around, phone, dance, wave, carry, push and jump (`LIFE_ACTIONS` in `tools/meshy/plan.ts`), added to the ten clips of the Boss, the Bill-Payer, the Freeloader, the Landlord, the Crypto Degen, the Night Owl and the Gym Bro (`pnpm meshy:life`). 26 credits each, 182 in all, inside the 200 the coordinator set; every spend logged in `runs.json` before its POST.
- **How:** Meshy had already deleted both the rigs and the meshes those raccoons were made from, so each one is rigged again from its own shipped GLB. The skin comes off, the mesh is kept in its bind pose (the approved T-pose, 1.6 m), it goes as a data URI with the first rig's settings (biped, mixamo, 1.6 m), and the new clips are copied onto the shipped file joint by joint. The mesh, the texture and the ten clips are untouched. On the Boss the re-rig's joints sit within 2 cm and 5 degrees of the original's, and the clips play on the shipped mesh without tearing.
- **Why only seven:** the other thirteen raccoons would cost 338 more credits. The model contract test now holds these seven to seventeen clips and the rest to ten. Nothing in the game asks for the new clips yet: binding them to the phone, greetings, the dance floor, carrying and the trolley is the next step, and it must allow for a model without them. Doing the other thirteen is a budget call for the coordinator.
- **No sweep:** the library has no sweep, mop or wipe. `scrub` stands in for cleaning, as it has since 6 December.
- **The mall is on Systems' render foundation.** `MallLook.tsx` mounts `RenderFoundation` (no sun: it is indoors) and the shared `PostStack`, so the mall gets the interior HDRI, haze, the graded LUT and N8AO on the high tier like every other district. The `mall` look's `environmentScale` was raised from 1.4 to 2.4 in `packages/content/src/render/look.ts`: at 1.4 the food hall read dim and grey under the urban-courtyard HDRI, because indoors nothing but the environment and the light lines lights the stone. The old RoomEnvironment stays only as a stand-in until the HDRI has loaded.
- **The mall's night lean is its own, on top of the shared grade.** `content/mall/look.ts` warms the shared grade and darkens it slightly between 18:00 and 20:00 and keeps it until 05:30, then eases it out by 07:00. The mall's lit shopfronts and pendants carry its evenings, so a warm lean reads as "evening indoors" where the street's cool night grade would read as a power cut.
- **Contact shades are drawn, not cast.** One soft radial disc per gallery model, instanced, under every table, chair, planter and sofa (`MALL_CONTACT_SHADE`). Shadow maps over ninety chairs would cost far more on a phone than one extra instanced call, and the disc works on every tier, where N8AO runs only on high.
- **Retail fixtures from Meshy, not CC0.** The coordinator asked for a CC0 shortlist of gondolas, wall bays and counters. Poly Haven has wall shelves, crates and baskets but no gondola, checkout, counter or jewellery case; Kenney's furniture kit is CC0 but flat-colour low-poly, which fails VISUAL-REBOOT check 2. Under the coordinator's 150-credit allowance, eight fixtures were made with `tools/meshy/make-furniture.ts --set mall` (120 credits, each logged before its request): a stocked gondola, a stocked wall bay, a checkout, a marble boutique counter, a jewellery case, a clothing rail, a produce stand and an open chiller, all with unbranded goods. They are `discovered` in the gallery until the coordinator rules.
- **The food hall's seating moved 0.3 m off the east wall** (`MALL_FOOD_COURT.hall.x1` 39.2 to 38.9, pitch 2.1 to 2.0, still four columns) so a food counter fits under every menu box with a walk in front of it.

## 15 December 2026, HOMES: the way up, gable roofs and the leaf specks

- **Every multi-floor home has a stair in its data, and blocks over three storeys have a lift.** `StairDef.through` lets one stair rise from the street door through a stack of volumes, as `LiftBankDef.through` already did. `packages/content/src/homes/wayUp.test.ts` fails the build otherwise. Why: the founder asked for a way up in every home, and the audit found none in any house.
- **The Boss's duplex is the only house with a lift.** The design calls for it (a four-storey tower). Every other house gets a stair only.
- **The kit gains gable roofs** (`RoofType 'gable'`, with pitch, ridge direction and cover) and accent door leaves (`BayDef.finish` on a door). Why: the leafy suburb reference needs pitched cousins and accent doors for variety along a row.
- **Plants no longer use alpha-to-coverage** (`windMaterial.ts`). Under the post stack's non-multisampled target it left lone leaf texels as white specks over every crown, which was visible on the mid and high tiers wherever trees stand. SMAA in the stack softens the edges instead.
- **Tree crowns may cast shadows** through an opt-in `castShadow` on `Planting`, which uses an alpha-tested depth material. Leafy lanes use it for dappled shade. It is off by default, so every existing scene costs the same.

## 15 December 2026, HOMES: avenue trees, and the residential day sky

- **A `canopy` plant form** (`avenue-lime`, `avenue-oak`) for mature street trees: a flared trunk forking into heavy limbs, each with its own clump of leaf cards over a darker core, lit from above. Why: the leafy suburb reference's broad crowns. The thin `broadleaf` read as cartoon. Existing species are unchanged.
- **The residential look's day HDRI is `wide-street`, not `suburban-garden`.** The garden sky's green bounce turned the cream cladding mint. This is a one-line change in SYSTEMS' `look.ts`.
- **The shared hedge module is leafier**: more and larger cards, shaded from top to root, and the core set deeper inside.

## CITY (Agent 4), 15 December 2026: physical sky, long shadows, real stone

- **The street takes the foundation's physical sky and `FarGround`** where the post stack runs (`city/CityPost.tsx`). The panorama stays the backdrop until the sky's tables are built (`PhysicalSky.ready`; `usePhysicalSky` now hands the sky over only then, so no scene shows a black sky in the meantime). It is always the reflection bake's backdrop, because glass that mirrors a black sky reads as a hole.
- **The downtown look moves, and only the downtown entry** (`packages/content/src/render/look.ts`, for Systems): fogScale 1 to 0.6, lean temperature -0.08 to -0.16, contrast 0.03 to 0.05. The coordinator read golden hour as sepia and hazy; ref 12 is warm sun on cool shade. The city's own haze is down to 20–26%, from 160 m out to 760 m.
- **Long tower shadows are a painted sheet, not a second cascade** (`city/TowerShadows.tsx`, `towerShadows` in `@roomate/world`). Each box's shadow is the convex hull of its base and top projected along the sun, up to 420 m. All of them are filled in one path, so overlaps are no darker, then drawn as one soft dark sheet just over the kerb. It fades out within 20–36 m of the player, where the sun's shadow map draws the real thing. It costs one draw call and a repaint every five game minutes. A second cascade would re-render every tower into a depth map each frame.
- **Real stone on the towers:** the proud piers and ledges wear baked Travertine009 (`travertine`), box-projected in world metres (`city/worldTiled.ts`), with the family's wall colour riding on it. Gardens are split out into their own batch so lawns do not take the stone.
- **PavingStones150 (`paving-slabs`) on the Row's pavements** (`city/RowPaving.tsx`). The streamer skips a material marked `userData.roomatePbr` (`surfaceMaps.ts`).

- **Downtown's golden-hour sky light is the blue day HDRI (`wide-street`), and only the downtown entry moves.** The burning sky stays as the backdrop. Shade is lit blue and the warmth comes from the sun, as in ref 12. Not yet shot: check it first tomorrow.
- **Varied massing:** an offset upper shaft on two-stage towers, so each face has a different ledge, and a tapered shape (a podium, then four shafts each 5–8% narrower). Not yet shot.

## 15 December 2026: the airport alive (AIRPORT, branch `airport`)

- **Aircraft are code-built.** They are parametric airframes (hopper, jet, long jet, freighter) with three LODs and our own livery atlas.
  - No realistic CC0 airliner exists in the approved sources.
  - Meshy cannot carry our liveries and risks stray lettering.
  - Meshy credits spent: 0.
- **The airfield runs on the sim clock as a pure function** (`packages/sim/src/flight/airfield.ts`):
  - Timetabled departures push back at their departure minute.
  - Timetabled arrivals touch down at their arrival minute.
  - Other traffic fills 48-second runway slots.
  - Cargo and maintenance stands keep an aircraft all day.
- **Gates go to the one free longest.** Before this, every flight took gate 1.
- **Lane 1's toy apron props leave the terminal plan.** The apron is drawn by the airfield. Crew in hi-vis stand in the plan.
- **The airport draws its own grounds.** `INTERIOR_SETTINGS['riverside-intl'].ownGrounds` means no borrowed street is built round it.
- **The airport lends the scene the Poly Haven sky (`SkyLight`)** until the shared HDRI, LUT and texture foundation from Systems lands. The hall shell reflects that sky, not a studio room.
- **Ground surfaces:** four CC0 sets fetched by `tools/airport/fetch-surfaces.ts`. They are logged in ASSETS.csv.

## 15 December 2026, 05:40 — light-only skies load a 512 HDRI; first load back under budget

- **The breach:** CI's performance budget failed at 8.75 MB first load (budget 8 MB, CLAUDE.md §9). Two causes landed today: the flat's interior sky light (`urban_courtyard_02_1k.hdr`, 1.39 MB as served) and Systems' life clips, which grew each raccoon model by about 200 KB (three load on the title).
- **The fix:** every served HDRI now also has a 512 version, made by `tools/render/downsize-hdri.py` (2x2 linear mean, RLE RGBE; mean light within 0.3% of the 1k). `HdriEnvironment` loads the 512 file when the sky only lights the scene (PMREM blurs it to 256 px cube faces anyway) and keeps the 1k file when the sky is the visible backdrop. `hdriUrl(id, size)` in `packages/content/src/render/look.ts`.
- **Measured locally after the fix:** 7.73 MB as served (8.04 MB uncompressed), PASS. **The margin is only 0.27 MB.** Any new first-load asset (more life clips, title-scene models) must be paid for first: candidates are meshopt/KTX2 compression on the raccoon GLBs and deferring the title cast's clips.

## 15 December 2026 — the world goes realistic; only the raccoons stay stylised

**The founder's chat, 15 December:** "all your in platform screenshots are
cartoons we need real looks towers skyscrapers etc real life looks like time
square quality … change the entire looks in the game from cartoon to
something real only the characters that would still be … also the buttons
icons etc not looking sims vibes cartoon stuffs".

**Decision.** The art direction changes. Every environment (city, homes,
districts, interiors, mall, airport, vehicles, crowds) and the whole interface
are rebuilt towards the realistic references. The approved raccoon characters
are kept as they are. `docs/GRAPHICS.md` §0 and `CLAUDE.md` §6 are corrected
the same day.

**Why the game still looked cartoon (the honest causes).**

1. Our own rule, `GRAPHICS.md` §0, told every lane to preserve the existing
   environment style. The lanes obeyed it.
2. Most buildings and props are made in code from simple shapes, and many
   models were generated stylised. Real places need real modelled or scanned
   assets.
3. Too few real surface textures. Most surfaces were flat colours; only ten
   real material sets landed this week.
4. Light was simple: no baked bounce light, no reflections on glass and
   wet ground, which is most of what makes a render look real.
5. `CLAUDE.md` §6 asked for "chunky rounded type … cartoon panels" in the
   interface.

**What it costs.** Realistic assets are heavier. The 8 MB first load stays,
so the city streams in after the first screen.

## 15 December 2026, 12:00 — art direction locked: polished stylised realism at the founder's life-sim benchmark

The founder, relayed by the user: he named the best-known life-sim series as
ROOMATE's quality benchmark. That covers character quality, animation,
facial expressions, environments and interactions, within our smaller
shared-apartment scope. His biggest concern is consistency. His words are in
`docs/refs/chat-prompts/2026-12-15-founder-benchmark-confirmed.md`.

**Decision.** `docs/ART-DIRECTION.md` is the one locked direction. It
supersedes the morning's photoreal ruling (`docs/REAL-CITY.md`, whose asset
rules stay) and every cartoon rule.

**Why.** He disliked how cheap and blocky our world looked, not the life-sim
genre. A browser game can reach and hold polished stylised realism on a
phone; photoreal would always look slightly off there.

**The gap found today.** The raccoons have 17 animation clips but **no
facial expressions** (no morph targets) and no argue, sleep or react clips.
A character lane is added for this. The team stays at three agents:

- WORLD: the street frame;
- LOOK: the Flat 3B frame;
- CHARACTERS: expressions, new clips and interactions.

The interface waits for the frames to be approved.

## 15 December 2026, about 13:20: interactions and humour first; a small Meshy allowance; BlenderKit coming

**The user's chat:** "first important level richness is the character
interactions funny humours … I would get blender kit now … use Meshy briefly
don't waste".

**Decision.**

- Every lane ranks the character interactions and the comedy first; the
  environments serve them.
- Meshy is allowed briefly, from the remaining balance (98 credits):
  - CHARACTERS up to 60 and LOOK up to 40;
  - only for what no free source gives;
  - each call logged in `tools/meshy/runs.json` before it is made.
- BlenderKit is to be subscribed by the user, for apartment furniture and
  décor. Its key goes through the secure credential form, never chat.
  Blender may be installed in the container to convert `.blend` files (a
  tool, not a dependency of the game).

## 15 December 2026, CHARACTERS (Lane C): the face, clip and duet API (published early for Lanes A and B)

**Call these by name.** Everything is data in `@roomate/content`; the rig reads it per frame from the `Motion` ref it already takes (`apps/client/src/scene/CharacterRig.tsx`).

- **`motion.current.expression`**: one of `EXPRESSIONS` (`packages/content/src/face/expressions.ts`): `neutral`, `happy`, `angry`, `embarrassed`, `hungry`, `frustrated`, `surprised`, `sleepy`, `sad`, `guilty`, `smug`, `asleep`. The face eases to it (about 0.35 s), keeps blinking, glancing and breathing underneath. `surprised` arrives as a take (it pops past the pose and settles); any other change of face blinks as it lands. `motion.current.sauce` (0 to 1) smears the muzzle for the kitchen thief. Null or unset is the raccoon's own neutral face, which is his approved design.
- **`motion.current.clip`**: one of `AUTHORED_CLIPS` (`packages/content/src/clips/authored.ts`), played while he stands still, in place of the idle and of `action`; moving always wins. Every raccoon has every authored clip (they are keyframed in code on the shared rig and cost no download):
  - rest: `sleep-bed`, `sleep-sofa`;
  - rows: `argue`, `argue-point`, `hands-hips`;
  - reactions: `react-jump`, `cheer`, `facepalm`, `laugh`, `shrug`;
  - conversation: `talk`, `listen`;
  - together: `hug`, `high-five`, `hand-over`, `receive`;
  - comedy library: `sneak`, `slip-fall`, `hide-behind-back`, `fake-call`, `caught-freeze`, `double-take`, `eye-roll`, `shiver`.
    Loops: the sleeps, rows, talk, listen, cheer, laugh, sneak, hide-behind-back, fake-call, shiver. The rest play once and hold their last frame until the clip is cleared. `sneak` also plays while he moves, paced by his speed (tiptoe across the kitchen by moving him with `clip: 'sneak'`). With no `expression` set, each clip wears its own faces beat by beat (`CLIP_FACES`): the slip goes surprised, frustrated, embarrassed, then smug as he pretends it was on purpose. For a sofa sleep set `action: 'sit'` and `clip: 'sleep-sofa'`; for a bed, the bed staging plus `clip: 'sleep-bed'`.
    `LIFE_CLIPS` (`look-around`, `phone`, `dance`, `wave`, `carry`, `push`, `jump`) are accepted too; a model without one plays its idle.
- **Duets** (two raccoons together): `DUET_KINDS` in `packages/content/src/social/duets.ts`: `chat`, `argue`, `high-five`, `hug`, `hand-over`, `caught` (the 3am thief, lead, and the flatmate who walks in, other: double take, freeze, hide it, fake phone call, shrug, facepalm). Each is a spacing and a timeline of beats, each beat a clip and an expression for both sides. Pure rules in `packages/sim/src/social/duet.ts`: `planDuet(kind, lead, other)` (marks and facings), `duetAt(kind, seconds)` (the live beat), `chooseDuet(rng, approach, tone)` (which duet a pair interaction becomes, from `DUET_FOR_TONE`). In the client: `useDuet(leadMotion, otherMotion, kind | null, onDone)` (`apps/client/src/scene/duet/useDuet.ts`), or `new DuetStage()` with `start`, `update(delta, lead, other)` and `stop` outside React. It walks both onto their marks, turns them face to face and hands out clips and faces; it writes the motions, so call it after anything else that does.
- **Sim hook**: `expressionFromState(needs, mood)` in `packages/sim` gives the face a mood when nobody has asked for one (hungry when hunger is low, sleepy when energy is low, and so on).

These names are fixed from now on; anything added later is added, not renamed.

**Why the face is drawn in the fur's own shader.** The 19 raccoon models carry painted faces and no blend shapes, and the first-load budget has about a quarter of a megabyte to spare. Morph targets would need authored targets per model and grow every download; a bone face would need every model re-rigged and still could not move painted features; face texture swaps cost a texture per character and cannot blend. So the features are drawn procedurally inside each raccoon's own material (`apps/client/src/scene/face/`): signed-distance eyes, lids, brows and mouth placed in the model's bind space on a per-vertex head mask, the painted features covered with colours sampled from his own fur, lit, shadowed and faded with the fur. No extra mesh, texture or draw call; LOD and crowd models simply have no face. Each raccoon's layout and his own neutral face are `FACE_RIGS` (`packages/content/src/face/rigs.ts`); eyes behind dark lenses show through as a tint, and mirrored shades hide them (brows and mouth carry those faces). Research behind the rules: `docs/research/2026-12-15-character-quality.md`.

**Why the clips are keyframed in code.** Meshy was off and no CC0 library had the comedy beats. Each clip is key poses in `packages/content/src/clips/keys.ts`, turns per body part in the raccoon's own T-pose frame, built at load onto each model's skeleton (`apps/client/src/scene/clips/authorClips.ts`) using its inverse bind matrices, so one set of numbers bends all 19 rigs alike. Keys are joined by a Catmull-Rom curve sampled at 30 fps, each part trails the hips a little (overlap), and every clip but the jumps, the fall and the sleeps is grounded as it is built so the lowest foot stays on the floor. Built once per model file, shared by every raccoon wearing it; zero download. The build runs on the main thread the first time a model mounts (posing the rig frame by frame to ground the feet), a one-off cost per model on load; if it shows on a phone it moves to an idle callback. Dev pages: `?faces=<id>` and `?clips=<id>&step` (frame-exact stills via `tools/faces/steps.ts`).
**Why the clips are keyframed in code.** Meshy was off and no CC0 library had the comedy beats. Each clip is key poses in `packages/content/src/clips/keys.ts`, turns per body part in the raccoon's own T-pose frame, built at load onto each model's skeleton (`apps/client/src/scene/clips/authorClips.ts`) using its inverse bind matrices, so one set of numbers bends all 19 rigs alike. Keys are joined by a Catmull-Rom curve sampled at 30 fps, each part trails the hips a little (overlap), and every clip but the jumps, the fall and the sleeps is grounded as it is built so the lowest foot stays on the floor. Built once per model file, shared by every raccoon wearing it; zero download. Dev pages: `?faces=<id>` and `?clips=<id>&step` (frame-exact stills via `tools/faces/steps.ts`).

## 15 December 2026, LOOK (Lane B): the gate scene is directed by hand, lit by real lights

- **A directed scene, beside the engine's bits.** The pitch video is
  `KITCHEN_3AM` (`packages/content/src/comedy/kitchen3am.ts`), a
  `DirectedScene`: who stands where, when, and every line's timing, written
  by hand. It is staged by `apps/client/src/comedy/directed/` as a pure
  function of the scene clock, so the capture is frame-exact. The engine's
  bits (`wave1.ts`, and Lane A's `GATE_SCENE` through `comedy/gate/`) stay
  the in-game path. Why: comic timing (a held beat before the punchline, a
  slow walk against a fast grab) is the headline of the video, and a
  director's hand times it better than a cast-at-run-time bit. The lines
  are the bits' own, plus the founder's excuse word for word.
- **Staged scenes light themselves with real lights** (`HomeLightLook`,
  `packages/content/src/render/homeLight.ts`; `HomeLights.tsx`): a moon key
  through the windows, real lamp point lights, and the fridge's spot cone
  on `doorOpen`. The painted floor pools are switched off while they are up
  (`setPoolsPainted`), because seen for a minute from above they read as pale
  discs. The play camera keeps the painted pools: they cost nothing on a
  phone.
- **The kit's window glass is lit glass**, not an unlit painted veil
  (`props/kinds/kit.ts`): the veil stayed pale at 3am whatever was outside.
  This changes every interior built with the kit, for the better at night.
- **The faces and sauce are Lane C's.** My own face hook (`setFaceDriver`)
  and `MOVING_CLIPS` were removed when `characters` merged; the rig's
  `FaceDriver`, `motion.sauce` and the authored clips took their place.
  `Motion.clipFallback` stays: a blocking can name a clip and a stand-in.
- **A fridge is stocked from the front** (`packages/sim/src/containers/shelf.ts`).
  Rows used to stand at the back of each shelf, where the board above hides
  them from any camera looking down into the bay: the open fridge read as
  empty. A real fridge is filled from the front, so the row now stands there.
  This changes the in-game fridge too, for the better.
- **A directed scene can strike flat objects from its set** (`struck` on
  `DirectedScene`). The flat's bin bag stood on the fridge mark at 8.45, 2.3,
  so every shot of the thief had a black sack at his feet; the 3am scene
  strikes it and puts it down beside the pedal bin instead. The flat itself
  is unchanged.

## 15 December 2026: the pitch city's winter and its street gag (Lane A)

- **Winter is a look laid over the city, not a second city.** `&season=winter` turns on the falling snow, the lying-snow cover, road slush and the cold grade and fog. The sunny day is untouched. Why: the founder asked for snow and also for the clean sunny day, and one city with two looks keeps both consistent.
- **The street's comedy plays on the flat's stage player.** The street's comedy is `STREET_SCENE`, played by the same `layBeats` and `blockScene` as the gate scene, with slides and tips added for the slip. Why: one comedy runtime for every place, so a beat written once plays anywhere.
- **Windows have frames on the street face only.** Jambs, head and sill go on the street face and not on the flanks. Why: frames on every face broke the district's near-cell instance budget (2000). The street face is the one a player looks at.

## 15 December 2026: faces that read on a phone, and pair contact (Lane C, round 2)

- **Brows follow the frame, not the eye, on the 13 in dark glasses.** A brow behind a lens is invisible, so the brow is drawn above the frame's top edge (`FACE_DRAW.browAboveFrame`) and spans the lens. Why: at phone size and at the film camera the brow is most of what a hidden-eye face has to act with.
- **Brows choose their own tone against the fur.** When a brow's colour is too close to the fur under it, it is drawn in `browDark` on light fur or `browLight` on dark fur, with a soft edge in the other tone. Why: the dark-mask raccoons lost their brows into the mask.
- **Bolder mouths, wider behind glasses.** Line weight 0.2 and bend 0.66; a hidden-eye raccoon's mouth is 18 percent wider. Why: the mouth carries the expression when the eyes cannot.
- **A high five is answered with the other paw.** The partner plays `high-five-left`, the mirrored clip, so the two paws meet straight ahead on the same side. Why: raccoon arms are short and heads big; right to right put each arm across a face and the paws never met.
- **The hug opens wide before it wraps, at 0.58 m.** Forearms swing round the partner's back instead of pushing through him, and both lean their heads to the same side of themselves so the two heads pass. Why: at 0.52 m with forearms pointing ahead, the big builds went through each other.

## 15 December 2026, LOOK (Lane B): apartment polish round 2

- **The fridge light is a soft spill with no shadow of its own.** Its small
  shadow map threw jagged pale shapes across the floor. The cone is now fully
  feathered (`penumbra` in `HomeLightLook.fridge`), cooler and lower, and the
  moon still casts the room's shadows.
- **The Gym Bro's trainers carry no logo.** The curved stripe on each side
  read as a real sportswear mark (brand rule, CLAUDE.md §12). It is painted
  out of the model's texture and the roster portrait, leaving plain cream and
  green panels on a dark sole. His LODs were rebuilt from the model. The
  approved reference images in `docs/refs/` are untouched.
- **Speakers cheat out to the camera.** On his own line a standing raccoon
  turns 60 % of the way from his partner towards the camera
  (`cheatOut`, `speakingAt` in `comedy/directed/stager.ts`), as a stage actor
  does. A walking one keeps his heading.
- **The camera pushes in** on the founder's line, on the sauce (the thief
  turns it to us, deadpan) and on "Your screen is off."
- **The sauce is bolder**: a bigger, darker smear with a run down the chin.
- **The cutaway aims at head height**, not the floor: on a low push-in the
  floor point ran past the far wall, and the wall behind the actors was cut.
- **The fridge door has shelves**: three trays with bottles and cartons, in
  colours the flat already draws with, so they cost no new material.

## 15 December 2026: the hero corner is its own layer over the kit (Lane A, city polish round 2)

- **Real windows, shopfronts, cornices and Number 14's front door are drawn by `HeroCorner`.** It reads the kit's own parts, so every window sits where the kit's flat card was. It is limited to `HERO_CORNER.area`: Number 14, its neighbours on the south side of the Row, and the block behind them at the junction. Why: a real window needs a painted room behind the glass, a surround that stands out from the wall and its own snow, and the kit draws only coloured boxes. One instanced mesh per material keeps the whole corner to a few dozen draw calls.
- **The district kit's near-cell budget stays at 2000, and nothing is loosened.** The coordinator allowed a higher budget for frames on every face. It was not needed: the hero corner draws its windows in its own layer, outside the kit's cells. The kit's own frame on the street face stays for the buildings outside the hero corner.
- **Winter paints its own sky (`WinterSky`).** It is a gradient from the fog's colour at the horizon to a deep blue at the zenith, with a low warm glow at dusk. It replaces both the physical sky and the panorama while `&season=winter` is on. Why: both of those are summer skies, and at dusk they read bright blue against the cold grade. A street camera sees only the first few degrees of sky, so the blue arrives within ten degrees of the horizon.
- **The crowd is not drawn on the street story's stage (`STREET_SCENE.stage`) while the story plays.** The simulation is unchanged: the crowd still walks there, it is only not drawn.

## 15 December 2026: sound for the films and the game (Lane C, `sound`)

- **One cue table drives both the game and the pitch films** (`soundCues.ts`). Both read one scene timeline (`comedy/sound/timeline.ts`). The game plays it as the scene clock runs, and `tools/audio/film-sound.ts` mixes it offline at the frame-stepped capture's clock. Why: the films then sound exactly like the game, and are in sync to the frame.
- **The sounds come from the game's own library and from code. Nothing was downloaded.** The new cues (thud, clap, slap, whoosh, snow, tiptoe, munch, clink, cardboard, stings, hum), every raccoon voice and both music beds are synthesised, seeded, so they come out the same in the browser and in Node. Why: no Freesound key, and building them in code adds no licence and no download weight. Kenney and other CC0 packs were not needed, so `ASSETS.csv` has no new rows.
- **The voices are formant babble: a sawtooth through three moving vowel filters, with made-up syllable onsets.** They use no real words and no recorded voices. Each raccoon has his own pitch, range, pace, drawl and brightness in content. Why: the brief asked for gibberish that carries feeling, with no imitation of any game's voices.
- **No new dependency.** Mixing uses plain Float32Array DSP. Loudness (-16 LUFS, two-pass `loudnorm`) and the AAC mux use the ffmpeg already used by the capture tools. Video streams are copied, never re-encoded.
- **Library cues stream after first load.** They load through the engine's buffer bank the first time a scene warms them. Synth cues and voices are rendered in the client on demand, and voices at 24 kHz to halve the work on a phone. Why: the 8 MB first-load budget.
- **The comedy stings now come from the cue table** (`comedy/stings.ts`). Before, they borrowed interface sounds at odd rates. Controls still make no sound: only scenes, bubbles and duets call the player.

## 15 December 2026: real voice-over for the pitch films

The user proposed recording real voice-over for the pitch films. Decided yes. Spoken lines carry the comedy far better than babble in a pitch. The script, with timings and slots, is in `docs/pitch/VOICE-OVER-SCRIPT.md`. The recordings replace the synthesized babble in the films only. The game keeps the babble voices for now, because they cost no download and suit a global game. Whether real voices go into the game is a later decision. Recordings are used only with the speaker's consent for commercial use.

## 15 December 2026: the ElevenLabs voices are the raccoons' permanent voices

The user said the voice-over voices will be reused in story mode and future work. The five voices designed for the pitch (Freeloader, Gym Bro, Bill-Payer, Boss and Night Owl) are therefore the raccoons' permanent voices. Each voice's ID, model, settings and design description are stored in `packages/content` (`VOICEOVER_VOICES`). How to make new lines in the same voice is in `docs/pitch/VOICES.md`. The key lives only in the environment's network secrets, and the proxy adds it to each request. It is never in code. The account is on the Starter plan, which allows commercial use.

## 15 December 2026: two long pitch films, at least 2:20 each, no overlap

- **Film 1, "A Day in Flat 3B" (Lane B).** Gameplay on a phone held sideways, with the HUD, the touch controls and a visible thumb input. It covers waking up, texting friends on the phone, a kitchen gag, a bike ride, spending real coins at the shops or the mall, and evening at home.
- **Film 2, "Out in the World" (Lane A).** Cinematic with gameplay moments. It covers the city at dusk, a car or taxi ride, the airport (check-in, security, gate, boarding), a night out, and the return to Number 14.
- **Shared rules.** Both open and close on the founder's motto. Both use face close-ups, at least 20 voiced lines each with the ElevenLabs voices (Lane C), and 4 to 6 scenarios each from the comedy library.
- **Rendering.** Both films are rendered frame-stepped by frame range, so a render can be split across cloud sessions; there are only 4 CPUs here.
- **Spending.** Money is spent only through the sim's real economy.

## 15 December 2026, evening: nothing is cut; every area in the films is upgraded

This replaces the earlier "cut what is in the old look" rule for the films. The user's words: "don't remove … update it to the quality high gen". Every area the films need is upgraded in the game itself to ART-DIRECTION, with every source we have (Sketchfab CC0 and CC-BY, Poly Haven CC0, the Pixabay textures, procedural work, and Meshy only where the free sources fail, logged first).

- **The car.** A real interior: dash, wheel, seats, windows and mirrors. We see the raccoons get in, and shots from inside while driving show the driver's face and eyes.
- **The airport.** The kerb, check-in, security, the gate and the jet bridge, all furnished and populated.
- **The airplane.** A plane exterior at the stand and a furnished cabin (rows, overhead bins, windows, aisle), with boarding.
- **The rest.** The club interior and the mall are top notch.
- **Film length.** Each film is between 2:20 and 3:20.
- **Film 1's opening.** Film 1 opens longer, with a TV-style line-up that introduces the raccoons one by one, like players walking out before a football match.
- **Expressions and animation.** These get another pass.
- **The team.** A fourth lane (vehicles and aircraft) joins.

## 15 December 2026: three pitch films, five lanes

The user asked for three films. Plan: `docs/pitch/THREE-FILMS.md`.

- Film 1, "Meet the Roommates" (Lane B): the characters and home life.
- Film 2, "The City Never Sleeps" (Lane A): the city, the train and the night out.
- Film 3, "Take Off" (new Lane E): car, airport, airliner and the coast or lake resort.

The car, airport and plane leave film 2 for film 3. Lane A still upgrades the airport hall, and Lane D the vehicles, airliner, airfield and train. Each film runs 2:20 to 3:20, and no gag or area appears in two films.

## 15 December 2026: the raccoons' real voices and the films' voice-over (Lane C, `voiceover`)

- **Five permanent voices, made with ElevenLabs Voice Design (`eleven_ttv_v3`) and saved in the account as "ROOMATE <raccoon>".** `VOICEOVER_VOICES` in `packages/content` holds each voice ID, the design prompt, the preview text, the seed, the chosen preview with the reason, the model (`eleven_v3`) and the settings. `docs/pitch/VOICES.md` explains how to make new lines in the same voices. Why: the founder wants these voices reused in story mode and later work.
- **The voices were picked by measurement, not by ear.** No session can listen, so each preview was measured: pitch (YIN), pitch range, pace, brightness, noise between words, a spectrogram, and a transcript from speech to text. About 75 previews were generated in all.
  - Asking for "loud" or "energetic" made every Gym Bro and Boss design shout at 250-350 Hz. Their final designs ask for a "deep bass voice, low pitch" and leave the loudness to the line tags. Both now sit around 120-140 Hz.
- **Takes use Eleven v3 audio tags for delivery.** Stability steps 0.45, 0.40, 0.35 and style 0.3, 0.4, 0.5 across the three takes. Similarity is 0.75 and speaker boost is on. Speed is 0.9 for the Freeloader, 1.05 for the Gym Bro and 1.0 for the rest.
  - v3 does not get shorter at a higher speed setting, so tight slots were met with faster deliveries ("[fast]", "[quickly]") and extra takes.
- **The picture is never touched to fit a voice.** `pnpm audio:film <film> --voiceover` starts each line as its bubble appears. When the line before is still talking, the next one waits up to 0.4 s; beyond that, the earlier line starts up to 0.25 s before its own bubble. The video stream is copied unchanged, and its md5 is checked before and after.
  - Some lines still run past their bubble, by up to 1.4 s (A07). The bubble windows in the scene are shorter than the script's maximum lengths. Re-rendering with longer bubbles would fix it; the founder decides.
- **The takes live in `assets/library/voiceover/`, outside the game and the first load.** Each one has a row in `ASSETS.csv`: owned by ROOMATE, ElevenLabs output under the paid Starter plan. The game keeps its own babble.
- **Character use is logged against the account's own count** (`tools/voiceover/runs.json`). The account updates its count a little after each call, so the job total is the account's count now, less the count when the job began.

## 15 December 2026: the game first, then the films

The user's words: "The game itself first then when the part is up to date then the video take in part." Every lane upgrades its areas and systems in the game itself first. Comedy, staff, sound and voices must work in normal play, not only in a directed film. A film is shot from an area only after that area is up to date in the game and the coordinator has approved its stills. A film-only fake (a set dressed just for the camera) is not allowed.

## 15 December 2026: scope is the areas the three films need

The user narrowed the scope: "not the entire game just the parts and enriching of all the areas the videos would need for the new quality". Lanes upgrade, in the game itself, only the areas, characters and systems the three films show (see `docs/pitch/THREE-FILMS.md`). Everything else waits in `docs/RECOMMENDATIONS.md` for a later round, unless it is a bug that would show in a film (such as the capsule bug).

- **2026-12-15: The Deep End club is reachable from Fairlight Square.** The Deep End, the old baths with the drained pool as the dance floor, gets a door on a Fairlight Square building and becomes its own place in normal play. It has walkable decks and a solid pool edge, so the player dances on the deck or in the shallow end while the crowd fills the pool. Film 2's club street is that frontage, with the queue, the rope and the bouncer. The Long Night pub is not in any film, so it waits for a later round. Why: game first. The film's club has to be a place the player can actually walk into, and the Deep End is the strongest, most original club set we have.

- **2026-12-15: The coast is reachable by plane in the game.** Gull Point (world/coast) is upgraded in its district module first: the beach, the beach bar with staff, the lifeguard, tourists, swimmers and the tram with a driver. After that comes a minimal arrival: a flight to saltmere-coast lands and puts the player at the Gull Point tram stop, and the flight home returns the player to the snowy city. It is a destination hook in the existing flight state, not a new travel system, and the rail line to Saltmere stays "listed". Why: game first. Film 3 shows the trip to the coast, so the game must let a player make it.

- **2026-12-15: The detail pass, with one shared prop kit and window views that differ between flats.** The founder wants many more small things, all clean and modern, with a city glow, never blocky or cartoon, and a new modern furnishing of the flats, whose look and flow he still does not like. How we organise it:
  - **Lane G, the prop kit (new).** One shared library of modern props and furniture, sourced only from CC0 or CC-BY (Poly Haven first, then Sketchfab CC0 and CC-BY), then refined to the locked art direction: one material language, one scale, one finish. Each prop is compressed, has a near and a far level of detail, is logged in ASSETS.csv, CREDITS.md and the gallery register, and is lazy-loaded so the first load stays under 8 MB. Lanes A and B dress their sets from this kit, so a chair in the flat and a bench on the street look like they belong in the same world.
  - **Lane B refurnishes Flat 3B** with the modern kit. It also builds what is just outside the flat's door: the landing, the stairs and the lift lobby.
  - **Lane A densifies the street:** street furniture, glowing shop interiors, wet reflections and lit windows, all unbranded.
  - **Lane F writes the small-details list** for each film area: hundreds of items, each with a source and an owner.
  - **The view outside differs from flat to flat.** Each home gets one of three view styles, set in content data and shown through its windows and from its balcony. The three styles follow the founder's images 1, 2 and 3, which he has been asked to send again.
    Why: consistency is the first test. One kit refined one way is how hundreds of new things stay at the same finish.

## 15 December 2026: the acting API (Lane C, `acting`)

The films and the game share these. Lanes A, B, D and E write against them.

### New clips

Every raccoon has all of these as authored clips: `AUTHORED_CLIPS` and `ACTING_CLIPS` in `packages/content/src/clips/authored.ts`, with the keys in `clips/acting.ts`. A scene plays one by setting `Motion.clip`.

| Group      | Clips                                                                        | Notes                                                                                                                                                        |
| ---------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Travel     | `car-enter`, `drive`, `seated`, `aisle-walk`, `seat-slide`                   | `drive`, `seated`, the end of `car-enter` and the end of `seat-slide` sit a seat's height down, so put the seat under him. `aisle-walk` plays while walking. |
| TV line-up | `pose-arms-folded`, `pose-nod`, `pose-flex`, `pose-wink`                     | Each plays once and holds its last pose. `pose-wink` winks at 0.55 s.                                                                                        |
| Life       | `phone-type`, `trolley-push`, `dance-groove`, `dance-party`                  | `trolley-push` plays while walking. `dance-groove` is keyed to 120 beats a minute.                                                                           |
| Staff      | `desk-type` (check-in), `wand-scan` (security), `sweep`, `bar-serve`, `cook` | The clip poses the paws; the scene supplies the prop (phone, wand, broom, pan).                                                                              |

- A clip that plays while walking can set `paceShareOfWalk`, the walking speed its steps are keyed for, so the feet do not skate.

### Faces

- **Two new expressions:** `wink` (one eye shut) and `side-eye` (the eyes held hard over to one side).
- **Look at somebody:** set `Motion.lookAt = { x, y, z }`, a point in the world. Aim `y` at `LOOK_HEIGHT_M` to meet another raccoon's eyes. The eyes lead; then the neck and head take 30% and 50% of the turn and the eyes keep 20% (`LOOK_AT`). Set it to null to let him look round on his own.
- **Reaction burst on a punchline:** add 1 to `Motion.burst`. The eyes go wide, the brows shoot up and the jaw drops, then the face settles back over about 0.75 s (`FACE_FEEL.burst`). It is laid over the current expression, so a guilty face bursts guilty.
- **Nod:** add 1 to `Motion.nod` (`NOD`).
- **Eye darts:** small, quick flicks of the eyes. They happen on their own; nothing to set.

### Lip flap

- Set `Motion.talk` to the voice's loudness this frame, from 0 to 1.
- **In the game,** every babble line moves the speaker's mouth, with or without sound: `speak()` registers it in `scene/face/lipFlap.ts`. `CastActing` (`scene/acting/castActing.ts`) does the rest for a cast, every frame: each member's `talk`, and the listeners turning to the speaker in a ripple (the nearest first, 0.2 to 0.9 s, `RIPPLE`), bursting at a shout, and nodding as a line lands.
  - The flat's roommates and the player use it already. A comedy stage or a film adds `FLAT_CAST.act(id, motion, nowSeconds())`, or its own `new CastActing()`, to each actor's frame.
- **In a film,** `levelAt(envelope, secondsIntoLine)` returns the level from a voice take's envelope. The envelopes are in `/assets/voiceover/lips.json`, written by the voice-over tool.
- **In a frame-stepped film,** call `startTalking(actorId, envelope, startSeconds)` with the film's own clock, then pass the same clock to `act`.

### Not possible yet

The raccoon rig has 28 joints and no tail or ear bones, so tails and ears cannot sway until the rig gains them (CH-01, next in this lane).

- **2026-12-15: The apartment showcase comes first: one complete Flat 3B scene with three raccoons interacting.** ROOMATE's own review, which the founder forwarded, asks to see one complete apartment scene at the agreed quality with three raccoons interacting before the full development budget is committed. Its five tests are richer textures and detail, natural lighting and shadow, distinctive and expressive characters, convincing animation (walking, running, sitting, arguing, eating, interacting), and consistency. That review is the gate, so:
  - **The Flat 3B showcase is the top priority for Lanes B and C.** It is a playable scene that also films well: one morning in a complete, refurnished, finely lit Flat 3B. Three roommates move through it with real business together: an argument at the fridge, eating at the island, sitting on the sofa, the bathroom queue, a reaction ripple and a punchline. Film 1's morning act is this scene filmed.
  - **The city keeps moving in parallel** (Lanes A and D), because the founder also asked in the same message for the city's buildings and roads to be clean and modern. But no lane takes a CPU or a review slot from the showcase.
  - **The three window views follow his images 1 to 3** (`docs/refs/benchmark/2026-12-15-flat-views/`): the modern duplex lane, the golden-hour boulevard, and the dusk villas with lit soffits. Each home picks one in content data. Flat 3B gets one, and the other homes share the three out.
    Why: the review names the apartment as "where the main gameplay happens" and says memorable characters are what make ROOMATE special. Proving that first protects the budget decision.
- **2026-12-15: No vehicle ever passes through a character.** The founder's recording (`docs/refs/founder-bugs/2026-12-15/van-through-raccoon.mp4`) shows a van driving straight through a raccoon. Every vehicle, in traffic or driven, checks the corridor in front of it each frame. When a character is in it, the vehicle brakes smoothly to a stop and waits. After a short pause it sounds its horn and the driver gestures; that is the world's sound, not a control sound, and a comedy beat. Characters cannot walk through a vehicle either. A unit test on the yield rule and an e2e check of a stopped van guard it. Why: small physical wrongs break belief faster than any texture does.
- **2026-12-15: City buildings and roads get a full detail pass.** Image 4 shows the hero corner from above: flat boxes with painted window squares, bare skyscrapers and plain asphalt. The standard from now on is:
  - windows with real depth, frames, sills and lintels;
  - cornices and parapets, balconies, rooftop plant and water tanks;
  - brick, stone and render at the right scale, with normal maps;
  - skyscrapers with curtain-wall mullions, spandrel panels and sky reflections;
  - lit interiors seen through the glass;
  - roads with worn asphalt, crisp markings, kerbs with gutters, drains and manholes, and patched joints;
  - natural light, with soft shadows and contact shadows.
    It is clean and modern, never gritty.

- **2026-12-15: The motto lives in the frontend and in the flow.** Until now "Slow is smooth. Smooth is fast. But living with these raccoons is never smooth!" appeared only in the film-3 overlay. A new Lane H, frontend identity, carries it through the game. The plan:
  - It is the title screen's line.
  - It sets the easing language: one named calm curve, "smooth", used by every transition, and a sharp, bouncy "chaos" curve kept for comedy beats.
  - It frames loading as calm.
  - It is the sign-off on the end card and the share card.
  - A comedy beat that breaks the calm earns a small stamp in the brand's type: "Never smooth."
    Each line appears in one or two places on purpose, in the type scale and tokens, never as wallpaper. Why: the founder asked for it to be felt across the frontend, and the contrast between calm and chaos is the game's comic engine.
- **2026-12-15: The showcase's centrepiece is the 3am kitchen thief, with five outcomes.** The comedy library's own example (scenario A1 and §4) becomes the heart of the Flat 3B showcase:
  - **The scene:** a raccoon caught at the fridge at 3am, with the line "Food poisoning doesn't respect office hours."
  - **The player picks one of five responses:** apologise, invent an excuse, blame a roommate, run with the food, or offer to cook breakfast.
  - **The other two roommates react according to their personality** (§3): the Boss Lady calls an emergency meeting, the Freeloader denies it with his mouth full, the Gym Bro demands protein.
    The reactive tuning that already exists in `packages/content/src/comedy/tuning.ts` drives it, and the consequences go through the sim's real needs and relationships. The Boss Lady is a Flat 3B roommate and is female, so she gets her own ElevenLabs voice, separate from the male "Boss".

## 2026-12-15: No vehicle passes through anybody, and nobody walks through a vehicle (Lane D, founder bug)

The founder's clip of a white van driving through a raccoon on the hero corner. Causes: the traffic only ever knew where the local player stood (roommates, remote players, the crowd and staged actors were never in its list); a raccoon beside the nose (behind the nose line) was skipped; the look-ahead was a fixed 13 m; and the winter street scene cast three raccoons in the cross street's mouth.

- **One forward corridor for every vehicle, traffic or driven** (`packages/sim/src/transit/yield.ts`): the body's width plus 0.6 m a side, reaching the stopping distance at the current speed plus 1.8 s of reaction plus 5 m. Anyone inside the body's own footprint is gap 0. Someone beside the doors (not touching, not ahead) is not in the way, or a car would never leave a kerb with a pedestrian on it.
- **Braking on a curve that always stops short** (`speedForGap`), and never moving further than the gap allows. The driven car runs the same rule through `stopShort`: a driver leaning on the throttle still stops short.
- **The horn after 1.5 s, once a wait,** as a world sound at the vehicle, with the headlamps flashed as the driver's gesture (the fleet has no visible drivers). It creeps on only once the corridor is clear. Tuning in `TRAFFIC.yieldCorridor`.
- **Every character reports itself** to one client registry (`world/presence/characterSpots.ts`): the player (nowhere while riding), each remote player, the crowd, each staged cast. So the preview and recommendation scenes, which mount traffic with no walkers, are covered too.
- **Vehicles are solid to walk into** (`withVehicles`): the moving fleet, the kerb and the player's own parked cars report their footprints, and the player's mover steps against those within 3 m. A vehicle the walker is already inside is left out, so nobody is trapped. The crowd keeps its own paths: traffic stops for it, and it is not yet blocked by a stopped car's side (noted in TODO).
- **Staging:** the street scene's boss and freeloader now start on the far corner's pavement, and the Gym Bro's walk-off stops at the kerb, not in the cross street.
- **Proof:** unit tests for the corridor, the horn, the van at full speed, the driven car, walking into a van, and the overlap invariant on a busy grid (no moving vehicle ever closes on anyone; fails when the walkers are removed). The traffic harness reads out the closest any body has come to the raccoon, and an e2e asserts it never falls below 30 cm.

- **2026-12-15: The flats get bigger, fuller and lit like a finished home.** The founder sent seven interiors (`docs/refs/benchmark/2026-12-15-flat-interiors/`) and called them "how flats should be". They are another product's work, so we take the level and never the layouts or art. What we take:
  1. **Scale and flow.** Flat 3B grows to an open-plan living, kitchen and dining space of about 1.5 times today's floor area, plus new areas:
     - a dressing nook with a drawer island;
     - a study corner with a library wall;
     - a roof terrace or wide balcony with a pergola and rattan seating;
     - a proper entrance hall.
       The camera and the four playing sizes are re-checked, so a bigger room never means a smaller raccoon on a phone.
  2. **The lighting language:** dropped ceilings with warm cove light strips, recessed downlights, paired wall sconces, rattan pendant clusters and one statement light per home. That warm, even glow is what makes those rooms read as premium.
  3. **Materials:** large-format marble or terrazzo tiles in shared areas and oak in the bedrooms, fluted joinery, thin brass trim, and relief art panels in sets.
  4. **Fullness:** every surface has something on it, and every wall has art, shelving or a light. Flat 3B keeps a lived-in layer on top (mugs, laundry, the Gym Bro's weights), because the comedy needs mess to break the calm.
  5. **Tiers.** Flat 3B is the shared flat at this finish. Richer homes that players unlock later go further: a chandelier, a piano, a full library. This keeps the rent-survival story honest while every home looks premium.
     Lane G adds the lighting and luxury pieces to the prop kit, and Lane B rebuilds the flat around them for the showcase.
- **2026-12-15: A loading raccoon is a soft shadow, never a capsule; the curtain waits for the cast (FL-01).** The capsule was `CharacterRig`'s Suspense fallback, shown while a raccoon's GLB loaded. In the flat those GLBs queue behind about fifteen prop models and arrive 26 to 43 seconds in. The Boss Lady, with no model at all, would always have been one. Now:
  - the capsule is gone, and a raccoon still loading is only his contact shadow (`ArrivingShadow`);
  - a raccoon with no model wears `STAND_IN_MODEL`;
  - the flat's curtain holds until the player and every roommate are in, for at most 25 seconds;
  - the four extra KTX2 loaders are folded into the one shared loader.
    `tools/guards/noCapsule.test.ts` and `tests/e2e/no-capsule.spec.ts` guard it. Why: the capsule was the first raccoon an investor saw on a slow phone.
- **2026-12-15: Window views are content, in two layers; Flat 3B gets the duplex lane and an island.** `homes/windowViews.ts` holds the founder's three views:
  - `duplex-lane`, which Flat 3B and the third floor look out on;
  - `golden-boulevard`, which the ground floor looks out on;
  - `dusk-villas`, which the fifth floor looks out on.

  Each view is lit in four phases by the hour. The near layer is real geometry across the street:
  - two-storey houses with framed glass;
  - lawns, clipped hedges and beds;
  - street trees and lamps;
  - at night, the same windows, soffits and porches glow every time.

  The far layer is one painted horizon at eye height, in one draw call. No sign or brand is copied from the references. Flat 3B also gains a kitchen island with two stools, which the showcase needs for its "eating at the island" beat, plus the lived-in pieces the founder listed: a coat stand, books and a pouf. It also gets a warm, low morning sun and the light strip over the hob. The directed scenes' paths are re-routed round the island. Why: the review asked for one complete apartment at the agreed quality, and the founder's first image is the street outside it.

## 15 December 2026: the prop kit (Lane G, `prop-kit`)

- **One kit, one look.** Every flat, street and shop prop comes from `tools/props/`, which writes gallery candidates, and the list is in `packages/content/src/props/kit.ts` (`PROP_KIT`), which ids from docs/SMALL-DETAILS.md. The look is a warm palette atlas, Poly Haven CC0 surfaces (oak, walnut, linen, boucle, leather, velvet, knit, terry, concrete, marble, terrazzo) and a brushed metal we draw ourselves. Everything is in real metres, with the pivot at the floor centre.
- **Code for hard things, sources for soft things.** Code builds the cabinets, shelving, appliances, frames and packaged goods, always with bevelled edges and turned profiles. The plants, cushions, fruit, clothes, slippers and chairs come from Poly Haven (CC0) or Sketchfab (CC0 or CC BY 4.0 only, licence checked on each model's page by `tools/sketchfab/licence.ts`), recoloured into the palette.
- **Licence of what we make.** Recipes, and composites of several models, are registered as `ROOMATE-owned`. Each one's source page is its own `LICENCE.md`, which lists the recipe file and every third-party piece. A composite with any CC BY piece is registered as CC BY 4.0 and carries every credit line. `tools/assets/intake.ts` now maps `ROOMATE-owned` to the intake's licence of that name, which Lane 23's ledger already accepts.
- **Nothing reaches the game unapproved.** Every candidate is registered as Shortlisted. The main coordinator approves, and `pnpm assets:intake` makes the LODs, KTX2 and meshopt files, which are lazy-loaded. Nothing goes into first load.

## 15 December 2026, night: chores, bills and the Boss Lady in the house (main coordinator)

- **Chores pay the Jar a small allowance, with a weekly ceiling.** This is intended in `economy.ts`: it is a real sim event the server decides, not a faked money moment. The ceiling stays in content.
- **The power bill is charged.** `devices.ts` already computes it. It becomes a weekly bill transaction shown on the phone, so money goes out for a real reason.
- **The flat sleeps four.** When a player joins, an AI roommate makes way, chosen by the seeded RNG, so the Boss Lady is never always the one left out.
- **Late Corner and Block Gate stops move to the south kerb.** The player's cars keep their spots outside Number 14.
- **Spelling: ROOMATE is the name; roommates are people.** "ROOMATE" (one M) is the game's name only: the logo, the title and the share card. Every ordinary use in the interface is "roommate" or "roommates", for example "Meet the Roommates" and "Model roommate".
- **2026-12-15: The Boss Lady organises and tidies a little; four roommates in a flat that sleeps four.** Her schedule biases work and social with only a small tidy bias. She cares most that the flat is tidy (her weight) and does the least of it, which is the joke. While she tidied all day, the held flat stayed spotless and the mess bits never fired, so the schedule was tuned rather than weakening the flat-hold test. Flat 3B still sleeps four. When a player from outside moves in, one AI roommate makes way. Which one is drawn from the house seed (`flatCast` in `packages/sim`), so every machine agrees and no roommate is always the one left out. She has her own bed id, `bed-c`, for the fourth room in Lane B's bigger plan. Until it is built, roommates avoid each other's beds (`AI.othersBedMetres`), so she sleeps on the sofa rather than in the Bill-Payer's bed.

## 2026-12-15 — Kerbs that are not for parking (Lane D, MKT-050, MKT-051)

- **Bus stops and crossings are kept clear, and vans park only in a loading bay.** `DistrictDef.kerbZones` (`packages/world/src/district/types.ts`) lists the kerbs with a use. Market Row's list is built in content: one 12.2 m zone per Loop stop (the coach plus 2 m at each end) and one 7.5 m loading bay in front of the market hall. The generator parks no car in any zone, keeps cars off crossings as it already did, and stands one delivery van in each bay. Away from the bays, the parked mix no longer includes vans. The tests are in `kerbZones.test.ts` and `transit/parked.test.ts`.
- **Late Corner and Block Gate move to the south kerb of `street-e2` (z 33).** On the north kerb they sat over the player's own row outside Number 14. The coordinator ruled that the door matters more than where a stop sits. The player's vehicles keep their spots.
- **The district's 4 KB data guard measures the rules only.** The kerb zones are copied from the stop table rather than typed in as rules, so they have their own 1 KB limit.
- **2026-12-15: The Boss Lady comes home a little after the player (`LATE_HOME`).** Her model is asked for only once the player's raccoon has loaded, the page has had an idle moment and twelve seconds have passed; she then fades up on her soft shadow where her day has put her, never a capsule and never a lower-detail body. Why: her 609 KB file took the first load to 8.44 MB against the 8 MB budget; deferred, it measures 7.81 MB. The opening quest now asks for the live cast ("Say hello to all.": "everyone" ran past the pill's eighteen characters), not a fixed two.

### 15 December 2026, late night: clothes are sold only once they are drawn

- A wearable is on sale only when a raccoon visibly wears it. Tops and trousers (29 body, 7 legs) are not yet skinned, so they join `MISSING_WEARABLES` and leave the shops. Selling a garment nobody can see takes money for nothing.
- `wornModels.test.ts` is a ratchet: the list can only shrink. A new sold item without a drawn mesh fails, and so does a listed item that has since got one.
- Garments are skinned to the rig, never rigid shells. The wool jumper on the 28-joint rig is the template; the most-bought tops come back first (tee, hoodie, jacket, then jeans and shorts).
- The flat stages its dressing: shell, seats, beds, fridge and hob first; decor, the cat and the interior HDR arrive after the player's raccoon, an idle moment and 6 s (`LATE_DRESSING`). Films and stills draw everything at once. First load 7.15 MB.

## 15 December 2026, late: Flat 3B's bigger plan, window views and prop materials (Lane B)

- **Flat 3B grows to 18 by 9 metres and gains four rooms: a study, a terrace, Bedroom C and a dressing nook.** Bedroom C holds `bed-c`, the Boss Lady's bed. It is personal: a desk with a laptop, a wall planner, a neat shelf and one guilty laundry pile. The laundry moves east to make room for a bathroom door from the corridor. The corridor now has five doors. Every room centre stays clear of furniture by at least the raccoon's radius, so the reachability test holds without being loosened.
- **The mirror has its own standing point.** The derived point was on the balcony side of the wall, so the toothbrusher walked out on the balcony. That cost the Bill-Payer sleep in the agents test. The fix is a standing point in front of the basin. The test was left as it was.
- **Each home names its window view (`view` on the setting): town, boulevard, duplex-row or villas.** Flat 3B is `duplex-row`, the named exception, so its windows look onto the Larkhill lane. Views have lit windows at night, cars and walkers on the kerb, a sky for each time of day, and towers in haze plus roof clutter from high storeys. They are held to a 20,000-triangle phone budget, which a test checks. The tuning is in `VIEW_LIFE` in content.
- **Props use MeshStandardMaterial lit by a room environment map.** There are three surfaces (matte, gloss and glass) in `PROP_SURFACES`. The old Lambert-style look went flat under the cove-lit rebalance; the environment map gives brass, glass and lacquer their highlight. It costs one PMREM texture, built once.
- **Kit models load through the KTX2-wired loader (`useAssetGLTF`).** The FLAT-LUXE kit's GLBs carry KTX2 textures, and the plain loader threw on them.
- **2026-12-15: The flat's dressing arrives after the player (`LATE_DRESSING`, Lane B).** In the game, the home's shell and what you sit, sleep and cook on load first. The dressing comes in after the player's raccoon has loaded, the page has idled and six more seconds have passed, and each piece fades up over 0.8 s. The dressing is every kit piece that is not a seat or a bed, plus plants, lamps, the fan, pendants, downlights, shelving and sideboards. So does Tuesday, and so does the interior's sky light, which eases in from nothing. Films, stills and harnesses draw everything at once (`DressLate` is set only by the game). The plaster's colour and normal maps are baked at 512 rather than 1024: a fine tooth tiled every 2.2 m holds at that size, and the two maps drop from 336 KB to 45 KB. KTX2 was not tried, because no encoder is installed here. Why: the LUXE kit took the first load to 9.46 MB. Staged, it measures 7.15 MB (flat step 3.31 MB).
- **2026-12-16: KITCHEN_3AM plays in the real game as a seeded night showcase (Lane B).** Content: `FLAT_SHOWCASE`. Sim: `showcaseDue` and `startShowcase` in `packages/sim/src/comedy/showcase.ts`. The night bit fires once in a seeded minute around 3am, first on day 2 and then every three days, and only while the player is home. It loosens the desk's own facts so the founder's scene is not starved by them. A new player's first afternoon gets the strongest daytime bit (inspection, fake chore or invisible cleaner) 75 to 240 sim minutes after arriving at 14:00. The scene is cast by role: the player is the thief, the bit's owner is the owner, and the witness is the third raccoon. It freezes at 14.4 s on the desk's own five answers, and the chosen ending plays and lands through the same solo answerer the bubbles use, so grudges, bonds and the larder all move. The flat clock holds while it plays, and the player gets control back where the thief ends. The owner's accusation ends on the freeze rather than hanging under the answers sheet, and the freeze camera puts both raccoons in the left of the frame. `Answered` gained `landed`, so the scene knows whether an excuse or a blame flopped. Why: the founder's top priority; the bit existed only as a film.
- **2026-12-16: Kitchen fronts are shaker doors built in code, not the dark kit unit (Lane B).** Before, `counter` drew `rm-kitchen-unit-dark`, whose diamond pattern the room review sent back. Now each door is a charcoal panel inside four proud rails with a slim steel bar pull. Wall runs get a 0.55 m pale tile splashback. A counter marked `freestanding` (the island) gets doors on both sides and no splashback. The GLB is no longer fetched.
- **2026-12-16: Bedroom C's view of the toilet is fixed by moving the toilet, not the wall (Lane B).** It moves to x 10.6, away from the x 12 partition, which lets the bed and the toilet stop reading as one room through the cut-away. The basket and the plant move with it.
- **2026-12-16: Tuesday slimmed to 437 KB (Lane B).** `tools/meshy/slim-pet.ts` drops translation and scale tracks that hold the rest pose. It resamples rotations to under a degree and moves the texture to 512 px WebP. All 16 clips are kept. Why: late-loading files now have a 4 MB budget, and she was the largest of them.

## 2026-12-15: one brass, one steel, one oak (Lane G, material library)

- **Each finish is defined once, in `MATERIAL_LIBRARY` (`packages/content/src/materials/library.ts`).** Brass is `#c9a46a` (roughness 0.3, metal). Brushed steel is `#bcbebf` (0.35). Black steel is `#2c2d2e`. The world, the flat and the kit all read these values, which replace 17 separate hex values.
  - The before and after swatches are in `docs/screens/materials/brass-steel-before-after.png`.
  - The Overnight's "brass" is kept, because it is the hotel brand's palette colour (`overnight.test.ts`), not a metal finish.
- **The flat's oak floor is now the kit's oak.** `oak-boards` is a new `PBR_SETS` entry. It is baked by `pnpm textures:oak-boards` from the same Poly Haven `oak_veneer_01` (CC0) as the kit's furniture, laid as 20 cm by 1 m staggered boards. `FLOOR_SURFACES.oak` takes its colour and roughness from the library.
  - The old ambientCG `oak-light` set stays for anything else that names it.
  - The roughness is blurred and the WebP quality tuned, so the 1k set is 209 KB, 24 KB more than `oak-light`. First load stays under 8 MB.
  - Before and after: `docs/screens/materials/oak-floor-before-after.jpg`.
- **Kit furniture loads through `useAssetGLTF`.** `FurnitureModel` used plain `useGLTF`, so a kit model whose intake wrote KTX2 textures threw "setKTX2Loader must be called" and took the flat canvas down. It now uses the same KTX2-wired loader as the mall.
- **Nothing the flat loads on its first visit uses KTX2.** Once the loader was wired, the four KTX2 kit models in the flat pulled in the 262 KB Basis transcoder. These are coffee-mug-rings, dumbbell-stray, print-blocks and print-landscape. They are re-taken in with `--no-ktx2` (WebP), and each file is smaller. First load: 7.80 MB as served.
- **2026-12-15: The motto's two curves, and where it is said (Lane H).** Built on the plan above:
  - **Smooth** is `cubic-bezier(0.45, 0, 0.2, 1)` over 380 ms for arrivals: calm and long, never a snap. Screen changes, side sheets, modals, the screen sheet and end-of-day cards move on it. Exits stay shorter than entrances.
  - **Chaos** is a quick overshoot with a small bounce back, 420 ms, and only comedy (`comedy/`, `motto/`) may use it; the guard fails the build otherwise. A menu that bounces stops being calm, and the joke only works against calm.
  - **The full motto is fourteen words**, past the twelve a line may carry, so it is always set as its two halves on two lines.
  - **The stamp is rare:** the first comedy sting of a visit, then at most one in four minutes, three a visit. Silent; the sting that set it off is the scene's sound.
  - **Signed off once a night, not twice:** Lights Out carries the sign-off, the day recap and the week card before it do not. The shared clip carries it in its frame.
  - **Loading keeps the founder's own brand lines** (10 December) as the first seven calm lines; the boot card's old joke lines gave way to them, because loading is the calm half.

- 2026-12-15 — **Lane H, the night's decisions (motto branch).**
  - **Kept outfits start barefoot.** Keeping an outfit leaves the feet out, and slippers worn on the day never change which outfit reads as on. Why: barefoot is the default and no outfit puts footwear on by itself (10 December); shoes are the day's choice, not the look.
  - **A caught model failure is not an uncaught error.** React Three Fiber reports every error a boundary catches through `reportError`, which the browser shows as "Uncaught". `ModelBoundary` marks what it caught and stops only that report. Why: the room already did without the chair; the console must not cry wolf.
  - **Late models fade on cloned materials, not shared ones.** Materials are shared between copies of a model, so the 250 ms fade works on clones and restores the originals after. Room-sized boundaries (the flat, the jump scene) do not fade: fading every material at once costs more than the pop it hides.
  - **On a phone held sideways the top edge is three things:** clock and coins, the phone, pause. Hide-HUD and Ask Nosy live in the pause sheet. Why: wave 53 counted nine controls at 844 wide.
  - **The coin chip shows the coin and the figure, no "Yours".** This replaces the 14 December ruling that the bar says "yours" at every size. Why: wave 53, "Yours 320" read as a riddle; the screen reader still hears "Your coins".
  - **Greyed pair chips are left out on short screens.** This replaces "dimmed, never removed" there. Why: four rows beside the scene; only what can be done.
  - **The title's overhead wires are gone.** Why: they crossed the wordmark at every size and no camera move cleared all four; masts and arms still read as a tram line.
  - **Clips record MP4 (H.264) first and end on a 1.5 s motto card.** Why: MP4 plays in every chat app a clip gets sent to; the card is the sign-off.

- 2026-12-15 — **Lane H, money, pause and the light sheets (motto branch).**
  - **The phone speaks for the Jar, the HUD for you.** The phone's status bar reads "Jar 250" under a piggy bank, and the Wallet app is named Jar with the same icon; the HUD coin pill keeps the crown coin and your own figure. Why: two figures with one icon read as one purse (coordinator, money item 1).
  - **A ticket asks before it spends.** Tonight's buy key opens "Not now / Pay 32"; a refusal shows the reason and Try again, sent as a new request id. Why: one tap moved coins with no confirmation.
  - **One icon per activity, keyed by every ActivityId** (`world/activity/activityIcons.ts`), so a new activity does not compile without its glyph.
  - **Gold is the key that spends or sets you off.** A new `gold` Button variant (real `--c-earned`, graphite type) carries "Confirm and go", the till's Pay and the recap's Continue. This narrows the 19:00 ruling that every primary key is off-white. Why: coordinator waves 52, 90 and 91.
  - **Pause holds the solo flat, and so does the day recap.** The solo loop does not step while the pause sheet or recap is up and nobody else is connected; online, the room keeps going and only the local view waits. Why: "Paused" paused nothing and rent day crept closer under the recap.
  - **The light finish is one shared class** (`ui/finish.module.css`) worn by the wardrobe, the order sheet, the activity card and the day recap, and `Sheet` takes `finish="light"`. The map moves to paper and ink in its own tokens. Why: the dark console panels did not match the phone or the benchmark.

## 2026-12-16: the first load ends at a defined moment (Lane G, perf)

- **The first load ends when the player can play, not when the network goes quiet.**
  - The client sets `performance.mark('roomate:first-playable')` two frames after the player's raccoon model is in (`perf/playerFirst.ts`). It is a standard API, so the production build carries no debug global.
  - `perf:first-load` counts every file asked for up to that mark plus 1 s (`FIRST_PLAYABLE_SETTLE_MS`). The 8 MB budget is unchanged.
- **Late files are measured and budgeted, never hidden.**
  - Anything asked for after that moment is listed as "arrives late" in its own column of `docs/perf/BUDGETS.md`, with its own budget (`FIRST_LOAD_BUDGET.lateBytes`, 3 MB, the coordinator's figure). It fails when over.
  - Files are sorted by when they were asked for, not when they finished. `report.test.ts` holds this with the case that used to race: the Boss Lady.
- **What the game holds back waits for the player, with no timer.**
  - `useArriveLate` used `usePlayerFirst`, whose 6 s fallback let the dressing and the late roommates start before the player was in on a slow machine. Here the player appeared 33 s after the flat opened, so the same build measured 7.77 MB one run and 2.44 MB the next.
  - It now uses `usePlayerIn`: the player's model is in, or no rig is loading. A rig that fails unmounts and frees it. The crowd keeps its 6 s fallback.
- **For now a late overrun is reported but does not fail the run.**
  - Measured 16 December: first load 6.29 MB (pass); arrives late 5.44 MB against 3 MB.
  - The largest late files belong to other lanes: Tuesday the cat 852 KB, the Boss Lady 609 KB, the HDR 346 KB.
  - Lane G slimmed its own late kit pieces, from 6.46 MB to 5.44 MB (`docs/screens/perf/late-dressing-slim.jpg`).
  - The run prints FAIL for late and BUDGETS.md shows it, but only the first load sets the exit code, so CI does not go red on other lanes' files. The main coordinator decides the late budget or asks the owners to slim.

## 16 December 2026: money you can trust (Lane S, systems and economy)

- **Every one-off earning carries a key, and a key is paid once.** Story rewards are paid under `story:<mission id>` (`creditOnce`, `packages/sim/src/economy/earnings.ts`). The key is saved in the Jar with the coins, and the Jar is written before the purse moves. A claim lost between two saves closes the debt on the next load, and nothing is paid again. Why: a reload could pay a reward twice (STORY-023).
- **Send reaches only the flat's roommates, once per press (UI-299).** No server-backed transfer to another player exists yet. Coins typed out to any other handle left the purse and arrived nowhere. `reviewSend` now takes the flat's handles and stops any other one ("For now, coins go only to your roommates."). A send is keyed per form (`transferOnce`), so a double tap leaves once. The Jar's gold lead action is the Stash, not Send. Why: no button may destroy coins.
- **Roommates ask you for money, in character (UI-300).** At most one ask a day, drawn from the house seed and the day (`roommateAskToday`). The Freeloader asks most and for the least defensible things. Asks lapse after three days, and no more than two are open at once. Tuning is in `ROOMMATE_ASKS`.
- **"Coins earned" is a lifetime total (UI-308).** `stats.coinsEarnedMinor` counts wages, chore pay and story rewards, never refunds or coins taken out of the Stash. The tile can only go up.
- **Ruling, 16 December (main coordinator): the late budget is 4 MB**, and it stays report-only until three big late files are slimmed. Their owners and targets:

  | File          | Now    | Target         | Owner  |
  | ------------- | ------ | -------------- | ------ |
  | Tuesday       | 852 KB | 450 KB or less | Lane B |
  | the Boss Lady | 609 KB | 350 KB or less | Lane C |
  | the sky       | 346 KB | about 150 KB   | Lane G |

  When late measures under 4 MB, the run fails on late too (`tools/perf/first-load.ts`), and the date goes here.

- **Light-only skies load a 256 HDR.** `tools/render/downsize-hdri.py` now also writes 256 x 128 files (a 4x4 linear mean of the 1k). The flat's sky drops from 346 KB to 79 KB as served. The flat's light by day and at night is unchanged: `docs/screens/perf/hdri-256-before-after.jpg`. Backdrops keep the 1k file.

## 16 December 2026, early morning: you are dealt your raccoon, the creator dresses it (main coordinator)

- **The founder's 10 December ruling stands: the player does not pick a character; the game deals one, free.** `CreateCharacterScreen.tsx` currently lets the player pick from the grid (UI-350), and "Who you were dealt" opens a spin that always refuses (UI-349, `spinService.ts:55-59`). Both are wrong against his ruling.
- **What the creator becomes:** the deal first (the tenancy reveal from `SPIN.md`), then the creator dresses and shapes the raccoon you were dealt: build, personality, wearables. The cast grid stays as a gallery to view and turn, never to pick, with "Picking your own is not available yet" and no price.
- **Until the hosted spin migration is approved by the founder**, the deal runs on the device with the same `packages/sim/src/spin/draw.ts` and a device seed, so the screen never refuses. It is stored as a local deal and replaced by the server's committed spin once that is live. The guest is told nothing false: the screen does not claim the server proved it.
- Why: his words decide this, and a spin that always refuses is a dead end on the first screen a new player sees.
- **2026-12-16: A staged beat hides the HUD but never the pause key (coordinator's ruling, Lane B).** The comedy stand-down (`useStandDown`) and the night showcase hide the HUD, but neither touches the pause key, which `FlatScreen` draws outside the HUD. It now sits above the showcase's letterbox bars (z-index 19 over 18), so the bars no longer cover it, and below the hand-back dip and the sheets. Pause holds the scene clock too (COM-143). Why: a player must always be able to stop the game.

- **2026-12-15 (Lane E): How the coast trip is built.** A boarded pass whose flight belongs to the riverside-saltmere route lands once (by pass code): a 3.2 s landing card, the pass is spent, and the place becomes Saltmere with the player on the Gull Point halt. The coast is played in its own lazily loaded canvas (`world/coast/play/CoastPlay.tsx`) that reuses the district module, the player, the camera and the collision code; the ground height comes from `coastGroundY` (platform, ramp, promenade, steps, sand). "Fly home" at the halt returns him to the pavement outside Number 14. The trip lasts for the session: a reload starts at home, as every session does. Why: the coordinator's "destination hook, not a travel system". Nothing of Lane A's or Lane D's flight code changed.
- **2026-12-15 (Lane E): The film's timing comes from the voiced takes.** `pnpm film3:takes` writes `TAKE_OFF_TAKES` from `tools/voiceover/lengths.json`, and a test fails if the table and the file disagree. Shots were stretched so that every line ends 0.2 s before the next one, which makes the film 183.2 s. Why: never cut a line short, and never copy numbers by hand.

- **2026-12-15 (Lane E): Gull Point's phone budget.** What the coast draws at each tier lives in `COAST_DETAIL` (packages/content/src/coast/beach.ts): the share of hill crowns and their subdivision, the hills' grid step, a coarser sand grid, the share of beach people (the ice-cream queue and the ball game are always drawn), lean apartment blocks, rail clips, the sea's mesh tier and the small things on the sand. The town's fixed parts are drawn one mesh per look in 90 m strips by `world/coast/MergeLocal.tsx`, which bakes in local space so it also works inside a moving tram. It leaves out parts marked `userData.live` (the crossing's booms and lamps, the signals, the tram doors). The apartment blocks are batched per strip, so the camera culls the ones behind it, and their window frames are flat strips, not boxes. `Landforms` and `Beach` gained optional props that default to the old behaviour for the other districts. Why: the coordinator's phone budget. The beach view went from 1.54M triangles and 456 calls to the figures in the Lane E report.
- **2026-12-15 (Lane E): The city is winter in this build.** `SEASON` in packages/content is the one source (default `'winter'`). `world/winter/season.ts` reads it, and `?season=` overrides it only in development. The flight home from the coast lands in the snowy city. Gull Point stays a mild southern beach: it is somewhere else. Lane A adopts the same field. Why: the coordinator's ruling, so the trip home reads as coming back to the cold.

## 16 December 2026: the database rules lockdown (database-rules lane)

- **A player writes only the columns that are theirs to set** (`20261216120000_roomate_rules_lockdown.sql`, proven in `tools/db/rules.test.sql`). Inventory: only `equipped`. Friendships: only `status` and `responded_at`. Invites: only `status` and `responded_at`, the guest answers yes or no, the sender withdraws. Notifications: only `read_at`. Only an event's host invites people to it, and only a host's invite opens an event.
- **Nobody moves into a flat by writing a row.** The owner is seated by the creation trigger; everyone else comes in as a roommate through `join_household(code)` or `accept_household_invite(id)`.
- **`save_states.level` and `.xp` are the server's.** A trigger keeps the server's values in place of a player's write, rather than refusing the whole save, so a client already out in the world keeps saving after the migration lands. The client no longer sends them and shows the level read from the save itself.
- Not applied to the hosted project. That needs the founder's word.

## 16 December 2026, early morning: the last rung of eviction, and a staged beat never takes the pause key (main coordinator)

- **The last rung of the eviction ladder is a night locked out, not the end of the game** (LORD-031, `eviction.ts:76` is never read today). When the final notice runs out, the landlord changes the locks: the player spends that night on the landing, with a funny landlord line and a roommate who "forgot" to open the door. Next morning they are let back in on a payment plan: the debt is carried, the rent day resets, and the landlord's patience starts low. The save is never deleted and the player is never removed from the flat. Why: losing a home in a comedy should sting and be funny, not end the game, and a life sim must never wipe a player's progress over coins.
- **A staged comedy beat hides the HUD but never the pause key, and never plays before the first-run coach is done.** Lane B already holds the opening bit until the coach has passed the move and interact steps (COM-148). The pause key stays on screen through every beat, so a player is never trapped by a choice. Why: Lane H found a choice that hid every control within about 10 seconds of a first sitting. Comedy must never feel like a broken screen.

## 16 December 2026: late arrivals fail the run; e2e runs use their own port (Lane G)

- **Late arrivals now fail `perf:first-load` (16 December).** Measured 3.67 MB late against 4 MB, first load 6.09 MB against 8 MB, with Tuesday (448 KB) and the Boss Lady (342 KB) both counted late. `tools/perf/first-load.ts` sets the exit code from both verdicts. The 8 MB first-load budget is unchanged.
  - Lane G slimmed eleven late kit files with `tools/perf/slim-gallery.ts`, from 2.09 MB to 1.29 MB on disk. The rattan sofa and armchair now use 256 px maps and about 3,500 triangles. The palms, plants, fruit bowl, library wall and fan have smaller maps. The bamboo palm keeps its mesh, because thinning it dented the pot. Before and after: `docs/screens/perf/late-dressing-slim-2.jpg`.
  - The late split had a race. The cutoff was taken when this process noticed the mark, and a request's time was taken when its event arrived here. On a loaded machine both run seconds behind, so one run counted the dressing as first load (9.31 MB). Both times are now on the browser's clock: the request's `wallTime`, and `performance.timeOrigin` plus the mark.
  - In the game, the dressing now waits for the first-playable moment itself (`gamePlayerIn`, `perf/playerFirst.ts`). It no longer counts "no player rig yet" as "no player". Films, stills and harnesses still get everything at once.
- **Every Playwright run uses its own dev-server port (16 December).** The port comes from a hash of the worktree's real path (20000 to 29999; `E2E_PORT` picks one), so `reuseExistingServer` can only find this worktree's own server. The client's page carries a `roomate-worktree` meta tag, a hash and never the path. The global setup (`tests/e2e/worktree-guard.ts`) refuses an `E2E_BASE_URL` whose page names another worktree; `E2E_ANY_BUILD=1` overrides that. CI has one checkout, so only the port number changes there. Why: lanes were testing a stranger's build on 5173 without knowing it.

## 2026-12-16 — The desk sells only flights that land somewhere (Lane D, coordinator's ruling)

- **A seat is sold only on a flight whose destination is a place the player can be.** `LANDING_PLACES` in `packages/content/src/flight/routes.ts` lists home (Riverside) and every built arrival; today that is Saltmere Coast. The desk lists only those departures (`deskDepartures` in `packages/sim/src/flight/ticket.ts`), and `buyAtDesk` refuses any other with `not-sold`. Other destinations are not listed at all: no greyed rows and no "soon". Each one joins the list the day its place exists. The departures boards in the hall still show every flight, because they are the airport's life, not a shop. Why: selling a ticket and refunding it at the gate is a broken promise in the player's hands. Every fare taken now buys a flight that flies.
- **The cabin has the rows the desk sells.** `AIRLINER_CABIN.rows` is `FLIGHTS.jetRows`, so a seat on the pass is always a seat in the cabin.
- **2026-12-16: A staged beat hides the HUD but never the pause key (coordinator's ruling, Lane B).** The comedy stand-down (`useStandDown`) and the night showcase hide the HUD, but neither touches the pause key, which `FlatScreen` draws outside the HUD. It now sits above the showcase's letterbox bars (z-index 19 over 18), so the bars no longer cover it, and below the hand-back dip and the sheets. Pause holds the scene clock too (COM-143). Why: a player must always be able to stop the game.
- **2026-12-16: Generated fur is calmed by tool, not re-made (`tools/characters/soften-fur.ts`).** The Boss's sculpted tufts read as a pinecone in room light; the tool keeps every vertex, UV and joint and only softens the shading normals and the tuft-sized paint. With shade and paint at 0 it only turns the front of the face to face the front, which cleared the Boss Lady's blue-violet brow (the cool kicker light caught sideways normals on the Student's sculpted brow). Why: re-generating models would risk the approved looks.
- **2026-12-16: No delivery rider dances in the Deep End.** His crash helmet is his approved look and from the film camera it read as a green head with no face; the nurse and the shopkeeper dance in his places, he waits at the bar facing the room, and he stays in the night queue outside (the coordinator: a rider queuing in his helmet is a joke in itself).
- **2026-12-16: Odds on a risky answer are words, never a percentage (`ODDS_HINT`).** 'He might go for it', 'Could go either way', 'A long shot'.

## 16 December 2026: one honest purse (Lane S, ruling "C, shipped on A")

- **Play spends one purse: the game purse.** Every till, wage and reward in play moves the local purse the Jar keeps, keyed so a reload never pays twice. This is true signed in or not. The wallet port is `apps/client/src/state/purse.ts`; purse A is what ships.
- **Signed in, the in-game shop sells from that same purse.** It no longer swaps to the server's live shop (`ShopScreen.tsx`). This ends UI-354, where the HUD, the forecourt and the shop showed and spent two different balances, and UI-328, where the guest shop flashed before the live one.
- **The account wallet is shown only on the account screens, labelled "Account coins."** Until the server settles wages, nothing in play reads it or spends it.
- **Coin between players waits for purse B (coordinator ruling, 16 December).** Send Coin spends the account wallet, so it stays hidden in play under A. The coins a player sees in play are the game purse, and a second coin type in the play bar would confuse people. It comes back under B, once the hosted purse is approved. Its e2e is skipped unless `VITE_PURSE=account`.
- **Purse B is local only.** B means a server till (`pay_till`) and server wage settlement. It is switched on by `VITE_PURSE=account` on a local build with B's migrations. No hosted change happens without the founder.
- **The server still decides.** The client never tells the server "I earned X", under either purse. When B arrives, wages are settled by the server from what it saw happen.
- **One coin scale (UI-322) waits for B.** The game purse keeps hundredths (`COIN_MINOR` 100). The account wallet keeps whole Coin. `lib/coin.ts` stays the one place that knows this.
- **The Tonight confirm names the purse (UI-361):** "Pay 32 of yours", because the ticket comes out of the player's own coins, not the Jar.
- Why: two purses in one street is a lie on screen. The game purse is the one every system already keys and saves, so it is the one that ships.

## 16 December 2026: the week's money, tuned (Lane S, SYS-093 and SYS-114 to SYS-118)

`packages/sim/src/economy/week.test.ts` plays the week through the sim's own functions and holds every number below. When a week fails, the test prints that week's coins in and out.

- **City money reaches the rent (SYS-114).** The rent card has "Pay in N of yours". It moves the gap, or as much of it as the purse holds, from the player's purse into the rent jar. Each pay-in is one line in the Trail ("Into the rent jar"). Sim: `payIntoRent`; client: `GameApi.payIn`.
- **Paid flat work is capped at two jobs a day (SYS-115), and pays less.**

  | Job        | Was | Now |
  | ---------- | --- | --- |
  | laptop gig | 260 | 130 |
  | table      | 150 | 90  |
  | counter    | 70  | 40  |

  A third job that day is refused: "No more gigs today. The clients have gone quiet." The cap is `FLAT_WORK` and it is kept in the save.

- **The target is in content (`WEEK_MONEY`): rent is three to four good days.** A good day is every chore plus both paid jobs: 90 + 260 = 350, so rent is 1,200 / 350, or 3.4 days.
- **How the weeks come out:**

  | Week        | How it is played                       | Jar by rent day       | After rent                                               |
  | ----------- | -------------------------------------- | --------------------- | -------------------------------------------------------- |
  | Perfect     | every chore and both jobs, days 1 to 6 | 250 + 6 × 350 = 2,350 | 1,150 left, under two rents (was about 5,000)            |
  | Chores only | every chore, days 1 to 6               | 790                   | misses rent; the rest comes from the city through Pay in |
  | Lazy        | nothing                                | 250                   | misses rent; one late fee on the notice                  |

- **Laundry is free at home (SYS-116).** The wash and the dry cost nothing now, so every chore leaves the jar better off than its steps cost. This is tested.
- **What a raccoon buys for himself comes out of his own pocket (SYS-117).** Meals, coffee and the long shower are paid from the purse when the action starts. They are never paid from the rent jar, and an empty jar no longer refuses a meal while the purse is full. Roommates never touched the jar, and they still do not. Sim: `InteractWorld.pocketMinor` and `InteractionEffects.pocketDelta`.
- Why: before this, a player who worked in the city still missed rent with a full purse, and fifteen real minutes at the laptop paid the week. Now the week has to be worked, in the flat or in the city, and either one can pay the rent.

## 2026-12-16 — Gull Point to budget, fur out of doors, sunburn (Lane E)

- **A raccoon out of doors takes the room's light at 0.45, not 1.15.** The cream room environment at full strength under a sky washed his fur to beige (the arrival still). `CharacterEnvIntensity` in `scene/lighting/characterEnv.ts`; the coast and the street set the outdoor value; the flat keeps the room's.
- **Only near things cast shadows at the coast (40 m).** Merged strips cast through positions-only copies on layer 5, which only the sun's shadow camera draws (`MergeLocal` `oneShadow`, `ShadowOnlyLayer`).
- **Far hotel and town blocks are cards past 120 m** (`blockCard.ts`, a three `LOD` per strip): a balcony bay drawn once on canvas, repeated.
- **Crowd gets an optional lite far body** (`Crowd` `lite`, off by default; the coast turns it on at 45 m, about 410 triangles a figure instead of 1100). Other scenes are unchanged.
- **Overhead wires thin out past 110 m** (`userData.thin`, `MergeLocal` `thinFrom`).
- **The rentals thin by tier** (`rentalShare`: high 1, mid 0.8, low 0.6), the same seeded layout at every tier.
- **The girl in the blue skirt at the halt stays.** She is one of the four approved townsfolk (2026-12-10, from `docs/refs/sheets/batch-2B-townsfolk.png`), not a stand-in.
- **Home from the coast, he is sunburnt in the game first** (`trip.sunburnt`, `SUNBURN_TINT`: his own materials multiplied past white in red), so the film's tomato line is a state of play, not a film fake. It clears when the game is next opened.
- **The Salty Gull's menu is pictures, no words** (`COAST_BEACH.menu`: lolly, bottle, chips, coffee, priced in coin marks), so it reads in any language.

## 16 December 2026: film lengths, and sleet in the city

The founder asked for Film 1, "Meet the Roommates", at about 5 minutes, with Films 2 and 3 at about 3 minutes. This replaces the 2:20 to 3:20 in `docs/pitch/THREE-FILMS.md` for Film 1. He also asked for rain mixed with snow, and for townsfolk holding conversations like real life. Both go into the game itself, with tests, not only into the films, so the films show the real game. The details are in `docs/pitch/FILM-CREATIVE-NOTES.md` §0b.

## 16 December 2026: real physical actions in the game, with Meshy approved for them

The founder wants raccoons and townsfolk to do real physical things: bend down and pick items up, and sweep or clean the floor with the dirt really moving and going. These are built as game actions, with clips, props and effects, and used in play, not only in the films. The films then recapture them. Where a prop or model is missing, Meshy may be used: up to a further 500 credits for this work, spent only where it is worth it, with the credits used reported. A second agent joins Film 1 to build these actions and film the new places.

## 16 December 2026: Film 2's cut, and Number 14's lift

- **Film 2 opens on the hook, not the card.** Three seconds of calm blue dusk on the Row, then a snowball on the lens and the Boss laughing off screen, then the motto. The quality bar asks for a hook in the first three seconds.
- **Gameplay comes early.** The play shot ("Your turn / Same street. Your thumbs.") sits about thirty seconds in, straight after the hero corner, so investors see that it is a game before the tour.
- **Delivered at 1280x720, 16:9, 30 fps.** 1080p frame-stepped through swiftshader would double a three-hour render. The bar allows 720p as the floor.
- **The rent gag moves into the lift.** The walk home ends on the hug; the lift carries them up, and "Rent due tomorrow" lands as the doors close on an empty car with every button lit, the music stopping dead.
- **Number 14's lift rides.** It used to cut straight from the panel to the landing. It now rides on the shared lift machine like the Overnight's: doors, the indicator counting, the ding, doors (`world/leisure/liftRide.ts`). The ride overlay mounts wherever a ride is running, not only in the Overnight, or a Number 14 ride would never have finished.
- **The lift machine gains the close-doors button** (`liftCloseDoors`). A tail in the closing doors uses the door reopen it already had (`liftHoldDoors`). Both are tested.
- **Two new acting clips: `press-button` and `button-mash`.** A real reach and press, for lifts and doorbells, keyed on the shared rig so every raccoon has them.
- **The finished cabin is a game component** (`world/building/cabin/LiftCabin.tsx`): mirror, handrail, oak panels, stone floor, soft ceiling light, a lit button panel at raccoon reach, and a landing dressed for its floor. Film 2 films it in the lift studio (`/lift.html`). Drawing it as the in-play ride view is next.
- **Two new voice lines for the lift:** the Freeloader's "My tail!" and the Bill-Payer's "Why are you like this?" (F2-38, F2-39, two takes each, 103 characters). Film 2 has used 2,574 of its 3,000 approved characters. The tool must run with `NODE_USE_ENV_PROXY=1`; without it the call leaves without the proxy and is refused.

## 2026-12-16 — Sleet in the game: rain and snow falling together (films lane)

- **In winter a rain day falls as sleet.** `weatherOnDay(seed, day, season)` rolls the same dice in every season and turns `rain` into `sleet` when the season is `SLEET.season` (winter). `sleet` has weight 0, so it is never rolled on its own and the wet days stay the same days. Tested in `packages/sim/src/ai/crowd/weather.test.ts`.
- **Films and stills can ask for it:** `&weather=sleet` (or `rain`, `overcast`, `bright`) in development builds (`apps/client/src/world/weatherNow.ts`), read by the street, the clock, the sound and the flat's windows alike.
- **What sleet draws, and what it costs on a phone:** 3,200 rain streaks (one line-segment draw call, all motion in the vertex shader), the snowfall thinned to half (4,500 flakes, one draw call, falling 1.9 times faster), one instanced umbrella mesh for the whole crowd (one draw call, 45% of people out of doors, about 300 triangles each), and in the flat one merged sheet of water over every window (one draw call) plus the same rain and snow falling in a box round the home with the home's plan cut out (two draw calls). Ripples on the puddles, the wider standing water and the brighter lamp reflections are terms in the road shader the street already draws: no new pass.
- **Sound:** the rain bed at 0.55 under a new `tone-snow-hush` bed (synthesised by `tools/audio/make-sounds.ts`, owned by ROOMATE), and the rain on the flat's glass, which sleet counts as wet.
- **Dogs on leads are still held back** (11 December): there is no dog model to walk yet.

## 2026-12-16 — Townsfolk hold conversations, and nobody stands idle (films lane)

- **A conversation is a crowd behaviour in the sim, not a film trick.** A near-tier person who chooses to talk draws in the walker beside them and, 45% of the time, a third (`CONVERSATION.thirdChance`). The others see they were picked and stop too. All of them stand in a small ring round the spot where they met, facing in. When the time is up, or nobody else is left, they part and walk back onto their own routine. A talk lasts 10 sim minutes, about 15 seconds. Tested in `crowd.test.ts` ("people on the pavement hold real conversations") and `conversation.test.ts`.
- **The turns are pure and seeded by the group's id** (`conversationBeat`). One speaker at a time, never the same one twice running. Listeners nod on beats of their own. About a third of turns end with everyone laughing. The client turns each head to the speaker, and the speaker looks round at the listeners. The speaker gets hand gestures, and a laugh rocks the head back and bounces the shoulders (`TALK_FEEL`).
- **Bubbles:** a short line from `CONVERSATION.lines` (twenty, all global, none over twelve words) or a murmur in the whisper bubble. They show only over speakers within 8 m of the player, two at most at once, and ease in. (First set at 13 m and three; the 844x390 still put a far talker's bubble in the middle of the screen.)
- **Hands are never empty** (`pastimeOf`, `PASTIMES`). People waiting or checking something read a phone (on full models the arm comes up and the head bows) or hold a coffee. Walkers carry shopping or a coffee. Keepers outside their own door sweep the step, with a broom that swings. Sitters read their phones. The props cost one instanced draw call per kind, four for the whole street, and 40 to 110 triangles each.
- **Where it applies:** every place that draws `Crowd`, which includes the city streets, the station quarter and the mall and market people. Dogs on leads are still held back: there is no dog model yet (11 December).

## 16 December 2026: the train ride, and seats at raccoon knee height (flows builder)

- **Rail seats are 0.32 m, not 0.46 m** (`RAIL_SEAT.heightM`). Measured in the rig: a raccoon playing `seated` with his origin on the floor has his hips at 0.385 m and his toes on the floor. At 0.46 m every seated raccoon's feet hung in the air, which the founder named as a fault in the films brief. Seated riders now stand on the floor at the cushion's middle and play a seated clip; the `sit` rest frame is not used on trains.
- **The world moves, the train stands still once stopped.** On the ride the carriage stays at the platform position; the station slides by `worldShiftM` and the lineside (masts, trees, fences, towers) scrolls by the distance run, hidden inside the station's footprint. This keeps the camera, the cast and the player in one carriage frame with no floating-point drift, and the sway is a roll and bounce scaled by speed.
- **Eight seated travel clips** (`clips/travel.ts`: talk, listen, argue, sip, phone, doze, belt, unbelt) are authored on the shared `SEATED` pose so every seated person keeps bent knees and feet down. Belt and unbelt are for the plane and the car.
- **A can of fizz** (`fizz-can`, 8 coins, grocery) and a phone shape for held things, so the sipper and the phone user hold real catalogue items. No brand marks.
- **The fare is the journey's own fare** (paid by `departOn` through the Jar as before); the ride is how the journey is shown, and "Skip to stop" settles the same journey. No money is moved by the ride itself.

## 2026-12-16 — Raccoons fidget with tail and ears; banners and steam move on the street (films lane)

- **Tail and ears move without new bones.** Our rigs have no tail or ear bones, and re-rigging the approved raccoons is out of scope. So `scene/furLife.ts` marks the tail (the fur reaching back past the waist, below the hips) and the ear tips (above the head, either side) as weights on the mesh once at load. A few lines added to the skinning shader then sway the tail, flick it now and then, lift it when walking, and twitch one ear at a time. The timing comes from a seeded `FurDriver` per raccoon, and the tuning is `FUR_LIFE` in content. It costs no draw calls and no extra bone. It applies to the player, the roommates and every raccoon in the near crowd; other species are left alone.
- **Patched once per material.** The first build patched the shader again whenever the install ran twice on one material (a crowd slot re-mounting). That declared the fur twice, the shader failed to compile and the figure vanished; the console showed it on the first sleet still. `installFur` now keeps the first patch, and `furLife.test.ts` checks it.
- **Street banners and stall steam** (`world/life/StreetMotion.tsx`, `STREET_MOTION`). Every other streetlight wears a plain cloth banner, in the street's colours with a pale band and no words, logo or flag. The banners ripple in the same wind as the trees (`PLANT_WIND`). On cold or wet days, 60% of the market stalls steam. That is one instanced draw call for every banner in the district and one for every puff of steam. All the motion is in the vertex shader.
- **Already moving, and left as is:** trees and planting in the wind, curtains, a mug's steam, the TV flicker and dust motes in the flat, breath in the cold.

## 16 December 2026: the flight as he lives it, and airliner seats at raccoon knee height (flows builder)

- **Airliner cushions are 0.32 m, armrests 0.22 m above them** (`AIRLINER_CABIN.cushionY`, `armrestAbove`), the same reasoning as the rail seats: every seated raccoon stands on the floor under the cushion's middle and plays a seated clip, so knees bend over the edge and soles are flat. The rest-frame sit, which left feet hanging, is gone from the cabin.
- **The flight is a timed ride in the sim** (`flightRideAt`, content `FLIGHT_RIDE`): jet bridge, door, aisle, side-step into the row, `seat-slide` down, `seat-belt` with a click, the seatbelt sign on with a chime, taxi, roll, climb (8 degrees nose up, the lens takes 70 percent of it so the floor reads as tilting), sign off with a chime, trolley out, sign on for the descent, touchdown jolt, taxi in, sign off at the gate, belt off with a click, up, and back out to the bridge. Its clock runs on the cabin's drawn frames, replacing the twelve-second timer.
- **"Skip to landing" goes to just before the touchdown**, so the landing is always seen; once down, the same button reads "Off the plane" and hands him to the trip.
- **The row he squeezes into is kept clear of passengers** on his side of the aisle, so he never walks through anyone's knees.
- **A lap belt is drawn on every seated passenger, and on him once it clicks** (`LAP_BELT`). The seatbelt sign is a pictogram with no words (`seatbeltSignTexture`), so it reads in any language.

## 2026-12-16 — Pigeons, washing, open windows, chimney smoke and rain on the street (films lane)

## 2026-12-16 — Pigeons, washing, roof smoke and rain on the street (films lane)

- **Pigeons on the square** (`world/life/pigeons.ts`, `Pigeons.tsx`, `STREET_MOTION.birds`). There are three flocks of five to nine birds each, pecking about their spot. When the player comes within 3.5 m, the flock lifts off together, climbs away and circles. It comes back down once the spot is clear. The movement is pure and seeded, tested in `pigeons.test.ts`. They are drawn as one instanced mesh of about 300 triangles per bird (body, breast, neck, head, beak, tail, legs, wings), shaded per part. The wings fold along the back on the ground and open and beat in the vertex shader. They stand on the square's raised paving (`SQUARE_SURFACE_Y`). In the first still they had sunk to the head into it. Flocks are placed round the middle of the square, clear of any building on it.
- **Washing on lines** (`world/life/FacadeLife.tsx`). The line hangs 0.85 m out, clear of the pilasters, and the cloth gives back a little of its own colour as light, so washing in the building's shadow reads as colour and not as a black cut-out. Lines of washing hang on the street wall's first two upper storeys, but only on fronts with windows that open. That is 85% of the residential fronts, 40% of plain stone and 30% of stone-and-glass, and never a glass curtain wall or a finned front (`streetWallFacade` in `packages/world`). Each line and its garments are one instanced mesh of cloths hinged at the top edge and swung by the trees' wind.
- **No curtains blowing out of street windows, on purpose.** The first version put an open window and a curtain on 35% of fronts. In the 844x390 still it read as a sticker on a glass office facade, because the upper floors are painted skins and a cut-out cannot line up with their windows. Blowing curtains stay in the flat (`SceneLife`), where the windows are real.
- **Flues and smoke.** Half the street-wall roofs get a grey metal flue beside the roof plant. The flues are kit boxes batched with the district, so they add no draw call. On cold or wet days, smoke rises from them and drifts downwind, in one instanced billboard call fogged like the street.
- **Rolls that spread.** A new `stableRoll` adds a murmur-style finaliser to the FNV hash. The plain hash gave every garment on a line the same colour and width, because their keys differ only in the last character. The pigeons, washing and banners use it.
- **Moving things do not hold snow.** Pigeons, washing and banners are left out of the winter snow cover (`userData.roomateNoSnow`). The first pigeon still showed white caps on their wings.
- **Rain outside winter** (`world/winter/RainStreet.tsx`, `RAIN_STREET`). A rain day used to only wet the road. Now the sleet's rain streaks fall on their own (one draw call), the puddles ring with drops and stand a little wider, and the lamps shine longer in the wet.
- **Cost on the street:** three new draw calls (birds, cloth, smoke), plus the rain on rain days. There are no new textures and no new dependencies.

## 16 December 2026: Film 3 plays the game's own train and flight (Film 3 lane)

- **Boarding and the ride to Gull Point are the flows builder's real rides**, mounted whole (`FlightRideScene`, `TrainRideScene`) and cut by the film: each cut plays a stretch of the ride's own clock, so the edit skips the walking while every frame is the game's. A placed framing handed to the train's lens now cuts instead of easing, so a film's edit is a cut.
- **The film runs exactly 200 s (3:20)**, the top of the founder's range: boarding 4.8 s and the train 12.2 s went in, the cabin's opening aisle shot (1.6 s) came out.
- **The train's lineside is the city, not the sea.** Its window shows the city sliding past; a coastal lineside is in `docs/IDEAS.md`.

## 16 December 2026: the car done properly, and car legs that go into the footwell (flows builder)

- **A car seat is not a chair.** The hero car's cushion is a hand's width over its floor (0.066 m in front, 0.15 m in the back), so the chair-shaped `seated` and `drive` clips, shins straight down, put every rider's feet 0.17 to 0.3 m through the floor and his hips 0.14 m over the cushion. That is the leg the founder saw at the window. Car riders now stand their origin on the footwell floor (`HERO_CAR.floorY`, an `exact` rest frame the rig does not sink) and play car clips (`carLegs`): thighs level, shins reaching forward and down to the floor, heels down by the pedals. New clips: `car-seated`, `car-seated-rear`, `car-belt`, `car-belt-rear`, `car-unbelt`, `car-unbelt-rear`, `car-exit`; `drive` and the end of `car-enter` use the same legs. The reference hip height (`STAND_HIP_M`, 0.585 m for The Boss) is a reading to re-check on other builds.
- **In the game, the hero car is got into and out of for real.** In: door open (sound), climb in, door shut (sound), belt (clip, click, a three-point belt drawn on him), key (sound, the dials sweep up and settle), and only then does the stick drive (`drive-controls` `data-stage="ready"`, about 6 s). Out: engine off (sound, dials dark), belt off (click), door open (sound), climb out, and the door swings shut behind him. Other vehicles are unchanged: in and out at once.
- **The film trip is one pure function** (`tripAt` in `world/vehicles/hero/ride.ts`): the crew walk up, doors open in turn, in, doors shut, belts, key, drive, a stop at the kerb, engine off, belts off, out, doors shut, off they walk. `/car.html?lens=auto&play=1` cuts between the outside and the face lenses as it goes.

## 16 December: bodies are measured standing; seats at a raccoon's real knee

A raccoon's model is scaled to its height from the pose it is in when it is first measured. Riders that loaded already seated were measured short, then scaled up about 1.29 times and stood back on their feet. Every train passenger stood at their seat, and the train, plane and car seat numbers had been tuned against those enlarged harness bodies. Now a body plays only its gait until it has been measured (`poseBeforeMeasured`). The seats were then recalibrated against the true reference body, The Boss: hip bone 0.405 m standing, knee 0.2 m, `at` 1.3 m per unit (`clips/kit.ts`). The seated hip bone sits at 0.2 m, the seat cushions at 0.15 m (`SEAT_CUSHION_M`, used for the train benches and airliner seats), and the car legs use the same numbers. In the plane, aisle seats get their own seat lens from beside him in the aisle (`seatAisle`), because the row-ahead lens looked through a crowd.

## 16 December 2026: how the physical actions are built (second unit, Film 1)

- **Floor dirt is a per-patch level the household keeps** (`HouseholdState.floorDirt`, `packages/sim/src/clean/floorDirt.ts`). It is not worked out from cleanliness. Four patches in Flat 3B: kitchen, living room, hall and Bedroom B (`FLOOR_PATCHES`). Living in the flat raises them (`FLOOR_DIRT.perOccupantHour`). Sweeping a patch takes it to 0 and adds `level × cleanlinessPerDirt` to cleanliness, on top of the chore's own +1. So sweeping a dirty floor is worth more than sweeping a clean one. It is optional in the save (an old save reads as freshly lived-in), so nothing is migrated.
- **The crumbs are the sim's, seeded per patch** (`crumbsOn`). Each crumb has a fixed spot and appears at its own threshold, so a floor gets dirtier crumb by crumb and never reshuffles. Sweeping is a pure function of progress (`sweptCrumbs`): twelve eased strokes push the crumbs to the pile, then the dustpan takes them. The player, a roommate and a film all get the same frame.
- **One table says what the body does for every chore** (`BODY_WORK`, `bodyClipAt`), for the player and roommates alike. Tools come from the clip (`CLIP_TOOLS`): any rig playing `sweep` holds a broom, including the caretaker on the street.
- **Hand tools are procedural primitives in the flat's own palette** (`TOOL_LOOK`, `HeldTool.tsx`), not downloads or Meshy. Sixteen small things (broom, dustpan, cloth, basket and the rest) did not justify credits, and primitives keep the look consistent. **Meshy credits used: 0.**
- **The socket, the standing fan and the living-room AC reuse the device system.** The socket is a `tv` device that powers the set it names (`powers`). The verbs are On and Off, each offered only when it would change something (`deviceAllows`). A fan that is running blows the bills off the dining table, and running air sways the curtains (`BREEZE`). The TV starts unplugged, so the first thing a player can do is bend down and plug it in.
- **The slot takes are data** (`MEET_SLOT_TAKES`), staged by the game's own director on the game's own sets. Their cue sheets for the cut (`docs/films/takes/film1/<slot>.json`) are written from the same data (`tools/film1/slot-json.ts`), so the picture and the mix cannot drift apart.
- **Cost on the street:** three new draw calls (birds, washing, smoke), plus the rain on rain days. There are no new textures and no new dependencies.

## 16 December 2026: the Go sheet never picks a long walk; film close-ups check the whole frame

- **Go sheet, one-tap way.** Walking stays the practical choice while it is near the quickest (within 1.5 times it, plus 2 minutes), but never past 15 minutes (`WAY_CHOICE` in `content/city/travel.ts`). From Market Row the airport was an 18.6 minute walk against a 16 minute Glide, so the sheet offered the walk and the played train ride could not be reached from it at all. Found while filming Film 2; fixed at the source, with tests in `map/ways.test.ts`.
- **Film 2 close-ups** (`film/closeLens.ts`). A side was chosen by one ray from the eyes to the lens, which missed a raccoon at the edge of the frame and a counter the lens stood inside. Each side is now tried with five rays across the frame, both ways, the speaker's own body excepted. The clearest side wins, and a close-up with every side blocked is not shot at all: the shot stays on its wide. Tested.
- **Film 2's lift is filmed from inside**, as the founder asked: high in the back corner, over their heads to the doors and the panel, for the whole ride (the press and its light, the tail in the doors, the count, the ding, every button), then the landing for the rent. A lens by the doors looked down on a jumble of heads.
- **Dissolves are eight frames** (0.27 s): any longer and two raccoons read as a double exposure.

## 16 December: every body sits in its seat at its own size; airliner seats sized for raccoons

The seated clips lowered every body by The Boss's amount, so taller-legged bodies (the Nurse, the Gym Bro) were left perched 0.1 to 0.2 m above the cushion. Now a clip marked `seat: true` is fitted per body when it is built (`authorClips.ts`): the hip bone goes to an absolute seat height, the same for every body (`SEAT_HIP_M`), and each shin swings forward until the foot rests on the floor. The airliner seats were human-sized (0.46 m wide, 0.41 m between armrests) while raccoons are 0.42 to 0.64 m across the hips, so the seat is now 0.68 m wide with a pitch of 0.88 m. Each passenger sits as far forward as his own back needs (`SEAT_BODY` in `clips/seatBody.ts`, measured off the models), and the lap belt is drawn round his own waist. `seatFit.test.ts` loads every shipped model and checks the hips on the cushion, the back on the backrest, the toes on the floor and no fur through the armrests or the seat ahead.

- **16 Dec · Every mall, supermarket and restaurant is its own place; planes wear ROOMATE's livery (founder, chat).**
  - What: there is more than one mall, supermarket and shopping complex, each with its own look and its own stock. Every restaurant has its own components (furniture, counter, chairs, lighting, signage colours, menu boards); none is the first one re-coloured. Airliners carry the ROOMATE name and livery, our own brand only.
  - Why: the founder's words, 16 December. Places must feel distinct and real. The airline is ours, so its branding is ROOMATE. The ban on real brands and emblems still stands for everything else.

## 16 December 2026: ROOMATE is the airline (places lead)

- **Every passenger aircraft flies for ROOMATE**, our own brand only (`content/flight/livery.ts`, `world/airport/aircraft/liveryAtlas.ts`). White body over the brand's night indigo, a double gold pinstripe that sweeps up the tail cone into the fin, "ROOMATE" in the brand face (Baloo 2, already shipped) above the windows with the gold crown over its first O, the app icon's gold ring and crown on the tail, and gold intake lips on indigo engines. Freighters stay plain white with no lettering.
- **One airline, three lines.** The board and the desks say "ROOMATE 214", "ROOMATE 502", "ROOMATE 816". The Hop (gold fin) and North (deeper indigo skirt) lines carry a small word after the name on the paint. The carrier ids `bandit`, `hopscotch` and `lumen` stay as the lines' **radio callsigns**, the way an airline's callsign can differ from its name, so the recorded tower lines still fit. The three hall announcements that name "Bandit Air", "Hopscotch" and "Lumen" (ANN-01, ANN-03, ANN-04 and the airport VO line) are recorded audio and need re-voicing as "ROOMATE flight ..."; that is the sound lane's.
- **The cabin wears it too:** printed headrest covers (cream, indigo foot, the name and crown), two indigo panels with the ring mark and the gold name on each bulkhead, and gold wings on the crew member's chest (`kit-crew-wings`, the one badge the work kit allows, because the airline is ours). The covers and bulkheads share one 512 by 640 canvas texture: two draw calls for the whole cabin's brand.
- **The no-logo rule still stands for everything else.** Only ROOMATE's own name and mark may appear, and only on the airline. `content/flight/livery.test.ts` checks every carrier is named ROOMATE and every livery is painted in the brand's colours with gold as the accent.
- **The atlas band is sized to the body**, so a metre round the fuselage is about as many pixels as a metre along it; the old turboprop titles were squeezed to half their width.

## 16 December 2026: lovelier mouths, and no ghosts in a film (faces lead, Film 2 v1 review)

- **The mouth opens in the middle of its line, not across it.** The founder circled flat pink ovals the full width of the mouth and half again as tall. The opening is now a rounded shape over 60% of the line (`FACE_DRAW.mouthSpan`), so its corners stay closed inside the muzzle; open, the upper lip flattens into a soft D; the jaw drops at most 0.82 half-widths and never deeper than 1.2 times the opening's half-width. The inside is dark and shaded in linear light (the old colour was written as sRGB into a linear shader, which is why it glowed pink), with a small muted tongue and a hint of upper teeth only on open vowels.
- **Each syllable takes a shape.** Six shapes (ah, eh, ee, oh, oo, m) in `LIP_SHAPES`, chosen per syllable from the face's own seeded roll (never the same twice), eased over 60 ms. The voice opens the jaw at most 0.8 of the way, less on a mouth the expression already opened, and the width stays within `MOUTH_LIMITS`. Talking teeth stay under `grittedTeeth`, so a hint never turns into a grimace.
- **Shaded mouths widened 1.22, not 1.4.** The far-distance gain (15 December) still carries a shaded face at the play camera.
- **A body fades only under the player's own camera.** The near fade and the corner fade exist so the third-person camera can see the player. A director's camera is placed on purpose, so under it every body is solid, or hidden outright with the lens inside him (0.22 m from the chest); never half-alpha, and never eased across a cut. `CameraRig` registers as the play camera; Film 2, which plays inside the game's worlds, registers its lens as a director's camera and takes the view.

## 16 December 2026: the busy city (city-life lane, after Film 2 v1)

- **The street is busy again, and still neat.** The founder's 16 December review ("I need more characters around… city vibes busy people around especially in malls airports streets road… not everywhere though like home… the flow cars moving") supersedes the 14 December "don't make it crowded" for public places; the neatness half of that note still holds. `CROWD.population` 210 → 450, two new roles (`commuter`, the only role that waits at the stops, and `evening-out`), `TRAFFIC.maxVehicles` 24 → 42. Measured in `crowdSpacing.test.ts`: people in a street view 0.9/1.4/1.7 → 1.2/2.6/3.2 at 08/13/18, still zero standing knots and every pair its gap; 3 am stays quiet but never empty.
- **The crowd steps round the traffic.** `stepCrowd` takes the frame's vehicles (`packages/sim/src/ai/crowd/vehicles.ts`); anybody inside a vehicle's footprint (plus half a passing gap) steps out through the nearest side, eased like any other spacing push. Before this, stepping the busy street with its traffic put a walker 1.07 m inside a moving delivery van; after it, the closest any moving vehicle comes to anybody is 0.4 m (`world/life/cityBustle.test.ts`).
- **The far people are the welded far figure** (`CITY_CROWD_LITE`, from 36 m), as the coast has done since it was built, so more than twice the people cost about the triangles the quiet street did. One more draw call.
- **The flat stays just the roommates.** No extras indoors at home; nothing here touches `HouseScene`.

## 16 Dec · The city's crowd is our raccoon cast; every vehicle has a make, a badge and a plate; everything you can see into has an interior

The founder (chat, 16 Dec, saved in `docs/refs/chat-prompts/2026-12-16-interiors-directive.md`, follow-up 2) circled the human-looking townsfolk on the station platform: every passer-by in the city, stations, malls, airport and plane is one of our raccoon characters, with background ones simpler (lower detail tier) and varied in size, some smaller and slimmer, some normal. Every car, van, bus and train carries a fictional maker's name and badge, its own livery art, and a number plate in a neutral, global format (no country's plate style). Every shop, house window, gym, restaurant, station, train and plane window shows a furnished, lit interior with a fictional name. Why: it is his explicit instruction, and it keeps the world consistent with the characters he approved.

## 16 Dec · A fourth film, the world showcase; one agent per film for the recapture

The founder (chat, 16 Dec, follow-up 4 in `docs/refs/chat-prompts/2026-12-16-interiors-directive.md`) asked for a fourth film after the interiors push: a drone-style flight through every area of the game. It goes over the streets and into the buildings: the airport and the plane cabin, car interiors, the hospital and its wards, the malls, the stations, the sea with boats and ships, and the homes. Films 1 to 4 are each recaptured by one agent. His messages are queued and finished in order; a new message never drops work in progress. Why: his explicit instruction; one agent per film keeps the shared machine within its memory.

## 16 December 2026: the busy city, second pass (city-life lane)

- **Crowds walk round a scene, never vanish from it.** The winter street's `keepOut` hid every townsperson from a 39 by 7 m stage outside Number 14, which is why the pavement in Film 2 v1 was empty. Removed; each staged character is a 1.1 m circle the crowd steps round (`clearOfCast`).
- **One passing-crowd system for every place, from data.** `PlaceCrowdDef.bustle` declares doors, stops, seat groups and trips; routes come from the interior's own navigation grid with staff, queues and seated visitors cut out; each seat is dealt to one person; the hour decides at the door who comes in. New malls, shops and restaurants get crowds by adding a `bustle`, no code. Why: the coordinator asked for it, and hand-drawn paths go stale when furniture moves.
- **Density where the camera is.** 450 townsfolk with routines spread over a district put four in a frame. Passers-by (`CITY_PASSERS`, 72 groups of one to three) are kept within 58 m of the player and come and go 44 to 56 m out. Why: the founder judges frames, and his reference streets hold 30 to 60 people.
- **Every passer-by is a raccoon** (founder order, 16 December). The human townsfolk are out of `CROWD_KINDS` and `CROWD_MODEL_IDS`; variety is build (the cast's size, slighter, young). Sixteen full models to 22 m and the far figure from 46 m, so mid-distance people are not the toy far copy.
- **The nudge is a creep, never a hit.** 15% of drivers, held up for 0.9 s, creep at 0.3 m/s to 0.2 m from the person; everybody else keeps the 1.6 m stopping gap. The reaction is drawn over the crowd for 2.8 s (hop back, face the car, one line), once per car.
- **Snow crew.** Hi-vis raccoons clear three shop steps in ten (seeded) and two passer groups become gritters near the player. The plough waits for a vehicle model.
- **Test robustness.** The district step test measures the median tick against the same 12 ms ceiling, because a loaded four-core CI machine stretches a few ticks and moved the mean. The two-minute yield invariant has a 60 s timeout.

## 16 December 2026: every restaurant is built from its own parts (places lead)

- **One look per restaurant, written down as data** (`content/mall/restaurants.ts`, `RESTAURANT_LOOKS`). Each of the twelve food brands in Glasswharf names its own seating, table, counter, lamp, wall, floor, menu board and tableware. `restaurants.test.ts` fails if any two restaurants share any one of those, or the same seat and wall colours. Before this, every café-type brand took the same `cafe` fit and every food-court slot the same `foodCounter`, which is the re-colouring the founder ruled out.
- **The client builds each part from its id** (`world/mall/dining/`): fourteen seats, twelve tables, counters, lamps, wall finishes, floors, menu boards and table settings, each its own shape. Each brand also gets its own room plan (`restaurantFits.ts`): booth bays and a counter row in the diner, wall and window ledges in the noodle bar, four-tops in the pizzeria, banquettes and white rounds in the bistro, shared benches in the burger hall, and so on. A restaurant lays its own walls and floor in place of the generic brand dress.
- **No new draw calls.** Every part goes through the mall's shared merged materials (`goods` vertex colour, `goodsGlow`, timber, brass, steel and the rest), so the whole mall still draws one call per material. Interiors stay inside the mall's late load. There is no new texture, no new dependency, and no Meshy spend.
- **Hooks are the existing fit marks.** Every restaurant leaves at least ten `seat` marks (with seat heights), one `till`, one `queue` (facing the till), and its `staff` and `cook` spots. The middle 1.1 m from the doors stays free of seats. `dining/restaurantFits.test.ts` checks all of this for every restaurant unit in the mall.

## 16 December 2026: one wayfinding sign kit for every place

- Signs are data (`packages/content/src/wayfinding/`), drawn by one client module into one atlas per place. A place's signs are worked out from its own measurements and the network, so an exit number is an entrance and a platform sign names the network's real next stop. No new dependency.
- Tones are fixed: exits dark with warm yellow, platforms navy with white, facilities slate, streets green, floor paint white or yellow. Numbers, arrows and our own pictograms carry the meaning; words are short plain English.
- Riverside Central gets half-height platform gates (open-air islands, so not full-height screen doors), driven by the train's own platform show.

## 16 December 2026: plane seats carry numbers, and every road vehicle wears plates and its maker's badge (vehicles and air interiors)

- **Seat identity is numbers, not the brand (founder, chat).** Headrest covers are plain in the cabin colour; business wears only a small crown. Each row has a lit placard under the bin edge ("14 | A B C"), lit EXIT signs and a floor path strip. ROOMATE appears only on the forward bulkhead, the seat-back screens' map bar, the curtain and the crew. Three classes: business rows 1–2 (cream leather, low indigo walls, nothing across the aisle), comfort rows 3–4 and economy, filled to about 80% with seated townsfolk (`AIRLINER_CABIN.loadFactor`).
- **Every car, van, taxi and bus in the kind-based fleet (`world/vehicle/fleet.ts`) wears number plates front and rear, its maker's badge on the tail, and a van's or bus's livery on the flanks (founder's order, 16 December).** This replaces the "no vehicle wears an emblem" note in `vehicle/design/identity/badge.ts` for road traffic: the badge is the city's own maker mark from `brands/makers.ts`, never a real one.
  - The makers are the existing `VEHICLE_MAKERS`. A vehicle gets a maker who lists its kind; kinds nobody lists (taxi, van, bus) are built by the workhorse maker, Everyway. No new maker was invented.
  - Plates use two neutral formats, "AB 1234" and "AB-12 CDE" (no I, O or Q), with no country, flag or region. 128 plates are painted once; each vehicle picks one from a hash of its seed.
  - The liveries are fictional local firms (Quickbox, Crumb & Co., Dripfix, Greenleaf Grocers) and the Loop Line buses. Every box van is liveried; four vans in five are.
  - Cost: one 1024 × 1024 canvas atlas and one instanced quad mesh for the whole fleet (five quads per vehicle, one draw). Badges are drawn only at the near tier.

## 16 December 2026: Riverside International's identity, and who rides in traffic (lane 4)

- **The airport is Riverside International, code RVR, Terminal 1.** Its mark is a gold wing over a river line (`content/flight/identity.ts`). Its name is lit once, on the kerb canopy over the doors, the way the founder's terminal reference does it; the west wing says "Terminal 1 Departures" to the road in. Everything else is numbers: drop-off zones 1 and 2, desks 1 to 4, kiosks 1 to 3, boarding zones 1 to 3, gates.
- **ROOMATE stays the airline of every aircraft on our apron** (the 16 December ruling), and two invented partner airlines share the check-in hall: **Owlwing** (teal, an owl's face, night flights) at desk 1 and **Corala Air** (cream and coral, a rising sun) at desk 2; ROOMATE has desks 3 and 4, the player's. The partners fly from far gates 3 to 6 to places not yet built and appear only on the boards (`PARTNER_DEPARTURES`, `partnerDeparturesBoard` in the sim). They are never sold, so no ticket can fly somewhere that does not exist. Why: the lane brief asked for ROOMATE plus two airlines at the desks, and a real hall is never one carrier; keeping them off the apron keeps the founder's "ROOMATE on the planes" true.
- **The cafe airside is a Grindshift**, the city's own chain, lit with its pipeline sign; the travel shop is Wanderwell, airport only.
- **Raccoons ride in moving traffic.** Every driven car has a driver; 38% carry a front passenger and 18% each rear seat; a bus fills about 60% of its window seats. Each rider varies in size (0.86 to 1.08), fur shade and top, fixed per vehicle. Low tier: a vertex-coloured head (mask, muzzle, ears) and instance-coloured shoulders, two instanced draws for a whole street (`content/vehicle/occupants.ts`).

## 16 December 2026: the supermarket, the corner shop and the market hall each fitted their own way (places lead)

- **Restaurants follow-up.** The mall crowd is drawn nearest the camera first (`world/mall/people/nearestFirst.ts`), because the 380-person cap was cutting whole restaurants empty by list order. Warm light is faked, not lit: an additive pool texture under each pendant and on each table, a faint glow on the menu boards, and a dusk band low on the back and side walls (`dining/glow.ts`). Two new merged materials, `warmPool` and `dusk`, so two draw calls for the whole mall, and no shadow-casting lights. Near diners are the full raccoon models; in the software renderer they take about 50 seconds to arrive, which is why the first stills showed the faceted far figure.
- **Aisle Nine is a supermarket, not shelves in a box.** Every gondola has price strips and offer tags, alternate gondolas end in a lit promo end-cap, and there is a freezer island, a bakery counter with its own staff and line, bagging frames and impulse racks at the tills, a trolley bay, basket stacks and bins at the door.
- **The corner shop ('still-open') has its own fit** (`convenienceFit`), not the supermarket's in miniature: a lit fridge wall, two snack gondolas, a counter with a hot cabinet and a coffee machine, a paper stand and an ice chest.
- **The market hall's six stalls are six builds** (`scene/props/kinds/market.ts`): greens under a striped awning, cheese under glass, bread on shelves with baskets, fish on ice over white tile, flowers in tiered buckets, and spice in open sacks. Each has chalk price tags. They are laid out as two along the back and two back-to-back islands, so the walk from the door to the counter stays clear.
- **The shopper who stood in a gondola end** now browses the aisle side of it.

## 16 December 2026: restaurants carry real writing and pictures (lane 3, founder: "make some visible texting in the restaurants")

- **One dining print atlas** (`world/mall/dining/print/`): a 2048 px canvas the twelve restaurants' menus, dish tags, screens, neon lines, door notices, posters and pictures are painted into at build time, drawn through two shared materials (`print`, `printGlow`). Menus show each brand's real dishes and prices from the brand bible (`formatCoins`), in the brand's own lettering family. Two draw calls for the whole mall; about 22 MB of GPU memory with mipmaps. `restaurantFits.test.ts` fails if the atlas ever runs out of room.
- **Every room's own copy** lives in content (`RESTAURANT_LOOKS[].print`): a lit line, a door notice, a poster headline and the kinds of pictures it hangs. The tests hold every line to twelve words and unique to its room.
- **Pictures are painted, never copied**: landscapes, still lifes, cut-out shapes, botanical prints, a dusk skyline, bold bands, posters, and the house raccoon's portrait.
- **Softer furniture**: seat cushions, booth backs, banquettes and table tops use rounded boxes (`RoundedBoxGeometry`, already part of three's examples; no new dependency), one segment per curve, about a hundred triangles each.
- Drinks on more tables (water carafes in the cafe, coffee and tea in the bakery, fizz at the burger grill) and a tall plant in each back corner.

## 16 December 2026 — Lane 2: street life (traffic lights, crossings, markings, cyclists)

- **Every interior crossroads of a district grid is signalled; edge junctions give way.** The founder asked for lights that really work; one signalled crossing per district read as decoration.
- **One 60 s signal cycle** (red-amber, green, amber, all-red per street, then an all-walk stage with a countdown). 60 s divides the sim day, so a light is a pure function of the clock. The poles, the cars, the bikes and the walkers all read one running signal clock written by `CityLife`; the old clock stepped every quarter sim-hour and froze the lights.
- **Cars stop on the painted line** (`SignalNode.stopM` from the road kit), not 8 m into the junction.
- **Market Row's road section carries painted cycle lanes** (parking, cycle, two running, cycle, parking; still 13.2 m) with bicycle symbols.
- **Cyclists are a traffic fleet of their own** on lanes down the cycle bands, under the same rules and lights (`TrafficFleet`). A vehicle ignores a character that keeps its own lane alongside (has a `facing` parallel to it); anyone crossing its path still stops it.
- **Riders are drawn by the far crowd's flipbook**, not a new skinned tier: six cast raccoons carry a baked pedal stroke (two-bone IK to pedals and grips) and a foot-down stop. Bikes are built in the rider's leg lengths so every raccoon fits their bike. The bell uses the bus-bell sample until a bike bell is recorded (placeholder).

## 16 December 2026: accounts are email and password (superseded the same day, see the next entry)

The user chose email sign-up so players can invite friends, message and talk by voice. Decided:

- Anyone can play at once as a guest (Supabase anonymous auth). No wall before the game.
- Sign up with email and password, from the guest account, so progress carries over. Needed for invites, friends, messages and voice.
- Forgot password sends a reset link by email through Resend (Supabase custom SMTP). The confirm-your-email link is sent too, but play is never blocked on it; only messaging and voice wait for a confirmed address, to keep spam out.
- Google and Apple sign-in can be added later on the same accounts.
- Needs from the founder, when we get there: the Resend key and a sending domain, entered by him through the secure form. No hosted Supabase changes without his word.

## 16 December 2026: login first, 4-digit email code, usernames, 10-day sessions

The user's later word the same day replaces the guest-first entry above. Every player signs in before playing, because invites, friends, messages and voice all need a real account.

- Sign up: email and password, then a 4-digit code sent by email through Resend from getroomate.app (domain on the team's Vercel DNS). Codes last 10 minutes, five wrong tries then a new code, resend after 30 seconds, stored hashed, never logged.
- Then pick a username: live availability check as you type, and suggestions offered when it is taken.
- Sign in with username or email, plus password. Forgot password sends a 4-digit code the same way.
- A browser stays signed in until 10 days without playing; then, or in a new browser or phone, the player signs in again.
- Pick-your-raccoon on the landing page carries straight into the game after sign-up.
- Hosted Supabase changes (tables for codes and usernames) are written as migrations in the repo and applied only with the founder's word.

## 16 December 2026: Film 1 visits, next door and across town (Lane 2)

- **Next door is 3C, the Night Nurse.** She is the one neighbour who answers (`building/neighbours.ts`). Her flat is a new interior, `homes/number-14-3c.ts`: warm lamps at noon behind blackout curtains, scrubs on the stand, the first-aid case, and a sideboard of spare lamps. That pays off the lamp running gag from the landlord take ("New lamp. Then rent. Mostly lamp.").
- **The friend is the Boss Lady at Studio 12A, Tern House, Tower Quay.** The visit is the Freeloader's Plan B after the car leaves without him: a cab, the lobby, the lift up, the bell. It folds into the existing story rather than adding a new trip. She has a voice already; the Influencer has none.
- **The Night Nurse speaks with the airport announcer's voice** (warm, polished), so no new voice design is spent. Eight lines cost 321 ElevenLabs characters.
- **Door talk is bubbles with voices, not captions** (`MeetSlotTake.bubbles`), as the founder asked. The two-shots are framed from the corridor side so the bubbles and both faces sit in frame against the doors' wall.
- **The lift ride is the game's cabin on the shared lift machine,** replayed at the film's frame rate (`LiftSet.tsx`). Tern House gets express-car tuning (`TERN_LIFT_TUNING`, 7 m/s), so twelve floors take eight seconds.
- **Meshy was not used:** every prop the visits needed already exists.
- **The AC-remote gag is cut:** it has no beat in any take, and building one is not small.

## 16 December 2026: the user approves technical changes directly

The user said, in the main chat: "I'm the one don't be referring to founder for technical stuffs I'm the one doing it all". The user, in the main session, gives the word for technical steps (database migrations, environment settings, deploys). The accounts migration (usernames and email codes) is approved: apply it to the hosted Supabase project once lane 7's migration is reviewed and tested.

## 16 December 2026: the website in front of the game (landing lane)

- **`/` is a website for a browser visitor; the game lives at `/play`.** `site/siteRoute.ts` picks the surface from the path before the hash router mounts. `/guide`, `/faq`, `/rules`, `/privacy` and `/terms` are reading pages. Any `#route`, the installed app and dev queries still go straight to the game, so no in-game link changes meaning. `vercel.json` rewrites those paths to `index.html`. Why: the founder asked for a premium landing with real pages, and the game's title screen stays the game's own first screen.
- **The landing works held upright on a phone.** It scrolls and reflows in portrait; only the game asks to be turned. Why: people arrive at a website from a link in portrait, and asking them to turn before they have read a word loses them.
- **Two website faces: Sora for display, Manrope for reading.** Both SIL OFL 1.1, self-hosted variable woff2 (no npm dependency). The game keeps Baloo 2 and Nunito. Why: the founder's "clean, sharp, futuristic" asks for a more engineered face than the game's rounded one; logged in `ASSETS.csv` and `CREDITS.md`.
- **Website words live in `site/copy/*`**, not in `packages/content`. The landing's first paint must not pull the 311 KB content chunk; the lazy parts below the hero may read content (characters, flatmate tuning, controls).
- **Website media lives at `/media/`, not `/assets/`.** `/assets/*` is cached as immutable for a year, and stills and clips on a website get recut.
- **The character trait bars read the real flatmate tuning** (`FLATMATES`: tidiness, temper, eat, work, fun). Raccoons that are not flatmates show no bars rather than invented numbers.
- **The FAQ is back** (coordinator, 16 Dec, overriding the earlier "no FAQ"). It is written only from confirmed facts: a page at `/faq` and four questions on the landing.
- **Legal pages are drafts until a lawyer signs them.** Privacy, Terms and Community Rules say so at the top and carry review markers where a fact needs legal confirmation. No address, company number, contact or compliance claim is invented.
- **Website headlines are set in Bricolage Grotesque** (founder's follow-up 4, "fonts too ... high end ... next gen"). SIL OFL 1.1, self-hosted variable woff2, used only through `--site-font-headline`; Sora stays for captions and UI, Manrope for reading. Why: the founder found the thin first line weak against the busy street; Bricolage has the character and heavy weight a display line needs, at 108 KB for both subsets.
- **The hero frame has two cut corners and a light that runs round its edge.** A signature shape for the brand surface; the in-game interface keeps its own rounded panels.

## 16 December 2026: how login first is built (lane 7, accounts; branch `lane7-accounts`)

Builds the entry above. What was decided, and why.

- **One server function, `api/auth/[action].ts`, in the existing Vercel project.** Same origin as the game, Node runtime, beside `api/copilot.ts`. One dynamic route rather than eight files, because every function counts against the plan's function limit. The engine is a new server-only package, `packages/accounts`, built by `pnpm build:vercel` the way Nosy's is. Actions: `status`, `signup-start`, `signup-verify`, `username-check`, `username-claim`, `login`, `reset-start`, `reset-verify`, `reset-finish`. Every body is parsed with zod (`packages/shared/src/accounts.ts`).
- **The account routes hold the Supabase service-role key. This reverses `docs/DEPLOY.md`'s "never paste the service_role key in Vercel", for these routes only.** Why: making an account only after the code is checked (so an unproved address is never an account), and setting a new password from an emailed code, both need the auth server's admin API. The alternative, writing Supabase's own `auth` tables from SQL, is unsupported and breaks between releases. The key is read only in `packages/accounts/src/vercel.ts`, never logged, never a `VITE_` variable; `tools/guards/accounts-secrets.test.ts` fails the build if the client or any package bundled into it names it. Nosy and the game server still never get it.
- **Supabase's built-in email OTP is not used:** it is 6 digits or more and the founder asked for 4. Our route issues and checks the codes.
- **Codes:** `crypto.randomInt`, 4 digits; stored only as an HMAC-SHA256 under a server pepper (`AUTH_CODE_PEPPER`, never in the database) with a fresh salt per code and the purpose and address mixed in. A plain salted hash of 4 digits is no protection, since 10,000 guesses take no time. 10-minute expiry, 5 wrong tries and the code is dead (counted atomically in SQL), a new code after 30 s retires the old one, 5 sends per address per hour, 20 per network address (stored hashed). Each copy of the route also stops bursts from one address in memory. Numbers in `ACCOUNT_TUNING` (`packages/content/src/accounts/tuning.ts`).
- **Nothing says whether an email has an account.** Signing up with a taken address shows the same next screen. The inbox owner gets a "you already live here" email instead of a code, and the route stores a code nobody is told, so the code screen behaves the same. Reset for an unknown address answers the same and sends nothing. Sign-in failures are one line ("That name or password is wrong"). A wrong code is always "That code didn't match".
- **Forgot password is code, then a one-time grant, then the new password.** The code is checked first, so the player knows it worked before typing a password. A 32-byte grant, hashed like a code and good for 10 minutes and 3 tries, then lets them set the password. Setting it ends every other session (`accounts_end_sessions`) and signs this browser straight in.
- **The username is `profiles.handle`**, the column already meant as "the stable public name". Not a new column: two names for one idea would drift. Its check now allows letters, numbers, `_` and `.`, 3 to 20 characters, no dot at either end or doubled, at least one letter. It is unique ignoring case (`profiles_handle_lower_key` on `lower(handle)`) and keeps the case the player typed. Players can no longer write their own handle; only the route can, after the reserved and unkind lists (`packages/content/src/accounts/usernames.ts`, matched through look-alike digits in `packages/sim/src/accounts/username.ts`).
  - **Departure from the brief:** the brief said usernames should be readable only through the check endpoint. Signed-in players can still read each other's handle through the existing `profiles_read_all` policy, because a username exists to be seen (friends, invites, the leaderboard). Strangers (anon) cannot read them, and checking a name needs a signed-in session and is rate-limited. Emails are never readable: sign-in by username is resolved to the email inside the route.
- **Suggestions when a name is taken:** 12 candidates built the way the big apps do it (name plus digits, name plus underscore, name plus one of the game's words: den, flat, snacks, bins, night, paws, mask, couch). One database call says which are free, and the first four are offered as chips. An unkind or reserved name never seeds a suggestion; the game's own names (raccoon, roomie, trashpanda...) are used instead.
- **The ten-day rule** is kept in this browser: a "last played" mark refreshed every minute while the game is visible. On start, more than ten days means sign out (`packages/sim/src/accounts/idle.ts`). A new browser has no session, so it gets the welcome card.
- **Settings the founder should set in the Supabase dashboard** (not done: no hosted changes without his word):
  1. Authentication > Sign In / Providers: turn **off** "Allow new users to sign up". Our route makes accounts with the admin API, which still works; this stops anybody calling Supabase's public sign-up with the publishable key and skipping the code.
  2. Authentication > Sessions: refresh token rotation **on** (the default), reuse interval 10 s. If the plan offers it, set **Inactivity timeout to 10 days** (240 h), so the server enforces the rule too. JWT expiry can stay at 3600 s.
  3. Authentication > Emails: Supabase's own templates are no longer used for sign-up or reset. Leave them; nothing triggers them.
- **Login first, safely:** the game is behind `AccountGate` only when the route reports `ready` (its keys are set and the migration is applied: `status` calls one `accounts_*` function). A deploy that is not set up yet still plays as before, rather than locking every player out on the next push. Once the founder applies the migration and sets the keys, the gate stands with no further deploy.
- **The raccoon picked on the landing page:** the landing page calls `rememberRaccoonChoice(id)` (exported from `apps/client/src/auth/index.ts`). Sign-up sends it with the code, the route keeps it in the account's `user_metadata.raccoon`, and the game puts it on the flat the first time that account arrives on a device where no raccoon was made yet (`applyAccountRaccoon`). It does not write `profiles.character_id`, which belongs to the spin (`20261215020000`).
- **No new dependencies.** zod and `@supabase/supabase-js` (client) were already installed; the server side uses `fetch` and `node:crypto` only.
- **Env vars the deploy needs (Vercel, server only):** `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `AUTH_CODE_PEPPER`. Client (already set): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`. Resend needs `getroomate.app` verified as a sending domain (DNS records on Vercel).
- **After the code review (same day):**
  - **Tries are capped per address per day across every code** (`codeTriesPerEmailPerDay`, 12, through `accounts_tries_today`). Without it, asking for a new code every 30 s buys 5 more guesses each time, and the reset code (which needs no password) could be walked in a few hours. Now an attacker gets 12 guesses in 10,000 a day; a real player who mistypes a dozen times waits until tomorrow, or signs in with their password.
  - **A code is used up only once the work it unlocks has succeeded.** If the auth server refuses the password (`weak_password`), the code still works: the player is sent back to the password box with "That password is too easy to guess" and tries again without a new email.
  - **Passwords are limited to 72 bytes, not characters**, because the stored hash reads 72 bytes and silently drops the rest.
  - **The login limit per name is keyed on the name and the network address together**, so a stranger hammering a name cannot lock its owner out; the auth server's own limits and the daily cap still hold.
  - **The player's address is forwarded to the auth server** (`sb-forwarded-for`) when the key is a secret key (`sb_secret_…`), because otherwise every sign-in comes from a few Vercel addresses and its per-address limit (about 30 at once, 1,800 an hour) would count all players together. The founder turns on IP address forwarding in the dashboard (`docs/DEPLOY.md`). A 429 from it is shown as "Too many tries", not an error.
  - **The gate falls open only on a definite "not set up"** (the route says so, or the build has no route: a bare 404). A blip is asked again three times over about seven seconds, then the gate stands, so a slow network cannot skip login.
  - The username check is added `not valid` and the case-blind index `if not exists`, so the migration cannot fail over a handle written under the older rule.
- **Migration** `supabase/migrations/20261216200000_roomate_accounts.sql`, written, **not applied**. It was checked on a throwaway local Postgres 16 with a stand-in `auth` schema: every function was called, the lockdown holds (anon and authenticated are refused the table and the functions, and players cannot write `handle`).
- **Early access is a confirmed email list, server-side only** (coordinator, 16 Dec). `packages/waitlist` (zod, built to `dist` like `copilot`) serves `api/waitlist.ts`: join answers 202 whether or not the address is new, so the list never reveals who is on it; the mail goes through Resend's HTTP API with no new npm dependency; the database keeps only a sha256 of each token, and the table is closed to every client role (`supabase/migrations/20261216190000_roomate_waitlist.sql`, to be applied by the coordinator). Missing keys answer 503 and the form shows a friendly retry. `RESEND_API_KEY` and `WAITLIST_FROM` are empty lines in `.env.example` for the founder to fill on ROOMATE's own Resend account.

## 21 December 2026: upright is the main hold; no babble; pixel ratio floor

- The rotate card, the orientation setting and the landscape lock are deleted; the manifest says `any`. The founder's order. Phone upright 390x844 is the main target (CLAUDE.md section 3).
- The raccoons' babble no longer plays in the game. Mouths still move with the bubble. The 17 December change that set the voice slider to 0 had muted players' voice chat instead, and is undone. The films' captions, removed the same day by mistake, are back.
- The renderer never drops under a pixel ratio of 1 (17 December had set phones to 1 and 0.75, which blurred the game without removing the cause of the lag).

## 22 December 2026: the transformation; engine stays; two sessions; films paused

- **We stay on the web engine** (three.js, React Three Fiber, Colyseus). The founder's word, 22 December, after asking which engine suits the game. Why: tap-a-link play on phones is where the players are, everything is built on it, and the faults he sees come from how things were built. A desktop release for Steam is this same build in a desktop shell, decided when the game is at the bar. A second repo on a native engine cannot be merged back, because code does not carry between engines; only designs, models, data and rules do.
- **One brief and one look for every agent**: `docs/team/TRANSFORMATION.md`. Daylight and ink, one gold action, compact ink HUD, glow only for the active or earned thing. The landing page's tokens are the seed of the shared tokens; lane `design` owns them.
- **Two cloud sessions, 13 agents, limit 17.** Session A: frame, load, upright (HUD), bodies, landing, media, slop. Session B (session_01M1K9utdNpUoM9hPhTN3Pq5): motion, world, design, commerce, controls, backend. Register: `docs/team/REGISTER.md`.
- **Films are paused** on his word ("pause the video agent until its work is needed"). Nothing deleted.
- **Branch pushes cost nothing on Vercel**: only `main` builds there (deployment list checked 22 December). No preview is ever requested.
- **Order of work**: movement and actions first, then controls and camera, HUD and first screens, then shops and wallet, then one street, one avenue and the airport. More cities, countryside, police scenes and driving wait until the core is at the bar.

## 22 December 2026: going to bed is acted in beats and solved from the body (lane `motion`)

- **Sleep is a sequence, not a tip.** Until today a bed was a standing body rotated flat about its feet with a duvet over all of it. Now `bed-in` (`packages/content/src/clips/bed.ts`) acts the beats (back up to the bed, hop onto the edge, stretch, lean over onto the pillow as the legs come up, curl) and `bed-sleep` is a sleeper on his side, knees up, paws by his face, with a shift every twelve seconds. Getting up is the same clip scrubbed backwards, so he always leaves by the edge he sat on and stands beside the bed. Why scrubbed and not played: the rig already knows how far in he is, so a change of mind half way simply runs back from where he is.
- **Where the body is comes from its own bones, every frame** (`apps/client/src/scene/bedStage.ts`). The held point is his hips while he sits and the middle of his head once he lies; the lowest of hips, chest, head, knees and ankles is rested on whatever is under it (floor, mattress, pillow). Why: nineteen bodies and several bed heights cannot share one offset, which is what left bodies floating or sunk. His head is the biggest thing on him, so once he lies his body slopes from the propped head down to his hips until both are carried.
- **Everything about the bed is read from the rest frame of the bodies contract** (pillow, facing, width, mattress height). No bed dimension is written in motion code, so a remodelled bed needs no change here as long as its anchor stays true.
- **One duvet: the bed's own.** Lane `world` gave every bed's made duvet a node of its own (`BED_NODE`). As he backs up to the bed it is turned back to the foot; from then on the made node is hidden and the duvet is drawn by the rig in the node's own colours, flat while he gets in, then draped over the body he is and brought to his chest with his paw. Getting up it goes back the same way and the made node is shown again. Below the turned edge he is not drawn, so the cloth is smoothed into one ridge along his line and held to his true shape only at the edge. A bed with no such node (a ward bed) gets the same cover in `REST.cover`'s colours.
- **He lowers onto an elbow before his head goes to the pillow, and lies with his face a little up** (62 degrees onto his side), never tipping face first. He sits on the very edge with his knees past it, so short legs hang down the side of the bed, and he sits nearer where he walked up than where his hips will lie when that saves steps.
- **Feet are planted or stepping, never dragged** (`scene/footPlant.ts`): on the way round to the bedside each foot stays where it was put while the body moves over it, then steps in an arc to where the body now wants it; the leg is bent to reach it. Three steps, the hips dropped five centimetres so a planted leg can reach. The same two functions are for any short move of a standing body (the last step to a chair is next).
- **The pillow's height is read from the rest anchor** (`pillowM`, lane `bodies`), with 65% of it left under a head.
- **A body that arrives already in bed is not cut until its model has finished fading in**, and getting up puts a material back only if the mesh still wears the bed's copy. The cut used to be taken from the see-through copies a late model fades in with (`ModelBoundary`), so anybody born asleep (a roommate in bed when the player walks in) got up invisible.
- **A scene's own `sleep-bed` clip is ignored in a staged bed**, where it would lay the old pose inside the new one. The clip stays for the films that play it away from a bed frame.
- `tools/dev/shoot-sequence.ts` and `?motion=` (`apps/client/src/dev/MotionStage.tsx`) are how any action is judged from now on: one raccoon, one object, the page's own clock, tiled stills.

## 22 December 2026: navigation becomes five places

Decided by the coordinator under the founder's delegation ("any big decisions please think of the best way that help the platform").

- The ten bottom tabs, clipped on a phone, become five places with one-word names: **Flat, Me, City, Wallet, Mates**, plus one gear for settings and help. The plan and the five journeys are in `docs/design/JOURNEYS.md` (design lane, session B).
- Why: ten tabs cannot fit a 360 px phone, several named screens that were empty, and the founder scored the first screens 2 to 2.5.
- A label is the title of what it opens. A screen is named for what is on it today ("My week" while only the player is ranked, "Flatmates" until another player can be added).
- Old routes redirect; whoever replaces a screen deletes the old one in the same change.
- Design owns the shell and routes; the HUD lane owns the one key that opens the places over the paused game.
- Build order: first open to first night, then Wallet, then the rest.

## 22 December 2026: one look, daylight and ink (design lane, `t22-design`)

- **One token source and one kit.** `apps/client/src/styles/system.css` (`--rm-*`) and `apps/client/src/kit/` are the shared look every lane builds on; the written rule is `docs/design/SYSTEM.md`. Why a new folder and not an edit of `ui/` in place: the older kit is used by 128 stylesheets and by the HUD session A is rebuilding, and changing it under them would break screens nobody could check in time. Screens move over one at a time; `ui/` and the `--c-*` tokens are deleted when the last one has moved.
- **The game takes the landing page's typeface.** Mona Sans variable, SIL OFL 1.1, one 98 KB file cut wide for display and normal for text. No new dependency: the two font files are the same ones `d21-landing` self-hosts. Baloo 2 and Nunito go when the last screen leaves the older kit (85 KB lighter than today).
- **The surface rule:** ink over the live world, daylight wherever the player stops to choose or read. No third look; the purple loading identity ends.
- **The system has no uppercase label, glass, gradient, nested card, pill badge or outline button**, and `tools/guards/oneLook.test.ts` lets the counts of those in the rest of the client only fall.
- **Tabs hold five at most** (`MAX_TABS`); a sixth throws. Ten bottom tabs is regrouped, not scrolled.
- **Desktop, keyboard and controller are first class** (the founder, 22 December: the web build is also the desktop release): visible focus on every control, one Tab stop per set with arrow keys inside, layouts at 1440x900 that are not stretched phones.

## 22 December 2026: bodies take up room (lane `bodies`)

- **Doors open for whoever may go through them, before he gets there**, stop against a body, and stay open while somebody stands in the way. A locked door stays shut, and one being knocked at stays shut until the knock is done.
- **A knock is a walk to a chosen thing.** It goes through `resolveDrive` like any approach, so a scene or a push on the stick calls it off.
- **One body to a seat, and a cabin seat is 0.74 m wide.** Raccoon heads are wider than a real airline seat, so the seat gives, not the head. The hero car's rear outer seats moved out for the same reason (0.42 to 0.53 m from the middle).
- **Short legs hang.** A sitter's hips are on the cushion and his feet hang if they do not reach the floor. The tail stands beside the hip, never through it.
- **Lying down:** `front` runs from the pillow to the foot, the pillow's height is measured from the drawn bed, and a sofa is got onto from the front only.
- **Brows keep their own colour** on every raccoon. **Flat door numbers** use numerals drawn on a 7 by 5 grid, so an 8 is not read as a backwards E.
- **Graphics tiers never change what is solid.** Collision takes no tier, so two players in one place always meet the same furniture.
- **Two bodies are never in the same place.** Roommates ask for elbow room before they use a thing (`elbowRoom.ts`). Staged scenes are walked once before they play and everybody is given a step aside (`keepApart.ts`). In live play indoors the same rule runs each frame (`makeWay.ts`).
- **In live play only the drawing steps aside.** The mover, the server and the quests keep the true position, so a body can never shut anybody in a room.
- **A passage narrower than two bodies is one at a time** (`packages/sim/src/ai/passage.ts`, tuning in `AI.passage`). The flat's corridor is 0.9 m clear, so two side by side put a head through a wall; the flat is not widened. Whoever came in second steps into the nearest doorway, faces the other, and goes on once they are by. The household always gives way to the player, and nobody waits more than six seconds.
- **A clip that travels is held on its mark.** `carry` and `push` came with up to 2 m of slide in them.
- **A scene's walks go round the furniture.** The typed path is kept where it is clear and routed where something stands in it (`roundTheFurniture.ts`), a mark inside a table is moved to the nearest floor, and `bodiesApart.test.ts` fails a scene that stands anybody in a wall or a table. In a doorway a step aside goes along the queue, never into the frame.
- (Changed 23 December: everyone is 1.09 m and slimmer, faces as modelled.) **Every raccoon is drawn as modelled.** The build in a profile or on a cast member no longer stretches him: size is a camera question. The field stays so old saves load. People in the background may be 5% smaller or bigger, and a child smaller still, by the same amount every way: girth is gone from the crowd.
- **A head is moved by its own joint** (`scene/tailWeights.ts`, `mendSkin`). The rigger gave face skin to the neck and shoulders, so a face slid up to 18 cm on a walk. Mended once at load on all twenty models and their far levels; the files are untouched. Cloth is the other way about: a collar follows the chest, and is told the height of the body it is on.
- **A see-through copy of a material is worn only inside the draw** (`scene/arriveSwap.ts`), so nothing can copy one by mistake. Films and pages stepped by hand show a model on the frame it loads.
- **What is drawn on the floor is solid** if it is 35 cm or taller: `drawnIsSolid.test.ts` asks the obstacles, not the flags, in every interior. A parasol's pole and a pergola's posts are solid and the rest of them is walked under. The flat's bin bag moved beside the counter, because once solid it took the corner sofa's only place.
- **The world's furniture is cut for raccoons, not people.** A raccoon's leg is half a person's, so on a person's sofa the knees reached the edge only when the hips perched on it. Seat 0.30 m high and 0.35 deep, 0.75 wide for each sitter (width is never scaled down: heads are up to 0.84 across), armrest 0.48; bed 0.34; table 0.56 with 0.50 of knee room; worktop and basin 0.60 with everything used within 0.15 of the front edge; stool 0.45 with a footrest at 0.28; door lever 0.62. One table, in content: `REST.seat.cut` and `REST.cutFor`. Feet that do not reach hang toes down; no leg is stretched.
- **A seat says its own size:** `seatMeasure(object, seat)` in the sim gives the cushion's height and how far the backrest and the front lip are. `seatMeasure.test.ts` holds it to the drawn furniture and fails any new seat over 0.34 high or 0.40 deep. Seats built before the ruling are listed there by place and kind, and come off the list as they are recut.
- **A shop's counter stands on its front**, with its keeper behind and its queue along it, in one table (`STREET_COUNTER`), so the crowd cannot be laid through it.
- **The Boss's own map is brought to his approved sheet, not corrected by a light.** His bake was a fifth too light and too grey, and the 0.42 exposure that hid it left his muzzle white. `tools/characters/regrade-to-sheet.ts` moves the picture inside the file to the patches measured in `sheets/boss.json`; no geometry changes, and the untouched files stay in `assets/characters/original/raccoon/`. With a right map he takes neither the exposure nor the shared saturation lift, which had turned him orange.
- **The room's reflected light on a raccoon is 0.15, not 1.15.** At 1.15 it was a grey wash over every colour in the cast.
- **A place is laid out in any size and cut to a raccoon's once, by `cutToSize`** (`packages/content/src/furniture/`): seats to 0.30 m, tables 0.56, worktops and desks 0.60, a bar 0.70 with 0.45 stools. A piece keeps its width and its back where it was, and what stands on it comes down with it. Used by the Overnight, the Mend, the airport, the Forkyard, the plaza, both showrooms and the letting agent. The homes are still to do; the world lane owns them.
- **Everything outdoors gives a player room.** The townsfolk used to stand on the player's own spot at a counter. They keep 0.75 m, and the passers-by, who are walked by a separate rule, now step round the townsfolk too, at walking pace: before, they jumped up to 1.6 m at a corner.
- **Nobody outdoors is inside a building, and the rule reads the buildings** (`packages/sim/src/ai/crowd/pavement.ts`). The planned walks were right; people were pulled off them, catching up with their day in a straight line, carrying a step aside round a corner, or lining up back through a door. `outOfBuildings.test.ts` watches a whole day on two layouts, and a new district with a crowd is one line in its list.
- **The shopkeeper's body is a keeper's only** (`KEEPERS_ONLY`). His apron is part of the model, so two of him chatting by a counter read as two more people serving.
- **A raccoon wears the light of the place he stands in** (`placeLight.ts`): the scene's own sky at its own strength, like everybody else there, so it follows the hour. The painted picture of the flat's walls, which he wore everywhere at a fixed strength, is left for places with no sky. No value per place is needed.
- **A gap within 2 mm of whole counts as whole.** The crowd's last spacing pass ran all 8 rounds every tick over rounding errors; it now takes 2 on average.
- **Crypto Degen's grin is modelled and stays;** nothing is drawn over it, and his brows carry the feeling.
- **Brows rest on the top of a pair of shades with their slant kept,** never drawn across the lens; none is drawn on a hat, hood or headband.
- **A raccoon is measured once for each model, in the first moment of his idle, and never as he happens to be** (`scene/firstPlaced.ts`). He used to be measured a few frames in, tail and arms included, which stood the same raccoon up to 15 cm sideways and 24 cm forward or back of his mark from one load to the next. Every seat, bed and worktop is fitted to that same moment.
- **The cook's paws hold their tools by the everyday lane's grip** (`games/cooking/cookHands.ts`): the knife runs across him and the board is turned to meet it, his left paw steadies, stirs or lifts the pan. His stance is read from the way he stands at rest (`COOK_BODIES`), not from the old idle, whose belly drifts 17 cm in three seconds.
- **Elbow room has the last word on the pavement** (`elbowRoom.ts`, numbers in `ELBOW_ROOM`). Within 14 m of the player walkers step off each other's line in time, whoever stands is walked round, and only where they are drawn moves, by under a metre. Why: townsfolk, passers and queues are walked by separate rules, and stood in one another in a fifth to a half of the frames near most shop doors.

## 22 December 2026: coordinator's rulings of the day

Decided under the founder's delegation; each can be changed by his word.

- **The phone is the one way in.** The top row holds two keys on a small phone, so the phone key stays and its home screen is the five places. Messages and notices live in Mates.
- **No scene in a new player's first moments.** The random scene picker rolled on the flat's first tick with a fixed seed, so every new player lost their keys 13 seconds in. No random scene until the player has walked, 20 seconds have passed and the coach's first two steps are done. Keys that cannot be used dim in place; they are never removed.
- (Changed 23 December: everyone is 1.09 m and slimmer, faces as modelled.) **Raccoons are never rescaled, in creation or in play.** The build choice was a per-axis scale of the model. It is out of creation, and the player and cast draw at authored proportions in play whatever an old save holds.
- **Creation offers only what is real.** The Look step is gone until a worn thing has a real fitted model.
- **Clothing starts with no credits.** A pilot lifts the Banker's suit from his own model onto the player's raccoon. Nothing bought or generated.
- **The old bed stays.** Two rebuilt beds were weaker than the old model, so the old one is split into parts (duvet, pillows) instead. Where an existing model is better than what the shape kit builds, keep and adapt it.
- **One coin mark:** the brand's crown coin, in the kit as `Coin` and `Price`.
- **The camera belongs to the controls lane.** It may pass the flat's outer wall, which fades like an inner one; the old outer-wall clamp goes when that is proven.
- **Old landing media removed** (30 files, 6 MB) from the working branch; `main` still serves its own copies.
- **Two render locks** on the build machine: one for pages that draw the 3D game, one for pages that do not.

## 22 December 2026: one purse, owned by the server (lane `backend`, branch `t22-backend`)

The independent audit found play money living in the browser (`profile.coinsMinor` in localStorage), a second balance in Supabase on a different scale, and a third in each flat's room memory. Decided, with the lead:

- **One purse per player, held by the game server, in the game's own scale** (minor units, 100 to a Coin, `COIN_MINOR`). The Supabase `wallets` table and its `buy_item` and `send_coin` functions count whole Coin and are retired by the purse migration, not converted: nothing live depends on them (`sendCoin` has no caller, the wallet is read only on account screens).
- **Every earn and spend is a ledger entry the server decided.** The client sends what it wants (`item`, `chore`), never an amount. The amount comes from a pure rule in `packages/sim/src/purse/` (commerce owns the rules; backend owns the server, the wire, the store). Each intent carries an id made once per press; a repeat returns the first answer and writes nothing.
- **Buying and owning are one write.** A rule's `grants` go into the player's owned items in the same store write as the entry, so a purchase cannot take the money and lose the item.
- **Guests get a server purse keyed to this browser.** `POST /purse/guest` mints an id and a secret, kept in the browser; the server stores only a hash of the secret. Not Supabase anonymous auth for now: that needs a change on the hosted project, which nobody applies without the user's word. Signing up moves the guest purse into the account once.
- **Offline: browse, do not spend or earn.** No queue of offline spends: a queue is a second ledger on the device, which is the fault being removed.
- **The one-time claim of a browser's save is capped at what an honest player could have earned, and the cap is computed, not typed.** (Corrected the same day: the first entry here said 5,000 Coin, which against a 320 start rewarded editing the browser about fifteen times over.) The cap is `honestClaimCapMinor()` in `packages/sim/src/purse/claimCap.ts`: the starting purse plus seven days of a full house of chores and the day bonus, read from the economy tables, with a test. Corrected again the same day, on the lead's word that an honest player also works: the week now includes the day's two proper shifts (`WORK.shiftsPerDay`) at the average of `SHIFTS[].payMinor`, plain pay. Left out on purpose: the quality and roster bonuses, and odd jobs, which a day holds instead of shifts. Today the tables come to 4,846.69 Coin. **That is close to the 5,000 that was thrown out**; the difference is that it now follows the wages and has a test, so if it is still too generous the place to change it is `PURSE_SERVER.claimDays` or what counts as an honest day, not a typed figure. The browser states what it holds; the server grants the lesser, once per player, and the ledger line records both figures, so any claim above the start is on the record.
- **The claim carries the wardrobe as well as the balance, and is switched off until it can.** Owned things the catalogue sells are carried over at no cost, one of anything owned once, what was worn put back on. The server refuses the claim without using it up unless `PURSE_CLAIM_OPEN=1`; that is set only when the client sends the whole save.
- **The purse owns the ledger, not the rules.** Buying from the catalogue is commerce's `buyOnce` in `packages/sim/src/items/till.ts`; the server stores its `Till` whole and has no purchase rule of its own. `packages/sim/src/purse` keeps earning rules and the claim cap only.
- **Two ways in, one handler.** A room message while in a room, HTTP outside one, both through the same zod schemas in `packages/shared` and the same purse methods.
- **Every entry is idempotent for ever.** The intent id of every ledger line is kept and never trimmed, in the file store as well as, later, Postgres.
- **The room-memory purse is deleted,** not left beside the new one. A client that names no purse gets pocket money for the visit only, which can be given only to another visit: walking in and out mints nothing that lasts.
- **What this does not make true.** The world still runs on the device, so the server prices a chore and limits how fast earning is believable (once-keys and an hourly ceiling); it does not see the chore done. That closes only when chores run on the server.
- **Why HTTP routes on the game server and not room messages:** the shell is often in no room, a purse must survive changing rooms and processes, and a request with an id is the simplest thing to make idempotent and to scale behind a load balancer. The room mirrors the balance for other players to see.
- **Guest and offline, settled by the lead the same day:** everyone, guests included, gets a server purse keyed to an anonymous identity the device keeps; signed in but offline is read only, with the same intent id resent on reconnect; a device purse exists only in a build with no server at all, labelled, never able to send coins, earn shared rewards or appear on anything shared. Depends on the game server's address being set in the live build (`server.json` ships empty; `VITE_SERVER_URL` is not visible from the repository).
- **An intent id reused for a different thing is refused (`mismatch`),** not answered with the first receipt, following commerce's `buyOnce`.
- The shared page for all of this is `docs/team/purse-contract.md`.
- **The spin is decided by the game server,** for accounts and guests alike, kept with the purse record. It replaces two layers: the database's `character_spins` functions, which only their own test called, and the deal made on the device, which is the one players met. The commit and reveal are unchanged, so the device's `verifySpin` still checks the answer. The device deal and `lib/spin.ts` are deleted by whoever owns the spin screen when it calls the server.
- **A gift is one write.** The giver's record takes the coins and records them as owed to the taker in the same write; the taker's line is written after, marked with the transfer's id, and the debt cleared. No refund path. Tested by killing the store between the two.
- **The purse migration drops nothing.** `supabase/migrations/20261222120000_roomate_purse.sql` adds `purses` and `purse_ledger` with row level security on and no policy, reachable only through two functions granted to `service_role` and a no-login role `roomate_game`. It has never been applied to the hosted project. Which credential the game server uses is not decided: `docs/DEPLOY.md` keeps the service-role key off the game server's host, so it needs the user.

## 22 December 2026: only things with real art are sold (commerce lane)

- **Decision.** A thing is on a shelf only when `hasArt(itemId)` (`packages/content/src/art.ts`) is true. The flag is derived from the model registries and never typed beside an item: the placeables registry for things that stand in the flat (a row marked `standIn` does not count), `WORN_MODELS` for things that are worn, `FOOD_MODELS` for food and drink (filled from the shared `props/food` registry when media lands it).
- **Why.** The coordinator's ruling: better thirty real things than 548 bowls. The shop was a list of stand-in pictures, and every worn thing was boxes and spheres that read as a bug on the raccoon.
- **Effect today.** The shop lists 28 things: furniture, homeware and plants. No worn thing and no food is sold anywhere. Worn things are also refused at every counter (`forSale`). Owned things stay owned; worn things stay worn.
- **Not decided here.** Food still sells at street counters and through the larder's recipe list, because taking it away would leave hunger with no answer until the ten first-day foods land. The lead rules on that.
- **One price.** `priceOf(itemId, multiplier)` in `packages/sim/src/items/price.ts` is the only place a price is worked out; shelf card, counter tag and receipt are tested to agree.

- **The claim cap is three sim days, not seven** (the coordinator's ruling, 22 December). `PURSE_SERVER.claimDays` is 3: the starting purse plus three days of four chores, the day bonus and two average shifts, 2,260.01 Coin on today's tables. Why three: the cap has to cover a real early tester's honest balance, not a week of maximum play, and it is play money with no cash value. Same function, same test. The claim stays switched off until the client sends the whole save and the mirror is in.
- **22 December 2026: `pg` 8.23.1 is added to the game server** (and `@types/pg` 8.23.1 for its types), the first new dependency of this work. Why: the purse must be kept in Postgres before a second server process can run, and the game server must connect as a database role of its own rather than hold the service-role key, which rules out the REST interface the other server code uses with a key. `pg` is the standard Postgres client for Node, with no native build step. The store is written against a one-method interface, so the library is used in one file (`apps/server/src/purse/postgresStore.ts`).
- **The game server's database credential is a least-privilege login role,** a member of `roomate_game`, which can execute `purse_read` and `purse_write` and nothing else. One variable, `PURSE_DATABASE_URL`. Creating the role on the hosted project is the founder's step (`docs/DEPLOY.md`, "The purse").
- **Coin between players moves through the purse** (`Purse.give`, one write), not Supabase's `send_coin`. Guests can send and take Coin; a visit's pocket money cannot. A token in the intent is no longer read: who pays is the connection. The server's Supabase link is now used only to ask who a signed-in player is. `send_coin`, `buy_item` and `sell_item` are still called by client files (`lib/economy.ts`, `lib/wallet.ts`, `screens/account/LiveShop.tsx`, `net/play/SendCoinSheet.tsx` reads the old shape); the migration that drops them follows the deletion of those files, which are commerce's.

## 22 December 2026: nobody's first second is a comedy scene (HUD lane)

- **Alone, no random scene starts until the player has walked, played 20 seconds of this visit and finished the coach's first two steps** (`COMEDY_TUNING.arrival`, `game/arrival.ts`). The director does not roll at all before then; its first look comes at least 3 sim minutes later, at a minute drawn from the flat's seed. Promised scenes keep their own hour but wait out the 20 seconds too.
- **Why it happened every time:** a player's flat used the fixed seed `flat-3b`, so the 30% roll on the first tick gave the same scene in second 0 of every new session. A player's visit now draws its own dice; the comedy seed is kept in the flat's save. Tests and previews still name a seed.
- **While an answer is owed the HUD dims in place**: a press on a resting key nudges the sheet, he slows to a stand, world prompts step out, pause stays live, and the sheet says how long before the game answers for the player.

## 22 December 2026: standing at rest is each raccoon's own clip (lane `motion`)

- **The generated idle is no longer what a raccoon stands in.** It holds the arms out from the sides with the palms forward on every model; three of the cast had a stance laid over it and fifteen did not (the founder's sheet of the eighteen). Each character now has an authored standing clip (`packages/content/src/clips/standing.ts`, `standClipFor(id)`): arms down, weight on one leg, breath baked in, and what his paws do when he has nothing to do with them (the Banker's behind his back, the Nurse's clasped, the Gym Bro's off his lats). Authored from the bind pose, so it is the same on every rig, and built the first time it is played.
- **The rig and the shared stage both play it** (`CharacterRig.tsx`; `scene/studio/RaccoonStage.tsx`, which the creation screen, the character test and the kit's stage mount). The weight that moves from foot to foot, the look round and the eyes stay the life layer's, over the top. `STAGE_POSES` and the spine stabiliser are now only reached before a body is measured and in the street crowd (`CrowdNear.tsx`), the portrait tool and the model viewer; they go when those are moved over.
- The debug read-out still says `idle` for a body at rest, whichever clip that is.

## 22 December 2026: a slept-in bed stays slept in (lane `motion`)

- **The cover is the bed's own duvet, found by its node name** (`BED_NODES.duvet`, the flat's bed cut into `frame`, `duvet` and `pillow-1` by the world lane). While a sleeper's cover is drawn the made duvet is not, and the flat sheet the world lane laid under it shows where the cover is turned back.
- **What is turned back lies folded on the rest**: a doubled, creased layer at the cover's edge, deeper and thicker the more of it is turned (`REST.cover.turned`), and gone once the cover is up at his chest. Before this the turned-back part simply was not drawn.
- **Getting up, the cover is not put away.** He pushes it down past his hips and it stays there; when he is gone the cloth is handed to the bed (a mesh named `slept-in` in the bed's own group) and the made duvet stays hidden. The next sleeper takes it from where it was left. Nothing makes a bed again yet: that is a chore to build, not something a bed does by itself.

## 22 December 2026: districts are built from a kit, and Tower Quay is the first (districts lane)

- **Decision.** A district is data: a `DistrictKit` (`packages/content/src/districts/kit/`) of building styles, ground, furniture, signs, trees, light and people, plus a plan of roads, plots, towers and hand-made hero places. The client builds it with `KitStreet` (buildings with real depth: window reveals, sills, cornices, fitted shopfronts, lit rooms), `KitRoads` (the road kit) and a scene of its own for the heroes.
- **Why.** The founder asked for a very big, furnished world at 8 of 10. A thousand hand-made places cannot be built or drawn; a small number of kits with hand-made heroes can, and each district keeps an identity because its kit differs.
- **Tower Quay is open.** It is reached by a journey from the map, not yet by a road from Market Row. Its place in the tree (`mainland/riverside/tower-quay`) is the one the layout and Tern House already used.

## 22 December 2026: districts are built from a kit, and Market Row is the first in the game (districts lane)

- **Decision.** A district is data: a `DistrictKit` (`packages/content/src/districts/kit/`) of building styles, ground, furniture, signs, trees, light and people, plus a plan of roads, plots, towers and hand-made hero places. The client builds it with `KitStreet` (buildings with real depth: window reveals, sills, cornices, fitted shopfronts, lit rooms), `KitRoads` (the road kit) and a scene of its own for the heroes.
- **Why.** The founder asked for a very big, furnished world at 8 of 10. A thousand hand-made places cannot be built or drawn; a small number of kits with hand-made heroes can, and each district keeps an identity because its kit differs.
- **Tower Quay is still being built.** It is made from the same kit and stays `listed`, so the map draws it dimmed and nobody can travel there until its weight and its winter are done.
- **Seats are cut for raccoons** everywhere the kit builds one (bench 0.30 m, table 0.52 m, counter 0.78 to 0.80 m), by the coordinator's ruling.
- **Budget.** A district may cost 150 draw calls and 300,000 triangles in view on the mid tier (`DISTRICT_BUDGET`), the frame lane's numbers. The kit merges per material and drops detail past 70 m.

## 22 December 2026: a rough model is not sold, and clothes fit by character

- **A thing whose model is too plain to charge for leaves the shelf.** The founder's ruling, through the lead: "An item without a real render is NOT on sale. A faceted cone for a lamp must not reach a till." A placeable row can now be marked `rough` (the right thing, drawn too plainly) beside `stand-in` (drawn as something else); `fitToSell` is what the shelf and the till ask, and `hasOwnObject` still gives an owned thing its picture. Seven rows are marked today: three lamps and four rugs. They stay owned and stay where they stand. The list for world is `docs/team/commerce-shop-art.md`. Why a mark in the registry and not a list in the shop: the till on the server asks the same function, so nothing can be bought by naming its id.
- **A garment fits a list of characters, not a range of girth.** Garments proved that builds are no longer applied to bodies and that what breaks a fit is the model itself (long fur, an apron of its own). `WORN_MODELS[id].fits` is `{ models: CharacterId[] }` and the check is `fitsWearer(itemId, characterId)`; `fitsBuild` is deleted.

## 22 December 2026: the landing, round two (lane `d22-landing2`)

- **Places are shown best photograph first.** Fairlight Square leads, then the glass house, the mall and the station (graded, nothing painted), then the ones waiting to be shot again, then the unphotographed. Why: the media lane's ruling, and the strip opened on a place with no picture.
- **A place with no photograph keeps its frame and says so.** No stand-in picture and no hidden card.
- **The landing gained a stop at 10:00, "A day, in theory".** It uses no pictures on purpose, so it cannot fall foul of the picture rule, and every figure in it is tested against the game's tables.
- **The hero was not touched.** It is a layered composite on the record as retouched; rebuilding it round a single clean frame waits for that frame, so no second code path was written for a picture that does not exist.
- **No quiz, trailer or new character picture this round**: new close-ups of the cast wait for the Boss's colour fix.

## 22 December 2026: the goods on the shelves (lane `d22-goods`)

- **Shelf goods are built in code, not downloaded.** Route B for everything that fits on a shelf. Why: no money and no sign-up are allowed, a built model takes two to four colourways for nothing, weighs no bytes on the wire, and shares the game's materials, which a downloaded scan does not. Route A stays open for furniture-sized things.
- **One registry, one kind for each good.** `GOODS_PROPS` in `packages/content/src/props/goods.ts`, kinds `goods-<id>`, registered in `BUILDERS` beside the food. Sizes and triangle counts are measured from the makers and written by `pnpm goods:measure`; the test fails when a maker and its row disagree.
- **No new shader program.** Labels are a new surface, `goods-print`, on the same lit material as the food's `print`, with a second 1024 px sheet. Cost: one more texture and one more draw call for each merged group.
- **Budget: 2,000 triangles near, 300 across the shop** (the game's `prop` lod0 and the food's far limit). Why not the 1,200 of a small prop: a round thing near the lens needs 20 to 26 sides to show no facets, and a shelf shows only its front row in full.
- **A bay is merged, not instanced.** All the stock on a bay becomes one mesh for each surface (five draw calls for the bay and everything on it); rows behind the front use the light models. Why: instancing would cost a draw call for each distinct good and colourway, and a bay holds about thirty.
- **Labels are ink on white, tinted by the part's colour,** so one label serves every colourway. Brands are the game's own houses (Aisle Nine, Nestwell, Late Bloom); nothing real is named.

## 22 December 2026: the coordinator's rulings of the day (main session)

Made under the founder's delegation (CLAUDE.md §0) after his messages of 22 December (`docs/refs/chat-prompts/2026-12-22-big-universe-generational.md`). Each has its reason.

- **Order of work now.** Movement first (walking, sitting, sleeping, hand-held actions), then the rebuilt home, then the world's places and districts, driving, the first screens and the HUD. Films stay paused. Why: his words, "the biggest problem is character movement and actions", and the rooms at "1.2/10".
- **No retouched game pictures.** Allowed: camera, time, weather, posing, removing a set object, noted extra lights, cropping, one even grade. Not allowed: painting, compositing, darkening one character, resizing characters, switching off face parts. `apps/client/src/site/media/pictureRecord.json` and its test hold the record; the re-shoot list only shrinks. Why: the hero was scored 8.5 on a composite.
- **A shot waits for the world, never for seconds.** A stills tool waits for the world-load stage `ready` and a seated skinned mesh. Why: early shots produced the "missing raccoon" pictures.
- **Numbers are measured.** A size on screen comes from the posed outline, a slide from the clip, a count from a test. Never pixel-counted from a picture, and never a phone figure without a phone.
- **Standing rule for every lane.** Re-read your own diff before a push; every bug fix has a test the old code fails; your own mistakes are reported at once; "done" needs a picture looked at or a spec run on the tip; "seen" means seen on the stage. Why: his words, "stop making mistakes ... always cross check".
- **Play camera.** Upright default: the raccoon is 20 percent of the screen height, pinch 16 to 30, remembered (`CAMERA_SUBJECT.presets` on `t22-controls`). The founder is shown 20 beside 25 and picks. Why: "this character still look big", and the recommendations lane found the same. Models are never rescaled.
- **The world is cut for raccoons.** One table in content (`REST.seat.cut`, `REST.cutFor`), measured against all 20 bodies: seat 0.30 high and 0.35 deep, 0.75 wide per sitter, armrest 0.48, bed top 0.34, table and desk 0.56 with knee room 0.50, worktop, island and basin 0.60 with things to reach within 0.15 of the front edge, stool 0.45 with a footrest at 0.28, door handle 0.62. Height and depth are scaled, width is not. Feet that cannot reach hang toes-down. A guard fails a seat over 0.34 high or 0.40 deep without a named exception.
- **The home is rebuilt from scratch as Loft 3B** (`docs/design/LOFT-3B-PLAN.md` on `t22-world`): 26 by 18 m, the player's own room added, kit first (wall treatments per room, ceiling per interior, lamp pools, rooms drawn only in view). The first proof is the living room alone at 8 or better; the old flat stays until the switch, behind a flag, and for the films. The second home is a different type (a townhouse with stairs) on the same kit.
- **No place may look like the rejected sheet.** Every area (roads, malls, station, beach, shops) is rebuilt view by view to 8 or better, first view shown alone before the rest. Districts are built from kits plus hero places; quality over count.
- **Walking.** Sim speeds stay (2.2 and 3.6 m/s). Full stick is a trot, light stick a stroll; legs are driven by ground really covered from stride data measured per raccoon; turns are stepped. Measured before: 79 to 96 cm of foot slide per step. Lane `d22-walk` owns locomotion; `motion` keeps standing, sitting and sleep.
- **Faces stay in the shader.** Look and react come from a head and neck turn with the eyes leading, ears and tail on their own bones, and one "notice" queue. No face bones, no extra quads. Why: weeks of work on approved models against two days.
- **One action system** (`docs/team/action-contract.md` on `t22-motion`): approach, align, enter, hold, leave, with cancel; the server holds the seat. Hand-held actions (`d22-everyday`) are its first customer.
- **The Boss's colour.** Room light on raccoons 1.15 to about 0.15; his texture regraded to the approved sheet by a deterministic tool with the original kept, then the 0.42 grade removed. Anything derived from raccoon colours is frozen until then.
- **Clothes.** A garment is sold only to models it is measured to fit (`fits: { models }`), and released only after clean stage sheets standing and walking and two seated frames on three body types. An empty shelf is better than a bad garment.
- **Goods.** A shop tab with nothing fit to sell is hidden. Lane `d22-goods` makes the catalogue's missing models (333 of 354 had none) from CC0 sources and a hand-built kit; no paid generator without the founder's word.
- **Shader programs.** The load lane owns one material factory per family and a guard on the street's program count (154 measured, aim 100 to 110), and warms programs in slices behind the loading card.
- **Shared flatmates** are built server-first behind `ROOM_SERVER_FLATMATES` (off). The backend lands last.
- **Budgets kept.** `crowdNear` stays 8; the HUD covers at most 35 percent upright and 55 sideways; a media street shot may hold the render lock six minutes.
- **Disk.** New worktrees are sparse (no `docs/screens`, no `docs/refs`); finished, clean, pushed worktrees are removed; no frame dumps are committed.
- **Still the founder's alone:** pushing to `main`, any deploy or preview, spending money or credits, the game server's host, a new logo, which Rider picture is right, the Boss's chain.

## 22 December 2026: how a raccoon sits (lane `motion`)

- **He slouches, because a straight back cannot reach.** With his knees past the front edge of a seat 0.30 high and 0.35 deep his hips stop short of the backrest. His pelvis rolls back until his own back meets the drawn slope (20 to 50 degrees in upholstery, up to 14 on anything firm), his spine gives back three quarters of it joint by joint so the small of his back fills the gap, and his head comes level.
- **The lean is worked out per body from a measured table** (`SEAT_SPINE`), never one angle for everybody, and no body is rescaled.
- **Sitting down takes 2.1 seconds and getting up 1.5**, 0.7 when he has already been sent somewhere. It was 0.6 and 0.45, which was a slide.
- **How long an action takes is one table**, `ACTION_SECONDS` in content (`enter`, `leave`, `leaveHurried`), for the body and the server alike. Sleep is in it too.
- **The cushion gives.** Upholstery's own material is pushed in and darkened where he presses (hips, thighs, back, a resting paw): one shader variant compiled with the furniture, no mesh, no texture, no draw call, and nothing run while nobody sits (`scene/seatDent.ts`).
- **A folded tail is a short curl on the seat beside his left hip**, not up his back: the grey patch at the shoulder in the founder's picture was the tail through the shirt. One set of numbers (`FUR_LIFE.tuck*`) suits all twenty on a sofa, a chair, a bench, a stool and between a plane seat's armrests.
- **What places a staged body runs after his clip**, called by the body itself. The rig joined the frame loop before the model did, so a clip could overwrite planted feet.
- **Taken from `d21-bodies`, not merged:** the open sofa's model and data, `REST.seat` and `REST.cutFor`, `seatMeasure.ts` and its test, the seat part of `rest.ts` and `restFit.ts`, and the sofa points in `kindPoints.ts`. The glass house's two sofas now have their stand point on the floor in front of them.

## 22 December 2026: creation's hall is lit by one lamp (lane `design`)

- **The hall is a real set with one real shadow.** A lamp on the landing lights it through the doorway; the wall, the boxes and the raccoon stand in that light, so the bright shape on the boards is the door's and the long dark one is his. Why: light that was painted on never reached him, and the picture had no direction. One 1024 shadow map, and only a stage with a built place has it.
- **The set has its own lighting function** (`moveInMaterial.ts`), apart from the scene's lights. Why: those are measured against the approved sheets, and the set must neither change them nor be washed out by them.
- **A raccoon's edge light comes from beside him, never from straight behind.** Lit from behind, the turned-under tips of his fur show as a dotted line round every tuft.
- **Keys over a stage are glass** (`variant="glass"`), a chosen tile is lifted ink in a gold ring, and a tab's bar is gold.

### 22 December 2026, later rulings (coordinator)

- **The level.** Every view is scored on the eight lines of `docs/design/THE-LEVEL.md`; the lowest line is the score; under 8 is not rolled out. The founder's target is 9.
- **One motion and surface language.** The `--rm-*` tokens, with the HUD's values: press 90, state 140, enter 260, exit 180, tall enter 360, tall exit 240, scene 520, reveal 460 ms (760 until 23 December). Reduced motion is 0 ms, but a spinner or a running bar still turns, because it says "working".
- **Driving.** The courtesy car at the home kerb is free. Bumps never hurt and never cost money. A raccoon on foot is never driven through. A driven car is a hold on its driver's seat: no new network message.
- **Built places come into play** in this order: mall, station, Lampside, Gull Point, airport, the Mend. A view is at most 150 draw calls; inside a building at most 300,000 triangles, a street about 350,000.
- **Clothes are released** only after a clean close sheet, standing and walking, on every listed model, and seated on three body types. Order: suit, denim jacket (its own `outer` slot), T-shirt, trousers, shoes.
- **Shop goods** roll out from the code-made kit: 2,000 triangles near, 300 far, no paid generator.
- **Sending Coin is off by default** (`VITE_SEND_COIN`) until the two-guest test passes.
- **Loft 3B** is approved with the player's own room and a gallery at least 2.6 m wide; the living room alone must reach 8 first.
- **Who builds which district.** The district lane: Market Row, Fern Close, Tower Quay. The new-areas lane: the Green, the Waterfront, Silk Walk, the Old Lanes, Hillcrest, Larkhill, Linden Gate, Ring Road. The places lane: Lampside and Airport Edge.
- **What stands on a faded piece of furniture fades with it**, by the same amount.
- **A walk-to stops within 20 cm of its spot** and gives up only on time he was really being walked.

## 22 December 2026: furniture in front of the lens goes whole (lane `controls`)

- **A piece in the way of the low indoor camera is cleared whole, with everything that stands on it, over 200 ms.** The tube that cut a curved hole through merged furniture is off under that camera. Why: at the cooker it sliced the long counter and left the board and the bottles in the air. Each merged piece has a slot in one small texture, so this costs no draw call and no material.
- **`standingOn` in `props/wallMounts.ts` is the one answer to what stands on what,** by where a thing is and with the footprint turned; there is no list of kinds to forget one from.
- **The follow camera has almost no slack along the line to the lens** (0.05 m; 0.34 m across the screen as before). Why: slack in depth is his size, and it made the ruled 20 percent read as 22 to 23.
- **A wall ends at a line, not a strip of dots:** the fade band is 3 cm. The lens may stand 0.2 m under a ceiling, so the farthest zoom is a true 16 percent under 2.8 m.
- **The 20 beside 25 percent pair is one held instant shot twice,** so only the framing differs. The founder picks; the default stays 20 until he does.

## 22 December 2026: the view out of doors (lane `controls`)

- **An outdoor framing is chosen by where things land in the picture,** per kind of place: on a street the horizon 37 percent down, him 20 percent tall with his feet at 66 and a little off the middle; in a square 36, 19 and 64. The lens is worked out from that, so it is the same picture at every playing size.
- **The view follows the street, not his face,** and by metres walked, not by the clock. Why: a raccoon at a shop window was a picture of a shop window, and a view that follows how he is turned moves while he stands.
- **The first look at his face is for rooms.** Out of doors the first thing to see is the street.
- **Nobody is drawn across the bottom of the picture,** rather than drawn as a ghost.

- **Ears and tails move in the shader** (corrects "ears and tail on their own bones" above): all 20 raccoons, near, far and crowd, have 28 joints and no ear or tail bone. One shared bend, written by the walk lane, trails the tail when he moves and lays it beside him when he sits. The approved models are not re-rigged.
- **Outdoors has its own framing**, as data per kind of place: a lower camera with the horizon about 35 to 40 percent from the top, settling along the street. Rooms keep theirs. The player's own drag always wins.
- **Turning back on himself** he brakes, plants, then swings round (`MOVEMENT.pivot`); the speeds do not change.
- **Coin gifts between players are hidden, not refused,** while sending Coin is off.
- **Work pays a fixed wage.** The server cannot see a game being played, so no Coin rides on a score a phone reports. Skill earns the best score, a stamp and standing at that job, which opens better shifts. Wages move from the device to the server behind a switch, one payment per run.
- **An activity is offered only when it can be played.** The 22 December audit (`docs/team/t23/games.md` on `t23-games`) found 15 of 17 activities out of reach and every game at 3 or under. They stay hidden until each is a real game of 40 to 90 seconds, then get a desk where they belong.
- **One finger system:** the joints in `scene/handheld` (everyday lane), for every hand, held or empty.
- **Sheets over play follow the clock** (`ground="clock"`): daylight in the day, ink from 18:42 to 06:12. Full screens stay on daylight; creation stays on ink, as a stage over a live scene. The city map turns with the hour.
- **One coin:** the kit's R. The crown stays in the wordmark, which is the founder's.
- **A cut-out of a real render may be page art** on the landing page, recorded, never captioned as a game scene.

## 22 December 2026: the home kit, and Loft 3B's first room (lane `world`)

- **A home on the kit says so with `shell`** (`InteriorDef.shell`, `packages/content/src/interior/shell.ts`): its ceiling height, beams, light by the hour and lamps. `Apartment` hands such a home to `scene/home/HomeInterior.tsx`; every other interior is drawn by the old path, untouched.
- **Walls are finished face by face.** `wallFaces` cuts each wall where a room begins or ends and gives each side to the room that sees it, so two rooms wear different treatments on one partition. Treatments are data (`WALL_TREATMENTS`).
- **Rooms are drawn only in view.** `roomsInView` passes the camera's view through the doorways of the plan. A room is built the first time it is seen.
- **Real light in the home.** One shadowed key through the windows and at most five lamps with no shadows, always the same number, because the count is compiled into every shader. Everything smaller is a feathered patch in one draw. The clock's sun is off in such a home; its fill is kept in part.
- **Raccoons in such a home take 0.15 of the painted room reflection**, as ruled, and are lit by the room's lamps.
- **The loft's body-touched pieces are built in code**, not scaled models: a 0.30 m seat needs its own proportions, and merged parts cost one draw a surface.
- **`loft-3b` is the home's stable id** for the map and for links. It is not in `INTERIORS` yet: the flag is `HOME_FLAG` (`homes/loft-3b.ts`) and the preview is `?room&home=loft-3b`.
- **The loft's living room is double height with a book gallery.** Why: the founder asked for very huge rooms; height is what an upright phone can show of size. The gallery is not walkable until the sim has a second floor.
- **The fire is a shader, not shapes** (`scene/home/HearthFire.tsx`): flame, sparks and the hearth's glow in one draw, so it costs less than the cones it replaced and never repeats.
- **`loft-3b`'s address is `LOFT_UNIT`** (`.../number-14/f3/loft-3b`), with its place row in `LOFT_PLACE`. Neither the place list nor `INTERIORS` holds it while `HOME_FLAG.live` is `flat`, so nothing can offer it early. The flag has three states: `flat`, `alone` (players on their own; a shared flat keeps the old one until the server serves `loft-3b`) and `everyone`.
- **The loft's shadows are kept between frames** (`useStillShadows` in `HomeLamps`): its furniture never moves, so the key's map is drawn again only when the hour turns the light. That paid for two more places in the room.
- **What a frame of the home may cost is data by device** (`HOME_BUDGET`), and `tools/world/shoot-home.ts` fails a still over it. The numbers are guesses until a real phone runs the room.
- **In a home on the kit a near wall ends in a clean line**, not a band of dots: the dots showed as a ragged seam where a faded wall met a beam that stays. A second seam, down the doorways, was two rooms' linings drawn in one plane; each now stops at the middle of its wall.
- **Nothing the player should see stands on the line from him to the lens.** The game clears furniture that hides him, so a chair placed there is a chair nobody ever sees.
- **The cat's wool game belongs to the home** (`HomeShell.cat`), so she is in the game and not only in the preview.
- **The loft's kitchen has a chequered stone floor, navy joinery, green handmade tile and a copper hood.** Why: every room of this home is to look like a different room, and the living room is brick, brown and teal.
- **A home's few real lamps move between its rooms in the dark.** They go down, move and come up, so the number compiled into the shaders never changes and no lamp is seen to jump.

## 22 December 2026, midday: camera, names, needs, winter light, the long walk home

- **The player stands at about 20 percent of the screen's height**, indoors and outdoors. Why: the founder said the character still looks a bit big; a pair sheet at 20 and 25 percent showed more of the room at 20 with nothing hiding him. Models are not rescaled. He can still ask for 25.
- **Residents carry their approved names** (the Caretaker, the Cook), and no flatmate's model plays a stranger. Personal names only on his word.
- **Needs change through the running flat, never around it.** The flat keeps its own copy of hunger, energy and the rest, so a screen that writes them from outside is undone a moment later. Every screen that feeds, tires or cheers uses `awayNeeds` (see `screens/larder/feltInFlat.ts`).
- **No scene starts on a player who is doing or walking to a chosen job.** One exception: the 3am scene may wake a sleeper, because it is written for that and gives the lost sleep back.
- **The long walk home is always free.** From anywhere in the city to the flat, costing time and no Coin, shown as a journey. Nobody can be stranded.
- **Winter light on the clock:** gold from 15:30, lamps 16:39, last sun 17:14, full night about 18:45. Before, it was night by 18:00 and most play was in the dark.
- **Pay follows what the server counts** (shifts done at a place), never the phone's word on how well one was played.
- **The landing headline is "Someone ate your breakfast."** with one line on what the game is and Play. The top picture may later move as a quiet loop; the three films stay paused.
- **The Waterfront is built by the districts lane** (session E), after the weights of the station quarter, Tower Quay and the coast. The areas lane (session D) goes from The Green to Lampside. This replaces the earlier line that gave the Waterfront to areas and Lampside to the places lane, which keeps the mall, the station's inside, Gull Point beach and Airport Edge.
- **Worktops at 0.60 m in new homes, and a step stool everywhere else.** Measured easy reach is 0.41 to 0.60 m by body, while the kitchens built so far stand at 0.92 to 0.94 m. He hooks out a stool, hops up and works from there. One rule fits every home and every raccoon.

## 22 December 2026: hidden sending, and no thin shelves (lane `t22-commerce`)

- **What `VITE_SEND_COIN` hides.** Off: the coin key beside another raccoon and its sheet, the four gifts (they are Coin), Send and Ask in the Jar (their old links open the Jar), requests to pay and the roommates' daily asks, the two Den settings about who may send or ask, and the milepost only a send can pass. Past sends stay in the Trail. One function answers for all of it (`canSendCoin` in `apps/client/src/state/sendCoin.ts`). It only hides; the server's own switch, `PURSE_SEND_COIN`, is what refuses. Gestures with no Coin in them (a hello, sharing food) stay. A test walks the whole client and fails on anything that can move Coin without asking that function.
- **A shop shelf with fewer than four things folds into its neighbour** (`SHELF_FOLDS_UNDER`): plants and kit into home, home into furniture, which is then called "For the flat". Food and clothes never fold. A shelf that fills up stands alone again by itself. Why: a tab that opens on one plant reads as an unfinished shop.

## 22 December 2026, afternoon: streaks, a new life, pavements, the landing line

- **Days played are counted and never fall.** This replaces the streak that started again after two missed days. Prizes come at total days. Why: nobody should lose something for having a life outside the game.
- **Starting over is a new life with its own id, made by the server**, so a first day's wage is not refused as already paid. The daily limit of paid shifts and odd jobs stays with the purse, so starting over is never a way to earn.
- **He is told what is left to earn before he starts a shift.** With nothing left, a shift is unpaid practice, clearly marked.
- **Pavement height is for drawing only.** Everyone stands on the pavement as drawn (0.14 m), through one shared function; the sim, the prediction and the server stay flat.
- **On the landing page, the line that says what the game is sits above the headline**, in the sky, and Play stands alone at the bottom. A night picture ships only when a real night frame passes the contrast test.
- **Nothing in the game mentions an activity nobody can reach yet**, and none scoring under 7 opens.

## 22 December 2026: weight and manner in the walk (lane `d22-walk`)

- **A reversal costs about a tenth of a second.** Speeds stay 2.2 and 3.6 m/s, but turning back on himself past 75 degrees he brakes, plants and drives off again (`MOVEMENT.pivot`). Corners keep full pace. Why: wheeling through 180 degrees at a run in a quarter of a second has no weight, whatever the animation does.
- **Lean and knee bend come from one rule**: every change of velocity pushes a spring kept in the world (`GAIT_FEEL.weight`). Starts, stops, turns and reversals are all that one rule.
- **Quicker, shorter steps**: 1.95 strides a second at the trot and 2.45 at the run, where they were 1.5 and 2.05, and the hips may sink 0.08 of a leg, where it was 0.3. Why: the first version held the feet still by squatting, which passed every slide number and looked wrong in the first strip. A test now holds the hips too.
- **Each raccoon has a manner** (`GAIT_MANNER`): pace of step, bounce, arm swing, chest, chin, roll, stance width and heaviness. It never changes how fast he goes.
- **The web between two raccoons' feet is closed on each foot, at load** (`partFeet`, the Boss and the Boss Lady, 16 faces each). The model files are not changed.
- **Bones are swung in their parent's own space** (`reachFoot`). Under a build scaled unevenly, a turn read off the world matrix put a planted foot up to 3 cm wide from frame to frame; the Gym Bro's feet slid 15 cm through one running corner.
- **One notice queue** (`acting/notices.ts`): a voice first, then somebody coming close or starting something. Ears prick, then eyes and head go, once, for a second or so (`NOTICE`).
- **Heavy things change the walk, not the speed** (`CARRY_WEIGHT`). Nothing in the game walks while holding anything yet (`held` is only set while he stands at the job), so this is not seen until a carry exists. And a near shoulder goes back when somebody is passed close (`GAIT_FEEL.pass`).
- **Heavy things change the walk, not the speed** (`CARRY_WEIGHT`). What he picks up stays in his paw until he is where it belongs or his paws are wanted (`TAKEN_ALONG`): the bin bag goes to the front door, a mug to the sink. It is for drawing only: the chore counts when the pick-up ends. And a near shoulder goes back when somebody is passed close (`GAIT_FEEL.pass`).
- **He steps up and down kerbs** (`walk/ground.ts`): the body is eased, each foot stands on its own ground, and he hops the kerb at a run. The street gives one height function to everybody drawn on it.
- **The Boss has one big slow thing of his own**: a belly on its own spring (`FUR_LIFE.belly`), a heel that thuds, and arms held off his sides.

### 22 December 2026, the shop's goods (lane `d22-goods`)

- **The goods load with the shop.** Their makers, labels and tables are a chunk of their own (`scene/props/LateGoods.tsx`), and the door waits for them as for a late file (`scene/props/GoodsComing.tsx`). The till asks a bare list of ids (`props/goodsSale.ts`). `tools/guards/goodsLoadLate.test.ts` fails when anything on the way into the game reaches them.
- **A paw's inputs are measured, never typed.** `pnpm goods:measure` reads where each good is taken and the solid the fingers stop at off the drawn model (`props/goodsHeld.ts`). A person says only which part is the handle (`HANDLE_AT`).
- **Ink is always readable.** A label's paper is let down with white until it stands 3.6 to 1 from the ink, whatever colour the thing is.
- **Held back from sale:** the fishing rod, the nail clippers and the small telescope, each with its reason in `GOODS_HELD_BACK`. A smaller range that is all right beats a full one with faults.
- **The label sheet is 2048 px, not 1024** as first written, with room for 210 priced tickets in a session.
- **Goods fill a shop, they are not the shop.** The door waits a few seconds for them and then opens on bare shelves, which the room draws itself, and the goods ease in. A lost download never keeps anybody outside.
- **A window is six to ten chosen things, not a shelf of stock**, in light models from the pavement and in full only at the front he stands at. A shop these goods do not suit has no window set rather than a false one.
- **The toilet's seat point moves from 0.42 to 0.30** with its new model, by the raccoon-cut table.

## 22 December 2026, afternoon: eight agents, and rulings on the way

- **Eight agents across all sessions, until he says "round up"** (his words: `docs/refs/chat-prompts/2026-12-22-eight-agents-landing-map.md`). The current ones stay, because they know the work: landing; map with navigation; screens and controls; motion; homes and creation; the city and its places; bodies and hands; speed and light. The other lanes left handoffs in `docs/team/handoff/` on their branches, and their queues moved.
- **The map shows only what is true.** Flatmates really go out before their faces appear on it: one timetable read by the flat, the street and the map; at least two stay home; nobody leaves a chapter, an event or a rota task.
- **"Slow is smooth. Smooth is fast." becomes a rule of play.** Who runs with full arms wobbles, plain to see, and may drop one thing he can pick up again. Walking never drops. Never coins, a gift or a story item.
- **Counters on Market Row serve from the shopfront line** so that a walking lane of 1.48 m stays open. Order of work on the crowd: bodies, then the limits and the lane, then city life.
- **The courtesy car may have an open sunroof** with his ears in the snow.
- **Shaders on Market Row: 130 after this merge, over the limit of 127.** The limit stays; the speed lane brings it back.
- **Put, not walked** (`walk/placed.ts`): further in one frame than a run would take him, and not the way he was already being carried, and his planted feet, lean and ground height all start afresh. On a frame slower than 1/20 s his feet go by the clip, since a planted foot falls further behind than a leg is long.
- **A tail joined to his side has less room on that side** (`tailRoom.ts`), measured on each model by how much of its volume the swing keeps. Easing the swing along the fur was tried and dropped: it caved the Boss's tail in.
- **A ground shadow is darker than any floor**: the flat's shadow green was a light patch on a dark carpet.

## 22 December 2026: paws and everyday things (lane `d22-everyday`)

- **The finger joints are one system for every hand**, held or empty (`pawJoints.ts`, `pawFit.ts`). Why: two systems curling the same fingers fight.
- **Arms are solved without the build's stretch** (`evenly.ts`), then drawn with it. Why: a stretched arm changes length as it turns, and paws landed 2 to 5 cm off what they were sent to.
- **A thing worked by a thumb has no clip** (`Motion.led`): whoever runs the action says where the working end goes, and arm, wrist and fingers follow on every body. He leans from the hips when it is past his reach.
- **A knife lies under the palm and runs across him**, never fisted and never straight ahead. Why: a fist folds the wrist past 100 degrees.
- **The inside of his skin and sleeves is drawn in shade** (`FUR_LIFE.insideShade`). Why: a gaping hem read as a torn flap.

## 22 December 2026 (evening): the words that sell ROOMATE, and what the shared branch takes

- **The headline is his:** "Good morning. Someone ate your breakfast." Under it: "Your flat. Your roommates. Your problem." The key says "Play ROOMATE". "Free in your browser" leaves the hero, the share picture and the page's meta tags. That the game opens in a browser and is free to play is said quietly where it helps: near the end of the page, in the questions and in the guide. Reason, in his words: "sell the experience, not the price". He may sell premium things later.
- **The shared branch takes everything that works,** not only what scores 8. Unfinished places stay shut (the Loft, Tower Quay). Main still waits for his word; every batch is kept ready for it.
- **The Green is open.** The map draws a place as open when it can be walked into, not when it has rooms.
- **Whoever the room puts out keeps no place in it:** the 60 seconds to come back are for a lost connection, not for somebody disconnected for a message the game does not have.

## 22 December 2026: the tour never keeps the flat's comedy from anybody

- Nothing opens over a new player while a tour card is up: no scene, no staged night, no house event. It used to wait for the first two of six cards only.
- A card goes when he has done what it asks. One he ignores eases out after 60 seconds of play. The action key and the needs card may come back once, and then hold nothing.
- The tour holds nothing past three minutes of play into a new life, and scenes stop waiting for a first step after three minutes of any visit.
- A house event waits for him while he is busy, and is put to him at the latest as the next part of the day begins.
- His time counts from when the room can be seen (`roomInSight` in `perf/worldLoad.ts`), not from behind the loading door. Numbers in `packages/content/src/tour.ts`.

## 22 December 2026, evening: raccoons are the heart of the brand

- **The rule** (the founder's words are in `docs/refs/chat-prompts/2026-12-22-raccoons-are-the-heart.md`): every character in ROOMATE, in every part of it, is a raccoon. Outfits, accessories, coats and builds differ; the species never does. Animals that are not characters (the flat's cat, pigeons, gulls) stay animals.
- **Done now:** the four human models of 10 December, out of every crowd since the 16th but still on disk and in the tables, are deleted with everything that named them. A test fails if a human body is ever shipped again (`crowdCasting.test.ts`).
- **Smaller:** he said "make it more small", so at rest the raccoon is 18 hundredths of the screen indoors and on the street, from 20, and 17 in a square, from 19. The model keeps its size; it is the camera, as before. The ceiling stops the indoor lens from standing further back than 16 hundredths.

## 23 December 2026: nobody sits on the ground (lane `t23-seats`)

- **His words:** "no one should sit on the ground either on the couch on the dining table". A sitting or lying body always rests on something drawn: a seat, a bed, a towel on the beach, the rug on The Green.
- **A seated job finds a seat first** (`packages/sim/src/interact/seating.ts`): a chair at the table it is done at, then a sofa or an armchair, then any seat in the room; a TV only from one that faces it. The seat is reserved with the job. With none free it is done standing and the button says so.
- **The player reserves too.** Seat 0 is never a fallback, and the bed of whoever he replaces is kept for him.
- **Gone:** naps on rugs, perching on a coffee table, and "Read" on the hood, the dumbbell and the handbags.
- **One guard:** `CharacterRig` reads its motion through `poseGuard.ts`. A sit with no seat, or with a seat not on the screen yet, is drawn standing. A cabin or a carriage says `aboard`.
- **A seat's height is what is drawn** (`seatMeasure.test.ts` measures every one). Wall benches had him 21 cm in the air.

## 23 December 2026: nothing comes into a room he is already in

- **Why:** the founder's recordings of 23 December: "that's when the furnitures etc start coming itself wtf is that". On a phone's line 21 pieces of the flat came into the picture 5.6 to 8.2 seconds after the door had opened (`pnpm perf:late`).
- **The rule:** the door waits for every piece he can see from where he comes in, within 7.5 metres and wherever round him the lens is (`seenFrom`; a shut door hides, an open way does not), and for whoever stands within 4 metres of him. It replaces "dressing six seconds later" of 15 December.
- **What he cannot see comes after the door,** two pieces at a time, the nearest and the way he is heading first, and each shows itself only while it is out of his picture (`ModelBoundary`, `unseen`). So do the cat, who also changes her spot only then, a roommate further off, the Boss Lady, and hosts, staff and visitors whose model is late.
- **The door waits ten seconds for files at the most,** and opens sooner without a file when nothing at all has arrived for four. It used to open four seconds after his own model on whatever was there.
- **Exceptions, still to be cured:** a shop's goods and the street's crowd are each one large thing that is always partly in the picture, so if the door had to open without them they fade in.
- **The first load is 7.26 MB** (`pnpm perf:first-load`). The Boss Lady beside the door would make it 7.60, against the 7.2 aimed at, so she comes later, her body made ready in slices (`bodyReady.ts`).

## 23 December 2026: the household is already at it when the door opens

- **Why:** the roommates all stood still as the room came in and then all chose something at once, so gold marks opened on the floor in front of him, and the longest wait of the arrival was the route map being laid in one go.
- **The rule:** behind the door the household lives on by itself, for 40 minutes of its own time at the most, until everybody at home is in the middle of a job with at least 5 minutes left (`packages/sim/src/ai/getOn.ts`; numbers in `AI.gettingOn`). It changes what they are doing, never what they own or need. In the first 2 seconds after the room can be seen no new mark opens under a roommate; marks already there are simply there.
- **The route map belongs to the room, not to the visit:** it is laid behind the door in slices of 4 milliseconds and kept for as long as the room's furniture is the same.
- **Two of the train's cars are drawn whole from the platform to the far end,** the one he rides and the front one that passes him; the others keep plain seats, so none changes as it draws up. The riders, all in his car, change to the lighter body at 21 and 40 metres. The line's trees throw shadows only where the sun's frame reaches. The dearest frame fell from 849 to 636 thousand triangles (747 before any of it).
- **The house's shaders are always in play in a flat,** not only while something is still to come (`HouseShaders`).
- **A raccoon's shade comes with his body.** The soft shadow that used to wait where a loading raccoon would stand (15 December, `ArrivingShadow`) was a shade under nobody; nothing is drawn there now (`StillComing`).
- **Nothing beside the train is one box 1,800 metres long.** The rails, wires, fences and grass come in lengths, short by the lens (`stripLengths.ts`): as one box each, a rail and a fence outside drew themselves in dashes over the seats and the passengers.

## 23 December 2026: snow is not a lamp

- **Out of doors the glow starts above the brightest white the sun can make at that hour,** 1.45 times it (`glowsFrom.ts`, `bloomOverSunlitWhite`), and comes down with the sun to 0.92 at night, where the lamps are the bright things. At 0.92 all day, sunlit snow (measured 1.6) glowed over the whole picture like a white veil. Rooms keep 0.92. The beach, the ride and the park have no glow at all.
- **A ground as wide as a district comes in squares of 32 metres** (`wideGround.ts`). As one sheet it came out in front of the road two centimetres above it at 46 of 259 spots of the lens, and the tarmac went white. Pushing it back in depth still failed at 12 spots, five centimetres lower at 3; in squares, or ten centimetres lower, at none. Squares move nothing.

## 23 December 2026: the room stays solid and one follow camera is used everywhere

- **Decision:** the play camera stands inside the space the player is in, close behind the raccoon, on a swept arm. Walls, doors and furniture are never faded or removed for it. One camera with a profile per kind of place.
- **Why:** the founder's recordings of the live game show furniture, doors and walls vanishing, because the camera was let out of the room on 22 December. A "dynamic wide" football view was considered and rejected by the founder: it does not suit rooms.
- **Details and numbers:** `docs/team/t23/THE-ROOM-STAYS.md`.

## 23 December 2026: a flight waits a whole minute for the last group

- **Decision:** boarding opens 60 game minutes before departure and the gate shuts at 5 (`FLIGHTS` in `packages/content/src/flight/routes.ts`). It was 35 and 10.
- **Why:** a game minute is a second and a half. The last of the four groups is called 15 minutes after the first, so it had 10 minutes, fifteen real seconds, between its call and a shut gate. Played on 23 December: a walk that had bought, scanned and reached the gate missed the moment three times. Now the last group has 40 minutes, one real minute.
- **One set of numbers.** The boards, the gate's screen, the pass, the chip and the gate all work the times out from `FLIGHTS` and the departure. The ticket no longer carries its own boarding time.
- "Go to gate" is on the boards for the ten minutes before boarding opens (`DEPARTURES_SHOW.goToGateFor`). Check-in still closes at 40, while boarding is under way.

## 23 December 2026: a missed flight is moved at the desk for the change fee

- **Decision:** from the minute the gate shuts, the check-in desk moves the ticket to the next flight to the same place, today's or tomorrow's, for `FLIGHTS.changeFeeMinor` (30). The price and his coins are on the sheet before he presses (`desk/MissedFlight.tsx`).
- **Why:** missing it cost the whole fare again, and the gate already said the desk could rebook him, which nothing did.
- **One ticket.** The moved ticket takes the old one's place with a new code, so the old one can neither board nor be moved. He keeps cabin and seat where the seat is free, and a bag already on the belt goes with him; the pass is scanned again.
- **The money goes the way the fare goes:** the sim decides (`moveTicket`), the Jar takes the fee, and only then is the new ticket kept. Tickets are bought on the player's own device today, not by the server; a move by the server comes with the day the purchase does.

## 23 December 2026: everyone is much smaller and slimmer

- **Decision:** a raccoon of build 1 stands 1.09 m (`CHARACTER_SIZE.everyone` 0.68, was 0.82). The trunk and limbs keep 68 to 80 percent of their thickness, the broadest least (`slimBody.ts`). Heads, hands, feet and tails keep their shape, so no face changed, and no model file was touched.
- **Why:** the founder: "all character there should be very smaller version of them more smaller and more slimmer". It replaces "every raccoon is drawn as modelled" and "never rescaled".
- **What came with it:** strides, seat, sofa, belt, cooking and porter tables were measured again; the run is 3.25 m/s (was 3.6), which on shorter legs was a patter; bubbles and marks over heads follow his height. Rooms, doors and furniture did not move. On a full-size sofa most feet now hang.

## 23 December 2026: he can be looked through

- **Decision:** the eye key (right edge, V on a keyboard) puts the lens at his eyes; he is not drawn, and a drag looks round. Pinching out, or the key again, leaves (`eyeLens.ts`, `CAMERA_EYES`).
- **Why:** the founder: "it would just be like I'm in his eye", with a recording of a villa walked through at eye height.

## 23 December 2026: ways in are doors, with no words

- **Decision:** the door drawn is the one of the place he is going to, with no tips, jokes or visitors on it, and it is held for at most half a second once the place is ready. Words come only when a load is slow or stuck. The running game stays alive under the map.
- **Why:** the founder went to the airport by the map and was shown his own flat's door with text on it: "it open instantly not all this text".

## 23 December 2026: the door waits for the first view, not for the place

- **Decision:** a place opens once what is in the picture, and what is within 9 m of the lens, is fetched, built and drawn. At most two people beside him are waited for; everybody else, and the airport's field, aircraft and forecourt, come in after the door, nearest first, eased. Picking a place on the map or the Go sheet starts fetching it at once.
- **Why:** the founder stood too long at the airport's door: "it open instantly ... make it fast users don't have the patience, should be less than 2 seconds".
- **What it does not do:** nothing black, unbuilt or missing near him is ever shown to save time. What comes into the picture while the door is shut is built before it opens (`docs/design/ARRIVALS.md`).
- **Cost:** a canvas keeps up to 320 shaders it has built, for the next visit (`perf/keepShaders.ts`).

## 23 December 2026: every place its own way in, drawn from outside

- **Decision:** each place he can enter has its own picture, with its own shape of entrance, seen from the street with its name on its real sign (`tools/render/thresholds/README.md`). `prepare.py` fetches fifteen sign typefaces from the npm registry (`@fontsource/*` 5.3.1, SIL Open Font License 1.1). They are a drawing tool only: they are drawn into the pictures, no font file ships, and nothing is added to the game's dependencies.
- **Why:** the founder: "each area should have it gate looks of door looks ... all areas should looks different and looks amazing". One heavy sans on every sign made different places look the same.

## 23 December 2026: a front door with no street to it begins the long walk

- **Decision:** a place reached by a journey has a front door that opens as he comes and is taken by walking through it. Outside it the same free walk home begins that Go offers from there, by the same minutes, as far as the cab stop on the Row. He reads it on his way up to the door ("The long walk home, 21 min, free"); until he is past the sill nothing has begun.
- **Why:** the founder wants doors he can walk out of. A door that put him on the Row at once would be a free cab past the train and the taxi, which cost coins.
- **How it stays honest:** `streetDoors.test.ts` holds each door to Go's own long walk, to the minute and free, and holds every place he can be inside to a way out on foot.

## 24 December 2026: a journey costs the minutes it promises, and is watched for two seconds at the most

- **Decision:** while a journey plays, and until the door at the far end opens, the clock of the room stands still; when it lands, the promised minutes are lived at once, his needs, the house and the hour, by the rules every minute has (`map/onTheWay.ts`, `passMinutes` in `game/localGame.ts`). A walk or a taxi begun by Go, on the map or by walking out of a door plays between 1.2 and 2 real seconds (`TRAVEL_PLAYBACK`), with one line of text and the skip. From Go and from a door the place is changed when he sets off, behind its own way in, so it is got ready during the journey and not after it. The train ride and the flight keep their length and their skip.
- **Why the clock:** the playback was counted twice. The room's clock ran on while the journey played and the promised minutes came on top: a promised 21 was 30 on a fast phone and 45 on a slow machine, while his needs did not move by any of the promised ones. Within one place the promised minutes were lost altogether.
- **Why the length:** the founder: "users don't have the Patience, should be less than 2 seconds".
- **What went with it:** the music cue and the changing background of a told journey are for rides long enough to hear them; a walk keeps its opening mark and its arrival. One rule for every way there is but the train and the flight: the wait for a car booked in the Kerb app and the ride in it play by the same numbers, where they took 12 to 40 seconds and 5.5. They cost the minutes they show as well, which they never did before: the wait and the ride, by the same hand as Go (`map/spendJourney.ts`).

## 24 December 2026: a way in is never a bare screen

- **Decision:** every way in has a copy of itself 96 by 58 points large in the game's own code (`entrances/copies.ts`, some 420 bytes each). It stands there from the first frame, and the picture fades in over it when it has come; if it never comes, the copy stays. `crop.py` writes the copies with the pictures, and `copies.test.ts` fails when a picture was drawn again and its copy was not.
- **Why:** the founder's complaint is what he looks at while he waits. On a slow line the first visit to a place showed one flat colour until its picture had come, for one to two seconds and longer.
- **Cost:** 18 KB more in the first load. And a place picked on the big map now starts to come when it is picked, picture first, as one picked in Go already did.

## 23 December 2026: he drives from the driver's seat

- **Decision:** a drive opens at the driver's own eyes (`DRIVER_EYE`, `scene/camera/driveLens.ts`): windscreen, pillar, bonnet, dash, a sewn wheel that turns with the steering, his own paws on it, live needles and the speed in figures. The eye key, in its own place, goes behind the car and back, and the choice is kept with his settings (`driveView`).
- **Why:** the founder sent `docs/refs/founder-2026-12-23/inside-the-car.jpg`: "you see the steering view of the game I want ... make it possible clean to drive car".
- **One eye for everybody.** At today's size a raccoon's real eyes are under the dash and his arms stop short of the wheel, so the lens has a fixed place over the dash, and the paws are cut from his own body at one size and fixed to the rim (`hero/pawMesh.ts`). His body is not drawn from inside, as on foot. Seen from outside he sits on a cushion (`HERO_DRIVER_RAISE_M`); his paws do not reach the wheel there.
- **Every car with a roof has this cabin.** The fleet's cars are shells with dark glass, so once the lens is in the seat the hero car's cabin is drawn instead, in the car's colour and at its driver's height. On two wheels the lens stays behind, and there is no key.
- **The view is steady.** The lens takes the car's place and heading and none of its bounce; a third of the dip and lean is left in the dash, none with reduced motion.
- **The stick is the car's.** Across is the wheel and up is go, whichever way the lens looks (it used to be a direction on the map). Two pedals under the right thumb: Go, and one that brakes and, pressed again at a standstill, reverses. The numbers are `DRIVING` and `DRIVE_STICK`. With nobody steering, a car nearly in line with its street straightens to it.
- **A drive stops short of other vehicles** (`vehicleGap`), as it does of people: it used to pass through them, which from the seat is a view through nothing.
- **The picture is mostly road.** From the seat the roof is not drawn, only a slim edge that holds the mirror, so the street fills the top of a phone and the dash the bottom third. The mirror's street is painted and slides with his heading: a real reflection would draw the city twice.
- **He pulls out into open road.** The kerb places of owned cars moved (`OWNED_KERB`), and nothing is parked inside `pullOutM` ahead of them, his own bay included while he is out (`parkedClearOf`, held by a test for one to three cars).
- **Walkers make way.** Whoever is on foot in the road he is asking for walks to the side they are nearer (`life/roundCar.ts`), so he no longer crawls at a busy crossing. The car still never drives through anybody. Held for more than two seconds with his foot down, the screen says by what.
- **His own arms.** Fur in his own colour in a few drawn layers, cloth left as cloth (`DRIVER_PAWS.sleeved`), and four fingers and a thumb made in code round the rim, because the models close theirs in one piece.
- **Get out** is a small key at the top, there only while the car is standing. The eye key is over the dash line.
- **Everybody keeps right, and so does he.** With nobody steering, a car nearly in line with its street comes over into its own lane (`DRIVING.lane`). The traffic knows the whole outline of his car, not just the driver in it, so an oncoming car stops short of his bonnet (`transit/asking.ts`).
- **Speech stands over the skyline** while he is in the seat: a head seen from there is at the height of the road.

## 24 December 2026: seats and tables come down to the raccoons

- **Decision:** every seat and table is cut to one rule (`REST.seat.cut`, `cutToSize`): cushions at 0.24 m, tables at 0.48, coffee tables 0.23, side tables 0.33, bar stools 0.45 with a rail 0.21 under the top. What stands on a table comes down with it. Every home goes through the rule, and so does furniture the player buys and puts down.
- **Why:** measured on all twenty bodies. Their shins are 8 to 18 cm, and at the old heights most feet hung. At 0.24 fifteen stand flat; the five shortest rest their feet on a rung let into the front legs of the dining chairs.
- **A sitter's tail** curls round from its own root to the side it leans to (`tailBend.ts`). It was folded and moved to his left hip, and the skin between tore into a web on the seat.
- **Not done yet:** seats that places outside build for themselves: the mall's benches, food court and restaurant tables, trains and stations, the lake, the coast and the yacht. They keep their own heights.
- **Left alone:** worktops, counters and basins, because cooking and washing are posed at their height; the loft, which is behind its flag; the exam bed, the lounger, the wheelchair and deck steps, where feet belong off the floor. `seatSweep.test.ts` holds the rule and names the exceptions.

## 24 December 2026: people's shadows are one shared part

- **Decision:** a place with many people in it says `crowded` in its setting, or puts `PeopleShadows` beside its own sun, and every body's shadow is thrown by his lightest copy, only while it could be seen, with a soft spot under every foot. The street's sun already took the same light bodies; it is the same part (`render/shadowOnly.ts`), and no place builds another.
- **Why:** in the airport's hall people's shadows were the dearest thing in the picture, up to 290,000 triangles, and most of them fell where nobody looked.

## 24 December 2026: a place opens on its first set

- **Decision:** a place may name its first set (`FIRST_SET`, `packages/content/src/arrivalFiles.ts`): the few files without which it is not itself. They are asked for first and alone, and the door opens when they are in, never on a silence or a count of seconds; twenty seconds is the end of any wait. The Green is the first: its sky and a small copy of each of its five surfaces, 26 KB of pictures beside its code. The whole pictures take over in the same textures and come into focus, then the people come (`AfterDoor`). A place without a first set keeps the older rule, but its four seconds now count from the last bytes of a model, not the last whole file.
- **Why:** at 1.6 Mbit the park's 28 files shared the line, none finished in four seconds, and the door opened on a park with nothing in it. Waiting for all of them took 17 seconds.
- **Also:** while a door is shut nothing is fetched for later. He stands still there, and the street's code took that for a quiet moment and used his line.
- **Known:** a picture says nothing until it is whole, so for places without a first set pictures still count only when finished. In summer The Green's lawn would need small copies of its grass too.
- **The far crowd's files** carry the nine moments it is posed at, not two whole clips: 3,486 KB to 1,001. Change a far body, or `CROWD_LOD.walkFrames`, and run `tools/roster/make-crowd-lod.ts` again.

## 24 December 2026: three faults of the drive at night

- **The cabin has its own light after dark.** The dials' warm glow falls on his paws, the rim, the spokes and the dash, with a little of the street from above (`DRIVER_NIGHT`, `hero/cabinGlow.ts`). It is worked out in the cabin's own materials, not by a lamp in the scene, which every wall in the street would pay for.
- **White paint no longer glows.** The fleet wore the scene's sky as a map of its own, and three.js draws such a map at full strength whatever the scene has turned its sky down to: a noon sky on every van at nine in the evening. After dark the paint now takes the sky from the scene, as the walls do.
- **On a street he gets in and out at the kerb,** away from the traffic, whichever side the wheel is on; on the road side only when there is no standing at the kerb. He does not step out in front of anything that could not stop in time: he crosses to the other side if that is clear, or waits at the shut door, five seconds at most. Off a street it is his own side, unless a vehicle is within 2 m of it (`exitSide`). He can get back in from either.
- **A car stopping beside him counts as standing** for the street's lens from 2.5 m/s down, so it goes round before the car is on it.
- **The street's lens is never in a standing vehicle nor behind one.** The plan goes round it as it does a post, and what is left is made up by coming closer. Vehicles are as tall there as they are drawn; until now they stopped at their windows. Traffic going by is left out, so that the lens keeps still.

## 24 December 2026: the nearest four first, and one soft spot

- **Decision:** where people come after the door, the nearest four are fetched and posed before the rest (`AFTER_DOOR.nearestFirst`), those in his picture first. Everybody is cast before a file is asked for, so nobody changes raccoon when the others join. **Why:** a park that stays empty after its door has opened reads as dead. At The Green four models are 22 of the 32 people in view.
- **Decision:** the whole pictures of a first set go to the graphics card only once the door is open. **Why:** on a quick line they came in behind it and kept him waiting for what the small copies were there to spare him.
- **Decision:** the soft spot under a foot is one part, `render/FootSpots.tsx`, for halls and homes, with each look's numbers in `FOOT_SPOTS`. A scene draws one set, whoever asks. **Why:** two copies held the same fault, and two at once would be twice as dark. A body's place in `bodiesHere` already holds his step aside: nobody adds it again.
- **Decided against:** building the cafe's room at The Green after its door. It is a twentieth of the work, and four more draw calls for as long as he is there.
- **Decision:** Market Row has a first set too: the light it stands in, the sky and 21 small copies of what its ground and walls wear, 117 KB in all. A picture packed for the card (KTX2) gets its small copy from its own level of that size, and the whole one takes its place in the material (`openingPacked`): the same maps, so no shader is built again while he plays. The crowd, the bicycles with their riders and the street story come after the door. **Why:** the Row's door waited for 8.4 MB, nine whole raccoons among them.
- **Decision:** the street no longer fetches `textures/surfaces/paving` (432 KB). Its slabs always took its place, so nobody ever saw it.

## 24 December 2026: the seats places build for themselves come down too

- **Decision:** street and park benches, the square, the food hall, the mall's restaurants, benches and cafe set, the stations, the harbour, the beach bar, the yacht and moored boats now read their heights from `REST` like the rooms do. Models made in a person's size are cut under the cushion, so their backs and tops keep their shape (`furniture/cutHeight.ts`).
- **A high stool has a rail**, and a sitter's feet go on it (`world/life/seatFooting.ts`).
- **Why:** a sitter and his seat were two numbers in two files, and had come apart. The food hall's sat 7 cm over their chairs, and the train's 27 cm over theirs.
- **Kept as they are:** the height of the seats on the train and in the plane's cabin (0.15 m); the tram, ferry, jet ski and helm seats, which move; loungers and the sunpad, lain along; staff counters nobody sits at.
- **The guard:** `world/life/everySeat.test.ts` measures everybody those places seat, reads what is drawn under and before each restaurant's sitters, and refuses a seat height typed by hand in the client's `world` folder, with the exceptions listed.
- **Found by looking:** on the mall's benches their shins went through the front edge, so a sitter is put down with his knees over it (`kneesOver`). A tail out to one side pushed the whole body off its seat; it is measured and taken back (`crowdBake.ts`). The beanbag, cut low, was a flat ring, and is one slumped bag heaped up behind him (`kinds/beanbag.ts`). Lying on a sofa with no cover, his tail stuck up through its back, and now lies down beside his legs (`layTail`).
- **After the first pictures:** a passer-by with short legs sits nearer the edge and goes on to his toes, as the player does (`life/perch.ts`); every grown one has them within 2 cm of the ground, the Shopkeeper at his shortest 4, and a child's legs swing (`crowdFeet.test.ts`). A sat tail is half as thick again and climbs on to the seat beside him, however far he leans (`climbOf`); it was a thin edge behind his hip, or down in the cushion. The home bar stool has a step for his feet, 0.19 under the top and out in front (`REST.seat.step`). The beanbag is a soft seat with a back: he leans into it. The kitchen stools stand 15 cm further from the island, because the longest legs had their shoes inside it (`step.roomM`).
- **Played, and found:** on the train ride the Boss's legs went through his cushion. Riders now sit on a measured place, as on a chair at home (`rail/ride/railSeat.ts`), and the rig reads the floor under the sitter instead of at the room's origin, which a rolling carriage swings up and down. The plane's cabin had the same fault for all twenty and is seated the same way (`airport/cabin/cabinSeat.ts`): its cushion ends at 0.46 m from the seat back instead of 0.64, each lap belt lies on its wearer's own hips, and getting up takes as long as from any seat.
- **A tail has three ways to lie sat down:** out beside him on an open seat, shorter and back over the cushion between a plane's armrests (`FUR_LIFE.byArms`), and tucked up behind his hip where a car's door is close (`FUR_LIFE.byDoor`). The open way alone put it through the door of the car's back seats.
