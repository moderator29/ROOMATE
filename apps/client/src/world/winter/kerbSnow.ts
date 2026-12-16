/**
 * Where the ploughed snow lies: a ridge against each kerb, in lumps, broken
 * where a crossing or a junction mouth has to stay clear. Pure, so the
 * placement is tested without a renderer (`kerbSnow.test.ts`).
 *
 * The founder's aerial of 15 December asked for "snow pushed to the edges":
 * a cleared carriageway with the snow banked along the gutters, which is
 * what a city that has been ploughed looks like, rather than a road
 * blotched evenly from kerb to kerb.
 */

import { KERB_SNOW } from '@roomate/content';
import { add, p2, resample, rightOf, scale } from '../road/geometry2d.ts';
import { keepClearZones } from '../road/furniture.ts';
import type { RoadLayout } from '../road/layout.ts';

export interface SnowLump {
  readonly x: number;
  readonly z: number;
  /** Radians about Y: the lump's long axis runs along the kerb, give or take. */
  readonly yaw: number;
  /** Which of the lump shapes (`KERB_SNOW.shapes`) this one is. */
  readonly shape: number;
  readonly length: number;
  readonly width: number;
  readonly height: number;
}

/** 0 to 1 from three numbers, the same on every device. */
function jitter(a: number, b: number, c: number): number {
  const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return v - Math.floor(v);
}

/** Every lump of the kerb ridges inside `within` (district metres). */
export function kerbSnowLumps(
  layout: RoadLayout,
  within: (x: number, z: number) => boolean,
): readonly SnowLump[] {
  const out: SnowLump[] = [];
  const zones = keepClearZones(layout).filter(
    (zone) => zone.why === 'crossing' || zone.why === 'junction' || zone.why === 'driveway',
  );
  const k = KERB_SNOW;
  for (const seg of layout.segments) {
    for (const side of ['left', 'right'] as const) {
      const sign = side === 'left' ? -1 : 1;
      for (let at = k.pieceM / 2, i = 0; at < seg.length; at += k.pieceM, i += 1) {
        const clear = zones.some(
          (z) =>
            z.segmentId === seg.id &&
            (z.side === 'both' || z.side === side) &&
            at >= z.from - k.pieceM / 2 &&
            at <= z.to + k.pieceM / 2,
        );
        if (clear) continue;
        /* Broken up: the plough and the shovels left gaps, never one long ridge. */
        if (jitter(at, sign * 3.1, seg.halfWidth) < k.gaps) continue;
        const { points, dirs } = resample(seg.centre, at, at + 0.01, 1);
        const centre = points[0] ?? p2(0, 0);
        const dir = dirs[0] ?? p2(1, 0);
        const r = jitter(seg.length, at, sign);
        const width = k.widthM * (0.75 + 0.5 * r);
        /* Hugging the kerb: most of the lump's width against the kerb face, its foot on the kerb line. */
        const offset = seg.halfWidth - width * 0.32;
        const at2 = add(centre, scale(rightOf(dir), sign * offset));
        if (!within(at2.x, at2.z)) continue;
        out.push({
          x: at2.x,
          z: at2.z,
          yaw: Math.atan2(dir.x, dir.z) + (jitter(i, sign, at) - 0.5) * 0.22,
          shape: Math.floor(jitter(at, i, sign * 5.3) * k.shapes) % k.shapes,
          /* Longer than the spacing, so neighbours overlap into one lumpy ridge. */
          length: k.pieceM * (1.35 + 0.45 * jitter(at, sign, i)),
          width,
          height: k.heightM * (0.75 + 0.5 * jitter(i, at, seg.halfWidth)),
        });
      }
    }
  }
  return out;
}
