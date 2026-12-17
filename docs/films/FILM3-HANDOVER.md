# Film 3 "Take Off": handover (lane 4 to lane 5, 16 December 2026)

The branch is `worktree-agent-ade1412cacf18e50e`, pushed at `28fc4d91`. Everything is committed. No Film 3 render is running.

## State

Already in the branch:
- Every film lens registers as a director camera (`film3/ShotCamera.tsx`), so no raccoon fades.
- The cabin lens sits under the bins, with no seat-back bar across a face.
- Ada stands behind the information desk, not inside it.
- The satnav insert clears the caption.
- The arrival and the cleaner walkers are off the doors' lens line (`film3/sets/AirportStage.tsx`).
- The "Define passport" close-up is wider (`film3/sets/TerminalSet.tsx`).
- Gate and crew announcements are voiced and mixed in `tools/film3/sound.ts`.

**Not yet merged: Lane 1's new faces (`origin/claude/audit-2026-12-09`, a568b186).** The coordinator wants them in before any close-up chunk is rendered.

1. Merge that branch.
2. Apply the face plan with `python3 /tmp/claude-0/s/645978994928/scratchpad/f3n/faces.py`. It edits `TerminalSet.tsx` and `CabinSet.tsx` with string replacements and asserts on each one.
   - At check-in: a gasp, then frustration; the Freeloader is cheeky, then pleading.
   - At security: nervous, a gasp, suspicious; the Freeloader is cheeky, then smug; deadpan and a yawn behind them.
   - At the gate: a yawn and a giggle, the Boss proud, the Gym Bro starstruck.
   - In the cabin: sulking, a giggle, nervous then a yawn, starstruck at the window.
   - On the way home: proud, and crying with laughter.
3. Rebuild content and sim (`cd packages/content && npx tsc --build`, the same in `packages/sim`).
4. Check the client: `npx tsc --noEmit -p apps/client/tsconfig.json`.

Do all of this under the render lock, or while no Film 3 page is open. Vite reloads an open page when these files change, and that ruins a chunk.

## Rendering

Start the dev server from `apps/client`:

```
nice -n 10 npx vite --port 5744 --strictPort
```

The film page is `http://127.0.0.1:5744/film3.html?step&weather=sleet&at=<frame>`. `render.ts` opens it for you.

The chunk driver is `/tmp/claude-0/s/645978994928/scratchpad/f3n/run2.sh <outdir> <segment indices...>`. It splits each segment into chunks of 330 frames or fewer, takes each chunk under `flock /tmp/roomate-render.lock`, retries a chunk up to 4 times, and skips chunks that already exist. A single chunk by hand:

```
flock /tmp/roomate-render.lock nice -n 10 npx tsx tools/film3/render.ts --url http://127.0.0.1:5744 --from A --to B --every 1 --out seg-NN-cK.mp4
```

Segment boundaries in frames, at 30 fps:

| Seg | Frames | Set | Chunk files | Status |
|---|---|---|---|---|
| 00 | 0–180 | motto | `/tmp/claude-0/s/645978994928/scratchpad/ft3/final/seg-00.mp4` | done, reuse |
| 01 | 180–780 | flat | c0 180–480 done; c1 480–780 | **missing c1** |
| 02 | 780–1236 | kerb | c0 780–1008, c1 1008–1236 | missing |
| 03 | 1236–1776 | drive | c0 1236–1506, c1 1506–1776 | missing |
| 04 | 1776–1986 | airfield | c0 | done |
| 05 | 1986–3036 | terminal | c0 1986–2249 done (doors, kept); c1 2249–2512 rendered **before the faces, re-render**; c2 2512–2775; c3 2775–3036 | missing c1 to c3 |
| 06 | 3036–3180 | boarding | c0 | missing |
| 07 | 3180–3486 | cabin | c0 | missing |
| 08 | 3486–3792 | take-off | c0 | missing |
| 09 | 3792–4158 | train | c0 3792–3975, c1 3975–4158 | missing |
| 10 | 4158–5298 | coast | c0 to c3, 285 frames each | missing |
| 11 | 5298–5448 | homeward cabin | c0 | missing |
| 12 | 5448–5820 | snow | c0 5448–5634, c1 5634–5820 | missing |
| 13 | 5820–6000 | end card | `/tmp/claude-0/s/645978994928/scratchpad/ft3/final/seg-13.mp4` | done, reuse |

