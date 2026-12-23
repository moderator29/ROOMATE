/**
 * Frame strips of the cast: one raccoon on the plain studio floor, clear
 * behind him, one step of his walk after another, for a page that plays
 * them itself (the landing's race). Film would need autoplay, and jumping
 * about in it stutters; a strip starts at the first touch and goes anywhere.
 *
 *   flock -w 1500 /tmp/roomate-render.lock timeout 170 npx tsx tools/stills/strip.ts plan.json --out raw
 *
 * A plan is `{ query, strips: [{ name, spec, frames, everyMs, settle, size }] }`.
 * Each frame is a PNG with its own shadow, as the renderer drew it. Of a walk
 * it also writes `<name>.json`: where his hips and the balls of his feet were
 * in each frame, from his own spot, so that what a page does with the strip
 * can be measured. Of one whole stride, `everyMs` is the stride
 * (`strideAt`) over the frames and his speed.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { StillSpec, Vec3 } from '../../apps/client/src/stills/stillStage.ts';
import { takeClock } from '../film4/pageClock.ts';
import { flag, launch, seedScript } from '../perf/browser.ts';

interface Strip {
  readonly name: string;
  readonly spec: StillSpec;
  readonly frames: number;
  /** Page time from one frame to the next. */
  readonly everyMs: number;
  /** Steps of 60 ms before the first frame. */
  readonly settle?: number;
  /** A first moment to settle in, before `spec` takes over: for a clip that plays once. */
  readonly before?: StillSpec;
  readonly size: readonly [number, number];
  /**
   * Metres a second along x that he, the camera and what he looks at all move:
   * his stride is counted by the ground he covers, so a walk has to go somewhere.
   */
  readonly goes?: number;
}
interface Plan {
  readonly query: string;
  readonly strips: readonly Strip[];
}
type Stage = typeof globalThis & {
  __filmStep?: (ms?: number) => void;
  roomateStill?: {
    set: (spec: StillSpec) => void;
    tally: () => { readonly cast: number };
    feet: () => readonly number[];
  };
};

/** The same picture, `by` metres further along. */
function along(spec: StillSpec, by: number): StillSpec {
  if (by === 0) return spec;
  const on = ([x, y, z]: Vec3): Vec3 => [x + by, y, z];
  return {
    ...spec,
    ...(spec.cam === undefined
      ? {}
      : { cam: { ...spec.cam, pos: on(spec.cam.pos), look: on(spec.cam.look) } }),
    cast: (spec.cast ?? []).map((one) => ({
      ...one,
      x: one.x + by,
      ...(one.look === undefined ? {} : { look: on(one.look) }),
    })),
  };
}

async function main(): Promise<void> {
  const file = process.argv[2];
  if (file === undefined) throw new Error('strip.ts <plan.json>');
  const plan = JSON.parse(readFileSync(file, 'utf8')) as Plan;
  const only = flag('only')?.split(',');
  const out = resolve(flag('out') ?? 'raw');
  const url = flag('url') ?? 'http://localhost:5207';
  mkdirSync(out, { recursive: true });
  const began = Date.now();
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 200, height: 200 } });
    page.on('pageerror', (error) => {
      console.log('page:', error.message.slice(0, 200));
    });
    await page.addInitScript({ content: `var __name = (f) => f; (${takeClock.toString()})();` });
    await page.addInitScript({ content: seedScript('high') });
    await page.goto(`${url}/stills.html?film=still&set=studio&${plan.query}`);
    const step = async (count: number, ms: number): Promise<void> => {
      for (let i = 0; i < count; i += 1) {
        await page.evaluate((length) => (globalThis as Stage).__filmStep?.(length), ms);
        await page.waitForTimeout(4);
      }
    };
    const set = (spec: StillSpec): Promise<void> =>
      page.evaluate((next) => {
        (globalThis as Stage).roomateStill?.set(next);
      }, spec);
    while (!(await page.evaluate(() => (globalThis as Stage).roomateStill !== undefined))) {
      if (Date.now() - began > 90_000) throw new Error('the stage never came up');
      await step(1, 16);
      await page.waitForTimeout(60);
    }
    for (const strip of plan.strips) {
      if (only !== undefined && !only.includes(strip.name)) continue;
      const wanted = strip.spec.cast?.length ?? 0;
      await set(strip.before ?? strip.spec);
      for (;;) {
        await step(1, 60);
        if (
          await page.evaluate(
            (n) => ((globalThis as Stage).roomateStill?.tally().cast ?? 0) >= n,
            wanted,
          )
        )
          break;
        if (Date.now() - began > 150_000) throw new Error('the cast never arrived');
        await page.waitForTimeout(80);
      }
      await page.setViewportSize({ width: strip.size[0], height: strip.size[1] });
      await page.waitForTimeout(300);
      const settle = strip.settle ?? 30;
      const goes = strip.goes ?? 0;
      /* The walk ends in the middle of the light. */
      const whole = (settle * 60 + strip.frames * strip.everyMs) / 1000;
      const at = (ms: number): StillSpec => along(strip.spec, goes * (ms / 1000 - whole * 0.75));
      for (let i = 0; i < settle; i += 1) {
        if (goes !== 0) await set(at(i * 60));
        await step(1, 60);
      }
      if (strip.before !== undefined) {
        await set(strip.spec);
        await page.waitForTimeout(60);
      }
      const feet: (readonly number[])[] = [];
      for (let i = 0; i < strip.frames; i += 1) {
        if (goes !== 0) {
          await set(at(settle * 60 + i * strip.everyMs));
          await page.waitForTimeout(6);
        }
        const data = await page.evaluate((ms) => {
          (globalThis as Stage).__filmStep?.(ms);
          return document.querySelector('canvas')?.toDataURL('image/png') ?? '';
        }, strip.everyMs);
        writeFileSync(
          join(out, `${strip.name}-${String(i).padStart(2, '0')}.png`),
          Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'),
        );
        if (goes !== 0) {
          const seen = await page.evaluate(() => (globalThis as Stage).roomateStill?.feet() ?? []);
          const spot = at(settle * 60 + i * strip.everyMs).cast?.[0]?.x ?? 0;
          /* The two heights are as they are; the rest is along x. */
          feet.push(seen.map((value, k) => (k === 2 || k === 4 ? value : value - spot)));
        }
      }
      if (feet.length > 0) writeFileSync(join(out, `${strip.name}.json`), JSON.stringify(feet));
      console.log(`${strip.name} ${String(Math.round((Date.now() - began) / 1000))}s`);
    }
  } finally {
    await browser.close();
  }
}

await main();
