# Film 1 "Meet the Roommates": render handover (16 December 2026)

Branch `lane2-street-life`. Film 1 is 11,343 frames at 30 fps, 1280x720, the same as the earlier films. It is built from 24 sets.

## Pages

Serve the client with Vite: `pnpm --filter @roomate/client exec vite --port <port> --strictPort --host 127.0.0.1`. Lane 2's server ran on 27143.

- **Main sets:** `http://127.0.0.1:<port>/film1.html`, at film frames `from`..`to`.
- **Slot takes:** `http://127.0.0.1:<port>/film1takes.html?take=<id>`. Frames run from 0 to `to - from`. `street` and `roof` add `&weather=sleet`. Takes draw their own place card, captions or bubbles, and fades.

## Sets (n, id, kind, film frames)

| n | id | kind | frames | status |
|---|----|------|--------|--------|
| 00 | hook | main | 0–132 | done |
| 01 | motto | main | 132–312 | done |
| 02 | lineup | main | 312–1596 | 900 of 1284 done (chunks 0, 300, 600) |
| 03 | select | main | 1596–1812 | missing |
| 04 | aerial | main | 1812–2016 | missing |
| 05 | morning | main | 2016–3012 | missing |
| 06 | night | main | 3012–3930 | missing |
| 07 | bedroom | take | 3930–4530 | missing |
| 08 | laundry | take | 4530–5070 | missing |
| 09 | landlord | take | 5070–5790 | missing |
| 10 | nextdoor | take | 5790–6108 | missing (new: the knock at 3C) |
| 11 | nurseflat | take | 6108–6378 | missing (new: inside Flat 3C) |
| 12 | stairwell | take | 6378–6858 | missing |
| 13 | street | take | 6858–7518 | missing (sleet) |
| 14 | ride | main | 7518–7908 | missing |
| 15 | cab | main | 7908–8328 | missing (new: hail a cab, back seat) |
| 16 | lobby | take | 8328–8556 | missing (new: Tern House lobby) |
| 17 | lift | main | 8556–8892 | missing (new: inside the lift) |
| 18 | friend | take | 8892–9300 | missing (new: the bell at 12A) |
| 19 | studio | take | 9300–9516 | missing (new: inside Studio 12A) |
| 20 | mall | main | 9516–10158 | missing |
| 21 | roof | take | 10158–10518 | missing (sleet) |
| 22 | evening | main | 10518–11148 | missing |
| 23 | endcard | main | 11148–11343 | missing |

The finished chunks are in `/tmp/claude-0/s/645978994928/scratchpad/l2f1/`:

- `seg-00-hook.mp4`
- `seg-1-motto.mp4`
- `part-2-lineup-00000.mp4`, `part-2-lineup-00300.mp4` and `part-2-lineup-00600.mp4`

They were rendered before Lane 1's faces were merged. Re-render them if the faces must match.

## Commands

- **Render:** `tools/film1/queue.sh <sets-file>`. The sets file has one line per set, `n id kind from to`, as in the table above. The script renders each set in chunks of 300 frames or fewer. Each chunk is one browser run inside `flock /tmp/roomate-render.lock`, and the run waits for 3 GB of free memory first. It then joins the chunks into `seg-<n>-<id>.mp4`. Edit `W`, `S` and the port at the top of the script before running it.
- **One chunk by hand:**
  - main set: `flock /tmp/roomate-render.lock nice -n 10 npx tsx tools/film1/render.ts --url http://127.0.0.1:<port> --size 1280x720 --from <a> --to <b> --out <file>.mp4`
  - take: add `--page "film1takes.html?take=<id>"`, with frames from 0.
- **Join:** concatenate the segments in table order with `ffmpeg -f concat -safe 0 -i list.txt -c copy docs/films/film1-meet-the-roommates.mp4`.
- **Sound:** `npx tsx tools/film1/sound.ts --video docs/films/film1-meet-the-roommates.mp4`. This mixes voices, foley, beds and score, and muxes AAC. Before it, refresh the take cue sheets in `docs/films/takes/film1/*.json` with `npx tsx tools/film1/slot-json.ts`.
- **Contact sheet:** `ffmpeg -i docs/films/film1-meet-the-roommates.mp4 -vf "fps=1/3,scale=320:-1,tile=8x16" -frames:v 1 contact.jpg`

## Sound and voice files

- **Voices:** `assets/library/voiceover/F1-*.mp3`. The new lines are F1-51 to F1-58: next door, the cab and the friend. They cost 321 ElevenLabs characters, logged in `tools/voiceover/runs.json` and `ASSETS.csv`. Lips are in `apps/client/public/assets/voiceover/lips.json`. Lengths are in `tools/voiceover/lengths.json` and `packages/content/src/film/meetTakes.ts`.
- **Effects and beds:** `apps/client/public/assets/audio/`.
  - The knock is soft, at gain 0.22.
  - The doorbell is at 0.45.
  - Door unlocks and opens.
  - The lift's ding, doors and hum are placed in `sound.ts` (`placedFoley`, the `lift` and `cab` sets).
- **Ambience per set:** `PLACES` in `tools/film1/sound.ts`.

## Checked by stills

- **nextdoor:** the knock; bubbles and faces read in the two-shot.
- **nurseflat:** the lamp sideboard reads well.
- **friend:** bubbles; the lift exit.

The wall behind the actors was cut away on a low aim. This is fixed by aiming at head height, 0.9 m (`CameraEye` in `HouseScene.tsx`). The framing after that fix, plus the lobby, studio, cab and lift sets, has not yet been seen in a still. Peek those first with `--peek`.
