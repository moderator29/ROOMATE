# The City Never Sleeps: handoff, 23 December, 06:40 UTC

Read `BRIEF-2.md` (this folder) first: about three minutes, 32 or more spoken lines, ElevenLabs voices, a raccoon who tells it. The script and shot list below are a **draft plan, not approved and not begun**: no new voice has been made (the account stood at 15,122 of 40,000 characters; the film may use 5,000, retakes included).

What exists is a 93.95 s cut. All of it can go into the long film. `shots.md` describes that cut and its rules.

## The plan for three minutes (draft)

The Night Owl tells it. He slept through the whole night and tells it as if he had been there; the pictures say otherwise. He is caught at the end by the photo with the gap in it. Then the door opens, the four are back, and it is "Night time. Finally. My hours."

New telling lines are ideas (N, no takes yet). F2 numbers are takes we have, in `assets/library/voiceover`.

| #   | s   | Scene                                             | Stage                                       | Spoken                                                                                                           |
| --- | --- | ------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 1   | 6   | Hook: the photo, the flash, the gap               | `hook-photo`, have                          | F2-30. N Owl: "Look at that. The best night of our lives. I was there."                                          |
| 2   | 7   | Motto over the city at dusk                       | aerial: borrow from film-world              | The motto                                                                                                        |
| 3   | 12  | The flat, who is who                              | `plan`, have; longer                        | N Owl on the Boss, the Bill-Payer, the Freeloader, Gym Bro, one dry line each; F2-01, F2-02, F2-03, F2-04, F2-19 |
| 4   | 12  | Market Row, real play, the market                 | `row-play`, have; market new                | F2-05, F2-06 (needs him awake: give the words to somebody else or leave out), F2-07, F2-08                       |
| 5   | 9   | Noodles                                           | `sample`, have                              | F2-40, F2-41                                                                                                     |
| 6   | 10  | Fairlight Square, lights, the run                 | new                                         | F2-10. N Owl on the city that never sleeps, unlike some                                                          |
| 7   | 14  | Station hall, tickets, the staff gate             | new, old scene `station-hall`               | F2-11, F2-12, F2-13                                                                                              |
| 8   | 14  | A seat on the train                               | new, old scene `train-seat`                 | F2-17, F2-18                                                                                                     |
| 9   | 14  | The rope                                          | `rope`, `rope-list`, have                   | F2-20 to F2-25                                                                                                   |
| 10  | 20  | The club: drop, dance-off, five waters, the photo | `drop`, `dance-off`, `photo`, have; bar new | F2-26, F2-28, F2-29, F2-31, F2-32                                                                                |
| 11  | 4   | He sleeps, the phone buzzes                       | `unread`, have                              | N Owl, telling: "I was dancing at this point."                                                                   |
| 12  | 10  | Last train, the bag, the shut doors               | `last-train`, have                          | F2-14, F2-15, F2-16                                                                                              |
| 13  | 7   | The map, the taxi                                 | `map`, have                                 | N Owl                                                                                                            |
| 14  | 13  | A friend's home, the bag has the chair            | `bag-has-a-chair`, `afters`, have           | N Owl on the host                                                                                                |
| 15  | 9   | No taxis, the long walk                           | `no-taxis`, `long-walk`, have               | N Owl                                                                                                            |
| 16  | 11  | The step, no key                                  | `the-key`, `the-key-who`, have              | F2-33, F2-34, F2-36, F2-37                                                                                       |
| 17  | 9   | The door opens                                    | `his-hours`, have                           | F2-09, F2-35                                                                                                     |
| 18  | 5   | End card                                          | have                                        |                                                                                                                  |

About 186 s. Mind the story: the Owl sleeps at home all night, so F2-06, F2-27 and his seat on the train in the old film do not fit. Tickets are for four. The order of the two trains (a ride before the club, the last one after it) is still to be checked against the clock titles.
Old marks and lenses are in `packages/content/src/film/pitch2.ts` (`hero-corner`, `market-row`, `square`, `station-hall`, `train-seat`, `club-inside`, `lift-ride`), laid before the raised pavement and the new station: check each with a still.

## State of each shot

"Draft" is a moving take looked at four frames a second. Sheets are in `drafts/`. **Nothing is filmed at 1920x1080 yet, and no shot has passed.** Scores are mine.

