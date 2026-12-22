# Films 1, 2 and 3: where they stopped, 22 December

Film work is paused until the founder needs it. Nothing is rendering. Film 4 is finished and is not covered here. This page replaces the status parts of `FILM1-HANDOVER.md` and `FILM2-HANDOVER.md`.

No film here is finished. No new footage was kept on 21 or 22 December: that time went on the inventory, set fixes, stills and the renderer. The newest cuts to watch are:

- Film 1: `docs/films/film1-meet-the-roommates-interim.mp4` (about 4:46, 20 of 24 sets, faults below)
- Film 3: `ROOMATE-Film3-Take-Off-v3.mp4` (3:20, faults below)

`$P` below is `/tmp/claude-0/s/645978994928/scratchpad`. It is a scratch folder and can be cleared, so copy what matters before relying on it. Only `docs/films/` is inside the repository folder, and its `film1-chunks/` is ignored by git.

## Before rendering anything

1. Merge `d21-bodies` into `d21-films` once that lane says it is ready. It changes how raccoons sit, ride, knock and carry their tails.
2. Freeze a build. Commit first: the build is known by its commit.

       tools/film/freeze.sh $P/d21/films/build-e
       npx tsx tools/film/serve.ts $P/d21/films/build-e 5205

3. Peek the sets marked "peek first" and look at the stills before rendering them.

       npx tsx tools/film1/render.ts --url http://127.0.0.1:5205 --lock /tmp/roomate-render.lock \
         --peek 3450,3700 --out peek/night.jpg

   For a take, add `--page "film1takes.html?take=lobby"`; its frames count from 0. For `street` and `roof` also add `--query weather=sleet`.

Never join parts of one set from two builds. The Film 1 queue refuses to.

## Film 1, Meet the Roommates (11,343 frames, 6:18)

Work folder: `$P/l2f1`. `sets.txt` lists every set. Finished sets are `seg-<n>-<id>.mp4`, parts are `part-<n>-<id>-<first frame>.mp4`. Replaced footage was moved to `old-17dec/`, not deleted.

**Rendered and valid (9 sets, 3,897 frames), judged from contact sheets:** 01 motto, 02 lineup, 03 select, 04 aerial, 11 nurseflat, 12 stairwell, 13 street, 18 friend, 23 endcard. Their captions sit 14 px lower than in sets rendered from now on (40 px off the bottom edge, now 60).

**To render (15 sets, 7,446 frames):**

| Set                      | Fault in the old footage                                                                           | State of the fix                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 00 hook                  | Kitchen back wall missing                                                                          | Fixed, seen in a still. Ready                                                                            |
| 05 morning               | Freeloader seen from behind while speaking; last frames never made                                 | Fixed, seen in a still. Ready                                                                            |
| 06 night                 | Choice sheet had no styling; Gym Bro's face blocked                                                | Both fixed, seen in stills. Ready                                                                        |
| 20 mall                  | Bill-Payer stood inside an armchair; caption hidden under the shop sheet; faces too dark behind it | Armchair and caption seen fixed. The lighter sheet and the new Bill-Payer angle: peek first (9771, 9996) |
| 15 cab                   | Snow on the seats inside the cab                                                                   | Fixed in code. Peek after the bodies merge (8100)                                                        |
| 16 lobby, 17 lift        | Reframed before 21 December; second lift shot may be too close                                     | Peek first (lobby 60, 140; lift 8616, 8796, 8880)                                                        |
| 07 bedroom, 08 laundry   | Never made                                                                                         | Peek first                                                                                               |
| 09 landlord, 10 nextdoor | Landlord never made; both have a knock                                                             | Needs bodies, then peek                                                                                  |
| 14 ride                  | Tails hang under the car                                                                           | Needs bodies, then peek                                                                                  |
| 19 studio                | Freeloader stands on the sofa he should sit on                                                     | Needs bodies, then peek                                                                                  |
| 21 roof                  | Leaf across the lens; Freeloader on the sofa                                                       | Lens moved, not seen. Needs bodies, then peek                                                            |
| 22 evening               | Legs standing on the sofa, heads over faces, cat gag hidden                                        | Lenses moved, not seen. Needs bodies, then peek                                                          |

