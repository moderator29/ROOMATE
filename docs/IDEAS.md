# Ideas

The live recommendation queue, kept by Lane 9 (recommendations and research). It was
reset on 14 December 2026 under the founder's master directive; everything proposed
before that is kept, word for word, in `docs/ideas/ARCHIVE-2026-12-14.md`, with a
table of what was carried forward and why the rest was closed.

How this file works:

- **Only live ideas.** Nothing already built, nothing already owned as a task in
  `docs/LANES.md` or `docs/TODO.md`, nothing that looks good in a screenshot but does
  not change what a player does.
- **Ranked.** The queue is in the order Lane 9 would build it. High-impact items are
  marked as such; optional ones are marked optional.
- **Each item says** what it is, why it matters, the system it touches, the lane that
  would own it, what it depends on, roughly how big it is, and what the player gets.
- **Small polish** inside a lane's own scope is done by that lane without asking. An
  item here that changes scope or what the founder sees waits for his yes, or the
  coordinator's under the delegation in `CLAUDE.md` §0.
- **Sources** for the techniques and assets named here are in `docs/RESEARCH.md`.
- Reference games are described, never named (`tools/guards/naming.test.ts`).

Effort: **S** under a day for one lane, **M** two to four days, **L** a week or more.

---

## What the game looks like today, and what the queue answers

Read on 14 December from the newest merged street shots
(`docs/screens/audit/district-after/street-day-844x390.png` and `-night-`) beside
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

## The ranked queue (new standard, 14 December)

### R-01. The render foundation: device tiers, PBR, an HDRI and KTX2 — high impact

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

### R-02. The ground as a built thing — high impact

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

### R-03. Nothing floats: blob shadows and a grounding test — high impact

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

### R-04. One place registry for the map and the world — high impact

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

### R-05. One junction that works — high impact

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

### R-06. Night with reflections, signs and glow — high impact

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

### R-07. Shopfronts you can see into, that say open or shut — high impact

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

### R-08. Tower Quay from a kit, with doors that lead somewhere — high impact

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

### R-09. A kit card for every district — high impact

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

### R-10. Six speeds from a CC0 animation library — high impact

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

### R-11. Rain that changes what people do — medium impact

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

### R-12. Terraces you can sit at — medium impact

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

### R-13. A few hero cars worth owning — medium impact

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

### R-14. Street vendors as real tiny shops — medium impact

- **What:** coffee carts, a fruit stall, a snack van on the plazas and market streets,
  each a small venue with a keeper, a short menu, honest prices, a queue of NPCs and
  opening hours in the registry.
- **Why it matters:** the directive lists street vendors twice. They fill a plaza with
  purpose (people queue, buy, walk off eating) and they are the cheapest venue to
  build. Poly Haven `CoffeeCart_01` is a CC0 start.
- **System:** venues, crowd, economy. **Lane:** 2.
- **Depends on:** R-04 for hours. **Effort:** S to M per vendor type.
- **Player gets:** a coffee on the way to work, from someone they recognise.

### R-15. Today in the city — medium impact

- **What:** one or two street events a day drawn from a seeded table: a market day on
  the square, roadworks with barriers and a diverted crossing, a busker on the plaza, a
  delivery van blocking a lane. Each shows on the map with its time and is physically
  there in the world.
- **Why it matters:** a detailed street seen twice is scenery; a street that changes
  gives a reason to go out. It reuses the props the ground and street work brings in.
- **System:** sim events, world props, map. **Lanes:** 2 (world), 5 (map marker), sim
  rules in `packages/sim` with tuning in `packages/content`.
- **Depends on:** R-04. **Effort:** M. **Player gets:** a city that is different today.

### R-16. A contrast guard for the interface over a brighter world — optional

- **What:** a Playwright check that samples the pixels behind each HUD text box in the
  day, night and rain shots at the four sizes and fails under a 4.5:1 contrast ratio.
- **Why it matters:** PBR, bloom and lit signs make the world brighter and busier
  behind a neutral, lighter interface. Readability is a gameplay requirement.
