# Visual reference library

Every image the founder has given us, catalogued: what it actually shows, which
surface it is the reference for, what we take from it, and what we must never
copy. Written 2026-12-05 by Agent A11, from opening each file.

The short version lives in `README.md`; the characters have their own
`characters/README.md`. This file is the complete one.

---

## The copying rule, first

Several of these images are **screenshots of other studios' games**, and several
others are **screenshots of the founder's own notes**, which themselves contain
images lifted from other games and from stock sites.

From both we take **palette, camera angle, scale, prop weight, lighting and
layout logic — the technique**. We never take art, meshes, textures, logos,
interface designs, screen layouts, icon sets, fonts, character designs or
copy. Nothing with a logo goes anywhere near the build, and no asset is used
without a licence recorded in `ASSETS.csv` (`CLAUDE.md` section 12).

Where an image is a screenshot of a conversation, it is a **brief**, not a
visual target. Read the words, ignore the chrome, and never reproduce the
status bar, the share sheet or the "Ask ChatGPT" bar that appears across many
of them.

One housekeeping note: **several filenames do not describe their contents** —
`global/05` and `global/06` are swapped relative to their names, `global/26`
and `global/27` likewise, and `brand/20` to `brand/23` are brief screenshots
rather than isometric rooms. The table below records what is actually in each
file. Renaming them would break every existing reference, so nothing is renamed;
this table is the authority.

---

## 1. Concept and brand, `refs/`

| File | What it shows | Reference for | Take | Never copy |
| --- | --- | --- | --- | --- |
| `01-concept-board-final.jpg` | Nine-panel ROOMATE board: title screen with Play, Create Character, Settings, Leaderboard, Quit; in-flat view with needs bars, day and clock, joystick and three round action buttons; two dialogue scenes with numbered choices; Create Your Raccoon with name, style, accessories and personality; a group scene; a "Your Journey" card with Day 7/30, aspiration, achievements and meters; a three-phase roadmap | Screen inventory, wording, the choice panel, the journey card, Create Your Raccoon | The screen list and the copy voice; numbered choice buttons; the needs-bar treatment; "Survive. Decide. Repeat." | The board is the founder's own concept art, not a UI kit. Do not trace the purple-magenta background: the shipping brand is the darker night chrome from `brand/10` |
| `02-concept-board-original.jpg` | The earlier board: wordmark, "Create. Survive. Thrive.", Game Vision and Key Features panels, three scene panels with choice buttons, a development workflow of three phases, "What We're Building" and "Our Goal" | Tone, the landlord scene, the three-choice pattern, the ecosystem framing | The tone of voice; the landlord eviction-notice scene; the three-button choice shape | Superseded by `01` and `brand/10` on anything visual. Use for tone only |
| `03-apartment-A-green-kitchen.jpg` | **Screenshot of another studio's game.** A tiled kitchen in teal-green and pale green, white units, a fridge, a table with chairs, a wall clock, bright even daylight, high three-quarter camera | Kitchen palette and the pale checked floor | The two-tone pale floor; the chunky white units; the even, shadowless daylight; the camera height | Everything else. No props, no characters, no interface, no layout |
| `04-apartment-B-green-open-plan.jpg` | **Screenshot of another studio's game.** An open-plan flat: green panelled lower walls with a pale upper band, warm plank floor, a mezzanine with a ladder, white kitchen units, a fridge, a white table and chairs, a wood sideboard, an easel, plants in pots, soft warm light with real contact shadows | **The main world target.** Wall treatment, floor, palette, prop scale, camera, lighting | The green-with-pale-band wall; the plank floor; the chunky low-poly props in flat colour; the contact shadows; the three-quarter camera with near walls cut low | The mezzanine layout, the specific props, the bottom item bar, the timer chip. Palette and camera only — every measured value is already in `VISUAL_TARGET.md` |
| `05-apartment-C-green-tiled-room.jpg` | **Screenshot of another studio's game.** A green-walled, pale-tiled room seen as a cutaway box with the ceiling plane visible; raccoon characters; a dark dialogue panel with a speaker-name tab; a money chip and a day counter in the corners | The cutaway box, and that raccoons in a green room already read well | The dollhouse cutaway with a visible ceiling slab; the dark dialogue panel with a name tab; the green-over-white wall split | The characters, the font, the interface layout, the icons. Note ours is a cream in-world dialogue panel, per `VISION.md` section 2 |
| `06-apartment-D-purple-gym.jpg` | **Screenshot of another studio's game.** A bright room in violet and yellow with a home gym, exercise bike, mats, a bunk, framed pictures, a wall clock; flat-colour low-poly props; a bottom item bar | Prop style and the accent-colour logic. **Not** a palette target — ROOMATE's flat is green | The chunky flat-colour prop language; the dressed wall with pictures and a clock; the clean white floor against a saturated wall | The purple scheme, the gym, the interface bar. Our walls are green |
| `07-raccoon-character-mood.jpg` | Six-panel mood board of raccoon illustrations from various sources: a raccoon in pyjamas with pizza, a raccoon in a hoodie in a wrecked kitchen, a to-do-list comic, a hooded raccoon portrait, a circular badge illustration, a raccoon in a green hoodie with a mug | Attitude and tone of the characters | Cosy, tired, shameless, lovable. The slouch, the half-closed eyes, the comfort with mess | Every one of these is someone else's illustration. Nothing is traced, redrawn or used as an asset. Our raccoons are the approved T-poses, nothing else |

