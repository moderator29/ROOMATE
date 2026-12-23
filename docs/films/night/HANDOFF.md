# The City Never Sleeps: handoff, 23 December, 11:10 UTC

The long film is made: 3:49 at 1920x1080, 24 frames a second, every shot moving. The older notes for the 94 second cut are in this file's history and in `shots.md`.

## Where things are

- `tools/film/night/long.ts`: every shot of the long film. Scenes kept from the first cut come from `shots.ts`, with the Night Owl's telling laid over them (`TOLD`).
- `tools/film/night/longEdit.ts`: order, titles, sounds, music, end card.
- `SCRIPT-3MIN.md`: the words and the scenes. `faults.md`: what was met on the way.
- `look/final-*.jpg`: the finished film, second by second, at every join and at every line.
- Voices: `assets/library/voiceover/N-*.mp3` and the older `F2-*.mp3`, listed in `ASSETS.csv`.
- The film and its takes are not in the repository: they are on the machine that drew them.

## Which build drew what

Three frozen builds were used: 484cdcee5, 494e51f1f (nobody else about when a scene is set `alone`) and 5597de54c (warm lamp shade, more cyclists). The two phone screens and the upright Row walk were drawn at 810x1440 and enlarged: 1080x1920 does not finish inside a render turn.

## To make it again

    tools/film/freeze.sh <folder>
    npx tsx tools/film/serve.ts <folder> 5301
    npx tsx tools/film/take.ts --film night=tools/film/night/long.ts@http://127.0.0.1:5301 \
      --work <folder> --size 1920x1080 --only <shots>
    npx tsx tools/film/take.ts --film night=tools/film/night/long.ts@http://127.0.0.1:5301 \
      --work <folder> --upright --size 810x1440 --only map,no-taxis,row-long
    ROOMATE_HEAVY_SLOTS=1 tools/dev/heavy.sh npx tsx tools/film/join.ts \
      --edit tools/film/night/longEdit.ts --takes <folder>/night/takes --out <film.mp4>

`--half` on the join gives a quick look at 960x540. A shot written anew needs `--again`. Two renders side by side need a lock each (`FILM_LOCK`).

## Still weak

- The Glasshouse lamp's shade is paler than its light.
- The Freeloader's arm in the photo does not bend quite like an arm.
- No snow is seen falling on the step.
- The neighbour’s unlit window behind Gym Bro at the Glasshouse door (2:36) is a flat black square.
- The Night Owl says "No curtains" while a curtain stands at the edge of the picture (2:40).
- Not in the film: Tower Quay, the market hall inside, the hospital ward inside, somebody at the wheel of a car (see `faults.md`).
