# The World: handoff to a new machine (23 December 2026, 07:00 UTC)

Branch `t23-film-world` (`t23-film-crew` 3c17eae5d is merged in; the game under it is `t23-films-asleep` 5a733b1b0). Read `script.md` for the story, the places and the lines, then this page. The rules are the lead's second brief: 5:40 to 6:00, finished at 1920x1080 by 12:10 UTC, the whole moving film with voices by 08:30.

## The film as it is in code

- The running order is `ORDER` in `tools/film4/shots/index.ts`; the cut, with titles and melts, is `tools/film4/edit.ts`; sound and lines are `tools/film4/cues.ts`; the music is `tools/film4/music.ts`.
- 80 pieces, 357.7 s with the end card, 59 spoken lines, none over another (checked against the takes' lengths). `script.md` still lists `grocer`, `crossing`, `tower-lobby` and `dusk-corner`: they were cut for length, and `walkers`, `bikes` and `junction` came in.
- `tools/film4/voices.ts`: `say(t, id)` gives a line its caption and its sound; `SPOKEN` in `index.ts` moves the speaker's mouth at the same second. Move a line in both places.
- A place with its own life is an `empty` shot in `shots/tour.ts`; `inside()` opens any open place of the map by its id. The chair's shots are in the other files. The two flights and the flat's window are `shots/flights.ts`.
- Changing a caption or a sound does not make a take old (`plain` in `tools/film/studio.ts`). Changing the stage does.

## Voices: done

48 new takes, `assets/library/voiceover/F4-01.mp3` to `F4-48.mp3`, words checked by speech to text, picks in `tools/voiceover/picks.json`, lengths and lips written. About 2,900 characters by our own count of the text. The account's count went from 15,122 to 18,099 while two other sessions used the same account. About 2,000 characters of the film's 5,000 are left for retakes. `F4-38` ("Neat as a ledger") and `F4-34` ("Yacht Row") were heard a little wrong by the checker: listen to them.

A request can hang when another session is speaking: make lines one at a time, `timeout 45 npx tsx tools/voiceover/eleven.ts takes <folder> F4-xx` with `NODE_USE_ENV_PROXY=1`. A take already in the folder is not paid for again.

## Commands

    ROOMATE_HEAVY_SLOTS=1 tools/film/freeze.sh <new folder>      # after a commit, tree clean
    npx tsx tools/film/serve.ts <folder> 5302                    # keep it running
    npx tsx tools/film/still.ts --shots tools/film4/shots/index.ts --only a,b --at 0,0.25,0.5,0.75,1 --size 960x540 --url http://127.0.0.1:5302 --out <folder>
    npx tsx tools/film/take.ts --film world=tools/film4/shots/index.ts@http://127.0.0.1:5302 --work <work> --only a,b --size 1920x1080
    npx tsx tools/film/take.ts ... --draft --size 960x540        # only where motion is the risk
    npx tsx tools/film/join.ts --edit tools/film4/edit.ts --takes <work>/world/takes --out <film.mp4>
    npx vitest run tools/film4 tools/voiceover

- Take and still wait for the render lock by themselves: no `flock` and no `timeout` round them, and none round the join. The join needs every shot of the cut, all at 1920x1080: a draft has to be scaled up first.
- The list is read when the process starts: a change after that is not in it.
- Judge from `<shot>-look-N.jpg`, every sixth frame. A line "LOOK: the light jumps" means hold it.
- One render uses 1.6 to 2 of 4 cores.
- A street shot stopped half way seldom matches itself after a new load and then starts over: let it finish.
- Speed: about 0.5 s a frame for a small room and 1.4 s for the street at 960x540; 2 to 3.4 s at 1920x1080, and about a minute to load.

## State of every shot

"Motion": looked at in motion. "Stills": looked at in stills. "Untested": never drawn as it is now.

| State                                                                                                                            | Shots                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Final at 1920x1080, accepted, only on the old machine (7 to 11 MB each, not in git): copy them over or draw them again unchanged | map-day, map-ride, map-train, map-night, platform                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Passed in motion, no final yet                                                                                                   | ridge, sunset (a mouth was added at 3.5 s since), dance-floor                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Drawn in motion today, not judged by the lead                                                                                    | tub (the red chair on his head is lost against the red sign until 2.3 s and the sail covers him from 1.5 to 2.2 s: cut in from 2.2 s, or move the lens)                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Good in stills today                                                                                                             | taken (chair, banker, face and feet all clear)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Failed in stills today                                                                                                           | belted: a passenger in a cook's hat sits where the red chair stands, and a tray table goes through his snout; seat nobody in row seven's aisle seat or choose an empty row                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Changed after its stills, look again                                                                                             | flat-in: from the living-room window the wall had no ceiling over it and two heads were seen from behind, so it now comes in by the kitchen window (x 11.3) with the lens looking a little down; flat-out: the same window                                                                                                                                                                                                                                                                                                                                                                                          |
| Changed today, never drawn                                                                                                       | sits (chair at x 7.66, z 4.07; the lens now from x 8.95, z 2.5; the bowl kept for him, no joke), descent and ascent (new line, see below), supper (0.5 s longer)                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Untested on this build, seen before on older ones                                                                                | queue 8.7, escalator, taken-wide, gate, biscuit, lane, glasshouse, hush, row-night                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Untested                                                                                                                         | every shot in `shots/tour.ts`: market-row, walkers, market-hall, corner-shop, bikes, square, reception, ward, hotel-lobby, hotel-roof, hotel-room, up-row, green-above, junction, cab, towers, studio, mall-entrance, mall-atrium, fashion, supermarket, forkyard, ninth-course, dealer, station-above, concourse, rail-aerial, airport-aerial, airport-hall, check-in, security, apron, passport, blinds, take-off, tomato, business, coast-above, tram, beach, beach-bar, harbour-day, yachts, saloon, speedboat, cliffs, larkhill-above, number-nine, number-four, club-street, lampside, club, long-night, late |

The framings from the old film (everything whose page is mall, rail, airport, cabin, car, coast or nightlife, and the hospital, Forkyard, the square, the Long Night, late and club-street) were good on the game of 16 December. The ones that open a place by its id (market-hall, hotel, studio, dealer, number-nine, number-four) and walkers, bikes, junction, up-row, towers are guesses: stills first, and one that looks poor is replaced.

## What was learned about the places

- **The city from the air.** From the east or the south, high up, empty snowy lots and bare roads fill the picture: do not open there. From the west, x about -200 to -236, y 70 to 94, z 20 to 24, looking east along the long avenue, it is dense to the horizon with the sun at its end. `descent` and `ascent` use that line. `up-row` has not been checked against this. The first 115 frames of `descent` were drawn: the picture is good, but from y 94 empty lots still show at the right, so start nearer y 70 and turn a little left; and between frames 40 and 80 the lots go from grey to white, as if the snow or the light came in late: give it `lead` seconds and look again.
- **The window.** Number 14's front is at z 16.65, its middle at x -18.32; the third floor's window is at y 10.95. At z 17.75 with a 46 degree lens it fills the frame between its bricks. It is a frosted, softly lit pane: a cut or a 0.3 s melt from it into the flat works.
- **The flat (`stills.html?set=flat`).** No ceiling: keep the top of the frame under about 2.7 m. The table is at x 6.4 to 7.9, z 2.9 to 3.5; chairs 1 and 2 have their backs to the windows, chair 3 faces them, chair 4 is taken away.
- **The Row.** North pavement z 18.35, its height 0.14. Cycle lanes at z 22.35 (going west) and 29.65 (going east), and at x -65.65, -58.35, -3.65, 3.65. Give a street shot `lead` seconds so that walkers and bikes are there.
- **`alone: true`** (ridge, platform, gate) empties the street of the crowd; it needs a build with 3c17eae5d, or bags glide by themselves.
- **Fern Close** is green while the city is in snow.

## Still to make

1. Freeze this commit and serve it. Stills of descent, flat-in, sits, flat-out, ascent first; then these in motion, to the lead.
2. Stills of every untested shot, five a shot. Replace what is poor.
3. Finals, best first, the machine never idle. Ridge, sunset and dance-floor can start at once.
4. Five or more shots where riding or driving is easy to see: bikes, junction, cab, speedboat and tram are meant for it; prove them.
5. The join, then listen: loudness about -14 LUFS, peak under -1 dBTP, music gains in `music.ts` have been set by measured loudness and never heard; footsteps and beds likewise.
6. `docs/films/world/faults.md`: so far Fern Close without snow, and almost no shade under feet on snow.

## Checks

At 06:58 on this commit: `npx vitest run tools/film4 tools/voiceover` 55 passed, the type check of `tools` clean, eslint clean on `tools/film`, `tools/film4` and `tools/voiceover`. The full suite was not run.
