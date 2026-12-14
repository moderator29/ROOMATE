# Carry-over, 14 December 2026 (night)

The founder stopped every session and lane and cut the team to three agents. This file holds each lane's unfinished queue, word for word in substance, so nothing is lost. `docs/TODO.md` assigns these items to the three agents: World, Screens, Systems and fixes.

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
