/**
 * The hero's words are read straight off a photograph, with no shade
 * behind it, so the sky has to be plain enough. This looks at every pixel of
 * the sky they can stand in, in every light there is a frame for, against
 * the type that light is written over in: ink by day, snow after sunset.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import type { Rect } from '../media/landingPictures.ts';
import { CLEAR_SKY, HEADLINE_SKY, LIGHTS, TYPE } from './heroLights.ts';

const LEAST = 4.5;
/** For type as large as the headline. */
const LEAST_LARGE = 3;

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

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

/** The type's own colour, `--site-ink` or `--site-snow`, not pure black or white. */
function type(name: 'ink' | 'snow'): number {
  const sheet = read('../../styles/identity.css');
  const hex = new RegExp(`--site-${name}: #([0-9a-f]{6});`).exec(sheet)?.[1];
  if (hex === undefined) throw new Error(`no --site-${name}`);
  const part = (at: number): number => Number.parseInt(hex.slice(at, at + 2), 16);
  return light(part(0), part(2), part(4));
}

async function worst(
  picture: Buffer,
  [left, top, width, height]: Rect,
  over: number,
): Promise<number> {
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
  let least = Infinity;
  for (let at = 0; at < data.length; at += info.channels) {
    const behind = light(data[at] ?? 0, data[at + 1] ?? 0, data[at + 2] ?? 0);
    least = Math.min(least, (Math.max(over, behind) + 0.05) / (Math.min(over, behind) + 0.05));
  }
  return least;
}

for (const hour of ['morning', 'afternoon', 'evening', 'night'] as const) {
  const frame = LIGHTS[hour];
  if (frame === undefined) continue;
  for (const shape of ['tall', 'wide'] as const) {
    it(`can be read on the ${shape} ${hour} frame`, async () => {
      const picture = file(frame[shape]);
      const id = createHash('sha256').update(picture).digest('hex').slice(0, 16);
      if (BEFORE_THE_LINE.has(id)) return;
      const over = type(TYPE[hour]);
      expect(await worst(picture, CLEAR_SKY[shape], over), 'the line').toBeGreaterThanOrEqual(
        LEAST,
      );
      for (const place of HEADLINE_SKY[shape]) {
        expect(await worst(picture, place, over), 'the headline').toBeGreaterThanOrEqual(
          LEAST_LARGE,
        );
      }
    });
  }
}

it('would refuse the frames it excuses, so it is looking at the right place', async () => {
  for (const shape of ['tall', 'wide'] as const) {
    const picture = file(LIGHTS.morning[shape]);
    const id = createHash('sha256').update(picture).digest('hex').slice(0, 16);
    if (BEFORE_THE_LINE.has(id)) {
      expect(await worst(picture, CLEAR_SKY[shape], type(TYPE.morning))).toBeLessThan(LEAST);
    }
  }
});

it('writes in the colour the page does', () => {
  const css = read('./hero.module.css');
  for (const [hour, name] of Object.entries(TYPE)) {
    expect(css.includes(`.stage[data-look='${hour}'] .head`), hour).toBe(name === 'snow');
  }
});
