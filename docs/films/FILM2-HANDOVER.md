# Film 2: handover (16 December 2026)

Lane 3 handed Film 2 to lane 5. Branch: `lane3-restaurants-16dec`.

## State

- **Code is done** on this branch:
  - Mall restaurant shots `noodle-bar` and `pizza-room` (`packages/content/src/film/pitch2.ts`, `tools/film2/edit.ts`, `tools/film2/sound.ts`).
  - The train door line is fixed: the sill rail and the waist stripe are now broken at every doorway (`carriageKit.ts`, `Train.tsx`).
  - Faces on near crowd figures, so diners laugh (commit 5d2fbead).
  - Lane 1's 33 expressions are merged (a568b186).
- **Chunk list:** `docs/films/film2-chunks.txt` lists 112 chunks of 100 frames or fewer, as `shot from to used`. `used 0` is cut away in the edit, so render it as a black filler.
- **Still times to check per shot:** `docs/films/film2-stills.txt`.
- **Voices:** `assets/library/voiceover/F2-01` to `F2-41` (`.mp3`). F2-40 and F2-41 are the noodle-bar lines. No more ElevenLabs is needed.

## Status, 17 December 00:40 (paused for Film 1)

- **Finished**, with the door-stripe fix, the crowd faces and lane 5's rig and seating fixes (lane5-sea merged):
  - `train-door`, 444 frames.
  - `pizza-room`, 150 frames.
  - `noodle-bar`, 180 frames.

  They are in `/tmp/claude-0/s/645978994928/scratchpad/lane3/film2/`: the chunks in `chunk/`, each shot joined in `seg/`. 10 chunks are done.

- **Left:** every other line in `docs/films/film2-chunks.txt`, 102 chunks. They are in close-ups-first order: market-row, club-inside, lift-ride, play-train, hero-corner, walk-home, square, snowball, play-street, station-hall, club-street, then the aerials and cards.
- **Resume:** start vite on port 27195 from `apps/client`, then run `FILM2_DIR=<that folder> tools/film2/chunks.sh film2-chunks.txt`. Copy the chunk list into the folder first. The script takes `/tmp/roomate-render-film4.lock`, runs one browser at a time, skips finished chunks, retries 4 times and joins each shot when all its chunks are in.
- **Then:** run `join.ts`, then `sound.ts` (below). This needs no browser and no new voice: F2-01 to F2-41 exist.
- **Fixed on the way:** the crowd face shader was installed twice on one material, so near crowd figures did not draw (e045d6ef).

## Commands (repo root, vite on any port, `URL=http://localhost:<port>`)

Render one chunk. Each run must take the shared lock and be 100 frames or fewer; it takes about 5 to 8 minutes on swiftshader:

    flock /tmp/roomate-render.lock timeout 600 nice -n 10 npx tsx tools/film2/render.ts \
      --shot <shot> --out chunk/<shot>-<from 5 digits>.mp4 --url $URL --cut-only \
      --frames <from>:<to> --stills <times from film2-stills.txt>

Make a filler chunk (`used 0`):

    ffmpeg -nostdin -y -f lavfi -i color=c=black:s=1280x720:r=30 -frames:v <n> \
      -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -g 30 -bf 0 -r 30 chunk/<shot>-<from>.mp4

Join one shot's chunks in order, then the film, then the sound:

    ffmpeg -nostdin -f concat -safe 0 -i <shot>.list -c copy seg/<shot>.mp4
    npx tsx tools/film2/join.ts --segments seg --out film2-picture.mp4
    npx tsx tools/film2/sound.ts --picture film2-picture.mp4 --out film2.mp4

## Pages

Each shot opens `<page>?<query>&film=pitch2&shot=<id>&filmhold=1`; `render.ts` builds the URL from `PITCH2_SHOTS`.

| Page              | Shots                                                                                |
| ----------------- | ------------------------------------------------------------------------------------ |
| `index.html`      | Street and aerial shots: `at=home-kerb`, `square` or `deep-end-front`, winter, sleet |
| `rail.html`       | `station-hall`, `station-aerial`, `train-door`, `play-train` (`view=interior`)       |
| `nightlife.html`  | `club-inside` (`inside=deep-end`)                                                    |
| `lift.html`       | `lift-ride`                                                                          |
| `mall.html`       | `noodle-bar` (`view=r-long-pull`), `pizza-room` (`view=r-doughwheel`)                |
| `film2-card.html` | `card-open`, `card-close`                                                            |

## Watch for

- City aerials are heavy: a screenshot can time out if a second browser runs. Retry the chunk.
- Check every close-up for the doorway with no bar, the diners' faces changing (laughing, giggling), no see-through bodies, and no cut text.