Rendered chunks are in `/tmp/claude-0/s/645978994928/scratchpad/f3n/full/`: `seg-01-c0.mp4`, `seg-04-c0.mp4`, `seg-05-c0.mp4` and `seg-05-c1.mp4`. Delete `seg-05-c1.mp4` before re-rendering it.

To finish the renders, merge and apply the faces first, then run:

```
run2.sh /tmp/claude-0/s/645978994928/scratchpad/f3n/full 1 2 3 9 10 12 5 6 7 8 11
```

A chunk takes about 8 minutes of lock time, plus a pre-roll from the start of its set.

## Cut and sound

1. Join, in order: `seg-00`, every chunk from 01 to 12 in order, then `seg-13`. `join.ts` re-encodes at 30 fps when the frame rates differ.

   ```
   npx tsx tools/film3/join.ts --out picture.mp4 <seg-00> <chunks in order> <seg-13>
   ```

2. Add the sound:

   ```
   npx tsx tools/film3/sound.ts --picture picture.mp4 --out /tmp/claude-0/s/645978994928/scratchpad/f3v1/ROOMATE-Film3-Take-Off.mp4
   ```

   Check its "skipped" log: `F3-PA-gate` and `F3-PA-crew` must not be skipped.

   - Voices: `assets/library/voiceover/F3-*.mp3` (41 files; takes picked in `tools/voiceover/picks.json`, lines in `tools/voiceover/film3.ts`).
   - ElevenLabs: about 847 of the 3,000 characters allowed for Film 3 are used (`runs.json`).
   - The music and ambience are built in code inside `sound.ts`.

3. Contact sheet: `/tmp/claude-0/s/645978994928/scratchpad/ft3/tools/sheet.sh out.jpg <cols> <frames...>`. It needs two inputs or more.

## Watch for

- Segment 10, the coast: no humans (the crowd is all raccoons now), and no extreme fur close-up on "It is a tan".
- Segment 03, the drive: a very close fur shot.
- Segment 08, take-off: the window view. TakeoffSet has no faces to set.


## State at pause (17 December, 00:35)

- Film 3 v2 (with the rig fixes from lane5-sea) is `/tmp/claude-0/s/645978994928/scratchpad/f3v1/ROOMATE-Film3-Take-Off-v2.mp4`, and its sheet is `ROOMATE-Film3-contact-sheet-v2.jpg` in the same folder.
- **Train fix, done.** The two standing riders who argue at the pole stood 0.96 m apart, so their faces met when they leaned in. They are now 1.32 m apart (`packages/content/src/rail/ride.ts`, `row-a` and `row-b`). Frames 3892–4092 are re-rendered as `c100/f03892.mp4` and `c100/f03992.mp4`, and the faces are clear. The old chunks are in `c100/old-train/`.
- **Remaining: cut v3.** It needs no browser. In the commands below, `F` is the chunk folder (`/tmp/claude-0/s/645978994928/scratchpad/f3n`) and `O` is the output folder (`/tmp/claude-0/s/645978994928/scratchpad/f3v1`).
  1. Join the picture:
     `npx tsx tools/film3/join.ts --out $F/picture.mp4 /tmp/claude-0/s/645978994928/scratchpad/ft3/final/seg-00.mp4 $(ls $F/c100/f*.mp4 | sort) /tmp/claude-0/s/645978994928/scratchpad/ft3/final/seg-13.mp4`
  2. Add the sound:
     `npx tsx tools/film3/sound.ts --picture $F/picture.mp4 --out $O/ROOMATE-Film3-Take-Off-v3.mp4`
  3. Make the contact sheet: run `sheet.sh` over frames taken every 10 s or so.
- All 59 picture chunks are in `/tmp/claude-0/s/645978994928/scratchpad/f3n/c100/` (frames 180–5820, with no gaps). The dev server is on port 5744, and chunks render with `run4.sh` under `/tmp/roomate-render-film4.lock`.
