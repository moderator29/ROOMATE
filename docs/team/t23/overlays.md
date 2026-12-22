# What opens over the game: the first measurements

Stopped after the first round. **One run each, not the middle of three**, so read these as sizes, not as exact numbers. No phone was measured and no frame rate is claimed.

## Method

Production build of `dff6e5704`, Flat 3B, day 2 at 14:00, 390x844 at one pixel per pixel, processor slowed four times once the world is in. No graphics chip: the 3D is drawn in software, which makes everything with the world behind it slower than a phone would be. "Whole" is from the tap to the last change of the page (and the last picture loaded) before 300 ms of quiet; coming back, it is until the loading door has gone. The script is `tools/overlays.mjs.txt` beside this page: take off `.txt` (kept so that lint leaves it alone) and change `S`, my scratch folder. Map drags and light steps were measured apart, on earlier builds, with the same slowing.

## Measured

| What                      | Opens whole | Longest stall opening |     Closes | Longest stall closing | 3D draws a second behind it |
| ------------------------- | ----------: | --------------------: | ---------: | --------------------: | --------------------------: |
| Phone, first              |       4.8 s |             **3.2 s** |      3.2 s |                 0.5 s |                         350 |
| Phone, again              |       2.9 s |                 0.5 s |      3.1 s |                 0.5 s |                    not read |
| Mates in the phone, first |       3.6 s |                 0.5 s |      3.2 s |                 0.5 s |                         375 |
| Mates, again              |       3.0 s |                 0.5 s |      3.2 s |                 0.5 s |                    not read |
| Map from the phone        |      18.3 s |                 1.8 s | **41.8 s** |                 2.0 s |                           0 |
| Wallet from the phone     |       9.9 s |                 1.6 s | **32.0 s** |                 1.6 s |                           0 |

- The world itself was ready 17 to 21 s after a cold start, unslowed.
- Scrolling in the phone: one stall of 0.8 s; in Mates 0.4 s. The world goes on being drawn behind both.
- The map alone, day begun, script a frame: 10 ms in the middle.
- Map, ten minutes of light: 0.22 to 0.27 s in one block. Dragging: 0.19 to 0.25 s. Arrow key: 0.16 to 0.26 s. All of it is the browser painting the canvas (`FinalizeFrame`), not our script.
- The walking guide's first use: 0.39 s, unslowed.

Not measured: a place's card, Messages, Notices, Nosy, Go, the pause sheet, the small map with the guide, the trip and arrival screens, settings, and the second opening of the map and the wallet (the second round did not find the phone key again after the world came back; I did not find out why). No picture was scored.

The causes and what to do are in `docs/team/handoff/map.md`.
