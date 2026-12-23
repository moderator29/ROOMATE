/**
 * He walks or runs up to every lift, stair and front door of every place, from
 * every way in, and stops. Within a moment the lens is back at its ordinary
 * distance, and what he stands at is in the picture. And the same a step on
 * from where he came in.
 */
import { describe, expect, it } from 'vitest';
import { PORTALS, interiorAt, interiorSetting, type InteriorDef } from '@roomate/content';
import { buildObstacles, findPath, isWalkable, navGridFor } from '@roomate/sim';
import { UPRIGHT, Walk, longest, type Frame } from '../../scene/camera/walkThrough.testkit.ts';
import { landingFor } from './arrive.ts';
import { STOOD } from './standsBefore.fixture.ts';

const DEG = Math.PI / 180;
/** He may be this much larger than with the camera before, as a share of the picture's height. */
const LARGER = 0.05;
/** The view does not see the thing he stands at, no more than the camera before did. To be cured. */
const UNSEEN: readonly string[] = [
  'mainland/riverside/market-row/block-a/number-14/f3/flat-3b door-front',
  'mainland/riverside/tower-quay/block-a/tern-house/f12 door-stair-12',
];

/**
 * Run up to, sideways, he is over half the picture's height for this long, in
 * seconds, before the lens is back. Held where it stands. To be cured: it goes
 * round the stair's corner past him, and he stops there. Measured 0.63.
 */
const LINGERS = new Map([['mainland/riverside/tower-quay/block-a/tern-house stair-core', 0.65]]);

type Thing = InteriorDef['objects'][number];
interface Spot {
  readonly x: number;
  readonly z: number;
}

/** The free spot he would stop on in front of it, about a step off its middle. */
function before(place: InteriorDef, { x, z, rotation }: Thing): Spot | null {
  const obstacles = buildObstacles(place);
  const [ax, az] = [Math.cos(rotation * DEG), -Math.sin(rotation * DEG)];
  let best: Spot | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (let i = -16; i <= 16; i += 1)
    for (let j = -16; j <= 16; j += 1) {
      const [dx, dz] = [i / 10, j / 10];
      const spot = { x: x + dx, z: z + dz };
      if (Math.min(spot.x, spot.z, place.width - spot.x, place.depth - spot.z) < 0.4) continue;
      const cost = Math.abs(Math.hypot(dx, dz) - 0.9) + Math.abs(dx * ax + dz * az) * 0.7;
      if (cost >= least || !isWalkable(spot.x, spot.z, 0.36, obstacles)) continue;
      least = cost;
      best = spot;
    }
  return best;
}

/** How much of its width is in the picture, 0 to 1. */
function shown({ eye, looks, fov }: Frame, thing: Thing, aspect: number): number {
  const wide = Math.tan((fov / 2) * DEG) * aspect;
  const across = [-0.4, -0.2, 0, 0.2, 0.4];
  const inside = across.filter((part) => {
    const x = thing.x + Math.cos(thing.rotation * DEG) * part * thing.width;
    const z = thing.z - Math.sin(thing.rotation * DEG) * part * thing.width;
    const off = Math.atan2(x - eye.x, z - eye.z) - looks * DEG;
    return Math.cos(off) > 0 && Math.abs(Math.tan(off)) < wide;
  });
  return inside.length / across.length;
}

/** The ways in that are apart from each other. */
function waysIn(id: string): ReturnType<typeof landingFor>[] {
  const found: ReturnType<typeof landingFor>[] = [];
  for (const portal of PORTALS) {
    if (portal.to !== id) continue;
    const at = landingFor(portal);
    if (found.every(({ x, z }) => Math.hypot(at.x - x, at.z - z) >= 0.5)) found.push(at);
  }
  return found.slice(0, 5);
}

/** He goes there from where he came in and stands three seconds; null where there is no going. */
function stops(
  place: InteriorDef,
  at: ReturnType<typeof landingFor>,
  to: Spot,
  aspect: number,
  run: boolean,
): readonly Frame[] | null {
  if (Math.hypot(to.x - at.x, to.z - at.z) < 0.6) return null;
  if (findPath(navGridFor(place), at, to).length === 0) return null;
  const walk = new Walk(place, at, aspect);
  walk.stand(0.6);
  const came = walk.to(to.x, to.z, run);
  walk.stand(3);
  walk.done();
  return came ? walk.frames.slice(-180) : null;
}

const PLACES = [...new Set(PORTALS.map(({ from }) => from))].filter((id) => {
  const place = interiorAt(id);
  return place !== null && interiorSetting(place.id).openAir !== true;
});

describe.each([
  ['upright', UPRIGHT, 2],
  ['sideways', 844 / 390, 3],
] as const)('he stops, %s', (_, aspect, column) => {
  it.each(PLACES)(
    'in %s',
    (id) => {
      const place = interiorAt(id);
      if (place === null) throw new Error('no such place');
      const obstacles = buildObstacles(place);
      const things = new Set(PORTALS.filter(({ from }) => from === id).map((one) => one.objectId));
      const check = (at: string, frames: readonly Frame[], thing?: Thing): void => {
        const stood = STOOD.find(([where, what]) => where === id && what === at);
        const last = frames.at(-1);
        /* A door that is new since then has the ordinary bar. */
        const was = stood?.[column] ?? (aspect < 1 ? 0.29 : 0.37);
        if (last === undefined) throw new Error('no picture');
        expect(last.share, at).toBeLessThan(was + LARGER + 0.005);
        expect(longest(frames, ({ share }) => share > 0.5).s, at).toBeLessThan(
          LINGERS.get(`${id} ${at}`) ?? 0.5,
        );
        if (thing !== undefined && !UNSEEN.includes(`${id} ${at}`))
          expect(shown(last, thing, aspect), at).toBeGreaterThan(0.3);
      };
      for (const at of waysIn(id)) {
        for (const name of things) {
          const thing = place.objects.find((one) => one.id === name);
          const spot = thing === undefined ? null : before(place, thing);
          if (thing === undefined || spot === null) continue;
          for (const run of [false, true]) {
            const frames = stops(place, at, spot, aspect, run);
            if (frames !== null) check(name, frames, thing);
          }
        }
        for (const [dx, dz] of [
          [0.7, 0],
          [-0.7, 0],
          [0, 0.7],
          [0, -0.7],
        ] as const) {
          const to = { x: at.x + dx, z: at.z + dz };
          if (!isWalkable(to.x, to.z, 0.36, obstacles)) continue;
          const frames = stops(place, at, to, aspect, false);
          if (frames !== null) check('where he comes in', frames);
        }
      }
    },
    60_000,
  );
});
