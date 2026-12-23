/**
 * Whoever crosses the landing walks on the pavement.
 *
 * The founder, 23 December: "Watch this character legs are not touching
 * ground". The strips had been drawn while the walk had a fault, with both
 * feet a stride behind him and off the floor, and nothing here looked at the
 * pictures. This does. `raceFeet.json` is where his feet were in each frame,
 * written by `tools/stills/strip.ts` as it drew them: his hips along x, then
 * the ball of each foot along x and up, metres from his own spot.
 */

import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import feet from './raceFeet.json' with { type: 'json' };
import { LANDS, STREET, STRIDE, strideAt, STRIP_METRE, STRIPS, type Moving } from './raceArt.ts';

const MOVING = ['walk', 'run', 'lady'] as const satisfies readonly Moving[];
/** The ball of a foot this near the lowest it goes is on the ground, metres. */
const DOWN_M = 0.004;
const SIDES = [1, 3] as const;

type Frame = readonly number[];
const at = (frame: Frame | undefined, i: number): number => frame?.[i] ?? Number.NaN;

/** The lowest thing in each picture that is him and not his shade, metres over the line he is stood on. */
async function soles(name: Moving): Promise<number[]> {
  const { frames, box, foot } = STRIPS[name];
  const file = fileURLToPath(
    new URL(`../../../public/media/landing/race/${name}.webp`, import.meta.url),
  );
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  expect([info.width, info.height]).toEqual([frames * box[0], box[1]]);
  return Array.from({ length: frames }, (_, frame) => {
    for (let y = box[1] - 1; y > 0; y -= 1) {
      let solid = 0;
      for (let x = 2; x < box[0] - 2; x += 1)
        if ((data[(y * info.width + frame * box[0] + x) * 4 + 3] ?? 0) > 235) solid += 1;
      if (solid >= 3) return (foot[1] - y - 1) / STRIP_METRE;
    }
    return Infinity;
  });
}

describe.each(MOVING)('%s', (name) => {
  const frames: readonly Frame[] = feet[name];
  const lowest = Math.min(...frames.flatMap((frame) => SIDES.map((side) => at(frame, side + 1))));
  const isDown = (frame: Frame | undefined, side: 1 | 3): boolean =>
    at(frame, side + 1) < lowest + DOWN_M;

  it('has its feet measured frame for frame', () => {
    expect(frames).toHaveLength(STRIPS[name].frames);
  });

  it('is on the ground, and not in it', async () => {
    const over = await soles(name);
    /* A walk is never off it. A run is, between one foot and the next. */
    const grounded = name === 'run' ? frames.map((f) => SIDES.some((s) => isDown(f, s))) : null;
    over.forEach((sole, i) => {
      expect(sole, `frame ${String(i)} in the ground`).toBeGreaterThan(-0.015);
      if (grounded === null || grounded[i] === true)
        expect(sole, `frame ${String(i)} in the air`).toBeLessThan(0.015);
    });
    if (grounded !== null) expect(grounded.filter(Boolean).length).toBeGreaterThan(8);
  });

  it('keeps a foot that is down where it was put, picture after picture', () => {
    const each = STRIDE[name] / STRIPS[name].frames;
    for (const side of SIDES)
      frames.forEach((frame, i) => {
        const next = frames[(i + 1) % frames.length];
        if (!isDown(frame, side) || !isDown(next, side)) return;
        /* He goes on by one picture's worth, so the foot goes back by as much. */
        expect(Math.abs(at(next, side) - at(frame, side) + each)).toBeLessThan(0.02);
      });
  });

  it('puts each foot down in front of the body and leaves it behind', () => {
    for (const side of SIDES) {
      const ahead = frames.map((frame) => at(frame, side) - at(frame, 0));
      expect(Math.max(...ahead)).toBeGreaterThan(0.12);
      expect(Math.min(...ahead)).toBeLessThan(-0.12);
    }
  });

  it('stands still on the foot it stands on, as the page draws it', () => {
    /* Three strides at sixty pictures a second, at a pace no strip was made for. */
    for (const side of SIDES) {
      for (let x = 0; x < STRIDE[name] * 3; x += 0.0131) {
        const drawn = strideAt(name, x);
        const frame = frames[drawn.frame];
        if (!isDown(frame, side)) continue;
        /* Where on the street this foot was put down, whichever stride it is. */
        const each = STRIDE[name] / STRIPS[name].frames;
        const put = Math.round(x / each) * each + at(frame, side);
        expect(Math.abs(drawn.x + at(frame, side) - put), `at ${x.toFixed(2)} m`).toBeLessThan(
          0.02,
        );
      }
    }
  });
});

it.each(['walk', 'run'] as const)('leaves the prints of a %s where the feet were', (name) => {
  const stride = STRIDE[name];
  const { frames } = STRIPS[name];
  const lands = SIDES.map((side) => {
    const rows: readonly Frame[] = feet[name];
    const low = Math.min(...rows.map((row) => at(row, side + 1)));
    const spots = rows
      .map((row, i) => (((at(row, side) + (i * stride) / frames) % stride) + stride) % stride)
      .filter((_, i) => at(rows[i], side + 1) < low + 0.002)
      .sort((a, b) => a - b);
    return spots[Math.floor(spots.length / 2)] ?? Number.NaN;
  });
  lands.forEach((x, i) => {
    expect(Math.abs(x - (LANDS[name][i] ?? 0))).toBeLessThan(0.02);
  });
});

it('walks on the pavement: past the foot of the counter, short of the kerb', () => {
  expect(STREET.ground).toBeGreaterThan(3.5);
  expect(STREET.ground).toBeLessThan(3.58);
});