**Resume.** The queue skips sets that have a `seg-` file, so the full list is safe. To hold a set back, leave its line out of the list.

    FILM1_WORK=$P/l2f1 FILM1_URL=http://127.0.0.1:5205 tools/film1/queue.sh $P/l2f1/sets.txt

It takes one turn on `/tmp/roomate-render.lock` at a time: 100 frames or 7 minutes, a hard stop at 8, then 5 minutes off. It keeps its page open between turns. It is safe to stop and start; it stops itself under 2.5 GB of disk.

**Then** put the running order in `order.txt` (`cp sets.txt order.txt`), refresh the cue sheets and finish. Both need no new voice.

    npx tsx tools/film1/slot-json.ts
    FILM1_WORK=$P/l2f1 FILM1_URL=http://127.0.0.1:5205 tools/film1/finish.sh

**Not known:** the time per kept frame with the new renderer. It never finished a chunk. One measure of the old way: 10 frames from 302 frames into a set took 203 s, 171 s of it before the first frame, on a busy machine. The new skip-drawing lead-up has not been compared picture for picture with a drawn one; `--sighted` draws everything for that check.

## Film 3, Take Off (200 s, 6,000 frames)

Chunks: `$P/f3n/c100/f<first frame>.mp4` (30 fps). Last cut and contact sheet: `$P/f3v1/ROOMATE-Film3-Take-Off-v3.mp4` and `ROOMATE-Film3-contact-sheet-v3.jpg`. Sets not listed below had no fault I could see on the contact sheets.

| Set                       | Frames               | Fault                                                                  | State                                 |
| ------------------------- | -------------------- | ---------------------------------------------------------------------- | ------------------------------------- |
| motto, flat               | 0-780                | Gym Bro's legs on the case (0:00, 0:15-0:19)                           | Needs bodies                          |
| terminal                  | 1986-3036            | Gate nap (1:28-1:31)                                                   | Needs bodies                          |
| boarding, cabin, homeward | 3036-3486, 5298-5448 | Heads through each other and through seats (1:42-1:55, 2:55-3:01)      | Needs bodies                          |
| train                     | 3792-4158            | Black void at the end of the car (2:12-2:14)                           | End door added between cars, not seen |
| coast                     | 4158-5298            | A stranger covers the Boss (2:40-2:44); lens inside a body (2:50-2:53) | Boss and lenses moved, not seen       |
| snow                      | 5448-5820            | The case lid blacks out half the frame (3:12)                          | Lens moved to its open side, not seen |
| endcard                   | 5820-6000            | Said "sideways"                                                        | Text fixed, not seen                  |

Captions are also 20 units higher than in the old chunks. Render each faulty set whole, over its full range:

    flock /tmp/roomate-render.lock nice -n 15 npx tsx tools/film3/render.ts \
      --url http://127.0.0.1:5205 --from 3792 --to 4158 --out train.mp4

`tools/film3/render.ts` does not take turns yet; `tools/film/turns.ts` and the `--lock` and `--chunk` options in `tools/film1/render.ts` are the pattern. Then join in frame order with `tools/film3/join.ts` and mix with `tools/film3/sound.ts`.

## Film 2

Work folder: `$P/lane3/film2`: `chunk/` and `seg/`. The list is `docs/films/film2-chunks.txt`: 112 chunks, 10 done, 102 left. Finished shots are `noodle-bar`, `pizza-room` and `train-door`. I saw no fault on their contact sheets, but they are full of seated people, so check them against the bodies merge. Their captions are 20 px lower than new ones will be.

Resume with `FILM2-HANDOVER.md`'s steps, with one change: `chunks.sh` uses its own lock and an old port, so point it at `/tmp/roomate-render.lock` first. Two renderers at once is not allowed.

## What changed in the code

- `tools/film/`: `freeze.sh` and `serve.ts` (a build that does not change under a render), `turns.ts` (sharing the lock), `blind.ts` (frames before a chunk are stepped without drawing).
- `apps/client/src/scene/shotAim.ts`: a directed shot tells the house what it is aimed at, so the wall behind the actors stays.
- Game files touched as well: the train has end doors between cars (`world/rail/Train.tsx`), and snow no longer lies inside the hero car (`world/vehicles/hero/heroCar.ts`). Neither has been seen in the running game.
