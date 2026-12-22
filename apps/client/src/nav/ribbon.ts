/**
 * The way as a driver sees it: one band of light from beside the car, down the
 * lane and round the turn. Pure numbers; `GuideTrail.tsx` draws them.
 */

import { GUIDE_RIBBON } from '@roomate/content';
import type { GuidePoint } from '@roomate/sim';
import { wayLeft } from './paintMini.ts';

export interface RibbonSpot extends GuidePoint {
  /** To the right of the way it runs, a metre long. */
  readonly rightX: number;
  readonly rightZ: number;
  /** Metres from its beginning. */
  readonly atM: number;
  /** 0 to 1: brightest at a turn, gone at the far end. */
  readonly strength: number;
}

const smooth = (t: number): number => {
  const held = Math.min(1, Math.max(0, t));
  return held * held * (3 - 2 * held);
};

/** Points an even step apart along a line, its own ends kept. */
function evenly(line: readonly GuidePoint[], step: number, most: number): readonly GuidePoint[] {
  const first = line[0];
  if (first === undefined) return [];
  const out: GuidePoint[] = [first];
  let due = step;
  let walked = 0;
  for (let k = 1; k < line.length; k += 1) {
    const a = line[k - 1];
    const b = line[k];
    if (a === undefined || b === undefined) continue;
    const span = Math.hypot(b.x - a.x, b.z - a.z);
    for (; due <= walked + span && due <= most; due += step) {
      const t = (due - walked) / span;
      out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    }
    walked += span;
  }
  return out;
}

/** From the car into the way, leaving along the bonnet and arriving along the lane. */
function joining(
  car: GuidePoint & { readonly facing: number },
  to: GuidePoint,
  on: GuidePoint,
): readonly GuidePoint[] {
  const { noseM, tailM } = GUIDE_RIBBON;
  const nose = { x: Math.sin(car.facing), z: Math.cos(car.facing) };
  const away = Math.hypot(to.x - car.x, to.z - car.z);
  if (away <= noseM) return [];
  const ahead = ((to.x - car.x) * nose.x + (to.z - car.z) * nose.z) / away;
  if (ahead < 0.2) {
    /* Behind him: straight from the side of the car that is nearest to it. */
    const share = noseM / away;
    return [{ x: car.x + (to.x - car.x) * share, z: car.z + (to.z - car.z) * share }, to];
  }
  const from = { x: car.x + nose.x * noseM, z: car.z + nose.z * noseM };
  const run = Math.hypot(to.x - from.x, to.z - from.z);
  const onward = Math.hypot(on.x - to.x, on.z - to.z);
  const lead = onward < 0.01 ? nose : { x: (on.x - to.x) / onward, z: (on.z - to.z) / onward };
  const pull = run * 0.4;
  const c1 = { x: from.x + nose.x * pull, z: from.z + nose.z * pull };
  const c2 = { x: to.x - lead.x * pull, z: to.z - lead.z * pull };
  const curve: GuidePoint[] = [{ x: car.x - nose.x * tailM, z: car.z - nose.z * tailM }];
  for (let k = 0; k <= 8; k += 1) {
    const t = k / 8;
    const u = 1 - t;
    const [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    curve.push({
      x: a * from.x + b * c1.x + c * c2.x + d * to.x,
      z: a * from.z + b * c1.z + c * c2.z + d * to.z,
    });
  }
  return curve;
}

/**
 * The ribbon with the car `along` its way. `turns` are metres along the same
 * way. Empty when he is on top of the end.
 */
export function ribbonOf(
  car: GuidePoint & { readonly facing: number },
  points: readonly GuidePoint[],
  along: number,
  turns: readonly number[],
): readonly RibbonSpot[] {
  const { joinM, stepM, reachM, easeM, endM, turnFromM, turnPastM, plain, spots } = GUIDE_RIBBON;
  const rest = wayLeft(points, along + joinM);
  const to = rest[0];
  if (to === undefined) return [];
  const line = [...joining(car, to, rest[1] ?? to), ...rest.slice(1)];
  const even = evenly(line, stepM, Math.min(reachM, stepM * (spots - 1)));
  const long = (even.length - 1) * stepM;
  /* The way's own metres and the ribbon's part company only while it joins. */
  const offset = along - GUIDE_RIBBON.tailM;
  return even.map((point, k) => {
    const before = even[k - 1] ?? point;
    const after = even[k + 1] ?? point;
    const dx = after.x - before.x;
    const dz = after.z - before.z;
    const length = Math.hypot(dx, dz) || 1;
    const at = k * stepM;
    let near = 0;
    for (const turn of turns) {
      const past = at + offset - turn;
      near = Math.max(near, past < 0 ? smooth(1 + past / turnFromM) : smooth(1 - past / turnPastM));
    }
    const gone = long >= reachM - stepM ? (long - at) / easeM : (long - at) / endM;
    return {
      x: point.x,
      z: point.z,
      atM: at,
      rightX: -dz / length,
      rightZ: dx / length,
      strength: (plain + (1 - plain) * near) * smooth(gone) * smooth((at + 0.3) / 1.2),
    };
  });
}
