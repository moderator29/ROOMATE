# Recommendations: the index

**Newest, 22 December:** [`UPGRADES-22DEC.md`](UPGRADES-22DEC.md) holds 208 upgrades made from the newest pictures and the code, with ids `U-001` to `U-208`, a top 30 and twenty small things. They are not counted in the totals below.

Agent F (recommendations lane). This folder replaces three overlapping lists: `docs/RECOMMENDATIONS.md` (260 items), `docs/RECOMMENDATIONS-WAVE4.md` (316) and `docs/SMALL-DETAILS.md` (557 details and 50 interface flows). Those files are now short pointers here, and their full text stays in git history (57e6d454, 47e70e9c, 1d45539f).

**2664 items in all.** The clean-up merged 101 duplicates (1,183 became 1,082), and the waves since add the rest. 1961 film, 703 later. Done 244, in progress 95, assigned 362, open 1957, parked 6.

## How to read an item

- **Id** is new and stable: an area prefix and a number (`FLAT-012`). New waves add items at the end of their file.
- **Item** is one plain sentence. **How to build** says how, in one sentence.
- **Size:** S is under a day for one agent, M is one to three days, L is longer. Small-details dressing rows are S by default.
- **Impact:** H means an investor watching would notice, M means a player would notice in the first hour, L is polish. Small-details rows are M when a film sees them and L otherwise.
- **Lane:** A city, B apartment and its scene, C characters, faces, clips, sound and voice, D vehicles and traffic, E film 3, G the prop kit, H the motto in the frontend, UI the interface, Systems, or "new" when nobody owns it yet.
- **Round:** "film" if a pitch film or the showcase needs it now, "later" for the next round (DECISIONS cbeaec4b).
- **Status:**
  - **done** gives the commit on integration (`claude/audit-2026-12-09`).
  - **in progress** names the lane and, where the work sits on a branch not yet merged, the commit.
  - **assigned** names the lane a decision gave the work to: the showcase to Lanes B and C, and the city detail pass to Lane A (DECISIONS 92611891).
  - **open** is not yet taken.
  - **parked** needs the founder's yes.
- **Replaces** lists every old id the item stands for. `R:` is the old RECOMMENDATIONS.md, `W4:` the old wave 4, `SD:` the old SMALL-DETAILS.md as section.row. Search for an old id to find its new home.

## How "done" was checked

Each status comes from integration's git log and the code on 15 December, never from a guess. Notes:

- **The capsule fix (FL-01)** is commit 77656986 on `film-1`. Integration first merged only fe771ca2; the fix itself landed with the merge 3fae08a2, so FLAT-001 is now **done**.
- **CH-06 posture** (fd6d6e12, aa6c39b9) is on `acting`, which is 4 commits ahead of integration, so it stays **in progress**.
- **Done on integration:**
  - the van yield and the blocking: 95526d82;
  - the airport hall: f580147d, with the ceiling in 9593451f;
  - the Deep End: 3c202a94, 682dcfa8;
  - the sea and the beach: 65c4337b;
  - the city detail pass round 1: 4d9bd871, with the hero corner in d734b540, the frontage in b32ed9f3 and the balconies in 6e4ad77c;
  - the hero car: c96b9389;
  - the acting API (look-at, lip flap, eye darts): b5ba811a;
  - winter breath: 557ffc99;
  - hug and high five: ae3ea352.
- **Partly done** is shown as in progress, with what is left.

## The top 30 across everything

This is the order the review's gate asks for: the apartment showcase first, then what makes it funny and smooth, then the city the founder flagged.