- **System:** HUD. **Lane:** 5, with 6. **Depends on:** R-01, R-06.
- **Effort:** S. **Player gets:** text they can read on any street.

### R-17. Comfort settings for the new camera and world — optional

- **What:** reduce motion (no camera bob or shake, gentler transitions), a field-of-view
  slider, a graphics setting (Auto, Battery saver, Best) mapped to R-01's tiers, and
  colour-blind-safe category colours on the map.
- **Why it matters:** more camera modes and a richer world raise motion and battery
  costs. These keep the game playable for more people.
- **System:** settings, camera, map. **Lanes:** 5 (settings), 3 (camera).
- **Depends on:** R-01, Lane 3's camera modes. **Effort:** S.
- **Player gets:** a game that suits them and their phone.

---

## Review round 1: the Mend, 14 December evening

Shots reviewed beside `docs/QUALITY-BAR.md` and the reference frames:
`docs/screens/street/the-mend-front-844x390.png`, `the-mend-desk-844x390.png`,
`the-mend-ward-844x390.png`, and `docs/screens/mend/01` to `05`, plus
`docs/screens/pause/hub-844x390.png`. Each claim below was checked in the code
where the code could settle it. Three findings become new queue items; the rest go
to work a lane already owns, with the evidence.

### R-18. Characters near the camera dissolve into noise — high impact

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

### R-19. One purse, said plainly, before a bill — high impact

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

### R-20. The Mend needs a building, not a canopy — high impact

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

### Routed to work a lane already owns (evidence, not new items)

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

### What is good, and should be kept

The ward is complete in the way the founder asked for (beds with curtains,
clipboards, drip stands, sharps bins, a trolley, a desk with a screen, a queue
ticket machine, a now-serving board). The bill is itemised in plain words before
payment, and the line "You look awful. That is a professional opinion." is the
game's voice at its best. The close camera in `the-mend-front` is the low,
present framing the quality bar asks for.

---

## Carried forward from before the reset

Still valid against the new standard, still unbuilt on 14 December, still tied to
play. The original wording is in the archive.

### C-1. Discovery you can read: a "not been yet" filter and a places-found count

- **What:** one more filter chip on the map ("Not been yet"), and a lifetime "places
  found" count on the Mileposts beside chores done and rent paid.
- **Why:** the per-player discovery record exists and the first-visit reward is paid,
  but nothing lets a player use the record to choose where to go next. The directive's
  map section asks for discovery that is "fast, attractive and understandable".
- **System:** map and discovery; Mileposts. **Lane:** 5 (screens).
- **Depends on:** the discovery record (built, 11 December).
- **Effort:** S. **Impact:** medium.
- **Player gets:** an errand list for exploring the city, and a number that grows.

### C-2. Colourways instead of new items

- **What:** a colour choice per wearable, driven by the cut system that already
  separates shape from colour; owned colourways listed under the piece.
- **Why:** the accessory sheets are mostly one shape in many tints. Colourways
  multiply the wardrobe without a mesh or a credit, and they give the shop a reason to
  be revisited.
- **System:** wardrobe, creator studio, shop. **Lane:** 4.
- **Depends on:** the creator studio redesign (Lane 4, in progress).
- **Effort:** M. **Impact:** medium.
- **Player gets:** a look that is theirs, not one of fifteen identical caps.

### C-3. Saved outfits that close their own loops

- **What:** "Keep over this one" on each saved-outfit card when all four slots are
  full; and when a saved outfit names a piece the player no longer owns, the toast
  offers to buy it again at the shop's real price.
- **Why:** today the refusal names an action the screen does not offer, and the
  missing-piece toast is a dead end. Both break the directive's "no dead ends".
- **System:** wardrobe, shop, wallet. **Lane:** 4.
- **Depends on:** nothing new. **Effort:** S. **Impact:** low to medium.
- **Player gets:** no sentence that tells them about a thing they cannot do.

### C-4. Weather chooses the coat