---

## 2. Brand and interface, `refs/brand/`

| File | What it shows | Reference for | Take | Never copy |
| --- | --- | --- | --- | --- |
| `10-roomate-app-board.png` | **The brand source of truth.** The ROOMATE wordmark in heavy extruded gold caps with a crown on the O, "Life in the Trenches" on a carved wood banner, "SURVIVE. DECIDE. REPEAT."; a phone title screen with Play and Create Character and a Settings/Leaderboard footer; a phone home screen with avatar, level, XP bar, coin chip, four category menu rows (Play gold, Create Character violet, Settings jade, Leaderboard coral) and a four-tab bottom bar | Wordmark, palette, menu rows, buttons, top bar, tab bar | All of it. This is ours. The exact component language is transcribed in `VISION.md` section 2 | Nothing — it is the founder's own board. The only caution: the raccoon art on it is concept art, and the shipping characters are the approved T-poses |
| `11-roomate-ingame-hud-board.png` | **The in-game target.** An isometric cutaway flat with four raccoons; a Roommates panel with avatars, levels and a host crown; a day-and-clock pill; a money chip, gear and a Needs card with Health, Hunger and Sanity bars; a radial action wheel with Cook, Chores, Prank, Chat and Invite around a gold house button; dark action tags over objects; a white speech bubble; a Current Quest card; a Rent Due Soon alert; a seven-item bottom bar | The playing screen, corner by corner | The whole composition and every component. The phone re-layout is specified in `VISION.md` section 7 | Nothing — it is ours. But note the money chip shows a dollar amount: ROOMATE uses Coins with a gold coin glyph and never a real currency symbol (`DECISIONS.md`) |
| `20-iso-living-room.png` | Despite the name: a **screenshot of the founder's brief**, Batch 2, "The Apartment: Complete 3D Environment", with three small isometric-room thumbnails and the areas-and-activities table and mechanics list | The Gate 1 room list and the mechanics commitments | The seven areas and their activities; every major object has interactions; characters move independently; roommates interrupt; furniture upgradeable; shared versus private ownership | The thumbnails are stock or other games' art. Read the table, ignore the pictures and the phone chrome |
| `21-iso-kitchen.png` | **Screenshot of the brief**, Batch 3, "Characters & Customization": the customisation catalogue and the create-character flow, with three thumbnails of other projects' character line-ups | The customisation catalogue and the create flow | Body types, fur colours, facial features, hair, hats, glasses, hoodies, shirts, trousers, jackets, sneakers, chains, bags, personality traits, outfit presets. Flow: create → personality → dress → save → enter | The three character line-ups are other studios' designs, one of them a branded product. Nothing from them |
| `22-iso-bedroom.png` | **Screenshot of a branded product photograph** — a line of designer vinyl raccoon figures | Nothing. It is a branded product | Nothing | Everything. Do not use this as a character reference at all |
| `23-iso-bathroom.png` | **Screenshot of the brief**, Batch 3 continued into Batch 4, "Neighbourhood & Exploration": the location list and the exploration flow | The neighbourhood location list and the gameplay flow | Grocery, restaurants, clothing, parks, transport hubs, neighbouring flats, nightlife. Flow: leave → explore map → visit → interact or purchase → complete → return | The thumbnails |
| `24-iso-bedroom-green.png` | **Screenshot of another studio's game** (a life sim), showing a photoreal-leaning kitchen with warm pendant lights, white units, a wood-topped island and a window seat | Interior lighting warmth and kitchen composition | The warm pendant pools of light; the island as a social object; the window seat | The realism level, the materials, the props. ROOMATE is flat-colour low-poly, not this |
| `25-sim-kitchen-lighting.png` | Despite the name: an **isometric bedroom illustration from a portfolio site** — green walls, a wood floor with a round rug, a bed, a wardrobe, a desk, bunting, a pinboard, curtains | **The dressing reference.** How a small room is made to feel lived-in | Bunting, a pinboard, curtains with a pelmet, a rug inside the floor pattern, ten small objects instead of one big one, the visible floor-slab thickness edge | It is one artist's illustration. Take the dressing logic, not the drawing |
| `30-batch8-phone-ui.png` | **Screenshot of the brief**, Batch 9, "Visual Reference Library": five boards named — Apartment, Characters, Neighbourhood, Gameplay, Game Interface — each with thumbnails | The reference programme's own structure | The five-board structure, and the instruction that each board holds genuinely distinct references rather than five versions of one screen | The thumbnails, which are other games and one branded product |
| `31-batch9-boards.png` | **Screenshot of the brief**, Board 5 and Batch 10, "Claude Code Implementation Plan" | The implementation preconditions | Audit the repository, read `CLAUDE.md`, read `BUILD_SPEC.md`, inspect `refs/`, review the original spec, identify what is done and missing, preserve architecture and gates | The images |
| `32-batch9-boards-2.png` | **Screenshot of the brief**, the same Batch 10 section continued, with the seven preconditions in full and the implementation sequence beginning "Gate 1 — Clean Demo: complete, test and obtain founder approval" | **The gate rule, in the founder's own words** | Gate 1 complete and approved first; subsequent approved gates expand in controlled stages | The images |
| `33-batch6-social.png` | **Screenshot of the brief**, Batch 6 social activities and multiplayer mechanics, and the start of Batch 7 activities | The social and multiplayer commitments | Parties, pranks, arguments and resolutions, co-op games, household meetings, reputation; shared sessions, invitations, shared activities, co-op objectives, emotes, relationship history. Flow: meet → interact → build relationship → unlock activities → create shared experiences | The thumbnails |
| `34-batch5-jobs.png` | **Screenshot of the brief**, the neighbourhood locations list and Batch 5, "Jobs, Money & Economy" | The job list and the economic systems | Food delivery, restaurant, office assistant, cleaner, retail, freelance, then personal businesses; salaries and pay schedules, rent and bills, bank balance and savings, shopping and expenses | The thumbnails |

