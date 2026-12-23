# The film tools

One set of tools for every film, in `tools/film/`. A film agent writes two modules and nothing about rendering: a **shot list** (`SHOTS`, types in `shot.ts`) and an **edit** (`EDIT`, types in `edit.ts`).

Brought over from `d21-films` on 22 December by a merge (a83949719): `freeze.sh`, `serve.ts`, `turns.ts`, `blind.ts`, and that branch's set fixes for films 1 and 3. The rest is new. `tools/film1` to `film4` stay for their old pages; new work uses `tools/film`.

## The steps

| Step          | Command                                                                                                                                                           |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Freeze a game | `ROOMATE_HEAVY_SLOTS=1 tools/film/freeze.sh <new folder>`, then `npx tsx tools/film/serve.ts <folder> <port>`                                                     |
| Stills        | `npx tsx tools/film/still.ts --shots <list.ts> --out <folder> [--only a,b] [--at 0,0.5,1] [--upright] [--size 1280x720] [--url ...]`                              |
| Takes         | `npx tsx tools/film/take.ts --film world=<list.ts> [--film home=<list.ts>@<url>] --work <folder> [--only a,b] [--size 1920x1080] [--upright] [--draft] [--again]` |
| The film      | `npx tsx tools/film/join.ts --edit <edit.ts> --takes <work>/<film>/takes --out <film.mp4> [--upright] [--plain]`                                                  |
| A rough film  | `npx tsx tools/film/join.ts --edit <edit.ts or shots.ts> --stills <folder,folder> --out <film.mp4>`: stills in place of takes, with words, voices and music       |
| Sheets alone  | `npx tsx tools/film/sheet.ts <film.mp4>`                                                                                                                          |

`still.ts` and `take.ts` take their own turns on the machine's render lock: never wrap them in `flock`. `join.ts` draws no 3D and needs no lock.

Ports: 5301 the shared game, 5302 The World, 5303 Meet the Roommates, 5304 The City Never Sleeps.

## A shot

`stage` says who is in charge of the picture:

- `empty`: a place and its own life; `move` is the lens.
- `acted`: the photographer's stage (`film=still`); `at(t)` gives the lens, the cast and the things for every moment. It must be a pure function of `t`.
- `play`: the real game with its interface. `hands` press, lean on the stick and drag with real touches, and the thumb is drawn where the touch is. `player` says who he is and what is in the purse. `across` sets how large the interface is.
- `set`: a page with `window.roomateFilm` (`fps`, `go(frame)`, `busy()`). The page moves only when told.

A shot on `index.html` needs `debug=1` in its query: that is how the game says it is drawn.

Never put words in the picture. Captions, name cards, titles and the end card are laid on at the join, so a word can change without a new take.

## The upright 9:16 film

Every shot needs one of these, best first:

1. `upright.move` (or `upright.at`): a lens of its own. The frame is 9:16, so the height of what is seen stays and the width shrinks to under a third: a two-shot needs its people one behind the other, or two shots. The field of view given is the upright one, bottom to top: about the same number as the wide shot keeps a head the same size.
2. `upright.subject`: where the subject is across the wide frame, 0 left to 1 right, at a few moments. The upright film is then cut out of the wide take. It is 608 pixels wide drawn at 1080, so it is softer: only for shots that move fast or last under two seconds.
3. Nothing: the middle is cut out, and the join says so.

Keep faces and anything that must be read between 16% and 72% of the height: a phone lays its own buttons over the rest. Upright captions sit a quarter up.

`play` shots are taken again upright, at 432 CSS pixels across, because the interface lays itself out for the hold.

`phoneOver: { shot, at, high?, middle? }` lays an upright take over a blurred frame of another shot. `high` is the phone's height as a share of the frame's, `middle` which height of its screen is in the middle of the frame; each a number, or `[from, to]` eased over the piece. A 1080x1920 take stays sharp up to `high: 1.75`. A rough cut lays its upright stills the same way.

## What is checked without being asked

- Every take has a slip beside it, `<shot>.json`: the frozen build it was filmed on and a mark of the shot as written. A game fix that touches none of a shot leaves its take good. The join lists which build drew which shots. No final is filmed on a build frozen with uncommitted game code.
- A shot changed since its take is named in the log and left alone; `--again` films it again.
- A take with a blank frame, a flash of one frame, a picture that stands still, or a missing frame is thrown away and filmed again, three times at most. A shot that stands still on purpose says `held: true`.
- `LOOK: the light jumps at 2.79 s` in the log: the whole picture went lighter or darker in one frame while nothing else changed. The take is kept, because a lamp may have been switched on there. Look at that frame; if nobody touched a lamp, it is a fault of the page and no final is drawn.
- A hand presses only what is in the picture and on top. A tap on a row under the edge of a list, or on something covered, stops the take and says which.
- Beside every take, draft or final: `<shot>-look-N.jpg`, every sixth frame at 640 across with its frame number and second. A draft is judged from these, never from a few stills. For an older take: `npx tsx tools/film/sheet.ts <take.mp4> --take`.
- Short shots share a turn: `take.ts` goes on to the next one while its turn on the machine is under 100 seconds old, and gives the machine back after 170, sooner when the next frame may not fit before 178. That is the founder's limit of three minutes: nobody raises it.
- A take cut short goes on at its first missing frame. The frame before is drawn again and compared (50 dB); if it differs, the take starts over.
- The finished film has exactly the frames it was planned with, -14 LUFS within half a unit and no peak over -1 dBTP, both measured on the finished file.
- `join.ts` writes three contact sheets: a still a second, both sides of every cut, and the middle of every caption.

## A second machine

Shots do not depend on each other, so a list can be split. Whole shots only: never two halves of one shot on two machines.

1. Pack the frozen build and send it: `tar czf game.tgz -C <parent> <build folder>`. It holds its own `REVISION`; nothing is built again on the other side.
2. On the other machine: this repository at that revision, `pnpm install --frozen-lockfile`, Chromium for Playwright, `ffmpeg`. Then `npx tsx tools/film/serve.ts <build folder> 5301`.
3. Give it its share: `npx tsx tools/film/take.ts --film world=<list.ts> --work <folder> --only shot-a,shot-b`.
4. Bring back `<folder>/world/takes/*.mp4` with their `.json` slips, and put them beside the others.

A machine with a graphics card draws edges and shadows a shade differently from the software renderer. Give it all shots of one scene, look at both sides of the first join on the joins sheet, and if the difference shows, let one kind of machine draw the whole film.
