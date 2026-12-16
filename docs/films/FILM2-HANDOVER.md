# Film 2: handover (16 December 2026)

Lane 3 handed Film 2 to lane 5. Branch: `lane3-restaurants-16dec`.

## State

- **Code is done** on this branch:
  - Mall restaurant shots `noodle-bar` and `pizza-room` (`packages/content/src/film/pitch2.ts`, `tools/film2/edit.ts`, `tools/film2/sound.ts`).
  - The train door line is fixed: the sill rail and the waist stripe are now broken at every doorway (`carriageKit.ts`, `Train.tsx`).
  - Faces on near crowd figures, so diners laugh (commit 5d2fbead).
  - Lane 1's 33 expressions are merged (a568b186).
- **Nothing usable is rendered.** Every chunk must be rendered fresh, including the early `train-door` and `pizza-room` chunks in my scratch folder: they were made before the stripe fix and the crowd faces.
- **Chunk list:** `docs/films/film2-chunks.txt` lists 108 chunks of 100 frames or fewer, as `shot from to used`. `train-door` has two older lines (0-330 and 330-444); split them to 100 frames too. `used 0` is cut away in the edit, so render it as a black filler.
- **Still times to check per shot:** `docs/films/film2-stills.txt`.
- **Voices:** `assets/library/voiceover/F2-01` to `F2-41` (`.mp3`). F2-40 and F2-41 are the noodle-bar lines. No more ElevenLabs is needed.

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

| Page | Shots |
| --- | --- |
| `index.html` | Street and aerial shots: `at=home-kerb`, `square` or `deep-end-front`, winter, sleet |
| `rail.html` | `station-hall`, `station-aerial`, `train-door`, `play-train` (`view=interior`) |
| `nightlife.html` | `club-inside` (`inside=deep-end`) |
| `lift.html` | `lift-ride` |
| `mall.html` | `noodle-bar` (`view=r-long-pull`), `pizza-room` (`view=r-doughwheel`) |
| `film2-card.html` | `card-open`, `card-close` |

## Watch for

- City aerials are heavy: a screenshot can time out if a second browser runs. Retry the chunk.
- Check every close-up for the doorway with no bar, the diners' faces changing (laughing, giggling), no see-through bodies, and no cut text.