---

## 3. Characters, `refs/characters/`

**These four are approved ROOMATE designs. Match them exactly** — colours,
outfit, proportions. They are the only character reference that matters;
everything else in this library is mood.

| File | Character | What it shows | Notes |
| --- | --- | --- | --- |
| `boss.png` | The Boss | T-pose. Rich brown layered fur all over, no clothing, wrap-around black sunglasses with gold hinges, two gold chain necklaces, banded tail, stubby limbs, large head | Demo, default pick. Bare brown fur and no hoodie: the red-hoodie raccoon on the concept boards is a different character, settled in `DECISIONS.md` |
| `billpayer.png` | The Bill-Payer | T-pose. Grey-brown fur with the classic raccoon mask, rectangular dark glasses, tired eyes, cream short-sleeved shirt, dark tie, lanyard with an ID card, brown belt, grey trousers, brown shoes | Demo. The exhausted one who actually pays |
| `freeloader.png` | The Freeloader | T-pose. Warm brown fur, dark glasses, a stained orange-yellow t-shirt with a hole in it, blue checked shorts, blue slide sandals, big banded tail | Demo. The stains and the hole are character, not an error |
| `landlord.png` | The Landlord | T-pose. Grey fur, pale balding crown, gold-rimmed tinted glasses, brown pinstripe three-piece suit, red tie and pocket square, gold wristwatch, brown shoes, heavy build | After the demo |