- **What:** when the player leaves home into rain or cold, the game suggests the
  owned outfit that suits it (one tap to change, never automatic), and NPCs in the
  street dress for the weather.
- **Why:** weather must be visible in the world (directive §5). Raincoats and
  umbrellas on people are the cheapest, clearest signal that it is raining.
- **System:** weather, wardrobe, crowd. **Lanes:** 2 (weather state), 4 (suggestion),
  3 (crowd dressing).
- **Depends on:** the weather state Lane 2 is building. **Effort:** M.
- **Impact:** medium. **Player gets:** a city that reacts to the sky.

### C-5. A passenger seat, and a roommate who asks for a lift

- **What:** a second seat in owned cars and taxis; a roommate occasionally asks for a
  lift to work or the market; the player can say yes, drive them, and drop them at the
  door.
- **Why:** a car that only carries the player is a vehicle, not a life-sim object.
  This ties the vehicle lifecycle to relationships and the household.
- **System:** vehicles, roommate relationships. **Lane:** 1 (seat and drop-off), 3
  (sit-in animation).
- **Depends on:** enter, drive, park and exit (Lane 1 queue). **Effort:** M.
- **Impact:** medium. **Player gets:** a reason to own a car beyond getting somewhere.

### C-6. A want on every roommate, and gifts that answer it

- **What:** each roommate carries one small, visible want (a snack, a lamp, a quiet
  evening); the gift action gives the thing in the player's paws, and meeting a want
  moves the relationship.
- **Why:** shopping and relationships are separate systems today. A want makes a shop
  visit a social act.
- **System:** relationships, inventory, shops. **Lane:** 3 (roommate behaviour) with
  `packages/sim` rules; 4 for the chip.
- **Depends on:** nothing new. **Effort:** M. **Impact:** medium to high.
- **Player gets:** a reason to buy something for someone else.

### C-7. An invented civic system, written down before the police station is built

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

## Ranked from the lanes: Lane 1's Mend ideas (14 December, late)

Ranked against the queue above. Where each one fits in the overall order is given
under **Ranks**.

### R-21. One sim clock that survives a reload — high impact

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

### R-22. One "people in a place" component for every venue — high impact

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

### R-23. Staff who lead you, not a jump to the spot — medium impact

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

### R-24. A receipt in Papers for every paid service — medium impact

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

### R-25. Queue numbers that move — optional

- **What:** the ticket machine gives the player a number, the now-serving board steps
  through the numbers as patients are called, and the player's number is shown in
  their status line. The same pattern fits the post, the bank and the airport
  check-in.
- **Why it matters:** it makes the wait readable at a glance, at very low cost.
- **System:** waiting rooms. **Lanes:** 1, with 5 for the status line.
- **Depends on:** R-22. **Effort:** S.
- **Player gets:** they know how long they have left to wait.

---

## Review of BUILD-FLOW.md and the six reference studies (14 December, night)

The six studies are in `docs/research/` (index: `docs/research/README.md`). Writing
them against `docs/BUILD-FLOW.md` found the gaps below. Each is something the plan
does not yet say, or says in a way that collides with code already merged. Lane
numbers from here on use the twelve-lane table in BUILD-FLOW. Older items keep the
lane numbers they were written with; the coordinator maps them.

### R-26. A camera spec per mode, and retire the 28% floor — high impact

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

### R-27. Budgets in the hand-back gate, and the 8 MB first load — high impact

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

### R-28. An asset intake pipeline: decimate, bake, compress, log — high impact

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

### R-29. Trees and hedges from a real pipeline — high impact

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

### R-30. A skyline band beyond 260 m — high impact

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

### R-31. A shopfront slot in the building kit — medium impact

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

### R-32. Every outdoor hand-back shot by day and by night — medium impact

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

### R-33. One brand mark pipeline — medium impact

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

### R-34. The reference table names every district and the missing crop — optional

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

## Incoming from the lanes

Ideas lanes add after a job land here, word for word. Lane 9 ranks them into the
queue at its next round and records the result above, keeping each lane's original
wording below.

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
