# How a thing says how it is held

For anybody making things a raccoon picks up (the goods, the food, the kitchen). Written by the EVERYDAY lane, 22 December 2026. The types are in `packages/content/src/handheld/paw.ts` and `props.ts`; the drawing side is `apps/client/src/scene/handheld/`.

## What a thing has to say

| Field             | What it is                                                                                                                                                                  | Needed                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `size`            | Metres: across, tall, deep. It stands on its base at its own origin, front towards its own +z.                                                                              | always                    |
| `grip`            | An `InPaw`: where its origin goes in the right paw's frame, and which way its up and its front point. Never typed by hand: use a builder below. The left paw is the mirror. | always                    |
| `solid`           | What the fingers close on: `{ kind: 'round', profile: [[height, radius], ...] }` or `{ kind: 'block', size, at? }`. Fingers stop at this, so it must match the drawn shape. | always                    |
| `level`           | `true` keeps it upright whatever the wrist does.                                                                                                                            | drinks, plates, full pans |
| `mouth`           | The point that meets his lips, on the thing, and the way from the paw to it.                                                                                                | food and drink            |
| `liquid`, `bites` | A drink's level falls; food goes in this many bites.                                                                                                                        | food and drink            |

Each raccoon's own palm is measured and the grip moved by the difference, and his own fingers are closed on `solid`. A thing needs one grip, not twenty.

## The goods' five holds, and the builder for each

| `GoodsHold`                          | Builder                   | From the goods row                                                                                   |
| ------------------------------------ | ------------------------- | ---------------------------------------------------------------------------------------------------- |
| `cylinder`                           | `wrapped(radius, height)` | half the width; `grip.at[1]`. A thin wall that can be seen into: pass a `sink` of 0, as the mug does |
| `handle`                             | `byHandle(back, top)`     | `grip.at[2]`; the height of the top of the handle there                                              |
| `handle`, upright (a brush, a spoon) | `fisted(height)`          | `grip.at[1]`                                                                                         |
| `pinch`                              | `pinched(back, thick)`    | `grip.at[2]`; its height lying flat                                                                  |
| `tray`                               | `onPalm(back)`            | 0 for the middle                                                                                     |
| `two-paw`                            | not built yet             | keep the data; until then such a thing is carried by the carry clip                                  |

## Limits

- Proved round radii of 0.038 and 0.040 (the bottle, the mug). Nothing fatter has been tried: past that, expect the fingers to lie along it, and look before relying on it.
- A paw is about 0.15 along the fingers and 0.15 across the knuckles (read off the twenty bodies), so a thing shorter than that has some of the paw past its end. The mug, 0.09 tall, is held at its middle.
- His paws reach 0.10 to 0.15 past his belly, so a thing to be picked up stands near the front edge.

## Checked by

`everydayClips.test.ts` holds every clip to it on three builds: nothing hops as it is taken or put down, skin stays on what he holds, and what is said to be at his lips is there. A new thing with a clip in `HANDHELD_CUES` is checked without writing a test.