| #   | Id                            | Why                                                                            | Size | Lane                  | Status                                                                       |
| --- | ----------------------------- | ------------------------------------------------------------------------------ | ---- | --------------------- | ---------------------------------------------------------------------------- |
| 1   | [FLAT-001](flat-3b.md)        | No capsule ever shows: the curtain waits for the cast.                         | S    | B (with Systems)      | done (77656986, merged in 3fae08a2)                                          |
| 2   | [CHAR-005](characters.md)     | Expression drives posture. It is on `acting` and needs merging.                | M    | C                     | in progress (Lane C: fd6d6e12, aa6c39b9 on `acting`, not on integration yet) |
| 3   | [CHAR-039](characters.md)     | A resting face and posture for each roommate: the review's "distinctive" test. | M    | C                     | assigned (C, the showcase)                                                   |
| 4   | [CHAR-048](characters.md)     | Feet plant, hands reach the real handle, bottoms meet the seat.                | L    | B, C                  | assigned (B, the showcase)                                                   |
| 5   | [FLAT-032](flat-3b.md)        | Soft window light with a penumbra and bounce, not a hard, grainy patch.        | M    | B                     | assigned (B, the showcase)                                                   |
| 6   | [FLAT-033](flat-3b.md)        | Baked ambient occlusion for the flat's shell and big furniture.                | M    | B                     | assigned (B, the showcase)                                                   |
| 7   | [FLAT-017](flat-3b.md)        | Wear and micro-detail on everything near the camera.                           | M    | B, G                  | assigned (B, the showcase)                                                   |
| 8   | [CHAR-002](characters.md)     | Fur that reads as fur: normal, roughness and sheen.                            | M    | C                     | open                                                                         |
| 9   | [CHAR-001](characters.md)     | Tail and ear bones, so the best acting tools work.                             | L    | C                     | open                                                                         |
| 10  | [COM-031](comedy.md)          | A personality file per roommate: habits, walk, reactions and timing.           | M    | B, C                  | open                                                                         |
| 11  | [COM-011](comedy.md)          | Comic timing in the stager: setup, hold, turn, reaction, button.               | S    | B                     | open                                                                         |
| 12  | [CHAR-013](characters.md)     | Reactions staggered by personality, never on the same frame.                   | S    | C                     | open                                                                         |
| 13  | [COM-003](comedy.md)          | The five-way choice after being caught: the showcase centrepiece (e314e936).   | M    | B                     | open                                                                         |
| 14  | [FLOW-001](motto-flow.md)     | One easing and timing vocabulary for the whole game.                           | S    | UI                    | open                                                                         |
| 15  | [CHAR-007](characters.md)     | A walk with personality for each roommate.                                     | M    | C                     | open                                                                         |
| 16  | [CHAR-008](characters.md)     | Starts, stops and turns without foot skate.                                    | M    | C (with Systems' rig) | open                                                                         |
| 17  | [CHAR-009](characters.md)     | A real sit.                                                                    | S    | C                     | open                                                                         |
| 18  | [CHAR-010](characters.md)     | Eating that reads on a phone.                                                  | S    | C                     | open                                                                         |
| 19  | [CHAR-049](characters.md)     | Arguing with the whole body: a matched pair clip.                              | M    | C                     | assigned (C, the showcase)                                                   |
| 20  | [FILM-012](films.md)          | A one-take opening through the window into the kitchen.                        | M    | B                     | open                                                                         |
| 21  | [FLAT-052](flat-3b.md)        | The flat is alive before the player touches anything.                          | S    | B                     | assigned (B, the showcase)                                                   |
| 22  | [FLAT-036](flat-3b.md)        | The window views from the founder's images 1 to 3, with parallax.              | M    | A, B                  | assigned (B, the showcase)                                                   |
| 23  | [CHAR-030](characters.md)     | Contact shadows under every raccoon and carried prop.                          | S    | C                     | open                                                                         |
| 24  | [MALL-001](mall.md)           | Townsfolk at the raccoons' finish and adult scale.                             | L    | C                     | in progress (Lane C)                                                         |
| 25  | [UI-039](ui-flows.md)         | The context wheel on the right edge: the best action first.                    | M    | UI                    | open                                                                         |
| 26  | [SND-012](sound.md)           | Room tone everywhere: never true silence.                                      | S    | C                     | open                                                                         |
| 27  | [BLD-001](buildings-roads.md) | Lit rooms behind the city's glass at dusk.                                     | S    | A                     | open                                                                         |
| 28  | [BLD-007](buildings-roads.md) | Skyscraper curtain walls with mullions, spandrels and reflections.             | M    | A                     | assigned (A, city detail pass)                                               |
| 29  | [BLD-008](buildings-roads.md) | A distinct crown on every tower.                                               | S    | A                     | assigned (A, city detail pass)                                               |
| 30  | [BLD-017](buildings-roads.md) | Soft, correct street-lamp pools instead of blown discs.                        | S    | A                     | assigned (A, city detail pass)                                               |

## The files

| File                                     | Area                                                     | Items | Film | Later | Done | In progress | Assigned | Open | Parked |
| ---------------------------------------- | -------------------------------------------------------- | ----- | ---- | ----- | ---- | ----------- | -------- | ---- | ------ |
| [flat-3b.md](flat-3b.md)                 | Flat 3B: the rooms, light and dressing                   | 281   | 232  | 49    | 7    | 17          | 67       | 190  | 0      |
| [flat-actions.md](flat-actions.md)       | Flat 3B: actions on roommates and objects                | 107   | 85   | 22    | 3    | 1           | 10       | 91   | 2      |
| [characters.md](characters.md)           | Characters: models, faces and animation                  | 111   | 98   | 13    | 7    | 7           | 26       | 71   | 0      |
| [comedy.md](comedy.md)                   | Comedy and humour in the characters                      | 161   | 129  | 32    | 18   | 2           | 21       | 120  | 0      |
| [films.md](films.md)                     | The pitch films and camera grammar                       | 31    | 31   | 0     | 3    | 3           | 0        | 25   | 0      |
| [building.md](building.md)               | Number 14: landing, stairs, lift and lobby               | 80    | 48   | 32    | 0    | 0           | 6        | 74   | 0      |
| [city-streets.md](city-streets.md)       | City streets, the hero corner and Fairlight Square       | 139   | 123  | 16    | 23   | 5           | 3        | 108  | 0      |
| [buildings-roads.md](buildings-roads.md) | City buildings, skyscrapers and roads                    | 18    | 18   | 0     | 7    | 4           | 5        | 2    | 0      |
| [market.md](market.md)                   | Market Row                                               | 66    | 52   | 14    | 2    | 0           | 0        | 64   | 0      |
| [home-streets.md](home-streets.md)       | The three home-view streets                              | 37    | 35   | 2     | 1    | 1           | 7        | 27   | 1      |
| [mall.md](mall.md)                       | The Glasswharf mall, supermarket and food court          | 113   | 85   | 28    | 0    | 6           | 8        | 99   | 0      |
| [station-train.md](station-train.md)     | The station and the train                                | 74    | 57   | 17    | 4    | 8           | 4        | 58   | 0      |
| [airport.md](airport.md)                 | The airport hall                                         | 77    | 63   | 14    | 5    | 0           | 6        | 66   | 0      |
| [cabin-airfield.md](cabin-airfield.md)   | The airfield, the airliner cabin and the jet bridge      | 46    | 41   | 5     | 7    | 4           | 6        | 29   | 0      |
| [car-bike.md](car-bike.md)               | The car and the bike                                     | 51    | 43   | 8     | 7    | 0           | 0        | 44   | 0      |
| [club.md](club.md)                       | The Deep End and the night out                           | 64    | 53   | 11    | 12   | 3           | 4        | 45   | 0      |
| [coast.md](coast.md)                     | The coast (Gull Point) and the lake resort               | 83    | 62   | 21    | 10   | 0           | 3        | 70   | 0      |
| [districts.md](districts.md)             | The hospital and the other districts                     | 43    | 6    | 37    | 4    | 4           | 9        | 26   | 0      |
| [ui-flows.md](ui-flows.md)               | Interface: HUD, phone, buttons and flows                 | 390   | 293  | 97    | 45   | 3           | 86       | 255  | 1      |
| [sound.md](sound.md)                     | Sound                                                    | 44    | 38   | 6     | 3    | 4           | 10       | 26   | 1      |
| [motto-flow.md](motto-flow.md)           | "Slow is smooth, smooth is fast": pacing and transitions | 39    | 36   | 3     | 8    | 1           | 4        | 26   | 0      |
| [multiplayer.md](multiplayer.md)         | Multiplayer                                              | 68    | 34   | 34    | 2    | 4           | 12       | 50   | 0      |
| [systems.md](systems.md)                 | Systems, consistency, pipeline and performance           | 137   | 95   | 42    | 10   | 1           | 24       | 101  | 1      |
| [seasons-weather.md](seasons-weather.md) | Seasons and weather                                      | 60    | 20   | 40    | 2    | 2           | 7        | 49   | 0      |
| [pets.md](pets.md)                       | The pets: Biscuit the dog and Tuesday the cat            | 27    | 19   | 8     | 3    | 5           | 0        | 19   | 0      |
| [landlord.md](landlord.md)               | The landlord                                             | 33    | 18   | 15    | 5    | 2           | 3        | 23   | 0      |
| [story.md](story.md)                     | Story mode hooks                                         | 35    | 21   | 14    | 1    | 0           | 4        | 30   | 0      |
| [social.md](social.md)                   | Social and sharing                                       | 25    | 18   | 7     | 5    | 1           | 6        | 13   | 0      |
| [home-tiers.md](home-tiers.md)           | Home tiers: richer homes                                 | 28    | 17   | 11    | 10   | 2           | 1        | 15   | 0      |
| [activities.md](activities.md)           | Activities: the gym, the park and days out               | 39    | 24   | 15    | 0    | 1           | 14       | 24   | 0      |
| [comedy-map.md](comedy-map.md)           | The comedy library, mapped to places                     | 132   | 51   | 81    | 21   | 0           | 0        | 111  | 0      |
| [materials.md](materials.md)             | Shared materials: wood, fabric, metal, glass and stone   | 19    | 12   | 7     | 9    | 4           | 0        | 6    | 0      |
| [hotel.md](hotel.md)                     | The Overnight hotel                                      | 6     | 4    | 2     | 0    | 0           | 6        | 0    | 0      |

## Waves after the clean-up

New waves are added to the right file under a dated heading, with fresh ids, and listed here.

- **Wave 5, 15 December:** the bigger Flat 3B, room by room: 42 items at the end of [flat-3b.md](flat-3b.md).
- **Wave 6, 15 December:** the three home-view streets: 24 items in [home-streets.md](home-streets.md).
- **Wave 7, 15 December:** the lobby, the lift and the stairs: 20 items in [building.md](building.md).
- **Wave 8, 15 December:** the roof terrace: 12 items in [building.md](building.md).
- **Wave 9, 15 December:** Market Row as a place to live in: 24 items in [market.md](market.md).
- **Wave 10, 15 December:** the hospital and the other districts (later): 22 items in [districts.md](districts.md).
- **Wave 11, 15 December:** the phone apps, app by app: 25 items in [ui-flows.md](ui-flows.md).
- **Wave 12, 15 December:** onboarding and the first five minutes: 20 items in [ui-flows.md](ui-flows.md).
- **Wave 13, 15 December:** the multiplayer flat: 18 items in [multiplayer.md](multiplayer.md).
- **Wave 14, 15 December:** seasons and weather: 20 items in [seasons-weather.md](seasons-weather.md) (new file).
- **Wave 15, 15 December:** night life, the whole night out: 18 items in [club.md](club.md).
- **Wave 16, 15 December:** the pets: 16 items in [pets.md](pets.md) (new file).
- **Wave 17, 15 December:** the landlord: 14 items in [landlord.md](landlord.md) (new file).
- **Wave 18, 15 December:** the showcase, the 3am kitchen thief, a deep pass for Lane B: 42 items in [comedy.md](comedy.md).
- **Wave 19, 15 December:** story mode hooks: 21 items in [story.md](story.md) (new file).
- **Wave 20, 15 December:** accessibility: 18 items in [ui-flows.md](ui-flows.md).
- **Wave 21, 15 December:** performance on phones: 21 items in [systems.md](systems.md).
- **Wave 22, 15 December:** the airport end to end: 20 items in [airport.md](airport.md).
- **Wave 23, 15 December:** the coast and Gull Point, with phone budgets: 18 items in [coast.md](coast.md).
- **Wave 24, 15 December:** the station quarter's main street: 15 items in [station-train.md](station-train.md).
- **Wave 25, 15 December:** character customisation and the wardrobe: 18 items in [characters.md](characters.md).
- **Wave 26, 15 December:** the ambience beds and voice-over placement: 18 items in [sound.md](sound.md).
- **Wave 27, 15 December:** social and sharing: 15 items in [social.md](social.md) (new file).
- **Wave 28, 15 December:** jobs and the work loop: 16 items in [systems.md](systems.md).
- **Wave 29, 15 December:** the mall as a trip: 15 items in [mall.md](mall.md).
- **Wave 30, 15 December:** the flat's tiers for richer homes: 15 items in [home-tiers.md](home-tiers.md) (new file).
- **Wave 31, 15 December:** neighbours and the building's other flats: 12 items in [building.md](building.md).
- **Wave 32, 15 December:** chores and the rota in depth: 12 items in [flat-actions.md](flat-actions.md).
- **Wave 33, 15 December:** food and cooking: 14 items in [flat-actions.md](flat-actions.md).
- **Wave 34, 15 December:** money: rent, bills and the Jar: 12 items in [systems.md](systems.md).
- **Wave 35, 15 December:** parties at the flat: 12 items in [flat-actions.md](flat-actions.md).
- **Wave 36, 15 December:** the roommates' arguments and making up: 12 items in [comedy.md](comedy.md).
- **Wave 37, 15 December:** bathroom comedy: 11 items in [comedy.md](comedy.md).
- **Wave 38, 15 December:** night in the flat: 12 items in [flat-3b.md](flat-3b.md).
- **Wave 39, 15 December:** the gym: 12 items in [activities.md](activities.md) (new file).
- **Wave 40, 15 December:** the park: 12 items in [activities.md](activities.md).
- **Wave 41, 15 December:** holidays away, the coast and further: 13 items in [coast.md](coast.md).
- **Wave 42, 15 December:** a loading and error states sweep: 12 items in [ui-flows.md](ui-flows.md).
- **Wave 43, 15 December:** the settings screen: 12 items in [ui-flows.md](ui-flows.md).
- **Wave 44, 15 December:** a copy pass on every screen: 11 items in [ui-flows.md](ui-flows.md).
- **Wave 45, 15 December:** the comedy library mapped to places: 130 items in [comedy-map.md](comedy-map.md) (new file), 21 already built.
- **Wave 46, 15 December:** Flat 3B, second pass room by room: 16 items in [flat-3b.md](flat-3b.md).
- **Wave 47, 15 December:** window views per home: 12 items in [home-tiers.md](home-tiers.md).
- **Wave 48, 15 December:** the city aerial against the founder's blocky still: 13 items in [city-streets.md](city-streets.md).
- **Wave 49, 15 December:** the three films against THREE-FILMS.md: 13 items in [films.md](films.md).
- **Wave 50, 15 December:** faces and expressions per roommate: 13 items in [characters.md](characters.md).
- **Wave 51, 15 December:** animation feel and transitions: 12 items in [characters.md](characters.md).
- **Wave 52, 15 December:** the title screen and the motto beats: 11 items in [motto-flow.md](motto-flow.md).
- **Wave 53, 15 December:** the landscape HUD at 844x390 and 780x360, edge by edge: 12 items in [ui-flows.md](ui-flows.md).
- **Wave 54, 15 December:** vehicles and traffic life: 12 items in [car-bike.md](car-bike.md).
- **Wave 55, 15 December:** crowd variety and townsfolk finish: 12 items in [city-streets.md](city-streets.md).
- **Wave 56, 15 December:** lighting by time of day: 11 items in [seasons-weather.md](seasons-weather.md).
- **Wave 57, 15 December:** shared materials (new area): 11 items in [materials.md](materials.md).
- **Wave 58, 16 December:** the first ten minutes after the Boss Lady joined: 12 items in [ui-flows.md](ui-flows.md).
- **Wave 59, 16 December:** Clip it, second pass: 10 items in [social.md](social.md); SOC-006, 008 and 013 done (dd1fef89), SOC-012 in progress.
- **Wave 60, 16 December:** the Mend as played: 10 items in [districts.md](districts.md); still-based items flagged for a re-shoot.
- **Wave 61, 16 December:** safety between real players: 6 items in [multiplayer.md](multiplayer.md).
- **Wave 62, 16 December:** story mode, second pass: 12 items in [story.md](story.md).
- **Wave 63, 16 December:** weather in play: 12 items in [seasons-weather.md](seasons-weather.md).
- **Wave 64, 16 December:** the station and the train as played: 12 items in [station-train.md](station-train.md).
- **Wave 65, 16 December:** the mall as played: 12 items in [mall.md](mall.md).
- **Wave 66, 16 December:** seasonal festivals, all invented: 12 items in [seasons-weather.md](seasons-weather.md).
- **Wave 67, 16 December:** accessibility in play: 11 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 68, 16 December:** the multiplayer flat as played: 10 items in [multiplayer.md](multiplayer.md), top three with file and line.
- **Wave 69, 16 December:** performance per scene, after the prop kit: 10 items in [systems.md](systems.md), top three with file and line.
- **Re-check 10, 16 December:** after the merge of 59580e24: the carriage (5f544aff, bb0f29cc), the airliner cabin (b53b1f09), traffic (20074cef), kerb zones (e30de1fa) and the first load (a580df9f) close 16 items and advance 8.
- **Wave 70, 16 December:** the landlord, second pass: 10 items in [landlord.md](landlord.md), top three with file and line.
- **Wave 71, 16 December:** the pets, second pass: 8 items in [pets.md](pets.md), top three with file and line.
- **Wave 72, 16 December:** shared materials, second pass: 8 items in [materials.md](materials.md), top three with file and line; MAT-004, 005 and 007 in progress.
- **Wave 73, 16 December:** activities as played: 7 items in [activities.md](activities.md), top three with file and line.
- **Wave 74, 16 December:** the airfield and the cabin as played: 11 items in [airport.md](airport.md) and [cabin-airfield.md](cabin-airfield.md), top three with file and line.
- **Wave 75, 16 December:** the home streets as played: 7 items in [home-streets.md](home-streets.md), top three with file and line; HOME-005 done, HOME-006 in progress.
- **Wave 76, 16 December:** the districts as played: 6 items in [districts.md](districts.md), top three with file and line.
- **Wave 77, 16 December:** the phone apps, second pass, as played: 6 items in [ui-flows.md](ui-flows.md), top three with file and line; Clip it re-checked, nothing new landed.
- **Wave 78, 16 December:** activities as played, second pass: 7 items in [activities.md](activities.md), top three with file and line; only the two jumps can be booked in play.
- **Wave 79, 16 December:** save and load as played: 5 items in [systems.md](systems.md), top three with file and line.
- **Wave 80, 16 December:** the economy balance: 4 items in [systems.md](systems.md), top three with file and line.
- **Wave 81, 16 December:** comedy moments as played: 5 items in [comedy.md](comedy.md), top three with file and line.
- **Wave 82, 16 December:** phone landscape thumb reach: 5 items in [ui-flows.md](ui-flows.md), top three with file and line; UI-191 done.
- **Wave 83, 16 December:** the audio beds as played: 4 items in [sound.md](sound.md), top three with file and line.
- **Wave 84, 16 December:** townsfolk life as played: 3 items in [city-streets.md](city-streets.md), top three with file and line.
- **Wave 85, 16 December:** the multiplayer flat, second pass: 2 items in [multiplayer.md](multiplayer.md); MP-033 to MP-042 re-checked, nothing landed.
- **Wave 86, 16 December:** installing the game: 2 items in [ui-flows.md](ui-flows.md).
- **Wave 87, 16 December:** the Overnight as played: 6 items in the new [hotel.md](hotel.md), top three with file and line.
- **Wave 88, 16 December:** Glasswharf and Forkyard as played: 4 items in [mall.md](mall.md), top three with file and line; MALL-098 to MALL-100 marked assigned (TODO 20d31ccf), MALL-093 still open.
- **Wave 89, 16 December:** the map and the Go panel as played: 4 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 90, 16 December:** the pause sheet and the Den as played: 3 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 91, 16 December:** the Deep End as played: 4 items in [club.md](club.md), top three with file and line.
- **Wave 92, 16 December:** the landlord's visit as played: 4 items in [landlord.md](landlord.md), top three with file and line; LORD-015 and LORD-016 marked assigned (TODO e9560bd6).
- **Wave 93, 16 December:** weather in the flat as played: 3 items in [seasons-weather.md](seasons-weather.md), top three with file and line.
- **Wave 94, 16 December:** the day recap as played: 4 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 95, 16 December:** the Ranks screen: 1 item in [ui-flows.md](ui-flows.md); UI-168 marked assigned.
- **Routing, 16 December:** CLUB-058 to 061, LORD-025 to 028, WX-056 to 058 and UI-234 to 238 marked assigned (TODO, routed 16 December).
- **Wave 96, 16 December:** cooking and food as played: 9 items in [flat-actions.md](flat-actions.md), top three with file and line.
- **Wave 97, 16 December:** the wardrobe and the creator as played: 6 items in [characters.md](characters.md), top three with file and line.
- **Wave 98, 16 December:** the lift and the stairs at Number 14 as played: 6 items in [building.md](building.md), top three with file and line.
- **Wave 99, 16 December:** the Friends and Events screens as played: 9 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 100, 16 December:** errors and being offline as played: 4 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 101, 16 December:** badges and earned gold moments as played: 4 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 102, 16 December:** phone messages as played: 4 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Re-check 11, 16 December:** after the merge of efba197e: the bigger plan (702be11b) closes FLAT-197, 224, 258 and 263 and advances FLAT-209 and 210; Tuesday in the flat (6b60f96c) closes PET-017, 018 and 020; the 7.15 MB first load (78ba272a) closes SYS-029; the hood (df882f5c) advances FLAT-103. Waves 91 to 95 routed in TODO c632018e. The clothes ruling (c632018e) is not in the code yet (CHAR-099).
- **Wave 103, 16 December:** time at work and on the road as played: 2 items in [systems.md](systems.md), with file and line.
- **Wave 104, 16 December:** corner-shop food as played: 1 item in [flat-actions.md](flat-actions.md); COM-088 done (f983479d: a bought lock is a real purchase and changes the next raid), ACT-025 in progress.
- **Wave 105, 16 December:** the accessibility settings as played: 2 items in [ui-flows.md](ui-flows.md), with file and line.
- **Wave 106, 16 December:** papers and the work permit as played: 2 items in [systems.md](systems.md), with file and line.
- **Wave 107, 16 December:** earned moments and small truths as played: 2 items in [ui-flows.md](ui-flows.md), with file and line; UI-245 corrected (`snacksStolen` is never counted).
- **Re-check 12, 16 December:** after the merge of 06b5eb15: the wearables ratchet (09cefabe) advances CHAR-099; the spelling fix (4746d8ef) advances ACT-101 ("Wrong roomate." remains at `events.ts:140`). Waves 96 to 105 routed in TODO 4746d8ef and a2822284: 25 items marked assigned.
- **Wave 108, 16 December:** the Jar, the Stash and the Trail as played: 11 items in [ui-flows.md](ui-flows.md), top three with file and line; wave 107's intro corrected to UI-262 and UI-263.
- **Wave 109, 16 December:** the HUD quest pill as played: 7 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 110, 16 December:** sleep and the night as played: 6 items in [flat-3b.md](flat-3b.md), top three with file and line; FLAT-247 stays open as the look of it.
- **Wave 111, 16 December:** the Bag as played: 7 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 112, 16 December:** the first-run tour in the flat as played: 5 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 113, 16 December:** toasts as played: 5 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 114, 16 December:** joining and leaving as played: 6 items in [multiplayer.md](multiplayer.md), top three with file and line.
- **Wave 115, 16 December:** the indoor camera in tight rooms: 3 items in [flat-3b.md](flat-3b.md), each with file and line.
- **Wave 116, 16 December:** roommates getting stuck in the flat: 4 items in [flat-3b.md](flat-3b.md), top three with file and line.
- **Wave 117, 16 December:** Send and Ask as played: 4 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 118, 16 December:** putting a thing down as played: 5 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 119, 16 December:** Home and Stats as played: 4 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 120, 16 December:** the pause sheet as played: 2 items in [ui-flows.md](ui-flows.md), each with file and line; the long scroll is UI-232.
- **Wave 121, 16 December:** Nosy's quiet hints as played: 3 items in [ui-flows.md](ui-flows.md), each with file and line.
- **Wave 122, 16 December:** the guest shop against the signed-in shop: 13 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 123, 16 December:** Friends and Messages as played: 9 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 124, 16 December:** the beats of a shift as played: 6 items in [systems.md](systems.md), top three with file and line.
- **Wave 125, 16 December:** the Den's handle and line sheets: 5 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 126, 16 December:** voice-over subtitles in the game: 3 items in [sound.md](sound.md), each with file and line.
- **Wave 127, 16 December:** the volume chain: 2 items in [sound.md](sound.md), each with file and line.
- **Re-check 13, 16 December:** after merging integration at 739430fc (motto, acting, prop-kit and Lane S merged): 25 items marked done from 44431e19, aa117033, 11f2577c, b40910d5, ca2d195e, 54f923e4 and ff5fc33f; UI-081 in progress (ce61dc77); waves 117 to 121 routed in TODO e9af052c, 11 items marked assigned. Wave 123's phone-in-hand finding moved into UI-081, where it belongs.
- **Wave 128, 16 December:** the title after the motto merge: 4 items in [motto-flow.md](motto-flow.md), each with file and line; FLOW-025 to FLOW-035 re-checked (seven done, one in progress).
- **Wave 129, 16 December:** small words at the playing sizes: 5 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 130, 16 December:** the character spin as shipped: 3 items in [ui-flows.md](ui-flows.md), each with file and line.
- **Wave 131, 16 December:** Help as played: 2 items in [ui-flows.md](ui-flows.md), each with file and line. The same commit as wave 130 marked UI-214, UI-215, UI-216 and UI-218 done (ddd66598).
- **Wave 132, 16 December:** the forecourt as played: 5 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Re-check 14, 16 December:** the motto branch's earlier commits, now on integration: wave 53's HUD items UI-179 to UI-183, UI-185, UI-187, UI-189 and UI-190 done (235135d7, ccea87d8, de3b6801); FLOW-001 done (7654bb71); SOC-017 and SOC-018 done (235135d7, a4218c7e).
- **Wave 133, 16 December:** the wardrobe in its light finish: 3 items in [characters.md](characters.md), top three with file and line.
- **Wave 134, 16 December:** the day recap on paper: 2 items in [ui-flows.md](ui-flows.md), top two with file and line.
- **Wave 135, 16 December:** the Tonight card on the phone: 2 items in [ui-flows.md](ui-flows.md), with file and line.
- **Re-check 15, 16 December:** CHAR-104 in progress (646bf3f2: wardrobe stills in the light finish at the two phone sizes; the creator not re-shot); CHAR-009 in progress (4709a288: hips on the seat, no pose yet).
- **Re-check 16, 16 December:** after merging integration at 2b3abad0: the night showcase landed (e4e3a436), so COM-070, COM-071, COM-072, COM-109, COM-136 and COM-137 are done; waves 122 to 135 routed in TODO 2b3abad0, 64 items marked assigned (UI-317 to UI-362, SYS-101 to SYS-106, SND-036 to SND-040, FLOW-036 to FLOW-039, CHAR-105 to CHAR-107).
- **Wave 136, 16 December:** the night showcase as played: 10 items in [comedy.md](comedy.md), top three with file and line.
- **Wave 137, 16 December:** per-frame work and textures in code: 7 items in [systems.md](systems.md), top three with file and line.
- **Wave 138, 16 December:** the room as the server runs it: 4 items in [multiplayer.md](multiplayer.md), top three with file and line.
- **Wave 139, 16 December:** a perfect week and a lazy week on paper: 5 items in [systems.md](systems.md), top three with file and line. Corrected the same day: the first draft missed the laptop gigs that pay the jar.
- **Wave 140, 16 December:** stills that prove nothing: 2 items in [systems.md](systems.md), each with file and line.
- **Wave 141, 16 December:** the Jar's Trail grows without end: 2 items in [systems.md](systems.md), each with file and line.
- **Re-check 17, 16 December:** after merging integration at e05157fb: COM-140 done (82f5a5f3, the guards are green again); SYS-119 done and SYS-120 in progress (02928d2c, the HUD still re-shot on a drawn flat).
- **Wave 142, 16 December:** stills taken on an old build: 1 item in [systems.md](systems.md), with file and line.
- **Wave 143, 16 December:** the desk's choice against the clock: 2 items in [comedy.md](comedy.md), each with file and line.
- **Wave 144, 16 December:** library bits that fire on the wrong flat: 5 items in [comedy.md](comedy.md), top three with file and line.
- **Wave 145, 16 December:** the open scenarios, cheapest to ship first: 2 items in [comedy-map.md](comedy-map.md), each with file and line.
- **Wave 146, 16 December:** what the world forgets to say: 2 items in [sound.md](sound.md), each with file and line.
- **Wave 147, 16 December:** what a closed screen forgets: 4 items in [systems.md](systems.md), top three with file and line.
- **Wave 148, 16 December:** row rules that trust the whole row: 5 items in [multiplayer.md](multiplayer.md), top three with file and line. Read only; no migration was applied.
- **Wave 149, 16 December:** the HUD beyond the phone: 5 items in [ui-flows.md](ui-flows.md), top three with file and line.
- **Wave 150, 16 December:** the city on foot: 5 items in [city-streets.md](city-streets.md), top three with file and line, and the Go fare explained (the walk is recommended; the map spec taps the taxi).
- **Wave 151, 16 December:** game feel on foot: 3 items in [characters.md](characters.md), each with file and line.
- **Wave 152, 16 December:** the first rent day: 5 items in [landlord.md](landlord.md), top three with file and line.
- **Wave 153, 16 December:** the first ten minutes of words: 3 items in [ui-flows.md](ui-flows.md), each with file and line. Every onboarding line is twelve words or fewer.
- **Wave 154, 16 December:** install and offline: 2 items in [ui-flows.md](ui-flows.md), each with file and line.
- **Re-check 18, 16 December:** after merging integration at 67441f8f: UI-350 in progress (7f1e22f3, b21a533d: the deal runs on the device and is kept with the save; the gallery is next).
- **Wave 155, 16 December:** the Loop stop on foot: 2 items in [city-streets.md](city-streets.md), each with file and line.
- **Wave 156, 16 December:** the knock that is not rent day: 1 item in [story.md](story.md), with file and line.
- **Wave 157, 16 December:** the silent first purchase: 1 item in [sound.md](sound.md), with file and line.
- **Wave 158, 16 December:** the coast trip in play: 6 items in [coast.md](coast.md), each with file and line.
- **Wave 159, 16 December:** the jet cabin's people: 3 items in [cabin-airfield.md](cabin-airfield.md), each with file and line.
- **Wave 160, 16 December:** the 3am showcase on later nights: 5 items in [comedy.md](comedy.md), each with file and line.
- **Wave 161, 16 December:** the deal's re-spin wait: 4 items in [ui-flows.md](ui-flows.md), each with file and line.
- **Wave 162, 16 December:** what a long session keeps and repeats: 2 items in [systems.md](systems.md), each with file and line. Listeners, intervals and subscriptions were checked and are clean.
- **Wave 163, 16 December:** the words on the newest screens: 3 items in [ui-flows.md](ui-flows.md), each with file and line.
- **Wave 164, 16 December:** the newest stills against the art direction: 2 items in [ui-flows.md](ui-flows.md) and 1 in [coast.md](coast.md), each with file and line.
- **Re-check 19, 16 December:** after merging integration at 67b84110: UI-330 done (e869ef81, 96d6748d: one typing guard for every game key).
- **Wave 165, 16 December:** the coast crowd's near tier, and the deal in an old cloud save: 1 item in [coast.md](coast.md) and 1 in [ui-flows.md](ui-flows.md), each with file and line.
- **Wave 166, 16 December:** two street parts that are never freed: 1 item in [systems.md](systems.md), with file and line.
- **Wave 167, 16 December:** Tuesday's mischief costs nothing: 3 items in [pets.md](pets.md), each with file and line.
- **Wave 168, 16 December:** the room's money paths nobody walks: 3 items in [multiplayer.md](multiplayer.md), each with file and line.
- **Wave 169, 16 December:** a clothes stall with no clothes, and richer homes where the chores cannot be done: 1 item in [characters.md](characters.md) and 1 in [home-tiers.md](home-tiers.md), each with file and line.
- **Wave 170, 16 December:** small switches the game forgets: 1 item each in [ui-flows.md](ui-flows.md), [sound.md](sound.md) and [activities.md](activities.md), each with file and line.
- **Wave 171, 16 December:** a month's streak worth one shift, and film lines from speakers the shot cannot show: 1 item in [systems.md](systems.md) and 1 in [films.md](films.md), each with file and line.
- **Re-check 20, 16 December:** integration is still at 67b84110. The shop kit's second round (6db340bb) built a trolley, a fitting booth, a mannequin bust, napkin dispensers and menu boards, so MALL-017, MALL-036, MALL-037, MALL-053 and MALL-075 are in progress until they are placed. PET-017 stays done; what it left (the cat's events) is PET-025.
- **Wave 172, 16 December:** toilets the public places forgot: 1 item in [station-train.md](station-train.md) and 1 in [airport.md](airport.md), each with file and line.
- **Re-check 21, 16 December:** the station hall built in the rail harness (49d6e93b, 0862f379), which film 2 is shot in: RAIL-015 done (benches with armrests); RAIL-010, RAIL-012 and RAIL-013 in progress (machines with screens but no queue, a clock with no second hand, a kiosk with no barista).
- **Wave 173, 16 December:** small keys on the map and the phone: 2 items in [ui-flows.md](ui-flows.md), each with file and line.
- **Wave 174, 16 December:** a friend on a bad signal: 3 items in [multiplayer.md](multiplayer.md), each with file and line.
- **Wave 175, 16 December:** prop sheets that hide scale: 1 item in [systems.md](systems.md), with file and line.
- **Re-check 22, 16 December:** after merging integration at 5521bc31. Done: CITY-131 (6b89685d, 66a30be4: the market hall has an interior, and the other five shops serve from the door), CITY-134 and CITY-135 (c8602ae7), UI-328, UI-354 and UI-361 (9a903488: one purse), SYS-093 and SYS-114 to SYS-118 (7d2829bb: the week's money), UI-265 (4fdc3f5e) and UI-267 (e8532b9d: Saving), LORD-026 and LORD-027 (f6162f17), SND-041 (32842f6d), COM-142 and COM-145 (f58ba6c2), COM-152 to COM-154 (761d566d), STORY-034 (fc6e0094) and CITY-094 (40054391, 7d3d3601: the rank taxis). In progress: CITY-108 (07509fc2: the far plane no longer cuts the middle distance), LORD-025 (he stands inside the door; the door, the camera turn and the hide are left), COM-144 (phone stills only), RAIL-008 and RAIL-055 (rank and cycle rack), FILM-027 (6f407eba: sunburn in play, not yet in the film). The coast polish (05e4999e: the tram's eaves and seals; 0f42cbcd: the Salty Gull's awning and picture menu; 0c647a74: halt waiters spaced) and the Moss Line check (5482df09) had no open item.
- **Wave 176, 16 December:** the market hall, inside: 4 items in [market.md](market.md), each with file and line.
- **Wave 177, 16 December:** a month of money after the cap: 3 items in [systems.md](systems.md), each with file and line.
- **Wave 178, 16 December:** the first errand and the rent sheet after the cap: 1 item in [story.md](story.md) and 3 in [ui-flows.md](ui-flows.md), each with file and line.
- **Wave 179, 16 December:** two skies in one flat: 2 items in [seasons-weather.md](seasons-weather.md), each with file and line.
- **Wave 180, 16 December:** the night has no door: 3 items in [club.md](club.md), each with file and line.
- **Wave 181, 16 December:** a street that does not see you: 2 items in [city-streets.md](city-streets.md), each with file and line.
- **Wave 182, 16 December:** roommates who work for nothing, and the Wallet without your coins: 2 items in [flat-actions.md](flat-actions.md) and 1 in [ui-flows.md](ui-flows.md), each with file and line.
- **Wave 183, 16 December:** upgrades that change nothing: 2 items in [flat-3b.md](flat-3b.md), each with file and line.
- **Wave 184 to 186, 16 December:** floor marks told apart by colour alone, a flat that forgets when it empties, and the core loop the e2e suite never plays: 1 item in [ui-flows.md](ui-flows.md), 3 in [multiplayer.md](multiplayer.md) and 2 in [systems.md](systems.md), each with file and line.
- **Wave 187, 16 December:** the jar still decides who eats: 2 items in [flat-actions.md](flat-actions.md), each with file and line; ACT-098 done (nothing to change: an AI action moves only cleanliness).
