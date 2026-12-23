/**
 * A sitter's tail is beside him, never through him.
 *
 * The founder's picture of 22 December has a grey patch at the raccoon's
 * shoulder: his tail, folded straight up his back and out through his shirt.
 * Every body is sat on every sort of seat here and his tail is measured
 * against his own trunk and thighs.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CHARACTERS, FUR_LIFE, GLASSHOUSE, INTERIORS } from '@roomate/content';
import { restFrameFor, type RestFrame } from '@roomate/sim';
import { loadBody, type LoadedBody } from './posedBody.testkit.ts';

/** The most of his tail that may be inside him, and how high over his hip bone it may stand. */
const INSIDE_MOST = 0.1;
const WAIST_M = 0.17;
/** How his body is cut up to be asked: slices this tall, wedges this wide (radians), and how much fur gives. */
const SLICE_M = 0.03;
const WEDGE = 0.26;
const GIVE_M = 0.015;

const CAST = CHARACTERS.flatMap((c) => (c.model === null ? [] : [{ id: c.id, model: c.model }]));

function firstSeat(kind: string): RestFrame {
  for (const { objects } of Object.values(INTERIORS)) {
    for (const object of objects) {
      const frame = object.kind === kind ? restFrameFor(object, 'sit', 0) : undefined;
      if (frame !== undefined) return frame;
    }
  }
  throw new Error(`no ${kind} to sit on`);
}

function sofaSeat(): RestFrame {
  const sofa = GLASSHOUSE.objects.find(({ id }) => id === 'sofa-long');
  const frame = sofa === undefined ? undefined : restFrameFor(sofa, 'sit', 0);
  if (frame === undefined) throw new Error('no sofa in the glass house');
  return frame;
}

const SEATS: readonly (readonly [string, RestFrame])[] = [
  ['sofa', sofaSeat()],
  ['chair', firstSeat('chair')],
  ['bench', firstSeat('park-bench')],
  ['stool', firstSeat('stool')],
];

/** The share of his tail that is inside him, and how high it stands over his hip bone. */
function tailOf(loaded: LoadedBody, frame: RestFrame): { inside: number; top: number } {
  const body = loaded.sit(frame);
  const [sin, cos] = [Math.sin(frame.facing), Math.cos(frame.facing)];
  const about = body.points.map((p) => {
    const [dx, dz] = [p.x - body.hip.x, p.z - body.hip.z];
    const [x, z] = [dx * cos - dz * sin, dx * sin + dz * cos];
    const place = `${Math.round(p.y / SLICE_M)}/${Math.round(Math.atan2(z, x) / WEDGE)}`;
    return { place, out: Math.hypot(x, z), over: p.y - body.hip.y };
  });
  const skin = new Map<string, number>();
  about.forEach(({ place, out }, i) => {
    if ((loaded.tail[i] ?? 0) < 0.02) skin.set(place, Math.max(skin.get(place) ?? 0, out));
  });
  const tail = about.filter((_, i) => (loaded.tail[i] ?? 0) > 0.6);
  if (tail.length === 0) return { inside: 0, top: 0 };
  const inside = tail.filter(({ place, out }) => out < (skin.get(place) ?? 0) - GIVE_M);
  return {
    inside: inside.length / tail.length,
    top: Math.max(...tail.map(({ over }) => over)),
  };
}

describe('the tail of somebody sat down', () => {
  const cast = new Map<string, LoadedBody>();
  beforeAll(async () => {
    for (const { id, model } of CAST) cast.set(id, await loadBody(model));
  }, 120_000);

  it.each(SEATS)('is clear of him and below his waist on a %s, whoever he is', (_, frame) => {
    const wrong: string[] = [];
    for (const [id, loaded] of cast) {
      const { inside, top } = tailOf(loaded, frame);
      if (inside > INSIDE_MOST || top > WAIST_M)
        wrong.push(`${id}: ${(inside * 100).toFixed(0)}% inside him, ${top.toFixed(2)} m up`);
    }
    expect(wrong).toEqual([]);
  });

  describe('folded up his back, as it was', () => {
    const now = { ...FUR_LIFE };
    afterAll(() => Object.assign(FUR_LIFE, now));

    it('goes through most of them', async () => {
      Object.assign(FUR_LIFE, { tuckUp: 0.75, tuckTo: [0.11, -0.06, 0.07] });
      let through = 0;
      for (const { model } of CAST) {
        const { inside, top } = tailOf(await loadBody(model), sofaSeat());
        if (inside > INSIDE_MOST || top > WAIST_M) through += 1;
      }
      expect(through).toBeGreaterThan(CAST.length / 2);
    }, 60_000);
  });
});