ROOMATE is a global game: the characters carry no country, no flag and no
real-world brand. The ID card on the Bill-Payer's lanyard is blank by design.

---

## 4. The global expansion, `refs/global/`

These support the hundred-country design in `docs/global/`. **None of them is a
build target.** Most are either screenshots of the founder's brief or
screenshots of other games used to illustrate a mechanic.

### 4.1 World map and destinations

| File | What it shows | Reference for | Take | Never copy |
| --- | --- | --- | --- | --- |
| `01-floating-country-islands.png` | A stylised 3D render: floating island chunks in a blue sky, each carrying a landmark — a tower, a pagoda, a skyline, a large flag, a hot-air balloon — clouds beneath | The world map's mood: a toy world you look down on | The floating-island idea; the toy scale; the bright sky; one landmark per island as shorthand for a place | A render from elsewhere. Also: it leans on real flags and real landmarks, and ROOMATE's own rule is no real flags or landmarks in the world. Take the composition, invent the content |
| `02-world-map-city-pins.png` | **Screenshot of another studio's mobile game**: a cartoon globe map with city pins, each a small illustrated landmark with a character on it and a "NEW" flash; a resource bar; a side list of timed tasks; a ribbon title | The pinned world map pattern on a phone | Pins as small illustrated scenes rather than dots; the current-location marker; "new" flashes; a horizontal pan with arrows; the map as a screen you travel from | The art, the interface, the layout, the typography. All of it is theirs |
| `03-destination-select-list.png` | **Screenshot of another studio's mobile game**: a "Select Destination" list over a flat world map, each row a flag, a country name, a progress bar, a rate, and a Visit button | The destination list pattern | A scrollable destination list over the map; per-destination progress; one clear primary action per row | Their art, their chrome, and their flags — ROOMATE uses no national flags |
| `04-world-map-location-cards.png` | **Screenshot of another studio's mobile game**: a "World Map" over a photoreal city with location cards (Flower Shop, Convenience Store, Clothing Company, Office, Warehouse, Mansion) pinned as rounded thumbnails with hearts | The city-level map of destinations within one city | Location cards as pinned thumbnails over the city; a label under each; state badges on the card | Everything drawn. Also note their layout puts cards in the centre of the screen, which does not survive a phone in portrait |
| `05-lowpoly-globe-menu.png` | **Misnamed.** An aerial render of a dense city crammed with world landmarks side by side | Nothing much. A warning, mostly | At most: the idea that a "world city" reads instantly | It packs real landmarks together, which is exactly the touristy shorthand ROOMATE's research protocol rejects. Do not build this |
| `06-lowpoly-landmark-city.png` | **Misnamed.** A screenshot of an old casual game's "World Destinations" screen: a green world map with named pins joined by a red route line, and a Go button | The route line between destinations | Drawing the journey as a line across the map; a completed-destination state you can return to | The art, the typography, the destination names |
| `07-toy-city-street.png` | A stylised 3D render of a toy city: blocky buildings, cranes, a tower, a bridge, small cars, tiny animal characters on the pavements | **The best single reference for a ROOMATE street.** Scale, weight and palette of an outdoor scene | Toy-scale buildings; saturated flat colour; a wide street as a stage; animal characters at the right size against buildings; the bright even daylight | Someone else's render. It also uses real landmarks — invent ours |
| `08-neon-globe.png` | A political globe, each country a flat saturated colour, with a cyan-to-magenta rim glow on a navy field | A loading or transition moment, at most | The rim-lit globe against a dark field, which sits well with our night-chrome palette | The political colouring and the neon treatment. ROOMATE's brand is gold on night, not cyan and magenta |
| `09-country-pack-table.png` | **Screenshot of the brief**, section 1, "The 100-country system": the Country Pack category table — cities, housing, food, clothing, transport, jobs, currency, language, social life, calendar, architecture, lifestyle — and the instruction that differences are researched, not invented from stereotypes | **The pack specification itself** | Every row of the table, and the sentence about researched rather than invented. It is the origin of the provenance rule | The chrome |
| `10-destination-catalogue.png` | **Screenshot of the brief**: the suggested first 100 destinations by region — Africa 20, Europe 25, Asia 25, North America 10, South America 10, Oceania 10 — explicitly "a proposed launch catalogue, not a claim that all destinations have been researched or built" | The launch catalogue | The regional split and the list; and the founder's own caveat, which is the honest framing the whole plan rests on | The chrome |

