# ROOMATE — the master backlog

> **Superseded in part, 15 December 2026 (the founder's chat).** Every
> instruction in this file that asks for a cartoon, chunky, toy, low-poly,
> flat-colour or box-shaped look, or for a cartoon interface, is void. The
> world and the interface are realistic, modern and clean; only the raccoon
> characters keep their style. Low-poly kits may be used only far off in haze,
> never close to the camera. The standard is `docs/REAL-CITY.md`.

**9 December 2026.** One deduplicated list of everything still open, split by
who picks it up. It replaces the three-line stub this file used to hold. It
does not replace `docs/TODO.md` (the live log) or `docs/QUEUE.md` (the
founder's queue). It is the clean reading of both.

## How it was built

Every source was read in full and every item checked against the code or the
git log on branch `demo-wallet-profile` (HEAD `b34838a`):

1. `docs/TODO.md`: all 414 open lines (`[ ]`, `[~]`, `[!]`, including 52 in
   progress or blocked), 5 to 9 December.
2. `docs/IDEAS.md`: all ~108 sections, about 400 single suggestions.
3. `docs/QUEUE.md`, all of it.
4. `docs/HANDOFF.md` §3, §6 and §7, plus `docs/OPEN-DECISIONS.md` (its §A and §B
   overlap the queue).
5. `docs/refs/sheets/BUILD-STATUS.md` and `00-SHEET-REVIEW.md`, cell by cell.
6. `grep -rn "TODO|FIXME|placeholder|Coming soon"` over `apps` and `packages`.
   **There are no `TODO` or `FIXME` markers in the code.** Every `placeholder`
   hit is a form-field hint in `copy.ts`, which is correct. The only placeholder
   a player sees is a carried tool drawn as a plain carton (A-007).

Most of the ~414 TODO lines were **stale**. The early gate scaffolding (Prompt
02), six days of lane hand-offs and the many "not mine" notes were mostly
done later by another lane. Each duplicate was folded into one item that names
all its sources. A grouped "Closed on review" appendix holds what was dropped,
with one line of evidence each. Items I could not fully settle from the code
are marked **re-check**.

**Rulings this list respects** (founder, 9 Dec): buttons are rounded squares,
never capsules. No button-click sounds, only background game sound. Nothing
over the middle of the screen. Panels close themselves. All raccoons share the
same 10 clips. It is a global game and the money is **Coin**. Landscape phone
first, at 844x390. Ideas that break a ruling are in the appendix as
superseded, not here.

**Key.** `P0` broken for players, or the founder's explicit ask. `P1`
important. `P2` nice. Size: `S` under a day, `M` a few days, `L` a week or
more. _Awaiting yes_ means an idea that changes scope or what the founder sees
(CLAUDE.md §4). It is not to be built until he says yes.

## Totals

| Section                      | Open items | P0     | P1     | P2      |
| ---------------------------- | ---------- | ------ | ------ | ------- |
| A. Frontend and design       | 60         | 13     | 24     | 23      |
| B. Backend and database      | 40         | 5      | 17     | 18      |
| C. Features from suggestions | 102        | 7      | 26     | 69      |
| D. Waiting on the founder    | 20         | 9      | 8      | 3       |
| **All open**                 | **222**    | **34** | **75** | **113** |

- **Ideas awaiting a yes** (in C, marked _awaiting yes_): **78**. The other 24
  in C are the founder's own asks, approved scope, or plain wiring of built
  systems.
- **Closed on review** (appendix): **127 entries**, covering about 300 source
  lines (most entries fold several duplicates).

---

## A. FRONTEND AND DESIGN — for the lead frontend designer

Visuals, UI, UX, feel, movement, animation, camera, lighting, area layout,
copy, sheet-kit placement and bugs a player sees.

### P0

- [ ] **A-001** · P0 · S · Hospital (The Mend) final look. **In flight (World lane)**: the street front (canopy, roundel, kerb sign), then screenshots at 4 sizes beside `2026-12-09-clinic-kit.png`. Prove no cross emblem, no "CLINIC" text, no biohazard mark, no "36.6°C". — `scene/props/kinds/`, `world/venue/` — HANDOFF §3 #12; TODO NOW l.38; 00-SHEET-REVIEW clinic row
- [ ] **A-002** · P0 · L · **Bedroom kit** (15 cells: bed, bedside table, lamp, alarm clock, wardrobe, drawers, laundry basket, slippers, backpack, duffel, books, picture, plant, mirror, beanbag) into each flatmate's room. Not started. — `scene/props/kinds/`, `packages/content/src/apartment/flat-3b.ts` — BUILD-STATUS "Added late"; HANDOFF §3 #18/20; TODO l.39
- [ ] **A-003** · P0 · M · **Kitchen kit** (kettle, toaster, microwave, pans, board and knife, plates, mugs, glass, cutlery, cafetière, bowl, grocery bag, milk, bread) into the flat's kitchen and the larder. Not started. — same — BUILD-STATUS; TODO l.39
- [ ] **A-004** · P0 · M · **Cleaning kit** (broom, mop and bucket, dustpan, spray, cloth, sponge, towels, basket, drying rack, ironing board, iron, vacuum, bin bag, pedal bin, storage box) as the chores' tools, held in the paw while a chore runs. Not started. — same — BUILD-STATUS; TODO l.39
- [ ] **A-005** · P0 · M · **Electronics kit** into the flat and the venue. Place the arcade cabinet, projector and speaker set (built in `lounge.ts`, unplaced). Build the rest. The console must be generic, no logos. — `kinds/lounge.ts` — BUILD-STATUS; 00-SHEET-REVIEW electronics row
- [ ] **A-006** · P0 · S · **Venue and games-room cells built but unplaced** go into The Long Night: bottle shelf, vending machine (no brand), egg chair, bookcase, ottoman, wall shelf, side table, pouf, desk fan, clothes rail, projector screen, mic stand, stage lights. — `kinds/lounge.ts`, `packages/content/src/city/` venue data — BUILD-STATUS bonus sheets
- [ ] **A-007** · P0 · M · **Tools kit** (15 tools). None has geometry, and **a carried tool draws as a plain carton**, the one visible placeholder in the game. Decide on `packages/content/src/itemLooks.ts` too: it is untracked and nothing imports it. — `scene/things/thingParts.ts`, `catalogue/gear.ts` — BUILD-STATUS tools; TODO l.69
- [ ] **A-008** · P0 · M · **Shop and market kit** (checkout, till, shelving, basket, trolley, fruit stall, crates, scales, boxes, sack truck, chest freezer, drinks fridge, blank A-board, awning roll) dresses the grocer, the corner shop and the stalls. Also: "a stall should sell what it is selling". — `world/venue/`, `kinds/` — BUILD-STATUS; IDEAS "Market Row" 4
- [ ] **A-009** · P0 · M · **Café**: the terrace south of The Long Night on Fairlight Square. Place the café counter with till, coffee machine (invented), table lamp, tray with cups (all built in `cafe.ts`, unplaced) and a tables-and-chairs set. — `kinds/cafe.ts`, `city/square.ts` — BUILD-STATUS 2A
- [ ] **A-010** · P0 · M · **Park and garden**: place `recreation.ts` park chair, potted tree, round stage and outdoor gym. Build the garden kit (folding chair, parasol, planter, watering can, soil bag, hose reel, barbecue, picnic blanket, slide). — `kinds/recreation.ts`, `square.ts` — BUILD-STATUS 2D; 00-SHEET-REVIEW garden
- [ ] **A-011** · P0 · M · **Mess as live chores**: the chore clears the thing you are standing at, not a number crossing 70. Mess appears where it was made. A chore gives the mess a shove before it goes. The 15 states are built. — `kinds/mess.ts`, `apartment/mess.ts`, `game/localGame.ts` — TODO l.5018; IDEAS "Lane M" 1, 3, 4; BUILD-STATUS mess
- [ ] **A-012** · P0 · M · **Confrontation portrait**: draw the roommate's own model, not the 2D mark. — `screens/confrontation/**` — TODO NOW l.42, l.5392
- [ ] **A-013** · P0 · S · Sofa: the seat is at 0.66 m, 41% of a 1.6 m raccoon, so he perches. When seated he hides behind a 0.88 m backrest. The `sit` clip has no bent knees. Fix the seat height and backrest, and slide him forward. The knee fix needs a `sit-chair` clip, which costs Meshy credits (D-014). — `scene/props/kinds/living.ts`, `flat-3b.ts` restAt — TODO l.255, l.3358, l.4762, l.4769; IDEAS "Lane W after measuring" 1–2, "Lane L" 5; OPEN-DECISIONS A5

### P1

- [ ] **A-014** · P1 · S · Move the speech bubbles and nameplates onto the projector's own frame. `b34838a` added `afterPlace` to `game/anchors.ts` and moved the pair chips onto it. `SpeechLayer`/`NetSpeechLayer` still fit the bubble in their own loop, one frame behind the transform, so a bubble can slide by last frame's point. — `hud/SpeechLayer.tsx:106`, `hud/chat/NetSpeechLayer.tsx:125`, `game/TagProjector.tsx` — QUEUE 0 (first)
- [ ] **A-015** · P1 · S · One shared camera aim height, written as a fraction of the character's height. `CAMERA_AIM_HEIGHT = 0.6` is copied into three files and is now 37% up a 1.6 m raccoon. — `game/FlatGame.tsx:87`, `world/StreetScene.tsx:61`, `net/NetGame.tsx:45` — TODO l.201
- [ ] **A-016** · P1 · M · **Night street dressing**: lit windows at dusk, lit signs, glowing shopfronts, stronger lamp pools, vehicle lamps in the glow batch. — `world/`, `packages/world/src/district/` — TODO l.3605–3610; IDEAS "Living city" lit windows, "traffic" lamps
- [ ] **A-017** · P1 · M · **Eye-level street detail**: road markings, crossings, denser street furniture (overlaps the roads kit, C-003). — `packages/world/src/district/street.ts` — TODO l.3608
- [ ] **A-018** · P1 · L · **Faces.** The founder rejected marks above the head. The rigs have no morph targets and no face bones, so expressions need swappable face plates or decals on the head. Blocked on the founder's expression sheet (D-013). — `scene/CharacterRig.tsx` — QUEUE 6; OPEN-DECISIONS A2
- [ ] **A-019** · P1 · M · **Lift as a journey**: call button, indicator counting floors, doors on `PORTAL_TIMING`, walk in, choose a floor, travel, walk out. The car is its own place. Stairs he actually climbs. Rebuild the stairwell soffit at the same time: it reads as debris at desktop width. — `packages/content/src/building/lift.ts`, `world/place/` — TODO l.3064–3073, l.3082, l.3245; IDEAS "Lane H" 3, "World lane" lift
- [ ] **A-020** · P1 · S · **Sky band over the cut walls** of the flat and the landings. No reference shows sky above a cutaway. **Re-check** after the presence-lane camera change. — `scene/lighting/Backdrop.tsx` — TODO l.1733, l.3088; IDEAS "Lane H" 1
- [ ] **A-021** · P1 · S · The wardrobe cannot list a garment: it resolves wearables through `SHOP_ITEMS` and garments are catalogue items. Clothes are now baked into each model, so this is also the clothing stall's stock. Decide with D-002. — `screens/WardrobeScreen.tsx:85` — TODO l.5067; IDEAS "Lane W wears" 1
- [ ] **A-022** · P1 · S · Hospital ward sound bed: a soft monitor beep and a far trolley instead of the general venue bed. One CC0 file and one content line. — `audio/`, `ASSETS.csv` — TODO l.38, l.5390; HANDOFF §3 #10; IDEAS "people and play" 1
- [ ] **A-023** · P1 · S · **Re-check**: coach card heading cut off at 844x390 and 780x360, and covering the phone and settings keys at 780. — `screens/FlatCoach.tsx` — TODO l.4956
- [ ] **A-024** · P1 · S · **Re-check**: the title overflows a landscape phone once a session is live. Arrived from `#play`, the session pill pushes the column to 428 px inside 390. `shell-fit.spec` loads `#title` cold and may miss it. — `screens/TitleScreen.tsx` — TODO l.4872
- [ ] **A-025** · P1 · M · Townsfolk caught doing things: carrying, sweeping, queueing, sitting, talking in pairs, walking a dog, chosen from the sim seed. Nobody in view should only stand. — `world/life/Crowd.tsx`, `packages/sim/src/ai/crowd/` — TODO l.3609, l.3775; IDEAS "after the body" (one pose), "Lane S second pass" (legs)
- [ ] **A-026** · P1 · M · Townsfolk stance per build in the world, not only on the character screen. Idle variety, and a head that turns when something happens nearby (`notice` exists and nothing fires it). — `scene/`, `STAGE_POSES` — TODO l.3448, l.3543; IDEAS "Cast lane" stance, "Lane P" gestures, "Lane 1" 5
- [ ] **A-027** · P1 · S · Panel and wheel consistency on the street: the counter, lift and drive clusters use the same corner-key token (`--bar-key`) and the action panel's shape. — `world/venue/CounterPrompt.tsx`, lift and drive panels — IDEAS "look and screens" 5; "Lane F contextual" 2
- [ ] **A-028** · P1 · S · Footstep cadence follows the speed, picked with `gaitForSpeed`, not a hard midpoint. **Re-check**: the header says cadence follows speed, but line 60 still picks walk or run off a midpoint. — `audio/Footsteps.tsx:54–60` — TODO l.4944; OPEN-DECISIONS B8
- [ ] **A-029** · P1 · M · The fare and every payment leave the purse on screen: the coins visibly drop at the moment of paying. — `hud/CoinPill.tsx`, `world/transit/` — TODO l.3694; IDEAS "Flows lane" fare (twice), "one-bar pass"
- [ ] **A-030** · P1 · M · Paying for a ride feels like a ride: hail it, it pulls up, get in, the door shuts, travel, pay, get out. — `world/transit/`, `travelStore.ts` — TODO l.3259, l.2753; IDEAS "Lane J" watchable journey
- [ ] **A-031** · P1 · S · **Re-check**: speech bubble over the quest card at first spawn, four identical head icons on Home's rows, nameplates colliding with toasts at wide zoom, the player as a black silhouette when zoomed out, two teaching toasts at once, and the emote bubble over an eye. All are from 6 Dec and may be gone after the 9 Dec HUD rebuild. — `hud/`, `screens/HomeScreen.tsx` — TODO l.887, l.889, l.2338–2347
- [ ] **A-032** · P1 · S · World action tags hang over walls when their object is hidden. **Re-check**. — `game/WorldTagLayer.tsx` — TODO l.1011
- [ ] **A-033** · P1 · S · The right-edge ladder below the pause button is not in the bubble's inset, so a bubble low on the right can meet the actions and ways-out controls. Make the right-hand rungs one exported token set read by all four components. — `overlay/controlRail.ts`, `hud/hud.module.css` — QUEUE 0 (third); IDEAS 98
- [ ] **A-034** · P1 · M · Clothing-items sheet (15 loose garments) as clothing-stall stock and wardrobe items. Garments need icons too (five names missing in `ShopItemDef['icon']`). — `screens/parts/itemIcons.tsx`, `catalogue/` — 00-SHEET-REVIEW clothes; TODO l.5071; IDEAS "Lane W wears" 2
- [ ] **A-035** · P1 · S · The cab and the Loop read apart from fifty metres (colour, roof sign, size). — `world/transit/` — IDEAS "travel re-priced" Loop vs Flag
- [ ] **A-036** · P1 · S · The street lamp's head reads as a lump. Re-cut it from the street-furniture sheet. — `kinds/` street lamp — IDEAS "Lane V" 2
- [ ] **A-037** · P1 · M · People walk through parked cars. Add an avoidance ring or a pavement-only rule. — `packages/sim/src/ai/crowd/` — IDEAS "Lane V" 3

### P2

- [ ] **A-038** · P2 · S · Map level control: replace the four abstract nouns (World, City, District, Building) with a breadcrumb of real names. Rewrite the six `travel.spec` steps to match. — `screens/map/` — TODO l.3698, l.3756; IDEAS "Flows lane" 2×
- [ ] **A-039** · P2 · M · Weather you can see: umbrellas in the crowd, puddles only after rain, a wetter road. Rain light and the rain bed already exist. — `world/OutdoorLight.tsx`, `world/streetSurface.ts` — TODO l.4132; IDEAS "after the legs and the rain" puddles, umbrella test; "Lane D" 4
- [ ] **A-040** · P2 · M · Surfaces get grubby as cleanliness drops: boards, tiles and worktops tint. — `scene/` materials — TODO l.5021; IDEAS "Lane M" 5
- [ ] **A-041** · P2 · M · Garments follow the arms and legs (sleeves and trouser legs on one joint today). Only matters if clothing returns (D-002). — `scene/WornItems.tsx` — TODO l.5074; IDEAS "Lane W wears" 4
- [ ] **A-042** · P2 · S · High contrast is thin. Build a contrast palette that takes the weakest text past 7:1. — `styles/tokens.css` — TODO l.1871; IDEAS "Lane B truth passes"
- [ ] **A-043** · P2 · S · Tab labels break mid-word at 200% text. Go icon-only above a text-size threshold. — `ui/` tabs — TODO l.607
- [ ] **A-044** · P2 · S · Micro-labels ("Close", "Go back", aria labels) still inline; move them into `copy.ts`. — `ui/**` — TODO l.633
- [ ] **A-045** · P2 · S · The title raccoon shows a blank dark rectangle for a beat. Hold the frame, fade him up, add a loading state. The recap's body is empty for ~220 ms. — `screens/RaccoonPreview.tsx`, `screens/parts/DayRecap.tsx` — TODO l.1667, l.1671
- [ ] **A-046** · P2 · S · Toast priority and queue ordering. — `state/toasts.ts` — TODO l.948; IDEAS "interface pass" toast queue
- [ ] **A-047** · P2 · S · Rename `NightCity` (it draws a room) and collapse the re-exported stage. — `ui/NightCity.tsx` — TODO l.760–761
- [ ] **A-048** · P2 · M · About 40 width-only media queries ask the window, not their own column. Move to container queries; `Screen.module.css` has no container context. — `screens/**/*.module.css` — TODO l.5169; IDEAS "Lane X" 3; OPEN-DECISIONS B7
- [ ] **A-049** · P2 · S · First-run panels for the screens that are empty on day zero (Stats, Leaderboard, Inventory at desktop). — `screens/` — TODO l.2046; IDEAS "wide-layout" 3
- [ ] **A-050** · P2 · S · The kitchen counter stands solid across the bottom of a phone frame. Fade it with a screen-space occlusion test, not a tube. — `scene/lighting/Cutaway.tsx` — TODO l.759; IDEAS "stage pass" occlusion
- [ ] **A-051** · P2 · S · **Re-check** against ref 04: the cap-rail height (62% vs 45–55%) and the camera pitch (45–50°). — `packages/content/src/palette.ts` — TODO l.1737, l.1742; IDEAS "Lane A re-audit" three visual calls
- [ ] **A-052** · P2 · S · Leaves sway: the only thing in the flat that should move on its own. — `scene/props/` — IDEAS "Lane L" 4
- [ ] **A-053** · P2 · S · Stale comment at `Nameplates.tsx:100`: it says the projector writes `--shift` and `--off`, and nothing does. Fix it with A-014. — `hud/Nameplates.tsx` — QUEUE 0 (fifth)
- [ ] **A-054** · P2 · S · The remaining reaction-mark and chip-icon cells, drawn as shapes, never typed glyphs (4 of each built). The glossy icon render 2 is not built and contains typed `?`, `!`, `X`. — `ui/ReactionMark.tsx`, `ui/ChipIcon.tsx` — BUILD-STATUS icon sheets; QUEUE 8
- [ ] **A-055** · P2 · S · The jumper swallows the head in the wardrobe preview. Slot chips scroll with no sign that they do. — `screens/WardrobeScreen.tsx` — IDEAS "Lane X" 4, 5
- [ ] **A-056** · P2 · S · The arrival spot outside Number 14 faces a blank wall. — `world/place/arrive.ts` — IDEAS "World lane" 7 Dec
- [ ] **A-057** · P2 · S · A shadow for the raccoon in the flat, and one contact-shadow pass for the whole world. — `scene/lighting/` — IDEAS "World lane" shadow ×2
- [ ] **A-058** · P2 · S · Getting up is a beat, the same as sitting down: an ease, not a pop. — `scene/CharacterRig.tsx` — IDEAS "sofa lane" getting up
- [ ] **A-059** · P2 · S · The dissolved cutaway prop gets an outline and loses its shadow. — `scene/lighting/Cutaway.tsx` — IDEAS "A2 sky, cutaway" 2
- [ ] **A-060** · P2 · M · The stand-here mark leads the player to the spot, and is drawn only until the action starts. — `scene/feel/` — IDEAS "Lane P" stand-here, "coordinator 7 Dec" mark
- [ ] **A-061** · P1 · M · The Mend's front does not read as a hospital. `docs/screens/street/the-mend-front-844x390.jpg` shows a teal canopy beam, two posts, two sign plates and a blank wall: no door, no building mass, no name, and over half the frame is empty pavement. The mark meant to be a heart (a wedge under two domes) reads as a crumpled red rag at sign size, and one canopy post ends in mid-air. The desk inside is fixed (audit finding 27) — this is the street side only. Needs a real art pass: a solid silhouette for the mark, a building behind the canopy, and the camera framed on the entrance. The committed screenshot is evidence of the current state, not proof of a finished screen. — `apps/client/src/world/hospital/mendFront.ts:139-170`, `tests/e2e/mend-shots.spec.ts` — re-audit 10 December, finding 4
- [ ] **A-062** · P2 · S · The near-camera fade reads as a rendering fault. In `docs/screens/audit/flat-connected-780x360.jpg` a character caught mid-fade is a coarse stippled black-and-white blob rather than a dissolve: `nearFade.ts` sets `alphaHash` on the cloned character materials and the hash is too coarse at mid-opacity and close range. Fix: narrow `NEAR_FADE.goneBy`/`solidBy` so a character is gone before it is that large, or clamp to zero below a threshold instead of lingering in the dither band. — `apps/client/src/scene/nearFade.ts:33`, `scene/CharacterRig.tsx:280` — re-audit 10 December, finding 5
- [ ] **A-063** · P2 · M · **Re-filed 10 December against the right code: the crowd banks on one pavement because of where the stations are, not how it routes.** The crowd-motion lane swept the routing fix at 1, 4 and 8 crossing choices against the real district and the busiest pavement moved by about one percentage point — so routing is not the cause and a routing change will not fix it. All nine market counters sit on two of the district's twelve block rings, and at least one ring carries no home, work, market or errand at all, so no citizen ever has a reason to walk its pavement. The two sides of the market street itself are now balanced to 1.02, which was the part routing could fix. What is left is district layout: give the empty rings a door, a counter or an errand. — `packages/world/src/district/**`, `packages/content/src/city/**` — district audit 10 December, finding 7; re-diagnosed by the crowd-motion lane
- [ ] **A-068** · P1 · S · **Needs the founder: 21% fewer bodies on the street, in exchange for nobody skating.** The crowd-motion lane found a third of all routine legs demanded a walking pace over 1.65 m/s, the worst at 13.7 — people sliding along with a stroll animation playing. Legs nobody could walk are now not walked, which is right, and it costs about a fifth of the outdoor population at any moment (5,722 to ~4,500 samples at 13:00). The lever to put them back is `CROWD.population` in `packages/content/src/city/crowd.ts`. His call: keep the honest street, or raise the count so it is both honest and full. — `packages/content/src/city/crowd.ts` — crowd-motion lane, 10 December
- [x] **A-064** · P1 · L · ~~Everybody on the street is a raccoon.~~ **Done, 11 December.** Four townsfolk came off the founder's own sheet through the same pipeline at the same fidelity (10.4k triangles, ten clips, flat Lambert) and are cast by species in `crowdCasting.ts`: a quarter of the pavement is the cast, the rest are townsfolk. The dog he asked for in the same breath is **not** done — see A-069. — district audit 10 December, finding 8
- [ ] **A-065** · P2 · S · The square's own ground misses the grain. Its lawns, paths and fountain apron are drawn with the flat's prop materials rather than the district batches, so the fix that grained every other surface does not reach them. Giving it one means changing `scene/props/materials.ts`, which the apartment shares — small change, wide blast radius, wants its own pass. — `apps/client/src/scene/props/materials.ts` — district audit 10 December, finding 9
- [ ] **A-066** · P1 · M · At street level ~60% of a 390-tall frame is empty tarmac. On the main target size the game gives most of the screen to road. `CameraRig`/`cameraFraming` are shared with the flat, so this is a framing decision across both, not a district tweak. — `apps/client/src/scene/CameraRig.tsx` — district audit 10 December, finding 10
- [ ] **A-067** · P2 · S · Portrait play is allowed, and nothing is designed for it. `RotateCard` offers "play upright" and stores `orientation: 'portrait'`, which the founder asked for on 8 December so the card is not a dead end. But `CLAUDE.md` §3 says portrait is "only to prove the rotate prompt, never as a layout", so a player who takes that option gets the landscape game stretched upright: the camera pulls back for the narrow aspect (distance 27 against 17 at the building stop), the raccoon shrinks, every fixed-size HUD mark grows against him, and the frame fills with ground. This is how the founder has been playing, which means some of what he has reported as wrong is portrait, not the game. Either design the upright layout or make the option plainly a reduced mode — it cannot stay an undesigned third layout. Needs his decision. — `apps/client/src/overlay/RotateCard.tsx:40`, `apps/client/src/scene/cameraFraming.ts` — coordinator, 10 December

---

## B. BACKEND AND DATABASE — for the backend engineer

Server, Colyseus rooms, Supabase schema, RPC and RLS, auth, the money path,
multiplayer, deploy, security, performance budgets and test infrastructure.

### P0

- [ ] **B-001** · P0 · L · **Move the simulation off the browser.** `game/localGame.ts` owns the clock, needs, balance, cleanliness, rent, quests and events. The server owns position and chat. With multiplayer now shipped, two players in one flat see two clocks and two balances. It is a correctness bug and a security hole. This also brings travel, work's day turn and the larder server-side. — `apps/server/src/rooms/HouseRoom.ts`, `packages/sim` — TODO l.705, l.739, l.2760, l.2878, l.2881, l.2833
- [ ] **B-002** · P0 · S · **Send Coin proven end to end** once Railway has `SUPABASE_URL` and `SUPABASE_ANON_KEY`, with two signed-in accounts. — `apps/server/src/rooms/coin.ts`, `net/play/SendCoinSheet.tsx` — HANDOFF §3 #13; TODO NOW l.41, l.5388
- [ ] **B-003** · P0 · M · **Live deploy check** after the founder runs `DEPLOY.md` §0: two browsers on the live URL meet, chat, send Coin. Zero console errors. Then a smoke test on every deploy. — `tests/e2e/play-together.spec.ts`, CI — TODO l.519–523, l.901–903, l.5393; IDEAS "A4" smoke test, "deploy pass" smoke test
- [ ] **B-004** · P0 · M · **The re-audit owed by CLAUDE.md §9**: a fresh reviewer over the diff since `760193f`, the screenshots and CLAUDE.md. Fix what it finds. — whole tree — TODO NOW l.37, l.3345; HANDOFF §9.4
- [ ] **B-005** · P0 · S · Chat safety floor, the server half. Mute and report exist, but reports sit in room memory. Add a Supabase `reports` table (last five lines, reporter, reported, room) and a tiny admin view so a person can act. — `apps/server/src/rooms/chat.ts`, `supabase/migrations/` — TODO l.3316, l.3484; IDEAS "chat and voice" 5

### P1

- [ ] **B-006** · P1 · M · **One wallet, not two.** A signed-in player has a local purse and Jar plus a server wallet and inventory. Make one the shadow of the other through `save_states`. Offer "bring your flat with you?" on first sign-in. — `lib/wallet.ts`, `state/jar.ts`, `save_states` — TODO l.115; IDEAS "account lane" 1
- [ ] **B-007** · P1 · S · The Send, Ask and Jar screens move the local Jar only. Wire Send to `send_coin` with a friend picked from `friendships`, and show the server's refusal word for word. — `screens/SendScreen.tsx`, `lib/economy.ts` — IDEAS "account lane" 3; TODO l.3322
- [ ] **B-008** · P1 · S · Start the auth session in the app's boot (`app/Router.tsx`), not from the Den's account panel. — `auth/session.ts:261`, `auth/AccountPanel.tsx:24` — TODO l.113
- [ ] **B-009** · P1 · M · Reconcile the Coin scale once D-004 is decided. Today the local purse is ×100 (`COIN_MINOR`) and the database counts whole Coin. — `lib/coin.ts`, `packages/content/src/money.ts`, migrations — TODO l.112; HANDOFF §7.4
- [ ] **B-010** · P1 · S · `/matchmake` has no per-address limit of its own, so a four-letter code can be enumerated. — `apps/server/src/index.ts` — TODO l.1470; IDEAS "Lane B queue 4" rate limit
- [ ] **B-011** · P1 · S · Settle with a test whether `matchMaker.query({ name, code })` can ever see a collision on `POST /rooms`. The `GET` comment says it always misses. — `apps/server/src/index.ts:190` — TODO l.1315
- [ ] **B-012** · P1 · M · A host who retries after a drop asks for a new house and strands the friend. Hold the house across attempts. Related: a retry can double-reserve a seat (dev double-mount; Retry rebuilds the connection the same way). — `net/NetProvider.tsx`, `net/connection.ts` — TODO l.1531, l.1904
- [ ] **B-041** · P1 · M · A joining client chooses where it stands. `HouseRoom.#firstPose` calls `acceptPose(null, ...)`, and with no held pose the speed check cannot run, so the join pose is clamped only to the whole place. A rewritten client can join standing beside anyone it names, which satisfies the live-voice distance relay and the Coin reach gate. The consent gates still hold (both mics open, both ends opted in, neither muted), so this is the residue of audit finding 1 rather than a reopening of it. Fix: check a join pose against the place's own arrival point, which means giving the server the place geometry it does not have. — `apps/server/src/rooms/HouseRoom.ts:843`, `rooms/pose.ts:63`, `rooms/PlaceRoom.ts:52` — re-audit 10 December, finding 1
- [ ] **B-013** · P1 · M · Remote raccoons have no actions: another player "sits" by standing in the chair. Sync interaction and rest state. — `net/RemoteRaccoons.tsx`, `HouseRoom.ts` — TODO l.4952
- [ ] **B-014** · P1 · M · The title loads 3.9 MB, about 1.6 MB of it (the flat game, worn items, the net layer) not drawn by the title. Load it behind Play. Initial JS was over its 450 KB budget. — `vite.config.ts`, `app/Router.tsx` — TODO l.537, l.1223; IDEAS "people and play" 3, "deploy pass" split `three`
- [ ] **B-015** · P1 · M · The frame rate has never been measured on a real phone or a GPU. Measure once on a device, and build a frame-cost harness that does not need a GPU. — `perf/`, `tools/` — TODO l.529, l.538, l.905, l.1116, l.1207, l.1945; IDEAS "Lane P" 4, "Lane G" 5
- [ ] **B-016** · P1 · S · Correct `docs/STUDY.md`. It is wrong on 3 of 7 rows, and CLAUDE.md §1 sends every session to read it. — `docs/STUDY.md` — QUEUE 10; OPEN-DECISIONS B2
- [ ] **B-017** · P1 · L · **History and world memory** (the founder's second directive): a player timeline, per-object history, and audit records kept apart from notifications and current state. Server tables plus a reading surface. — `packages/sim/src/economy/history.ts`, `supabase/` — QUEUE 12
- [ ] **B-018** · P1 · S · Install a check on real devices: the installed PWA on a phone and a tablet reaches the landscape layouts. — `public/manifest` — TODO l.1542
- [ ] **B-019** · P1 · S · Confirm the audit's claims on the life economy against the code: a silently forgiven bill, a quadratic bond, burden billing, the player offered to themselves. — `packages/sim/src/life/` — TODO l.3209
- [ ] **B-020** · P1 · S · Write the glyph guard and the dated `DECISIONS.md` line once D-012 is decided. — `tools/guards/` — QUEUE 9; OPEN-DECISIONS A1
- [ ] **B-021** · P1 · S · Moderation word list: a maintained server-side list per language (or a moderation API) behind the same `carriesBlocked`. _Awaiting a source choice._ — `apps/server/src/rooms/chat.ts`, `chatFilter.ts` — IDEAS "chat and voice" 1
- [ ] **B-022** · P1 · S · Live voice over a TURN relay with short-lived credentials minted by the server, once D-005 gives an account. — `apps/server`, `net/voice` — HANDOFF §7.5; IDEAS "chat and voice" 2

### P2

- [ ] **B-023** · P2 · S · Room-code reservations live in one process. Move them to the Colyseus presence store before scaling past one. — `apps/server/src/rooms/reservations.ts` — TODO l.1461
- [ ] **B-024** · P2 · S · 429 and 503 get their own error kind and screen, not the offline one. — `app/App.tsx` ErrorKind, `net/connection.ts:242` — TODO l.1465
- [ ] **B-025** · P2 · S · Split `MAX_STEP_SECONDS` (tab-return clamp vs slow-frame clamp), reset `lastFrameMs` on `visibilitychange`, and test frame-rate independence. — `game/localGame.ts` — TODO l.1517, l.1522
- [ ] **B-026** · P2 · S · Move the draw-call budget (a literal in 5+ specs) into `packages/content/src/performance.ts`. Publish a flat budget (it measures 119–139 with no limit). Fail CI on draw calls and on first-load size. — `tests/e2e/*`, `performance.ts` — OPEN-DECISIONS B3, B4; IDEAS "A2 skyline" 5, "deploy pass" 2, "traffic" 40-call budget
- [ ] **B-027** · P2 · S · A guard that every exported sim function has a non-test caller, and a barrel guard so an importer cannot land before its export. — `tools/guards/` — OPEN-DECISIONS B5; IDEAS "coordinator 7 Dec" barrel guard, "closing 7 Dec" 1
- [ ] **B-028** · P2 · S · A no-real-money guard: fail on store vocabulary and any amount with a decimal point. — `tools/guards/` — TODO l.4160; IDEAS "money with two sides" 5
- [ ] **B-029** · P2 · M · Thread `Ruleset`/`TuningProfile` through the sim instead of module-scope imports. Add `placeKey` on join, `schemaVersion` on `ApartmentDef`, a `useVenue()` hook and an `assetUrl()` helper. — `packages/content/src/tuning.ts`, `packages/sim` — TODO l.698–704
- [ ] **B-030** · P2 · S · **Re-check** the import-boundary lint (`sim` imports only `content` and `shared`). — `eslint` config — TODO l.456
- [ ] **B-031** · P2 · S · Update `docs/FEEL.md` §6 from `docs/screens/street/cost-844x390.json` (it still says ~34 of 40). — `docs/FEEL.md:151` — QUEUE 0 (second)
- [ ] **B-032** · P2 · S · A debug-only speech hold (`?debug=1`) so the `pair-answer` proof frame is repeatable. — `packages/content/src/speech.ts`, `hud/SpeechLayer.tsx` — QUEUE 0 (fourth)
- [ ] **B-033** · P2 · S · Keep `presence-shots.spec` as a standing spec. Move `cameraLadder.test.ts` off its portrait-first sizes. — `tests/e2e/`, `scene/` — IDEAS "presence" 4, 5
- [ ] **B-034** · P2 · S · Overwrite the three unusable committed proof shots in `docs/screens/hud/` with a real run. — `docs/screens/hud/` — TODO l.891
- [ ] **B-035** · P2 · S · e2e specs declare which server they need. Add a seeded screenshot route for the flat, and a seat-reservation test on the server. — `tests/e2e/`, `playwright.config` — IDEAS "Lane A re-audit" 2–3, "Lane B truth passes" 5
- [ ] **B-036** · P2 · M · The four-raccoon test: one clean run on a machine with a GPU to settle the 521 at the fourth seat. — `tests/e2e/` — TODO l.1809
- [ ] **B-037** · P2 · S · Fix the false `lazy()` comment in `Router.tsx` (modulepreload loads the flat at once). Fold into B-014. — `app/Router.tsx` — TODO l.1259
- [ ] **B-038** · P2 · S · Where a car is parked survives a reload: a pose on the garage record and its zod schema. — `state/garage.ts`, `packages/shared` — TODO l.4674; IDEAS "Lane W drive" 3
- [ ] **B-039** · P2 · S · Rename the working branch (approved in QUEUE 11). Do it as a new branch name, never a history rewrite, and line it up with the merge decision D-011. — git — QUEUE 11; OPEN-DECISIONS A6
- [ ] **B-040** · P2 · S · Drop or use `packages/content/src/destinations.ts`, which was left unused on 6 Dec. **Re-check** its importers. — `packages/content/src/destinations.ts` — TODO l.2156

---

## C. FEATURES FROM SUGGESTIONS AND RECOMMENDATIONS — for the generalist

Every idea in `IDEAS.md` not yet built, plus gameplay systems, content and the
city expansion. Each item is the founder's own ask or approved (P0/P1 as
marked), or _awaiting yes_.

### C1. The city, real (founder's ask, 9 Dec — plan it as a gate and show him first)

- [ ] **C-001** · P0 · M · **District-by-place lookup**, which comes first. Remove `MARKET_ROW_LAYOUT` hard-wiring from `world/StreetScene.tsx`, `game/FlatGame.tsx`, `world/place/usePortals.ts`, `world/place/arrive.ts`, `world/marketRow.ts` (`useCounter`) and `map/travelWorld.ts`. — HANDOFF §3 #15; TODO NOW l.40
- [ ] **C-002** · P0 · M · Write the city gate plan (places, names, order, budgets) and show the founder before building (D-017). — `docs/` — HANDOFF §9.5.3
- [ ] **C-003** · P0 · L · **Roads**: straight, curve, T, crossroads, zebra crossing, kerb, paving, manhole, speed bump, barrier, traffic lights, blank signs, parking bay, puddle (roads sheet). Signs stay blank. — `packages/world/src/district/street.ts` — 00-SHEET-REVIEW roads; HANDOFF §3 #15
- [ ] **C-004** · P0 · M · **Street furniture kit** on every street: post box (generic, no country's shape), hydrant, bus shelter, bike rack, bollard, cone, planter, drain, utility box, beacon, parking meter, railing. — same — 00-SHEET-REVIEW street furniture
- [ ] **C-005** · P0 · L · **A second district** with a **school** (school kit: no baked words, no real-continent globe), a **park** and **bus stops** on the Loop. — `packages/world`, `packages/content/src/city/` — HANDOFF §3 #15; TODO l.2471; 00-SHEET-REVIEW school
- [ ] **C-006** · P0 · M · **Public office** (public-office kit: blank signs, no pillared emblem). Its first job is to **issue a paper**: the document data exists and nothing issues one. — `packages/content/src/city/`, `screens/PapersScreen.tsx` — HANDOFF §3 #15; IDEAS "wallet and profile" papers as the gate
- [ ] **C-007** · P0 · M · The other life places that still have nowhere to walk: club, lecture hall, watchhouse (the Mend is done). Names are our own inventions, international. — `city/places.ts` — TODO l.2980, l.3203, l.3489, l.3781
- [ ] **C-008** · P1 · M · The 22 regulars in `places.json` waiting on venues (bank, library, gym, salon, depot). A station with a venue behind it grows a keeper on its own. _Awaiting yes._ — TODO l.4440; IDEAS "Lane S second pass" 3
- [ ] **C-009** · P1 · M · A late venue so the night street is not empty (every venue but the corner shop shuts). Pairs with "a night at The Long Night": stage lights at nine, raccoons drift in, jukebox, a queue at the pool table. _Awaiting yes._ — TODO l.5240; IDEAS "Market Row" 1, 90
- [ ] **C-010** · P1 · S · Venue props become furniture: `sit` on banquette, armchair, beanbag, bar stool, park bench, picnic table; `play` on pool, foosball and darts with a short loop and a score; `order` at the bar. _Approved scope_ (content against existing machinery). — `packages/content/src/interactions.ts` — TODO l.5290; IDEAS 91
- [ ] **C-011** · P1 · S · Fairlight Square as the meeting point: the roommate who is out is "at the square", jobs post there, and the bandstand runs something on the hour. People sit where the camera can see them. _Awaiting yes._ — TODO l.5244, l.5297; IDEAS 92, "Market Row" 2
- [ ] **C-012** · P2 · M · A weekly market day on the square: six stalls, a crowd, slightly better prices. _Awaiting yes._ — IDEAS 93
- [ ] **C-013** · P2 · S · The arch is the square's entrance, with a small camera ease as you pass under. _Awaiting yes._ — IDEAS 94
- [ ] **C-014** · P2 · M · The crossing gets a reason to be crossed; traffic marks the right of way it already has. _Awaiting yes._ — IDEAS "Market Row" 5, "traffic" right of way
- [ ] **C-015** · P2 · L · Airport, hotel and inter-city travel, designed in `docs/world/SCHEMA.md` §9. _Awaiting yes._ — TODO l.2217, l.2472
- [ ] **C-016** · P2 · M · The block cut open: a glazed lift shaft the full height, homes that disagree (a piano in 3A, a bath under 3C's window), and a double-height lobby with a mezzanine. _Awaiting yes._ — TODO l.3734, l.3837, l.4196, l.4202; IDEAS "buildings floor by floor" 1–3
- [ ] **C-017** · P2 · S · Post in the pigeonholes as the building's recurring errand. _Awaiting yes._ — IDEAS "Lane H" 4, "buildings floor by floor" 5

### C2. Social, roommates and people

- [ ] **C-018** · P1 · M · A want on every roommate, shown on the roster, so the cast reads as people with something on their mind and the chips have somewhere to point. _Awaiting yes._ — IDEAS 101; TODO l.5332
- [ ] **C-019** · P1 · M · The chip stack beside a pair once there is something to say. The gift chip gives the thing in your paws ("share the cold pizza"). _Awaiting yes._ — TODO l.5162, l.5332; IDEAS "Lane X" 1, 100
- [ ] **C-020** · P1 · S · Wave to a player near you, beside the coin button. _Awaiting yes._ — IDEAS "people and play" 2
- [ ] **C-021** · P1 · M · Name eight citizens: nameplate in greeting range, met record, "nine people know you" as a profile stat. Keepers remember you (a changed greeting after five visits). _Awaiting yes._ — TODO l.4182, l.4206; IDEAS "regulars" 1–5, "transport and sound" eight regulars
- [ ] **C-022** · P1 · M · A keeper's line on the street. Needs a bubble that can take its own anchor point, since keepers are not `agents`. _Awaiting yes._ — TODO l.4453; IDEAS "Lane S second pass" 2, "after the legs" 3
- [ ] **C-023** · P1 · M · A roommate asks you for something (incoming requests have no source yet). _Awaiting yes._ — TODO l.2449; IDEAS "A3" 2
- [ ] **C-024** · P1 · M · A talking clip: a head-bob and paw gesture while a voice note plays or live voice is speaking. Needs a clip (D-014). _Awaiting yes._ — IDEAS "chat and voice" 4
- [ ] **C-025** · P2 · S · Push to talk alongside the open mic. _Awaiting yes._ — IDEAS "chat and voice" 3
- [ ] **C-026** · P2 · S · Reactions answer the sim's own events, not only speech. Watchers use `notice`. The loser of a contention reacts. _Awaiting yes._ — IDEAS "Lane X" 2, "Lane 1" 5, "transport and sound" loser reacts
- [ ] **C-027** · P2 · S · A reason line for the player's own raccoon, on the pause screen. The reason line said where someone is looking, not as a cloud across the flat. _Awaiting yes._ — IDEAS "Lane 1" 4; TODO l.5337
- [ ] **C-028** · P2 · M · A framing that widens softly when two or more raccoons are close, so the cast stays in shot. _Awaiting yes._ — IDEAS "presence" 3
- [ ] **C-029** · P2 · S · Grudge as a visible mark; a "met" mark on the nameplate; a mood on the nameplate. _Awaiting yes._ — IDEAS "A3" 3, "greeting fix" 2, "Lane C second pass" 2
- [ ] **C-030** · P2 · S · The cast line-up roster reads relationship state with one mark per character. _Awaiting yes._ — TODO l.5166
- [ ] **C-031** · P2 · M · A landlord knock that pulls every player in the flat into one dialogue (negotiate, hide, pay). _Awaiting yes._ — IDEAS "brand review" 5
- [ ] **C-032** · P2 · S · A "someone is reconnecting" dot, and a ping dot on each nameplate. _Awaiting yes._ — IDEAS "A4" 1, 3
- [ ] **C-033** · P2 · S · Raccoons who sit stay sitting; a seat belongs to whoever is on it; two raccoons on one sofa on purpose; a tired raccoon sits before it sleeps. _Awaiting yes._ — IDEAS "Lane P" 1, 2, 5; "sofa lane" 3
- [ ] **C-034** · P2 · M · Gestures answer each other. _Awaiting yes._ — IDEAS "Lane P" 4
- [ ] **C-035** · P2 · S · The ways-out panel gets a third row: the city. _Awaiting yes._ — IDEAS "Lane F audit" 5
- [ ] **C-036** · P2 · M · A non-raccoon neighbour or a dog as a `CROWD_KINDS` row, under the townsfolk-are-raccoons ruling (a four-legged variant only). _Awaiting yes._ — TODO l.4191, l.3765; IDEAS "after the body" dog, "Lane S" dog

### C3. Gameplay systems: life, needs and mood

- [ ] **C-037** · P1 · M · **A breakage system** to switch on the five built faults (drip, crack, pipe, chair, bulb). Nothing in the sim raises them. _Approved_ (BUILD-STATUS mess row). — `packages/sim` — TODO l.5012; IDEAS "Lane M" 2
- [ ] **C-038** · P1 · S · A Spell's need modifiers reach the flat's loop (`spellModifiers` is not called in `localGame.ts`), so being ill drains energy faster. — `game/localGame.ts` — TODO l.2988
- [ ] **C-039** · P1 · S · Give the player a valence (mood): same drift as the agents, baseline from personality. Mood is a weather and sanity is a need, and they never merge. _Awaiting yes._ — TODO l.4174; IDEAS "mood" 1–5
- [ ] **C-040** · P1 · S · A shift costs energy and hunger (today a double shift is a free second wage). The shift reads whether you slept. _Awaiting yes._ — TODO l.2868; IDEAS "Lane M work" 1, "mood" 2
- [ ] **C-041** · P1 · M · A bought thing does something: a consumable moves a need, an eat intent on `GameApi`, a Cook verb at the cooker that opens the larder's cook sheet. **Re-check**: a cook verb now exists in `hud/Hud.tsx`. — `packages/sim`, `game/localGame.ts` — TODO l.1413, l.2690, l.2823, l.2827; IDEAS "Lane B q4" 1, "larder" cooking
- [ ] **C-042** · P1 · S · A way to mint an owned line for something made (a cooked pot), not bought. — `items/owned.ts` — TODO l.2816
- [ ] **C-043** · P1 · M · Roommates get Spells too, not only the player. Illness is catching. _Awaiting yes._ — TODO l.2985; IDEAS "Lane Q" 1, 3
- [ ] **C-044** · P2 · S · Bond points from the life store feed `bondScore`. `Agent.fondness` gets a favour path. — `relationships.ts`, `agents.ts` — TODO l.2994, l.5108; IDEAS "Lane 1" 2
- [ ] **C-045** · P2 · S · An "empty fridge" warning before the raccoon faints. A need about to cost says what fixes it. _Awaiting yes._ — IDEAS "coordinator 7 Dec" 2, "Lane C fifth" 2
- [ ] **C-046** · P2 · S · One "why can't I?" line for every refusal, and a refusal you can act on (a purse refusal offers Work). _Awaiting yes._ — IDEAS "coordinator 7 Dec" 4, "Lane F contextual" 4
- [ ] **C-047** · P2 · M · An action queue: tap a second verb while one runs and it queues, not refuses. _Awaiting yes._ — IDEAS "Lane F contextual" 1 (DIRECTIVE §2A)
- [ ] **C-048** · P2 · S · Name two of a thing apart ("the plant by the window"). _Awaiting yes._ — IDEAS "Lane F contextual" 3, "Lane W sit" 5
- [ ] **C-049** · P2 · S · Choosing an aspiration (three exist; the card shows the default). _Awaiting yes._ — TODO l.5363
- [ ] **C-050** · P2 · S · Pause should pause the clock, not only the player. _Awaiting yes._ — IDEAS "Lane B q3" 4
- [ ] **C-051** · P2 · M · A Spell can ruin a chore; Lights Out names the Spell; a night out is a scene, not a screen. _Awaiting yes._ — IDEAS "coordinator 7 Dec" 3, "Lane Q" 4, 5
- [ ] **C-052** · P2 · M · A scene primitive, absence (hospital or custody), named NPCs who arrive because something happened, and an invented civic system written down first. _Awaiting yes._ (The founder's "build nothing" from 8 Dec stands except for what he has since asked for.) — IDEAS "six further areas"; TODO l.308

### C4. Money, work and shopping

- [ ] **C-053** · P1 · S · Name the two balances ("the house jar" and "your purse") and put the jar on the kitchen shelf at a readable fill. _Awaiting yes._ — TODO l.4125; IDEAS "money with two sides" 1, 2
- [ ] **C-054** · P1 · S · The post rings: a count on the Den's tab and one card for a milestone notification. Toasts are for what you did; the phone is for what people did. _Awaiting yes._ — IDEAS "account lane" 2, "the phone" 2, "Lane F audit" 4
- [ ] **C-055** · P1 · M · Careers: a pay rise per rung, standing per site, and the Work tile showing your standing. _Awaiting yes._ — TODO l.4573, l.4595; IDEAS "Lane F shot 12" 2, 3
- [ ] **C-056** · P1 · M · Work you can see: the raccoon walks to the site and works in the world. One errand wherever you stand. _Awaiting yes._ — TODO l.2875, l.2884; IDEAS "Lane M work" 3, 5
- [ ] **C-057** · P2 · S · The Trail line for a purchase names the item (`spend(amount, note, at)` on the Jar). — TODO l.2611; IDEAS "Lane G" 1
- [ ] **C-058** · P2 · M · A basket (one transaction per shop), haggling that can fail, shelf stock that runs out, a price memory. _Awaiting yes._ — IDEAS "Lane K" 1, 2, 4, 5
- [ ] **C-059** · P2 · S · Sell from the shop, not only the bag. Pick up from inside the flat. _Awaiting yes._ — IDEAS "Lane G" 2, 5
- [ ] **C-060** · P2 · S · Shop hours visible before the walk; places dimmed with "opens at eight". Opening hours reach the crowd. _Awaiting yes._ — IDEAS "coordinator 7 Dec" 5, "Lane S crowd body" 3
- [ ] **C-061** · P2 · M · Split a bill into Asks; standing jobs on the Jar; shared standing jobs; a chore with an owner bills them. _Awaiting yes._ — IDEAS "Lane E" 1, 4; "wallet and profile" 2; "money with two sides" 3
- [ ] **C-062** · P2 · S · A goal you can see in the flat; a "put it by" list; a rung you can save towards. _Awaiting yes._ — IDEAS "Lane E" 3, "Lane B shell" 1, "forecourt" 2
- [ ] **C-063** · P2 · S · Ranks are a week, a tier pays out, a season ends. _Awaiting yes._ — IDEAS "Lane B shell" 4, 5; "Lane B second pass" 2
- [ ] **C-064** · P2 · S · Mileposts hand out something; a milepost or Lights Out as a shareable card; one end-of-day card, not two. _Awaiting yes._ — IDEAS "Den" 1, 3; "wallet and profile" 4
- [ ] **C-065** · P2 · S · A flatmate eats your pot; write your name on it; leftovers on the counter. _Awaiting yes._ — IDEAS "larder" 1, 2, 4
- [ ] **C-066** · P2 · S · Stock fresh milk, eggs and cheese at a market near home, and fat on the veg stall. — TODO l.2829
- [ ] **C-067** · P2 · S · A receipt you can argue with; tap a receipt to see its cause; the Trail as a way back into the shops. _Awaiting yes._ — IDEAS "wallet and profile" 1, "Lane B second pass" 1, "Lane E" 2
- [ ] **C-068** · P2 · S · A second raccoon on the same shift; work that remembers you; a job you can plan for. _Awaiting yes._ — IDEAS "Lane M work" 4, 6; "Lane F shot 12" 2

### C5. Travel and vehicles

- [ ] **C-069** · P1 · M · Fold the Kerb and the Map's travel into one path, with the Jar's daily cap where both can see it. Arrival changes the world's place. — `travelStore.ts`, `packages/world/src/travel.ts` — TODO l.2936, l.2940; IDEAS "Lane I" 2
- [ ] **C-070** · P1 · M · Travel as a place you stand in: a transit hub with people, a timetable plate at the stop, and a vehicle that leaves without you. _Awaiting yes._ — TODO l.3752; IDEAS "transport and sound" 2, "travel re-priced" 3, "one-bar" hub
- [ ] **C-071** · P2 · M · Walk a short journey instead of skipping minutes; a destination worth a cab; favourites, or last visited first, in Go. _Awaiting yes._ — TODO l.2755, l.2757; IDEAS "Lane J" 3–5, "look and screens" 1
- [ ] **C-072** · P2 · M · The Go trip shown on a corner minimap with a route line; a district minimap drawn from the layout. _Awaiting yes._ — IDEAS "look and screens" 2, "Lane D" 2
- [ ] **C-073** · P2 · M · A vehicle catalogue with real categories (compact to scooter and bicycle, two-wheelers with their own layout). Prices in Coin. _Awaiting yes._ — TODO l.4511, l.4515
- [ ] **C-074** · P2 · S · A bought vehicle stands at the kerb; the dealer's own door on the Row; sell one back. — TODO l.4579, l.4585, l.4680; IDEAS "forecourt" 3
- [ ] **C-075** · P2 · M · A horn; traffic reacts to the player's car; a passenger seat and a roommate who asks for a lift; a road-framing camera while driving. _Awaiting yes._ — IDEAS "Lane W drive" 1, 2, 4, 5
- [ ] **C-076** · P2 · S · A Loop pass; a van with a destination; a visible raccoon in a vehicle; a night fleet. _Awaiting yes._ — IDEAS "Lane I" 3, 4; "traffic" van; "Lane V" 4

### C6. Home and the flat

- [ ] **C-077** · P1 · M · Keepsakes stand in the flat when bought, more than one of a thing (D-018), a room that remembers where things look right. **Re-check** how far `placeables.ts` already goes. _Awaiting yes._ — TODO l.1597, l.2452, l.2614; IDEAS "Lane B q4" 2, "Lane B q5" 1, "Lane G" 2–4
- [ ] **C-078** · P2 · S · Speakers and a chest of drawers as prop kinds (from sheets 08–10; overlaps A-002). — TODO l.4826; IDEAS "Lane L" 1
- [ ] **C-079** · P2 · S · Floor marks under a room's fixed jobs (sink, cooker, desk) at low opacity, for wayfinding. _Awaiting yes._ — IDEAS 102
- [ ] **C-080** · P2 · S · A quiet-hours look: dim lamps, cooler light and slower idles from 23:00 to 06:00. _Awaiting yes._ — IDEAS 103
- [ ] **C-081** · P2 · S · Per-room warmth; the hour drives the window glass; cool rooms get a cool shadow; a moon and stars in the backdrop. _Awaiting yes._ — IDEAS "A2" 2, "A2 skyline" 1–3
- [ ] **C-082** · P2 · L · Furniture the player can move (grid-snapped build mode). _Awaiting yes._ — IDEAS "A2" 3
- [ ] **C-083** · P2 · S · Seasonal and event dressing sets ("party", "winter"). _Awaiting yes._ — IDEAS "A2" 4
- [ ] **C-084** · P2 · S · Chores as a rota on the fridge; a chore of the day. _Awaiting yes._ — IDEAS "gameplay pass" 4, "Lane B q3" 3
- [ ] **C-085** · P2 · S · Object ownership tint (yours gold, household neutral, a roommate's violet). _Awaiting yes._ — IDEAS "brand review" 4
- [ ] **C-086** · P2 · S · An activity log in the pause sheet. _Awaiting yes._ — IDEAS "gameplay pass" 3

### C7. HUD, shell and onboarding (ideas)

- [ ] **C-087** · P1 · S · A collapsible top-left needs card (cuts the HUD to ~13% on a phone). Draw the stick only under the thumb. Both answer D-001. _Awaiting yes._ — IDEAS "look and screens" 3, 4
- [ ] **C-088** · P2 · S · An account row in Settings as well as the Den; magic-link sign-in once SMTP is settled (D-003). _Awaiting yes._ — IDEAS "account lane" 4, 5
- [ ] **C-089** · P2 · S · An offline screen in the game's art; offer the install; keep the phone awake in play. _Awaiting yes._ — IDEAS "Lane P" 1–3
- [ ] **C-090** · P2 · S · An "Open in your browser" notice inside social-app browsers. — TODO l.514
- [ ] **C-091** · P2 · S · Tap or click to walk. Never built; the stick and keys move. _Awaiting yes._ — TODO l.433, l.480
- [ ] **C-092** · P2 · S · Teach needs as the third tip; a first-session checklist on Home; a coach mark that points at a real element. _Awaiting yes._ — IDEAS "Lane B q3" 1, "A1 welcome" 1–3
- [ ] **C-093** · P2 · S · Retire the `/net.html` developer harness and its join gate. Every multiplayer proof now drives the shipped game, and its CSS sits outside the motion tokens. _Awaiting yes._ — `apps/client/net.html`, `net/NetApp.tsx`, `net/JoinGate.tsx`, `net/*.module.css` — IDEAS "people and play" (b34838a); TODO l.1113
- [ ] **C-094** · P2 · S · A postcard button: pose the camera, hide the HUD, grab a clean shot. _Awaiting yes._ — IDEAS "brand review" 3

### C8. Feel, camera and sound (ideas)

- [ ] **C-095** · P2 · S · Slow him into a hard turn; the camera looks a little ahead of a run; a step on the stairs and a scuff on a turn; stride synced across walk and run. _Awaiting yes._ — IDEAS "Lane G feel" 1–4
- [ ] **C-096** · P2 · S · A resting-framing rule for every scene via one `restAt` on `CameraRig`; a scale ruler in the debug overlay; a pose read-out. — IDEAS 95, 97; "sofa lane" 5
- [ ] **C-097** · P2 · S · Ambience follows the hour curve; traffic sound follows the hour; a landing you can hear; doors change the sound; crowd as ambient sound. **Re-check**: `cityTone`/`ambientLife` may already cover the first two. _Awaiting yes._ — TODO l.4166; IDEAS "Lane I" 5, "Lane H" 5, "Lane C fourth" 3, "living city" 2
- [ ] **C-098** · P2 · S · A written sound budget, and a dev sound page with every id and a play button. — IDEAS "Lane C fifth" 4, "after the legs" 5, "play and sound" 5
- [ ] **C-099** · P2 · S · Every reaction pair ships with its sound. No UI clicks, per the ruling. _Awaiting yes._ — IDEAS "study brief" 5
- [ ] **C-100** · P2 · S · A gallery page with every drawn mark, and a test that no mark is a font character. — IDEAS 104
- [ ] **C-101** · P2 · S · A HUD layout test per overlay (quest card, block pill, ways out, emote fan) at the 4 sizes. A landscape density and elevation audit as tests. — IDEAS 99; "sideways" 1–4; "study brief" 2, 3
- [ ] **C-102** · P2 · S · One contact sheet of every screen from one command; record the before as well as the after in screenshot specs. — IDEAS "Lane F shot 12" 5, "Lane L" 3, "closing 7 Dec" 2

---

## D. WAITING ON THE FOUNDER — decisions only he can make

### P0

- [ ] **D-001** · P0 · HUD under 15% on a phone: remove one control (Play together, emote or quest card), accept 16–19%, or take the collapsible card idea (C-087). — HANDOFF §7.1; TODO l.46, l.65, l.3688
- [ ] **D-002** · P0 · Clothing as a real choice: Meshy outfit variants (~51 credits each, ~1000–1500 for the roster, over the 1100 cap) vs outfit = character. — HANDOFF §7.2; TODO l.47
- [ ] **D-003** · P0 · Email confirmation has no mail provider: connect SMTP on his account or turn confirmation off. Sign-up is stalled until then. — HANDOFF §7.3; TODO l.48, l.106
- [ ] **D-004** · P0 · Coin scale: ×100 minor units everywhere, or whole Coin everywhere. — HANDOFF §7.4; TODO l.112
- [ ] **D-005** · P0 · Deploy: follow `DEPLOY.md` §0 (Railway + Vercel, 8 clicks) and put `SUPABASE_URL` and `SUPABASE_ANON_KEY` on Railway. Unblocks B-002 and B-003. — HANDOFF §7.6; TODO l.49, l.5393
- [ ] **D-006** · P0 · Visual recommendation 1: a toon or flat material pass on the raccoons' fur to match the clean low-poly props. — HANDOFF §6.1
- [ ] **D-007** · P0 · Visual recommendation 2: give the street a warm sun, cheap contact shadows, paving and kerb texture, and a stronger time-of-day grade. — HANDOFF §6.2; TODO l.3248
- [ ] **D-008** · P0 · Visual recommendation 3: lift the street camera to the three-quarter view of refs 03–06. Settle the open question of behind-the-shoulder versus three-quarter on the street. — HANDOFF §6.3; TODO l.3790
- [ ] **D-009** · P0 · Visual recommendation 4: lighter, smaller in-game panels; purple stays for menus. — HANDOFF §6.4

### P1

- [ ] **D-010** · P1 · TURN server for live voice on strict networks (his account). Unblocks B-022. — HANDOFF §7.5
- [ ] **D-011** · P1 · Merge `demo-wallet-profile` into `main`, after a PR with screenshots. — HANDOFF §7.8; TODO l.43
- [ ] **D-012** · P1 · Glyphs in geometry: keep door numbers (`neighbours.ts`) and lift buttons (`lift.ts`) as wayfinding? Then B-020 writes the guard. ("GOOD VIBES" is already gone from the code.) — QUEUE 9; OPEN-DECISIONS A1
- [ ] **D-013** · P1 · Faces: generate the expression sheet (ChatGPT) for face plates or decals, since marks above the head were rejected. Unblocks A-018. — QUEUE 6; OPEN-DECISIONS A2
- [ ] **D-014** · P1 · Meshy credits beyond the 1100 cap (1047 spent, 53 left): a `sit-chair` clip, a talking clip, outfit variants. — HANDOFF §2 Meshy cap; IDEAS "Lane W sit" 1, "chat and voice" 4
- [ ] **D-015** · P1 · "roomates" as a common noun in body copy ("Your roomates."): brand word or typo? — TODO l.897, l.1106; `copy.ts:296`
- [ ] **D-016** · P1 · Retire the old Profile and Settings screens into the Den. — TODO l.2444
- [ ] **D-017** · P1 · Approve the city gate plan and the invented names of its places (C-002). — HANDOFF §9.5.3; TODO l.3781

### P2

- [ ] **D-018** · P2 · Chores out-earn work (45 + 60 bonus = ~240/day vs a shift's ~210–264). Recommendation: 20 and 40. It changes the day recap he reads. — TODO l.2871, l.3354, l.3487; IDEAS "Lane M work" 2
- [ ] **D-019** · P2 · Start the roommates at their own beds, not the hall: it changes the first ten seconds he sees. Allow two of a keepsake in one flat. — TODO l.1193, l.2614; IDEAS "greeting fix" 1, "Lane G" 2
- [ ] **D-020** · P2 · World expansion scope from 5 Dec: ten researched countries at launch rather than a hundred, motifs rather than flags (the no-flag rule already holds), and a legal read before any immigration gate. — IDEAS "Two founder decisions"

---

## Appendix — Closed on review

Each line is one dropped item or a group of duplicates, with the evidence.
"Superseded" means a later ruling or design made the item moot.

### Done since it was written (verified in code or git)

1. Remade Boss faces ~70° sideways: fixed — `c4da7de`.
2. Eye-slot accessories offered to models with baked glasses: fixed — `c4da7de` (creator records baked eyewear).
3. Full `venues.spec` run: walks read counter positions from the game — `514530a`, `5ad629e`.
4. `building.spec` expects "3A" on the shut door: fixed — `789858d`.
5. Migration drift (9 live, 1 file): all 9 are in `supabase/migrations/`, including the test-harness drop.
6. Account screens missing: sign up, sign in, reset and restore exist — `auth/AccountPanel.tsx`, `auth/session.ts`.
7. Wallet, shop and profile frontend-only: wired to the real economy — `lib/wallet.ts`, `lib/economy.ts`.
8. Production ships no multiplayer: shipped in the game — `6e31142`; `FlatGame.tsx` mounts the net layer.
9. Invite links and apartment visits: built and proven — `DEPLOY.md` l.76, l.113; `play-together.spec.ts`.
10. Meshy social clip pack / six characters with four clips: all carry ten — `e67f4ca`.
11. Shell screens taller than a landscape phone (#work, #map, #home): 25 routes fit — `55b61f1`, `shell-fit.spec.ts`.
12. Market Row 58 draw calls against 40: 35 by day, 37 by night — QUEUE "Running now".
13. Bubble slides behind the pause button: stops at a 64 px control rail — QUEUE "Running now"; `overlay/controlRail.ts`.
14. Three radial actions were emotes: replaced by real systems — `hud/Hud.tsx:102` comment.
15. Street silent / no footsteps: `Footsteps` mounted on the street — `StreetScene.tsx:409`; city tone in `audio/cityTone.ts`.
16. RoomTone not in NetGame: mounted — `net/NetGame.tsx:128`.
17. `AdaptiveQuality` only in NetGame: also in `FlatGame.tsx` and `StreetScene.tsx`.
18. Flood strikes never decay: aged out — `apps/server/src/rooms/budget.ts:65–75`.
19. `MAX_ROOMS` check-then-act race: route check plus the `onCreate` backstop — `index.ts:172–187`.
20. Server has no tests: 8 test files in `apps/server/src/rooms/`.
21. Crowd drawn against a 1.31 m townsperson: now 1.6 m — `TOWNSPERSON_HEIGHT_M = 1.6` (`city/crowd.ts:851`).
22. Market stall 84% of a person: 0.69 m × `BUILD_SCALE` — `city/market.ts:36`.
23. Keeper is two boxes and a blob; grocer keeper missing; player a capsule in the grocer; one raccoon instanced everywhere; nothing uses the six new models: townsfolk and keepers are the cast's rigs — `1feb278`, `c30bf63`.
24. Townsfolk build (dated decision, not built): done as raccoons with LOD — `1feb278`.
25. Batch B people (nurse, landlord, student, influencer, musician, techbro, banker…): modelled — `08cb19e`, `6df4ff9`, `3076a12`.
26. Who is playable vs met: 18 playable plus the landlord — HANDOFF §3 #23.
27. Left-handed joystick half done: Settings row live — `SettingsScreen.tsx:294`.
28. Haptics settings row: live — `SettingsScreen.tsx:84`.
29. DayRecap plays `feedback('goal')`: plays `playDayGrade` — `DayRecap.tsx:94`.
30. CoinChip "Get more coins" with no focus ring (×3 in TODO): copy fixed and `:focus-visible` styled — `CoinChip.tsx:26`, `CoinChip.module.css:69`.
31. `reasonFor` not surfaced: called in `localGame.ts:426`.
32. Nothing calls `respondTo`; `addFondness` never called: both wired — `localGame.ts:1155`, `:1219`.
33. Hospital has no address: the Mend is on the map and reachable — `515b55e`, `c30bf63`.
34. Chat over the head, voice notes, live voice; safety floor's client half (mute, report, filter): built — `ad39c4a`, `hud/chat/ChatSafety.tsx`.
35. Sending money to the raccoon in front of you: coin button in reach — `net/play/SendCoinSheet.tsx`.
36. Background sound has no owner / most interactions silent: 121 sounds layered by place and hour — `7f2920a`, `deb2444`.
37. Rain bed on the ambience bus: present — `audio/cityTone.ts`, `useCityTone.ts`.
38. Camera zooms out until the raccoon is gone (FEEL §7): resting framing clamp — `CAMERA_READABILITY.minRestingFraction` (`palette.ts:747`).
39. Character presence experiment: done, the camera arm won — TODO l.121 ff.
40. Two specs photograph portrait / `palette.test` comment: comment rewritten (remaining half is B-033).
41. Error boundary around the canvas: present — `ErrorBoundary` in 4 files.
42. `prefers-reduced-motion` and `:focus-visible` on controls: present in 29 and 31 stylesheets.
43. Pinch and wheel zoom, smooth follow, near-wall fade, push-in (`[~]` 6 Dec): built — `scene/CameraRig.tsx:9–12`, `input/useZoomGesture.ts`.
44. Walk to the object and face it, quest card vs action ring, flavour text (`[~]` 6 Dec): action panel and approach built — `hud/ActionPanel.tsx`, `DoingCard.tsx`.
45. World graph, seeded district, modular kit, one district, the market, cab, streaming and LOD (`[~]` Lane D): built — `packages/world/src/`.
46. Camera zoom ladder and four-level map (`[~]`): built — `CameraRig.tsx`, `screens/map/`.
47. The landing as a place; the door leaf does not swing (`[!]`): building, landings and lift panel built — Lane H commits; `docs/screens/laneH/`.
48. Put the Jar, the Trail and the Den on screen (`[~]`): built — `JarScreen.tsx`, `TrailScreen.tsx`, `screens/den/`.
49. The fridge does not open; you can act from across the room (`[~]` 7 Dec): door spill and approach built — `scene/feel/DoorSpill.tsx`.
50. The lift and floor model (Lane H "Next"): floors, landings and lift built; the journey half is A-019.
51. Traffic on a spline / traffic not in the game: on the street — `world/transit/`, `StreetScene.tsx`.
52. Weather fully invisible: light and density follow weather — `world/OutdoorLight.tsx`, `CityLife.tsx` (umbrellas and puddles are A-039).
53. Vehicle marketplace and interaction panel BLOCKED on lane W: contracts answered and built — `screens/yard/`, `state/garage.ts`, `hud/ActionPanel.tsx`.
54. Phone as hub, ten apps: built — `hud/phone/`.
55. "Pause and more inner navigation" (`[~]`): pause screen live — `screens/pause/`.
56. Together screen half (`[~]`): superseded by in-game multiplayer — `6e31142`.
57. Crop and model the fifteen figures (`[~]`): done through the roster — `tools/roster/`, `public/assets/raccoon/`.
58. Brand marks must come off before modelling: modelled characters carry no logos — HANDOFF §3 #23 (keep watching on any new model).
59. Venue sit/stand clips missing for six civic characters: all ten clips — `e67f4ca`.
60. "Add more moves and flows" (`[~]`): breathing idle, glances, head-level walk — `1feb278`, HANDOFF §3 #11.
61. `ReactionLayer.tsx` fails typecheck: committed and green (HANDOFF §9.2 expects green).
62. `agents.test.ts` tie after bedroom B opened: the suite is green on HEAD.
63. Bedroom B and the laundry nook sealed: reachable — TODO l.758 ("before bedroom B became reachable").
64. Fifteen floor marks have no geometry: built — `scene/feel/floorMarkParts.ts`.
65. Floor marks on the player and roommates: built (the room-fixed-job version is C-079).
66. Speakers and drawers partly: speakers built in `venue.ts` (drawers stay in A-002).
67. Railway token missing: replaced by the click-only `DEPLOY.md` §0.
68. `railway.json`, Dockerfile, `/health`: present — `railway.json`, `apps/server/Dockerfile`.
69. Debug overlay behind `?debug=1`: present — `__roomatePerf` in `perf/`.
70. `docs/PROOF.md` proof pack: exists — `docs/PROOF.md`.
71. Prompt 03 audit (`docs/AUDIT.md`): done as `docs/AUDIT-2026-12-08.md`.
72. Supabase "zero lines of code" (OPEN-DECISIONS A7): wired — `lib/supabase.ts`.
73. Multiplayer in the next gate (OPEN-DECISIONS A3): shipped.
74. Meshy spend confirmation (OPEN-DECISIONS A4): superseded by the 1100 cap, 1047 spent.
75. Make a 4-letter code, join by link, up to 4 players, zod on every message, interpolation, nameplates, rejoin, counter (Prompt 02.6): built — `apps/server/src/rooms/HouseRoom.ts`, `net/`.
76. Joystick, keys, collision, walk and run, safe areas, no browser fighting (02.5): built — `input/`, `game/`.
77. Loading screen, friendly errors with retry, copy invite, pixel-ratio cap and hidden-tab pause (02.8): built — `BootScreen.tsx`, `ErrorScreen.tsx`, `perf/PauseWhenHidden.tsx`.
78. `CharacterRig`, `CapsuleRig` fallback, GLB rigs (02.4): built — `scene/CharacterRig.tsx`.
79. Start screen with pedestals, swap `renderPreview` for live raccoons, Create step 4 over empty purple: replaced by the 9 Dec creator — `9c633b4`, `999a778`.
80. Fridge and emote, mute that remembers, audio unlocked on Play (02.7): built — `scene/feel/DoorSpill.tsx`, `audio/`.
81. Integrate shell, HUD and net behind one play flow (lead queue): done — `6e31142`.
82. Old-gate re-audits #1–#3 and gate PRs (Prompt 01–03): superseded by the current re-audit B-004 and merge D-011.
83. Screenshots at "five sizes" incl. portrait: superseded by the four landscape sizes plus the rotate card (CLAUDE.md §3).
84. HUD thumb zone in portrait; pause covers needs at 390 portrait: superseded by landscape-first.
85. Camera band of empty sky on phone portrait (`[~]`): superseded by landscape-first.
86. Components raised, radius scale, transitions, gallery, screen-by-screen redo (Lanes A/B/C, 5 Dec): done across the 9 Dec passes — `55b61f1`, `d8a434c`, `ui/gallery/`.
87. Boss's missing second chain: superseded — the founder ruled no chain by default (HANDOFF §2).
88. `?viewer` not dev-gated: deliberately shipped and documented — `app/App.tsx:16`.
89. Multiplayer on an unlinked `/net.html` with a different HUD: in the game, with HUD parity proven — `b34838a`; the harness itself is C-093.
90. "GOOD VIBES" cut into the wall: gone from the code (grep finds no match).
91. Micro "Not mine" one-line hand-offs (arrows `eachAnchor`, Joystick contrast, `--c-accent` rename, raw `#49b6f0`, `%` in JSX): raw hex is now only in `styles/tokens.css:118` and the palette guard passes. The HUD has been rebuilt since.
92. Ways-out rail over the actions wheel at 844x390: HUD rebuilt into corners and the Go sheet — `d8a434c`; `hud-layout.spec.ts`.
93. HUD carries eight things / trim to the thumb zone: rebuilt — `d8a434c`, `670fc48` (the 15% share is D-001).
94. Coach and two toasts at once / one overlay at a time: `670fc48`.
95. Shell `Go` navigation and "Drag to walk" recurring: done — HANDOFF §3 #21.
96. Spawn window two seconds (opening quest): the founder-visible part is D-019.
97. Sound and feedback "has no owner" (×3): owned and built (#36).
98. Re-audit for the 7 Dec prompt and five-size shots that day: superseded by B-004 and the 4-size rule.
99. Kerb vs travel "Arrival is the Kerb's own": the merge is C-069.
100. `docs/STUDY.md`, FEEL numbers: kept open as B-016 and B-031 (not closed; listed to show they were checked).
101. Ideas built: roommate speech bubbles over heads — `SpeechLayer.tsx`.
102. Ideas built: day-end / day-in-review card — `screens/parts/DayRecap.tsx`.
103. Ideas built: phase-change light by time of day — `OutdoorLight.tsx`, ambience by hour.
104. Ideas built: interaction animations wired to `anim` hints — ten-clip roster (`e67f4ca`).
105. Ideas built: a kit page (`?kit` / gallery) — `ui/gallery/Gallery.tsx`.
106. Ideas built: compass ring and off-screen markers — `hud/OffscreenMarkers.tsx`.
107. Ideas built: the error boundary; reduce-motion and haptics in Settings — see #27, #28, #41.
108. Ideas built: weekly shop list — `sim/larder/list.ts`, `LarderScreen.tsx`.
109. Ideas built: haggling at the counter — `world/venue/CounterPanel.tsx` (haggle that can fail stays in C-058).
110. Ideas built: Sell one back (vehicles) — `sellVehicle` used in `state/garage.ts`.
111. Ideas built: keepers have names — `city/keepers.ts`.
112. Ideas built: Loop stops and timetable data — `departuresFrom` (the plate at the stop is C-070).
113. Ideas built: "Call the inventory the Bag", one feature one name — done in the 9 Dec menu pass (**re-check** wording).
114. Ideas built: a raccoon's coin button and Send in reach — #35.
115. Multiplayer flat and street on the solo HUD; chat and multiplayer re-shot at 4 sizes on production builds; `hud-layout.spec` green — `b34838a`.
116. Ideas built: the founder's 9 Dec checklist in HANDOFF §3 rows 1–11, 19, 21–23 — all done.

### Superseded by a ruling (not to be built)

117. "A sound on every press", "Sound on the shell, not just the flat", "a coin chime on the plus": **no button-click sounds** (9 Dec ruling) — IDEAS "component kit" 1, "A1 shell" 2.
118. All human-crowd ideas (hair that varies, clothes by job, human head, face panel reads as a mask, mouth line, dog's ears sideways, "the approved roster has no human"): **townsfolk are the cast's raccoons** — `1feb278`.
119. "Marks above the head" as the face answer: rejected by the founder — QUEUE 6 (A-018 instead).
120. Create screen Style and Bottoms rows, picked top that cannot show: removed on purpose, outfit = character — HANDOFF §3 #1 (pending D-002).
121. "A wardrobe layer over fixed characters" and "outfit stored twice": wait on D-002.
122. Capsule-shaped pills and chips anywhere: rounded squares only — `shell-fit.spec.ts` bans capsules.
123. Bottom sheets and a desktop bottom bar: side sheets in landscape (CLAUDE.md §3).
124. Mixamo animation upgrade: all raccoons share Meshy's 10 clips (ruling).
125. Two-animation-tier idea (keepers on fewer clips): all raccoons share the same 10 clips (ruling).
126. Bars and panels across the middle (quest progress on a phone, verb sheet in the centre): nothing over the middle; panels close themselves.
127. Ten-country and flag/landmark world dressing as drawn on refs 01/03/05/06: no flags or landmarks (global ruling); scope question kept as D-020.

- [ ] **A-069** · P1 · S · **Needs the founder: one upright dog on a character sheet.** He asked for dogs on the street by name, and `docs/world/places.json` gives five regulars to them — a bartender, a trainer, an attendant, a grounds worker and a server, all jobs done standing up. The crop the sheet gave us (`docs/refs/characters/townsfolk/dog.png`) draws a dog on four legs, and `tools/meshy/make-characters.ts` rigs every character as a biped on the Mixamo skeleton, so the one that was generated came back as a quadruped folded upright: a shapeless brown mass with no muzzle and no silhouette, failing `CLAUDE.md` §6 and the model contract's shoulder check at 8.6° against a 5° tolerance. It is out of the roster and the files are kept rather than regenerated, because re-running the same crop buys the same mesh twice. **Unblocked by one image:** a dog drawn standing on two legs and dressed like the townsfolk beside it. 51 credits and the same pipeline from there. — `docs/refs/characters/townsfolk/dog.png`, `packages/content/src/city/crowd.ts` — coordinator, 11 December
- [ ] **A-070** · P2 · S · **`pnpm audio:sounds` no longer reproduces the sounds the game ships, and its own header says it does.** The tool at `tools/audio/make-sounds.ts` claims "Deterministic: a rerun produces the same files and the repository does not churn." It does not. Running it on 11 December rewrote **30 of the shipped sounds with different audio** — `coin.mp3` came out 2,760 bytes against the committed 4,686, and the decoded streams differ, on the same ffmpeg build (Lavf60.16.100), so this is recipe drift and not an encoder difference. It also wrote **13 files the game does not use**: `cancel`, `confirm`, `tap`, `toast`, `sheet-open`, `sheet-close` are left over from before the founder silenced the buttons on 9 December, and `step-walk`, `step-run`, `step-rug`, `step-rug-run`, `step-tile`, `step-tile-run` and `room-tone` are unnumbered versions of files the game loads with a `-1`/`-2`/`-3` suffix. Both were reverted rather than committed: **changing 30 sounds the founder already hears is his call, not a side effect of adding one.** The fix is to decide which is true — the committed assets or the recipes — then make the tool reproduce that and delete the recipes nobody ships. Until then the tool cannot be run safely, and anyone adding a sound must revert the churn by hand as was done here. — `tools/audio/make-sounds.ts` — coordinator, 11 December
- [ ] **A-071** · P1 · S · **A crowd raccoon can walk between the camera and the player, and fill a third of the frame.** Three of the four street shots taken on 11 December caught one: a passer-by standing a metre or two from the lens, under the street camera's steep overhead angle, whose stylised head and bushy tail fill the middle of the screen with the torso hidden behind the player or the HUD. It reads so badly that it was mistaken here for a figure floating on its side in mid-air, and a lane spent a session measuring every frame of every model to prove the figures were correctly posed — spine 7° off vertical, feet on the pavement, scale right. They were. The composition is the defect. The cause: `nearFade.ts` fades only the **local** raccoon's own materials, and `CROWD_LOD.giveWayMetres` pushes the crowd around the **player**, not around the **camera**, so nothing at all keeps the space between the lens and the raccoon clear. Fix: extend the near-camera fade to `CrowdNear` figures, or give way to the camera as well as the player. Cheap either way, and it belongs with A-066, the camera upgrade. — `apps/client/src/scene/nearFade.ts`, `apps/client/src/world/life/CrowdNear.tsx`, `packages/content/src/city/crowd.ts` — crowd lane, 11 December
- [ ] **A-072** · P2 · S · **`crowdBake.ts` draws over the mixer with no `ClipPose` guard, and measures clean only by luck.** `framesOf` applies `applySit` and `applyLife` on top of the mixer without the guard that `apps/client/src/scene/clipPose.ts` exists to provide. Three's `PropertyMixer.apply` skips a bone whose mixed value has not changed, so a turn drawn over the top can survive into the next sample. Every baked frame of every model measures correct today — the two-pass loop saves it — but it is one clip edit away from being silently wrong in the baked frames, where nothing would catch it. — `apps/client/src/world/life/crowdBake.ts` — crowd lane, 11 December
- [ ] **A-073** · P2 · S · **The T-pose guard in `CrowdNear.tsx` cannot do what its comment claims, in one case.** Line 161 calls `action.play()` on an action that is not running, to rescue a raccoon left in its bind pose. But `AnimationAction.play()` does **not** set `enabled`. An action whose `enabled` went false when a crossfade finished at weight 0 is re-activated by that line and still contributes `cumulativeWeight = 0`, and three then blends the bone toward its saved bind value every frame — a permanent bind pose that `isRunning()` cannot detect. No reachable path to it was found, because `reset()` on every transition re-enables, so it was left alone rather than patched blind. `action.reset().play()` closes it if we want belt and braces. — `apps/client/src/world/life/CrowdNear.tsx:161` — crowd lane, 11 December
