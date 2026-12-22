# Carry-over, 14 December 2026 (night)

The founder stopped every session and lane and cut the team to three agents. This file holds each lane's unfinished queue, word for word in substance, so nothing is lost.

## Who owns what now

| Agent                 | Takes over                                                                                                                                                                                                           |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **World**             | Lanes 2, 3 (look, camera, characters, cat), 7, 10, 12; Cloud A L19, L20, L21; Cloud C Lanes 26, 27, 28; Cloud D Lanes 31 to 34, 37 and 38 (seafront station, sea, sky, ground: the founder's coastal-rail directive) |
| **Screens**           | Lanes 4, 5, 8; Cloud A L15; Cloud C Lane 25 (`lane25-identity`); Cloud D Lane 39 (the welcome flow: the founder's directive); Cloud E Lanes 35 and 36; Cloud B Lane 24's sheet                                       |
| **Systems and fixes** | Merging Cloud C's head and `lane29-sound`; Lanes 1, 6, 11; Cloud A L13 and L14 (`cloud-a/lane14-rail`); Cloud B Lanes 16, 17, 18, 22, 23, 24b; Cloud C Lane 29; every red check                                      |

Branches not yet on integration: `claude/cloud-c-identity-homes` (17ce87ab, 42 files conflict), `lane25-identity` (5f465577), `lane29-sound` (4df3fb59), `cloud-a/lane14-rail` (8d55dd00), and Cloud D's final branch (to come).

Red on integration at hand-over: `scene/duvet.test.ts` (Lane 3's last duvet revision, unchecked) and `copilot/eval/eval.test.ts` (Nosy cites brand records that no longer exist: market-hall, the-green-crate, the-late-shelf).

## Lane 1: travel, airport, Mend (local, `lane1-travel`)

1. Adopt Lane 17's placement seam (seatFirst/standAt). crowdPlan.ts becomes a thin adapter; CROWD_SPACING retires.
2. Booking-flow proof: shots of the boarded and in-game refusal states (the scripted run timed out in the boarding wait).
3. Papers mounts the BoardingPass card (Lane 36; parity §7).
4. Gate time on the clock (parity §7).
5. In-flight scene. 6. Arrival. 7. Airfield for Lane 18. 8. Mend crowd polish. 9. Staff for every place that has none.
6. e2e spec for the whole flight flow.
7. Collapse → the Mend: fade, ambulance, wake on the ward (parity §7). 12. Pharmacy counter (parity §7).
8. Airport roof in play: the camera never looks above about 3.5 m.

- Gate the final CSS fixes (boardingPass/booking.module.css) and the `?desk=` harness view.

## Lane 4: phone and social (local, `lane4-phone-social-2`)

1. Full checks on the branch (after c75e270d nothing went through heavy.sh).
2. phone.spec and streak.spec at the four sizes: tablet-overlap fix, streak chip, Notices app.
3. Shrink 1440 shots to 1280 wide. 4. Rerun the two-player e2e on a quiet machine.
4. Every phone app on the new look: messages, contacts, wallet, map link, jobs, camera/photos, settings.
5. Friend invites. 7. Nosy app into Lane 24's sheet.
6. Parity: households online, real friendships, achievements to profile_achievements, live events, what memories are for.
7. FRONTEND-INVENTORY rows. 10. call-arrives once a real phone call exists.
8. Streak migration `20261214230000_roomate_daily_streaks.sql`: file only. Applying it needs the founder's yes. Known gap: a signed-in player can call keep_streak_day directly; closing it needs the service-role key on the game server.
   - _Correction, 22 December 2026: it has been applied to the live project since 17 December. Its tables were empty when they were looked at. The game no longer calls the function; the game server counts days and pays (`docs/team/purse-contract.md`)._

## Lane 5: interface (local, `worktree-agent-a85d1b850bcda012b`)

1. HUD layout spec: confirm the margin at 780x360 with the label hidden.
2. Night interface: run hud-night-shots.spec, fix plates that read badly at night, shoot the kit at night.
3. Weather in the interface: ClockPill shows the weather icon from weatherOnDay, and its label names the weather.
4. Parity §7: date and day on the clock sheet and phone; confirm or remove unread `*/copy.ts` sets.
5. System states everywhere: loading, empty, error, offline, each with a retry.
6. Move `screens/lifekit` into `ui/`. 7. Lighter SubHeader back disc and Field (keep 44 px).
7. Every HUD row to New when Lane 25's families land. 9. Jar "house" line (Lane 36); keep the inventory current.

## Lane 7: interiors (local, `worktree-agent-ac1d12d83aa578f9a`)

1. Shoot Flat 3B and the Mend at four sizes (lane7-kit-shots.spec).
2. Apply the modern `look` builds in Flat 3B; update the batch tests; rotate the counter and sink to face the room (they overlap).
3. Flat 3B to the high-end level: oak slats, black joinery, cream textiles, cove light, furnished balcony, set dressing.
4. Kit: TV, fan and AC on/off held in the sim; a smooth cutaway between rooms; more styles.
5. Lane 31's adoption patch and kinds glass-threshold, pool, roof-deck, estate-gate.
6. Other interiors on the kit: Number 14 landings, Green Crate, The Long Night, airport, Glasswharf, tower lobbies, offices, corridors, mall toilets and service corridors, gyms and pools, hotel rooms.
7. One line still to do: `ownSwap()` calls Cloud C's `materialSwap(interiorId)` in scene/props/swap.ts.

## Lane 10: architecture kit (local, `lane10-kit-fixes`)

1. Gate the WIP commit. Possible TS error: `escalator.sound` is an AudioLevelName where registerEmitter wants a SoundId.
2. Reshoot dusk views with the new SkyDome, then every view at four sizes.
3. Ride a lift in the running game (Tern House placed by Lane 2, LiftPanel calls a real car).
4. People riding lifts and escalators (callLift). 5. One draw call per material per lift car.
5. Tower shells with a per-floor entry. 7. Duplex street crops against the reference.
6. Kit applied district by district, Market Row first. 9. Roofs with plant and terraces. 10. More balconies.
7. Entrances with canopies and lights. 12. Studios. 13. Second tower and a skybridge. 14. Curved slab edges.
8. Construction site. 16. Civic buildings. 17. Per-pane glass jitter. 18. KTX2 textures. 19. Re-dimension to scale.ts.

## Lane 11: commerce and brands (local, `lane11-commerce`)

1. Confirm the gate after the 2db35009 merge.
2. The Glasswharf signs never come into frame (camera under the fascias): change the framing.
3. Forkyard escalator head shows grey wall stubs; counters below trailer quality.
4. Solo play: top bar 250 coins vs order panel 1.3K. The order and counter panels must read the player's own purse (ruling d2e08ae6).
5. Map UnitSlot onto Lane 20's mall/units.ts (unitContract()). 6. Linden Walk shops dressed.
6. Market Row stalls on the new look. 8. Every brand's shop screen on the new look.
7. Receipts in the phone. 10. Opening hours honoured everywhere. 11. Ticket number and wait at Forkyard.
8. Lane 13 to know that Loud Neighbours and Half Measures were mirrored into nightlife/venues.ts.

## Lane 2: homes, places, street look (local, `lane2-homes-b`)

1. Finish the street shots (day 1440, night 1180 and 1440, scaled to 1280), look at them, write the cost JSON.
2. Corner shop and scenes over the triangle budget (street 336k, Market Hall 405k, Mend desk 306k, Mend ward 271k). Use `__roomateStreetCost()`; cut shadow casters first.
3. Cheaper character shadows: a blob past a few metres, a simplified caster near.
4. streetSurface.ts: pavement → 'paving', other ground → 'grass' (Lane 16's surfaces are now on integration).
5. Time-of-day table (R-38). 6. Window lights by the hour (seam with Lane 31). 7. Night pavement and street lighting.
6. Lit-sign material for Lane 11. 9. Weather looks. 10. Skyline band R-30.
7. districtKit table, then a look pass per district, Larkhill first. 12. Review Lane 1's riverside-intl. 13. Planting with Lane 28's districtPlanting.

- Measure the draw calls of Lane 23's 60 m tiles against the mid budget of 150.
- Risk: the device panel and Lane 7's `powered` cooling may cool the same room twice.

## Lane 3: characters, sleep, camera (local, `worktree-agent-a45f6112637b5c399`)

1. Look at the duvet's last revision (bed width, skirt, mattress height from RestFrame.across). Earlier shots showed a tall tent past the Mend bed's edge.
2. Prove the bedroom camera's last revision (ROOM_FRAME): earlier, a quarter of the phone frame still showed the facade.
3. Re-run the lie-down e2e (flaky hip check). Look at the near-fade shots for Lane 9.
4. Room in any interior: play it in Tern House 12A and hotel room 904. Wire staging.ts into pair talk.
5. Cat (Tuesday): resume `pnpm meshy:cat` (clip task was at 93%); run CatRig.tsx, `?room&cats`, cat.spec; drive the cat from the sim; feed, play, tray. Meshy spent this session: 57 credits, plus 48 logged on a rejected request. Balance was 1776 before the clips.
6. The follow camera goes inside tree crowns: make crowns camera occluders.
7. Near-camera dither on Mend raccoons: check on a4aaa20d.
8. The Boss's gold chain: a separate chain mesh on the neck socket, with no Meshy spend.
9. Baked clips for the crowd. Six walking speeds, camera presets, sit anchors on work seats, crowd LOD with 1K textures, vehicle poses, lift poses, gym, work and dance clips.
10. Check the slippers swap in play. The street-camera e2e is flaky at the walk-out step.

## Lane 12: vehicles and traffic (local, `lane12-vehicles`)

1. Milestone: buy a car, superbike and scooter through the real wallet, then drive or ride, then park.
2. Re-shoot the street to confirm moving traffic appears (the shots showed almost none before the engine-sound crash fix); add the walk stage at crossings; stop for a raccoon at the line.
3. Draw the buses in the street (busesInTraffic; needs Lane 14's city-to-district transform).
4. Parking: street bays, mall car park P1, home garages. 5. Taxi: hail, ride, pay.
5. Driving screen on the new look. 7. Getting in and out, doors, mounting bikes, with Lane 3's poses.
6. Adopt Lane 19's traffic field; retire the orange-box family car; re-measure the tyre cost after a4aaa20d and batch per 60 m tile if needed.
7. Night headlights. 10. Brake and indicator state from the sim. 11. Headlamps as their own patches; a superbike body; the motorcycle looks like a toy; stepped headlamp edges.
8. Ownership, garage and dealership screens. 13. Engine, horn and door sounds. 14. Online purchase through buyVehicle (parity §7).

## Lane 6: bugs, help, admin (local, `lane6-bugs-c`)

1. Run lint, format and tests on the WIP; fix what they raise.
2. Re-shoot lane6-help-admin-shots.spec as JPEG at four sizes (the copilot shots are stale).
3. The calendar survives a room restart; a shared flat's HUD shows state.calendar.
4. Finished surfaces for the footwear model and the flat save. 5. AUDIT #29 (the sound.spec Coin sheet).
5. Sweep for contradictory options. 7. Cloud-save screenshots. 8. Help key on the phone; an unread dot on the pause menu's Help row.
6. Filters for the admin audit log. 10. hardening.spec: "whole flow" uses removed test ids; "doing it wrong on purpose" times out.

- Migrations 20261215010000 (staff screens) and 20261215020000 (character spin): files only. Applying them needs the founder's yes.

## Lane 8: story (local, `lane8-missions`)

0. Re-run the four-size story and hud-layout e2e, review the shots, commit the JPEGs, confirm send-back #3 (place label at 780x360).
1. Chapter two in the new places. 2. Cutscenes: Lane 3's CameraRig reads storyCameraPose(). 3. Restyle onto Lane 25's identity.
2. Recap screens. 5. Sound cues D-S2 and D-S4. 6. Chapter select. 7. W-21: story choices shown in the world.
3. Keep the story on the newest look. 9. Decide whether story moments go into memories.

## Cloud A: city (`claude/cloud-a-city` at 3084e9b4; L14's P2 is on `cloud-a/lane14-rail` at 8d55dd00, unmerged because it conflicts in NetProvider.tsx, protocol.ts and HouseRoom.ts)

**L13 nightlife:** 0. Day-1 "Sold out" fix (players' reserve, unverified; needs the test that every day-1 non-door night is buyable). 1. enterVenue/orderDrink zod intents plus server handlers. 2. Club sound wiring (registerClubRig, useSoundZone). 3. Lane 9 critique: no black silhouettes, every view at four sizes. 4. Lampside mount at (380,-260). 5. The Deep End interior. 6. The other four venues. 7. Club-night story beat. 8. The Long Night to the club standard. 9. Lane 33 assets. 10. Lane 28 plantSlot in TREES/PALMS.

**L14 rail:** 1. P2 ticket machine (half-built on the separate branch). 2. P1c station zones and emitters. 3. Kerb boards legible at 844x390. 4. P3 gate check. 5. P4 train on the travel sheet. 6. Q1b Lane 2 anchors. 7. Q2 riding the train. 8. Q5 Glide viaduct to the airport. 9. Q6 night service. 10. Q7 bus shelters, coach. 11. Q8 pier and ferries. 12. Q9 lift and stairs. 13. Q10 other stations. 14. Apply Lane 37's seafront-station patches.

**L15 map:** 0. Kit parts in place of six raw buttons (WIP, guard not re-run). 1. Fast travel with arrival card. 2. HUD Go sheet onto ways.ts. 3. District labels and landmarks. 4. Live markers. 5. Friends from presence. 6. Route line in the world. 7. Search, saved places, collections. 8. Registry from riverside-layout.ts, plus Tower Quay, Glasswharf and the airport. 9. W-13 stage data.

**L19 vehicles:** 0. Traffic-field adapter (needs Lane 12's sign-off for the one-line switch). 1. Bus, motorbike, scooter and bicycle models. 2. Emergency liveries. 3. Taxi and fleet liveries. 4. Paint and light signatures with Lane 30. 5. Five new light signatures. 6. Parked-car variety. 7. Night and wet passes. 8. Clearcoat paint. 9. Lane 9's vehicle notes.

**L20 mall:** 0. Lane 9's P1s: blank shopfronts, empty parking, flat escalator, night = day, 10.7 MB vs 8 MB textures, about 150 draw calls; no white empty nearest unit; bigger sign letters. 1. The mall in normal play with the buy flow on the real wallet. 2. Atrium and escalator sound. 3. Rideable lifts on Lane 10's machine. 4. Forkyard. 5. Cinema lobby. 6. Toilets, security, wayfinding. 7. Plants, bins, benches. 8. Car-park link. 9. People. 10. Placed in Tower Quay.

**L21 roads:** 0. Furniture on the furniture line in the game; Market Row re-shoot. 1. Fold Lane 2's ground pass, retire streetParts. 2. Road network across the 3600x2400 city. 3. Market Row night and wet; push buttons. 4. Signs, stops, bollards, benches, bins, cabinets, bike racks, railings. 5. Approved street-lamp meshes. 6. Roundabouts. 7. Deck generator, bridges, elevated road. 8. Cars in bays. 9. Night lighting. 10. Tree pits. 11. Footstep surfaces. 12. Street names.

## Cloud B: life (`claude/cloud-b-life` at 54960060)

Known failures on its head, all in copilot WIP: counters.test.ts type errors (`.route`) and 2 failing tests; eval.test.ts 3 failing (Lane 24 fixed the two known gaps, so the `gap` expectations need updating); engineClient.test.ts unused `deps()` helper; engineClient.ts unused `answerQuestion` import; lint: copilot.spec.ts:95 `!=` → `!==`.

**Lane 16 sound:** 1. Full gate on the wired wind and walla recordings. 2. A human listen to walla for words. 3. Re-run sound, flow-sound and sound-zones specs. 4. Shop doors, rain on roofs, thunder, door slams, wet-tyre hiss. 5. Sound intake script. 6. Ambience and Voices sliders. 7. Footsteps and object sounds onto the engine. 8. Replace synth placeholders. 9. Seafront zone for Lane 38.

**Lane 17 city life:** the placement seam is done (48f249df); Lane 1 adopts it. 1. Visible errands. 2. People on raised floors. 3. Schedules and destinations. 4. Riding lifts, escalators and rail. 5. Waiting at crossings. 6. Shop queues by hours. 7. Weather reactions. 8. Night crowds by district. 9. Groups, families, workers, vendors, animals and birds. 10. Crowd detail by distance (R-37). 11. People shots on the new HUD. 12. Kerb waiters step back; groups don't share a post.

**Lane 18 activities:** 1. Reshoot the jump, Profile skills, gym and pool at night. 2. Run activity-jump.spec (never run). 3. Full gate. 4. Gym and pool reachable (Lane 27's place). 5. Multiplayer roster. 6. Basketball, five-a-side. 7. Tennis, jog, picnic. 8. Bowling, arcade. 9. Cinema. 10. Beach. 11. Rooftop evenings. 12. Later activities.

**Lane 22 people at work:** 1. Desk sheet shows the face of whoever is on; cap Mend staff in view; run perf budgets on mend-desk and mend-ward. 2. Keepers as real raccoons on venue hours, then behind Lane 11's counters. 3. Ledger House and mall staff. 4. Club security. 5. Plot Seven crew and the site job. 6. The Hearing House. 7. Fur clearance on the Boss's vest.

**Lane 23 performance:** 1. Title script 757 KB, still over the 450 KB target: split the 195 KB content chunk. 2. Market Hall at 405k (crowds, tyres, road kit). 3. A third crowd detail band. 4. Streaming with prefetch on "Go here". 5. Device tiers. 6. Quality settings screen. 7. Per-vehicle budget checks.

**Lane 24 Nosy sheet:** 1. Fix lint and the failing tests above; full gate. 2. Copilot e2e at four sizes; reshoot. 3. Lane 25's icon and button families. 4. Hint chip e2e. 5. Privacy switches in the Den. 6. Loading and error shots. 7. Phone app entry, story hints, "Show on map".

**Lane 24b Nosy engine:** 1. Item 13, staff-only live counters: test it, run tools/db/copilot.test.sql. 2. Prompt-cache check (one live eval). 3. Live model check: needs the founder to set ANTHROPIC_API_KEY in Vercel. Migrations are files only.

## Cloud C: identity and homes (`claude/cloud-c-identity-homes` at 17ce87ab; `lane25-identity` at 5f465577 and `lane29-sound` at 4df3fb59 pushed separately because they conflict)

Known failure on its head: goPlaces.test.ts "never offers a shut or listed place, a room or a floor", probably from Lane 26's Studio 12A on Tern House floor 12.

**Lane 25 identity:** 1. P1 send-backs (on lane25-identity): one coin icon with a guard; title hierarchy and raccoon; Chip selected+hover contrast; four-size retake. 2. Audit items, each with a guard: icon sizes and strokes, one icon set, nine button families into one, durations, --stagger, one enter/exit keyframe set, one veil, reduced motion. 3. The 36 buttons outside the family. 4. Re-check the 5 re-pointed sheets (KerbScreen .way lost its card look). 5. Night interface shot. 6. Streak chip. 7. Empty, error and offline art. 8. Transitions between every screen. 9. Story screens. 10. Showroom and premium purchase card.

**Lane 26 homes:** 1. ownSwap → materialSwap; restore the rug stripe. 2. Studio 12A by lift (fix goPlaces). 3. Glasshouse on Lane 10's bungalow shell. 4. Gardens. 5. Sleep on each bed. 6. Re-shoot both homes. 7. Larkhill family duplex. 8. The Crest. 9. High-rise with rideable lifts. 10. Tower Nine penthouse. 11. Price tiers. 12. Viewing and buying with server money. 13. Moving in.

**Lane 27 The Overnight:** 1. Shared lift machine. 2. Room 904 on RestObject. 3. Check-in through useJar.spend, key after the spend. 4. Look send-backs: roof planting, pool edge and water, swimmers, tower street shot, lobby materials. 5. Checkout and bill. 6. Stillwater Lodge. 7. The Commons. 8. Bookings on phone and map. 9. Tower floors, window lights, gates, stair, plant room. 10. Uniforms, gym and spa.

**Lane 28 landscape:** 1. Plant Lane 10's buildings through buildingSeam. 2. Every district's planting, Fairlight Square's blob trees first. 3. Deck planters; break up the hedge card grid. 4. Parks. 5. Roof and podium planting. 6. Pool planting. 7. Seasons. 8. Night uplights. 9. Crowd ground reads plant obstacles.

**Lane 29 sound:** 1. Merge lane29-sound under Lane 16's rulings (walla on context.people, wind beds on the wind drive, sourced files under synthesised ids, vehicle loops on 'sfx'). 2. Fill STEPS[feet][surface]; drop its own useFeet and wet. 3. Tests: never hours and phase both; no stacked beds. 4. Stairs at 0.62 s. 5. District day beds. 6. Seafront soundscape (waterfront zone in WIP). 7. Every catalogue row placed. 8. Intake and first-pack sizing. 9. Lampside over club stems. 10. A human listen to the story cues.

## Cloud E: frontend (`claude/cloud-e-frontend` at 9985d1ff)

**Lane 35 shell:** 1. Spin reveal at 844/780: "Ask for a re-spin" clipped. 2. Cast strip names truncated. 3. All lucide imports through shell/icons.ts. 4. Home hotbar at 780x360: 44 px and labels. 5. "Your things" in the phone. 6. Wardrobe. 7. Profile and Stats. 8. Mileposts and Lights Out. 9. Recaps and save notice with the streak chip. 10. Help, ask, report, safety look. 11. Saved mark and save-conflict card. 12. RaccoonPreview on the neutral studio. 13. Night pass and Lane 25 swap.
For others: the spin route must match verifySpin; cast models show in T-pose on reveal (Student, Bill-Payer); the 3D raccoon's first frame is slow in software rendering.

**Lane 36 life screens:** 1. ItemThumb on Shop, Bag, Larder, Work; review notes; seeded save and contrast. 2. ScreenSheet on all §6/§7. 3. Map and Kerb on map/ui; Forecourt through ItemThumb; Put it down in room view. 4. Thumbnails in IndexedDB. 5. §6 sheets and modals. 6. Shift run and pay slip. 7. Buy and cook lists. 8. Ticket sheets (box office, rail, flight). 9. Activity card. 10. Split it. 11. Eating. 12. Eviction warning and final card. 13. Counters. 14. Lift panel. 15. Mend visit. 16. Map search and filters, place, forecourt and 360, journey. 17. Send-coin sheet and live wallet. 18. Night pass and Lane 25 swap.
Also: zz-populated e2e needs a server in CI or a stated skip; FRONTEND-INVENTORY row 7.1 repoints to map/ui.

## Taken off integration while merging (recover from history)

- **L19's `world/vehicle/design/DesignedTraffic.tsx`** (Cloud A commit 8d8351b3): the traffic-field adapter, built on the old `transit/fleet.ts` that Lane 12 replaced with `world/vehicle/VehicleFleet`. L19 had switched StreetScene and DistrictPreview to it; both are back on Lane 12's `transit/Traffic.tsx`. Port it onto `VehicleFleet.write()` and switch back once it draws through the new fleet.
- **Lane 11's `commerce/mallTenants.ts`**: superseded by L20's `mall/units.ts`, which carries each unit's tenant from Lane 11's table. A tenant change is now one `brandId` in units.ts.

## Cloud D: assets, vehicles, seafront, welcome (`claude/cloud-d-assets-vehicles` at 1c614c53; `cloud-d/lane39-welcome` at 34a1f059 pushed separately)

Red on its head: CoastPlace.tsx imports a Backdrop.tsx Lane 37 never wrote; SeaEnvironment.tsx:64 SkyUniforms type; SkyDome.tsx:159-160 position/updateMatrixWorld called on a Material; asset-register guard (run `pnpm assets:ingest && pnpm assets:diet && pnpm assets:founder-list`); livedIn.test.ts (Lane 32's W-10 WIP). Lane 34's 45 screenshots are still PNG.

**L30 vehicles (World):** 1. Superbike and scooter proof at four sizes. 2. Stand-ins at 4 materials per car, lamps in the emissive atlas. 3. Player showroom on the v2 kit. 4. Buy flow through buyVehicle. 5. Garage and parking. 6. Paint and wheel customising. 7. Thumbnails for "your things". 8. The full collection by category. 9. Traffic stand-ins at LOD2. 10. Jump plane for Lane 18. 11. Muscle-car rework plan. 12. Sound hooks. Sketchfab picks wait on the founder's account answer.

**L31 recommendations A (World):** 1. W-03, W-06, W-11, W-12 views to trailer quality. 2. The four W-01 fixes. 3. adoption.patch for Lane 7 (unverified). 4. W-02. 5. W-05. 6. W-18 with the nine STREET_NEUTRALS hexes. 7. Harness sheets for five places. 8. Night pass on the four views. 9. W-22 to W-26 (W-23, W-24 first).

**L32 recommendations B (Systems):** 1. W-10 lived-in homes (tests red). 2. W-07 browser proof. 3. W-16 listings and dusk tour. 4. W-15 missing everyday places. 5. W-21 with story. 6. W-08 clip manifest. 7. Parity audit. 8. W-19, W-17, W-14, W-20. 9. W-27 to W-29. Done: W-13 patch for L15 in docs/design/recs/W-13.md.

**L33 sourcing (World):** 1. Grime notes on batches 2, 3, 5. 2. Desk lamp under 6k. 3. LOD-trial results in the register. 4. Second rail pass. 5. Game-weight trees. 6. Interior second pass. 7. NPC clothing and clip sources. 8. Street furniture second pass. 9. Commercial props. 10. Nature props and rain HDRIs. 11. ambientCG zips. 12. Replacement map. 13. Cloud A's asks: palms and street trees, bar stools, club speakers, DJ gear, terrace furniture, patio heater; a plain granite kerb texture and a cast-iron grate.

**L34 gallery (World):** 1. Intake end to end. 2. Material-pass preview. 3. Beside-raccoon renders for every shortlisted candidate. 4. Pre-intake checks. 5. Slot view. 6. Draco and KTX2. 7. Rigged candidates. 8. Before/after view. 9. Review marks. 10. Near-duplicate warning. 11. Screens as JPEG.

**L37 seafront station (World, the founder's directive):** 1. Write Backdrop.tsx. 2. Shots of the crossing, track and road beside ref-level-crossing-sea. 3. Platform. 4. Our own tram, for the main session's check before it goes in. 5. Overhead wires. 6. People and barrier timing on Lane 14's timetable. 7. Night pass. 8. Adoption patch for Lane 14.

**L38 sea, sky and ground (World, the founder's directive):** 1. Fix the SkyDome and SeaEnvironment type errors. 2. Ocean with glitter beside frames/video1-07.jpg. 3. Shoreline foam and wet sand. 4. Golden-hour sky. 5. Day, golden hour, night. 6. Ground kit through the material pass. 7. SOUNDSCAPE.md for sound. Seam with L37: SeaSky.tsx props minuteOfDay, shore {z, fromX, toX}, seaFacing.

**L39 welcome flow (Screens, the founder's directive; branch cloud-d/lane39-welcome):** 1. Build on BootScreen, SceneLoading, TitleScreen, WelcomeScreen. 2. Live seafront title scene. 3. Tap to start, unlocking audio. 4. Front door with Continue, the flat, streak and next rent. 5. Loading card with tips. 6. Transitions. 7. Shots at four sizes plus the rotate card. 8. Lane 9's title critique. Done: docs/design/welcome/FLOW.md.
