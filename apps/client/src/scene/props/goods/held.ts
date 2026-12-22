/**
 * What a paw closes on, read off the drawn model: used by `pnpm goods:measure`
 * and by the test that holds the written numbers to the model, never by the game.
 */

import { Vector3 } from 'three';
import {
  BODY_AT,
  GOODS_PROPS,
  HANDLE_AT,
  TAKE_HEIGHT,
  type GoodsHeld,
  type GoodsId,
  type GoodsSolid,
  type HeldPoint,
} from '@roomate/content';
import { goodsPieces } from './index.ts';
import type { Piece } from './piece.ts';
import { corners, strewn } from './sound.ts';

/** Half a paw across the knuckles, as the everyday lane measured it: what it can reach of a thing. */
export const PAW_REACH = 0.075;
/** And of a thing between thumb and fingertips. */
export const PINCH_REACH = 0.045;
/** A body counts as round when its section is this near a circle about its own upright. */
const ROUND = 0.88;
const STEP = 0.004;

/* Adding zero turns a written -0 back into the 0 it is read as. */
const mm = (metres: number): number => Math.round(metres * 1000) / 1000 + 0;
const point = (x: number, y: number, z: number): HeldPoint => [mm(x), mm(y), mm(z)];

interface Span {
  readonly low: Vector3;
  readonly high: Vector3;
}

function span(points: readonly Vector3[]): Span {
  const low = new Vector3(9, 9, 9);
  const high = new Vector3(-9, -9, -9);
  for (const p of points) {
    low.min(p);
    high.max(p);
  }
  return { low, high };
}

const block = ({ low, high }: Span): GoodsSolid => ({
  kind: 'block',
  size: point(high.x - low.x, high.y - low.y, high.z - low.z),
  at: point((low.x + high.x) / 2, low.y, (low.z + high.z) / 2),
});

/** The furthest and nearest the surface comes to the upright, all the way round, at one height. */
function ringAt(
  points: readonly Vector3[],
  y: number,
  band = STEP,
): { most: number; least: number } {
  const round = Array.from({ length: 12 }, () => 0);
  for (const p of points) {
    if (Math.abs(p.y - y) > band) continue;
    const at = Math.floor(((Math.atan2(p.x, p.z) + Math.PI) / (Math.PI * 2)) * 11.999);
    round[at] = Math.max(round[at] ?? 0, Math.hypot(p.x, p.z));
  }
  return { most: Math.max(...round), least: Math.min(...round) };
}

/** Drops the steps of an outline that lie on the line between their neighbours. */
function plain(profile: readonly (readonly [number, number])[]): [number, number][] {
  const out: [number, number][] = [];
  profile.forEach(([y, r], i) => {
    const before = out[out.length - 1];
    const after = profile[i + 1];
    if (before !== undefined && after !== undefined) {
      const line = before[1] + ((after[1] - before[1]) * (y - before[0])) / (after[0] - before[0]);
      if (Math.abs(line - r) < 0.0008) return;
    }
    out.push([mm(y), mm(r)]);
  });
  return out;
}

/** The drawn piece whose surface comes nearest to a point, and how near. */
export function nearestPiece(
  pieces: readonly Piece[],
  at: Vector3,
): { readonly points: readonly Vector3[]; readonly gap: number } {
  let best: { points: readonly Vector3[]; gap: number } = { points: [], gap: Infinity };
  for (const piece of pieces) {
    if (piece.label !== undefined) continue;
    const points = strewn([piece], STEP);
    const gap = points.reduce((least, p) => Math.min(least, p.distanceTo(at)), Infinity);
    if (gap < best.gap) best = { points, gap };
  }
  return best;
}

export function heldGoods(id: GoodsId): GoodsHeld {
  const { hold } = GOODS_PROPS[id];
  const pieces = goodsPieces(id, true);
  /* Corners alone are enough for the size of it. */
  const whole = span(pieces.flatMap(({ shape }) => corners(shape)));
  const height = whole.high.y;
  const y = BODY_AT[id] ?? height * TAKE_HEIGHT[hold];

  if (hold === 'two-paw')
    return { take: { by: 'two-paw', at: point(0, y, 0) }, solid: block(whole) };
  if (hold === 'tray')
    return { take: { by: 'onPalm', at: point(0, 0, 0), back: 0 }, solid: block(whole) };

  const all = strewn(pieces, STEP);
  if (hold === 'cylinder') {
    const near = all.filter((p) => Math.abs(p.y - y) <= PAW_REACH);
    const { most } = ringAt(near, y);
    /* Round where he holds it, and still round as far as his paw goes. */
    const isRound = [-0.6, -0.3, 0, 0.3, 0.6]
      .map((part) => y + part * PAW_REACH)
      .filter((at) => at > STEP && at < height - STEP)
      .every((at) => {
        const ring = ringAt(near, at);
        return ring.least >= ring.most * ROUND;
      });
    if (isRound) {
      const steps = Math.max(2, Math.round(height / 0.006));
      const profile = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
        const up = (i * height) / steps;
        return [up, ringAt(all, up, height / steps / 2 + 0.0005).most];
      });
      return {
        take: { by: 'wrapped', at: point(0, y, 0), radius: mm(most), height: mm(y) },
        solid: { kind: 'round', profile: plain(profile) },
      };
    }
    /* Flattened, or with something at its side: its front to back is what the paw goes round. */
    const { low, high } = span(near.filter((p) => Math.abs(p.y - y) <= STEP * 2));
    const zone = span(near);
    return {
      take: {
        by: 'wrapped',
        at: point((low.x + high.x) / 2, y, (low.z + high.z) / 2),
        radius: mm((high.z - low.z) / 2),
        height: mm(y),
      },
      solid: block(zone),
    };
  }

  const asked = HANDLE_AT[id];
  const at = new Vector3(...(asked ?? [0, y, 0]));
  const from = hold === 'handle' ? nearestPiece(pieces, at).points : all;
  const near = from.filter((p) => p.distanceTo(at) <= (hold === 'pinch' ? PINCH_REACH : PAW_REACH));
  const zone = span(near.length > 0 ? near : from);
  const size = zone.high.clone().sub(zone.low);
  const middle = zone.high.clone().add(zone.low).multiplyScalar(0.5);
  const solid = block(zone);

  if (hold === 'pinch') {
    const thick = Math.min(size.x, size.y, size.z);
    const thin = thick === size.y ? 'y' : thick === size.z ? 'z' : 'x';
    return {
      take: {
        by: 'pinched',
        at: point(middle.x, middle.y, middle.z),
        back: mm(middle.z),
        thick: mm(thick),
        thin,
      },
      solid,
    };
  }
  if (size.y >= size.x && size.y >= size.z)
    return {
      take: { by: 'fisted', at: point(middle.x, at.y, middle.z), height: mm(at.y) },
      solid,
    };
  const along = size.x > size.z ? 'x' : 'z';
  return {
    take: {
      by: 'byHandle',
      at: point(middle.x, zone.high.y, middle.z),
      along,
      back: mm(along === 'x' ? middle.x : middle.z),
      top: mm(zone.high.y),
    },
    solid,
  };
}
