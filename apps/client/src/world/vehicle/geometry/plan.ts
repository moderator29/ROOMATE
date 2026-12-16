/**
 * The shell's plan: how wide the flank stands at any point along the car,
 * and how far the nose and tail caps bulge out past the ends.
 *
 * Shared by the skin (`carBody.ts`) and the lenses (`lens.ts`), so a lens
 * laid on the body sits on the same surface the skin was lofted through.
 */

import { bodyHalfWidth, carAxles, type CarBody, type VehicleKind } from '@roomate/content';

export type Detail = 'near' | 'far';

export function archRadius(kind: VehicleKind): number {
  return kind.wheelRadius * 1.14 + 0.02;
}

/** The flank's half width at `u`, with the swell over each wheel arch. */
export function flankHalf(d: CarBody, kind: VehicleKind, u: number): number {
  const archR = archRadius(kind);
  let flare = 0;
  for (const axle of carAxles(kind)) {
    const dz = (u - axle) * kind.length;
    const reach = archR * 1.3;
    if (Math.abs(dz) < reach) {
      const t = 1 - Math.abs(dz) / reach;
      flare = Math.max(flare, d.archFlareM * t * t * (3 - 2 * t));
    }
  }
  return bodyHalfWidth(d, kind.width, u) + flare;
}

/** Where the rounded rim of an end cap meets its face, as a share of the width. */
export const CAP_RIM = 0.88;

/** How far the rim rolls forward before the face begins, in metres. */
const RIM_ROLL_M = 0.03;

/** How far the face domes out past its rim, in metres, at the middle. */
const FACE_DOME_M = 0.032;

/**
 * How far past the end of the car a cap ring at `scale` stands. The rim
 * (from `CAP_RIM` out to the flank) rolls round on a quarter ellipse, so
 * the bonnet and the corners turn onto the face instead of folding; the
 * face inside it domes gently.
 */
export function capBulge(scale: number): number {
  if (scale >= CAP_RIM) {
    const t = (scale - CAP_RIM) / (1 - CAP_RIM);
    return RIM_ROLL_M * Math.sqrt(Math.max(0, 1 - t * t));
  }
  const dome = (s: number): number => FACE_DOME_M * (1 - s * s);
  return RIM_ROLL_M + dome(scale) - dome(CAP_RIM);
}

/**
 * The rings of an end cap, smallest first. Near to, they fall on the edges
 * of the lamps and the grille on that face, so every lens and patch on the
 * front or the back has a clean inner edge instead of a staircase.
 */
export function capScales(d: CarBody, end: 'nose' | 'tail', detail: Detail): readonly number[] {
  if (detail === 'far') return [0.5];
  /* The inner edge of the main lamps first, then the widest patch edge
     that is left: two rings on the face, plus one to round the rim. */
  const inner = (
    patches: readonly { readonly from: string; readonly across: readonly [number, number] }[],
  ): number[] =>
    patches
      .filter((patch) => patch.from === end)
      .flatMap((patch) => patch.across)
      .filter((share) => share > 0.15 && share < 0.85)
      .map((share) => Math.round(share * 100) / 100);
  const lamps = inner(d.lamps.filter((patch) => patch.role === 'head' || patch.role === 'tail'));
  const rest = inner([...d.lamps, ...d.trim]);
  const first = lamps.length > 0 ? Math.min(...lamps) : 0.45;
  const others = rest.filter((share) => Math.abs(share - first) > 0.08);
  const second = others.length > 0 ? Math.min(...others) : first < 0.5 ? 0.66 : 0.3;
  /* Two rim rings, so the edge rolls round rather than folding. */
  return [...new Set([first, second, CAP_RIM, 0.95])].sort((x, y) => x - y);
}
