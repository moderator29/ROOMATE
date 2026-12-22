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

## Led live, with no clip

For anything a player drives with a thumb: chopping, stirring, feeding food to a knife. Set `Motion.led` each frame (`apps/client/src/scene/handheld/ledPaws.ts`) and clear it to let go.

```ts
motion.led = {
  right: { thing: HELD_TOOLS['chef-knife'], at, turn, shape: knife }, // knife = buildTool('chef-knife'), made once
  left: { thing: null, at: onTheCarrot, turn: alongTheBoard }, // empty: laid flat, fingertips tucked
};
```

- `at` is a world point: where the thing's **working point** goes (two fifths of the way along the edge, the bowl of the spoon, the middle of the pan's underside). For an empty paw it is where the fingertips rest.
- `turn` is a world turn: **+y** from the handle to the working end, **+z** the side that goes down. For an empty paw, +y the way the fingers point, +z down. The wrist, elbow and fingers follow.
- `reaching: true` sends an open paw to where it would take the thing, which you still draw. Drop the flag and it is in the paw at the same place.
- In a test, `LedPaws.report(paw)` says how far short the arm fell, and the wrist's bend and twist.
- Your own thing: a `HeldThing` (`id`, `grip`, `solid`, `work`) and its drawn shape.

What suits these arms, measured on all twenty at a worktop of each one's own height, x to his left, z ahead, from the front of his belly:

| Paw          | Working point              | Points                             |
| ------------ | -------------------------- | ---------------------------------- |
| Knife, right | 0.06 to his right, 0.07 on | across him to his left, 17° ahead  |
| Steady, left | 0.03 to his left, 0.08 on  | ahead and 35° to his right         |
| Spoon, right | 0.07 to his right, 0.09 on | down, leaning a little ahead, left |
| Pan, left    | 0.05 to his right, 0.13 on | straight across to his right       |

A knife pointed straight ahead does not work: its length pushes his paw back into his belly and folds the wrist past 100°.

He leans to work that is past his arms, from the hips, 16° at most, and stands straight again when it is within reach. The Boss needs his knife and spoon 5 cm nearer than the table says: his arms are short for his belly.

A pan's handle rises 20° when the pan lies flat; `turn` says how the **pan** lies. The slim ones (Nurse, Boss Lady, Student) hold it straightest turned 30° ahead and 4 cm further on: the Nurse's wrist bends 38° there and 80° at the place in the table.

## Limits

- Proved round radii of 0.038 and 0.040 (the bottle, the mug). Nothing fatter has been tried: past that, expect the fingers to lie along it, and look before relying on it.
- A paw is about 0.15 along the fingers and 0.15 across the knuckles (read off the twenty bodies), so a thing shorter than that has some of the paw past its end. The mug, 0.09 tall, is held at its middle.
- His paws reach 0.10 to 0.15 past his belly, so a thing to be picked up stands near the front edge.

## Checked by

`everydayClips.test.ts` holds every clip to it on three builds: nothing hops as it is taken or put down, skin stays on what he holds, and what is said to be at his lips is there. A new thing with a clip in `HANDHELD_CUES` is checked without writing a test.