### 4.2 Travel, airports, embassy

| File | What it shows | Reference for | Take | Never copy |
| --- | --- | --- | --- | --- |
| `11-travel-journey-airport.png` | **Screenshot of the brief**, section 2, "International travel system": thumbnails of a check-in hall, an economy cabin and a business cabin, the instruction that travel is an actual gameplay journey, and the worked Nigeria-to-United-Kingdom example beginning with an invitation | The travel journey's stage list | The fifteen-stage journey, and that it starts with a social invitation rather than a menu | The thumbnails |
| `20-cabin-first-class.png` | A photograph of a real first-class aircraft cabin: suites with sliding privacy panels, a large screen, warm lighting | Cabin class as a visible difference | That cabin class must be legible at a glance — space, privacy, light; and the warm lighting of a night cabin | A real airline's branded interior. Our cabins are invented, low-poly and carry no airline identity |
| `21-immigration-egates.png` | A photoreal image of an immigration hall: overhead signs reading Immigration, E-Gates and Departures, gates, travellers with cases | The immigration stage's composition | The queue-to-gate-to-hall rhythm; overhead signage as wayfinding; the hall as a space you walk through rather than a menu | The signage includes a real national flag and a real broadcaster's logo. Nothing from it is reproduced. Our signs carry invented wording |
| `22-airport-security-3d.png` | **Screenshot of another studio's 3D game**: a security area with scanner belts, archways, barriers and a branded banner | The security stage's layout | Belt, archway, barrier and queue as the four pieces of a security scene; a clear path through | Their art, and the real travel-agency branding on the banner |
| `23-airport-baggage-game.png` | **Screenshot of another studio's mobile game**: a flat-shaded baggage reclaim with a carousel, passport desks, an Arrivals board with city rows and statuses, and tabbed bottom buttons with notification counts | **The best mechanical reference for the arrival stages** | A reclaim carousel as a real object; an arrivals board as diegetic information; stage tabs with counts; the flat-shaded low-poly weight, which is close to ours | Their art, their interface, their fonts. The arrivals board lists real cities and flags — ours will not |
| `24-airport-terminal.png` | A photoreal render of a modern terminal: travelators under glass arches, a long concourse, daylight | Terminal scale and the walk | The long concourse as a space with distance in it; arches and daylight; the travelator as a bit of theatre | The realism. Ours is chunky low-poly |
| `29-embassy.png` | **Screenshot of the brief**, section 4, "Embassy, invitations and international relationships", with a photo of an ornate purple consular building, and the three systems distinguished: player invitations, embassy and consular, international residence | The embassy area's structure | The three-way split; the list of consular interactions — destination information, visa application, document submission, status, appointments, approval or refusal; and that a consulate can be a handsome, distinctive building rather than a grey office | The building is a real place in someone else's game. Ours is invented, and no real government body, form or visa category is ever named |

### 4.3 Systems and gameplay areas

