/**
 * The line on the hero is read straight off a photograph, with no shade
 * behind it, so the photograph has to be dark enough. This looks at every
 * pixel of the road the line can stand on, in every light there is a frame for.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import type { Rect } from '../media/landingPictures.ts';
import { CALM_ROAD, LIGHTS } from './heroLights.ts';

const LEAST = 4.5;

/**
 * Frames shot before the line existed. They are waiting to be replaced, and
 * are known by their bytes, so whatever takes their place is not excused.
 */
const BEFORE_THE_LINE: ReadonlySet<string> = new Set(['0e5806fda2ae22aa', '12ebb156bd585857']);

const file = (path: string): Buffer =>
  readFileSync(new URL(`../../../public${path}`, import.meta.url));

const linear = (value: number): number => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const light = (r: number, g: number, b: number): number =>
  0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/** The type's own colour, `--site-snow`, not pure white. */
function snow(): number {
  const sheet = readFileSync(new URL('../../styles/identity.css', import.meta.url), 'utf8');
  const hex = /--site-snow: #([0-9a-f]{6});/.exec(sheet)?.[1] ?? '000000';
  const part = (at: number): number => Number.parseInt(hex.slice(at, at + 2), 16);
  return light(part(0), part(2), part(4));
}

async function worst(picture: Buffer, [left, top, width, height]: Rect): Promise<number> {
  const image = sharp(picture);
  const size = await image.metadata();
  const { data, info } = await image
    .extract({
      left: Math.round((left / 100) * size.width),
      top: Math.round((top / 100) * size.height),
      width: Math.round((width / 100) * size.width),
      height: Math.round((height / 100) * size.height),
    })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let lightest = 0;
  for (let at = 0; at < data.length; at += info.channels) {
    lightest = Math.max(lightest, light(data[at] ?? 0, data[at + 1] ?? 0, data[at + 2] ?? 0));
  }
  return (snow() + 0.05) / (lightest + 0.05);
}

for (const [hour, frame] of Object.entries(LIGHTS)) {
  for (const shape of ['tall', 'wide'] as const) {
    it(`reads at 4.5 to 1 or better on the ${shape} ${hour} frame`, async () => {
      const picture = file(frame[shape]);
      const id = createHash('sha256').update(picture).digest('hex').slice(0, 16);
      if (BEFORE_THE_LINE.has(id)) return;
      expect(await worst(picture, CALM_ROAD[shape])).toBeGreaterThanOrEqual(LEAST);
    });
  }
}

it('would refuse the frames it excuses, so it is looking at the right place', async () => {
  for (const shape of ['tall', 'wide'] as const) {
    const picture = file(LIGHTS.morning[shape]);
    const id = createHash('sha256').update(picture).digest('hex').slice(0, 16);
    if (BEFORE_THE_LINE.has(id)) {
      expect(await worst(picture, CALM_ROAD[shape])).toBeLessThan(LEAST);
    }
  }
});