| Shot                 | Seen as                       | On build  | Score              | Left to do                                                                                        |
| -------------------- | ----------------------------- | --------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| his-hours            | draft                         | 25eda62f6 | 8                  | Bill-Payer and Gym Bro now look at the Owl: changed since, not drawn                              |
| last-train           | draft                         | 25eda62f6 | not judged         | Drawn, only the older draft (8) was judged. The sheet here is the new one                         |
| rope, rope-list      | draft, as one shot            | f5e5ee76f | 8.5 less the light | Pink light on the Boss's back in the first second: changed, not drawn                             |
| bag-has-a-chair      | draft without the lamp        | f5e5ee76f | 8                  | Lamp is back, firelight on the faces: not drawn                                                   |
| long-walk            | draft                         | f5e5ee76f | 7                  | Closer and clear of a walker: not drawn                                                           |
| map, no-taxis        | stills; no-taxis also a draft | 1902b6bc1 | 9                  | Fill the frame now (`phoneOver` high 1.4 to 1.7): not seen joined                                 |
| the-key, the-key-who | stills                        | older     | 8.5                | The Boss has a close-up on his line: not drawn                                                    |
| plan                 | stills                        | 1902b6bc1 | 8                  | The Owl's one open eye and the phone laid flat (`lie`): not drawn                                 |
| photo, hook-photo    | stills                        | 1902b6bc1 | 8                  | Lens on Gym Bro's last line pulled back, hands on hips, shrug: not drawn                          |
| sample               | stills                        | 1902b6bc1 | 7                  | Lantern light on the faces: not drawn. The lead cleared the room; one still must show its ceiling |
| unread               | stills                        | 1902b6bc1 | 7                  | The phone lights his face and creeps to the edge: not drawn                                       |
| row-play             | stills                        | 1902b6bc1 | 7.5                | Starts past the parked car: not drawn                                                             |
| afters               | stills                        | 1902b6bc1 | 8                  | A new first lens on the sofas: not drawn                                                          |
| dance-off, drop      | stills                        | 41aa0530f | 8, 6               | Check that he really dances                                                                       |
| row-out              | three drafts                  |           | failed             | Cut: see `faults.md`                                                                              |

## Where things are

- `tools/film/night/kit.ts`: `staged` (stage, beats, walks, lines, lenses), `stretch` (one shot out of a longer one), mouths from the takes.
- `tools/film/night/shots.ts`: every shot. `tools/film/night/edit.ts`: order, titles, sounds, end card.
- Base: t23-films-asleep 5a733b1b0 and t23-film-crew c6f386af8, both merged. Whole-repo typecheck was 0 on the merge of 5a733b1b0; the commits after it changed only `tools/film/night`, crew's tools and these pages, and are linted, not typechecked.
- `ASSETS.csv` has the 42 rows F2-01 to F2-42. New voices need rows too.

## Commands

    pnpm install --frozen-lockfile
    ROOMATE_HEAVY_SLOTS=1 tools/dev/heavy.sh pnpm typecheck
    tools/film/freeze.sh <folder>                 # one frozen build for the whole film
    npx tsx tools/film/serve.ts <folder> 5301     # leave it running

    # stills; it takes its own turns on /tmp/roomate-render.lock, never wrap it in flock
    npx tsx tools/film/still.ts --shots tools/film/night/shots.ts --out <folder> \
      --only rope,plan --at 0.1,0.5,0.9 --size 960x540 --url http://127.0.0.1:5301

    # moving takes, and a sheet beside each; a shot written anew needs --again
    npx tsx tools/film/take.ts --film night=tools/film/night/shots.ts@http://127.0.0.1:5301 \
      --draft --work <folder> --size 960x540 --only rope,rope-list
    # the phone shots, held upright
    npx tsx tools/film/take.ts --film night=tools/film/night/shots.ts@http://127.0.0.1:5301 \
      --draft --work <folder> --upright --size 540x960 --only map,no-taxis

    # join and mix (no lock): from takes, or from stills
    ROOMATE_HEAVY_SLOTS=1 tools/dev/heavy.sh npx tsx tools/film/join.ts \
      --edit tools/film/night/edit.ts --takes <folder>/night/draft --out <film.mp4>
    ROOMATE_HEAVY_SLOTS=1 tools/dev/heavy.sh npx tsx tools/film/join.ts \
      --edit tools/film/night/edit.ts --stills <folder,folder> --out <film.mp4>

    # voices: characters used, then takes; new lines go in tools/voiceover/film2.ts
    NODE_USE_ENV_PROXY=1 pnpm tsx tools/voiceover/eleven.ts usage
    NODE_USE_ENV_PROXY=1 pnpm tsx tools/voiceover/eleven.ts takes <folder> F2-43 F2-44

`--takes` was never run by me on this film; the paths in it follow the tool's own help and the folders `take.ts` made. Mouths need each new line's take known to the kit: see `OWN_TAKES` in `kit.ts`.

## Rules that cost time to learn

- Lead: no line-ups, somebody touches somebody, whoever speaks is seen, no invented phone messages, photo light as it is.
- In the flat, aim a level lens at somebody outside the door; tipped down past the wall, the wall is taken away.
- `proud`, `smug`, `laughing` tip the face to the ceiling; `sleepy` and `sad` fold it down. For a face: `cheeky`, `giggle`, `happy`, `deadpan`, `wink`.
- `talk`, `argue`, `shrug`, `facepalm`, `hands-hips` play well. Stills hide a frozen pose; only a draft shows it.
- The map's sheet scrolls: drag first, then tap a house.