| File | What it shows | Reference for | Take | Never copy |
| --- | --- | --- | --- | --- |
| `25-admin-panel-worldmap.png` | **Screenshot of the brief**, section 5: the administrative manager list — culture, jobs, housing, events, leaderboard, player, invitation, localisation, content, analytics, permissions, audit logs — the seven admin roles, and the rule that **every administrative change should have permissions, audit history and approval controls** | **The administration platform's specification** | All of it. It is transcribed into `admin/ADMIN_MASTER_SPEC.md` and `admin/ROLES_AND_PERMISSIONS.md` | The chrome. Note it is a text brief, not a panel design — the admin panel's look follows our own tokens |
| `26-world-rankings.png` | **Misnamed.** A screenshot of the brief listing world areas: hotels and accommodation, education and universities, shopping and commerce, festivals and national events, healthcare and emergency services, international banking — each with a thumbnail | The world-areas list | The area definitions and their described interactions | The thumbnails, which are other games |
| `27-gameplay-areas.png` | **Misnamed.** A screenshot of the brief, section 6, "Global rankings and leaderboard system": a phone photo of a sports game's world rankings, and the eleven-board table — global players, country, city, wealth, career, social, property, travel, hospitality, events, mini-games, household | **The eleven leaderboards** | The eleven boards and what each competes for; and that one overall ranking is not enough | The sports game's interface entirely |
| `28-areas-property.png` | **Screenshot of the brief**: three more world areas — government and civic services, tourism and recreation, international property — and the start of section 8, the international invitation and relocation flow | The civic, tourism and property areas; the invitation flow | The invitation sequence: friend invites through the social app → view host, city, accommodation and event → accept or decline → choose a purpose (visit, event, study, work, relocation) → complete the simulated requirements → choose flight and accommodation | The thumbnails |
| `40-core-engine-architecture.png` | **Screenshot of the brief**: the architecture diagram — ROOMATE Core Engine over Global World System over Country Packs over Global Admin Panel — with "Don't build 100 separate games. Build one ROOMATE engine with 100 configurable country worlds", and the biggest additional idea: a home, a second home abroad, international friends and a travel history | **The governing architecture** | The four layers, the configuration-not-code rule, and the multi-home idea | The chrome |
| `41-missing-systems.png` | **Screenshot of the brief**: gameplay areas 9 to 14 — emergency and public services, community and neighbourhood governance, moving and storage, household management, entertainment and leisure, knowledge and discovery | Six of the fifteen missing areas | The definitions and the interactions listed under each | The thumbnails, which are other games including a branded one |
| `42-simulation-intelligence.png` | **Screenshot of the brief**: areas 14 and 15, then section 2, "The intelligence that makes ROOMATE feel alive", with the twelve-system table beginning character AI, daily schedules, memory, emotions, navigation | **The simulation layer specification** | All twelve systems and their expected behaviours | The thumbnails |
| `43-onboarding-refs.png` | **Screenshot of the brief**: the rest of the twelve-system table, the dirty-dishes worked example, "characters should have coherent routines, not random behaviour", and section 3, the welcome journey, with three onboarding thumbnails | **The onboarding specification** and the clearest statement of the simulation bar | The welcome journey steps; the dishes example as the acceptance test for character AI | The three onboarding screens, which are other products |

---

## 5. How to use this library

1. **Before any scene, material, interface or character work**, open the images
   that cover it and write two lines on what you are matching (`CLAUDE.md`
   section 5).
2. **The world** is `04`, with `03`, `05`, `06` supporting and `brand/25` for
   dressing. The measured values are already in `VISUAL_TARGET.md`.
3. **The interface** is `brand/10` and `brand/11`. The transcription is in
   `VISION.md` sections 2 and 7.
4. **The characters** are the four files in `characters/`, exactly.
5. **Everything in `global/`** is design input for later gates, not a build
   target, and most of it is other people's work.
6. **After any visual change**, screenshot at 390x844, 360x780, 820x1180,
   1180x820 and 1440x900 into `screens/`, put each beside the reference it
   matches, look at them, and fix what does not match before reporting.
