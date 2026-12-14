/**
 * The body and the glasshouse of a designed vehicle, as lofted skins.
 *
 * The body is a closed loft from tail to nose. Each cross-section is two
 * superellipse quarters a side — a square-ish one below the waist and a
 * rounder, inward-leaning one above it — so the flank stands up, the
 * shoulder rolls over and the bonnet crowns, the way pressed steel does.
 * The underside follows the design's floor line, lifted round each wheel
 * into an arch, so the arches are cut by the body itself and the wheels sit
 * inside them.
 *
 * The glasshouse stands on the body's shoulder. One loft carries the
 * windscreen, roof, rear screen, side glass and every pillar: each quad is
 * given its surface by where it falls, so the A-pillar, the roof and the
 * rear screen meet with no gap.
 */

import { BoxGeometry, Vector3 } from 'three';
import { profile, type Profile, type VehicleDesign } from '@roomate/content';
import { addPiece, cap, loft, type Pieces, type Ring } from './loft.ts';
import type { Detail, Slot } from './materials.ts';

interface Tessellation {
  /** Points on each lower and upper quarter of a body section, a side. */
  readonly lower: number;
  readonly upper: number;
  /** Station spacing along the body, and inside a wheel arch. */
  readonly spacingM: number;
  readonly archSpacingM: number;
  /** Extra stations this far in from each end, where the plan turns. */
  readonly ends: readonly number[];
  /** Where the side glass breaks for its trim, as shares of its height. */
  readonly side: readonly number[];
  readonly corner: number;
  readonly roof: number;
}

const TESSELLATION: Readonly<Record<Detail, Tessellation>> = {
  near: {
    lower: 4,
    upper: 7,
    spacingM: 0.16,
    archSpacingM: 0.05,
    ends: [0.006, 0.02, 0.04, 0.07, 0.11, 0.17, 0.25],
    side: [0, 0.07, 0.4, 0.75, 0.93, 1],
    corner: 3,
    roof: 4,
  },
  mid: {
    lower: 3,
    upper: 5,
    spacingM: 0.38,
    archSpacingM: 0.16,
    ends: [0.012, 0.035, 0.08, 0.16],
    side: [0, 0.09, 0.91, 1],
    corner: 2,
    roof: 2,
  },
  far: {
    lower: 2,
    upper: 2,
    spacingM: 0.55,
    archSpacingM: 0.27,
    ends: [0.04, 0.15],
    side: [0, 1],
    corner: 1,
    roof: 1,
  },
};

/** How far the glasshouse's foot stands in from the flank, past the design's sill inset. */
const SHOULDER_ROLL_M = 0.03;
/** How much the roof crowns across its width. */
const ROOF_CROWN_M = 0.03;

/** The measured shape of one body, read by every other builder. */
export interface BodyShape {
  readonly design: VehicleDesign;
  readonly shoulder: Profile;
  readonly plan: Profile;
  /** The underside with the arches cut. */
  readonly floorAt: (z: number) => number;
  /** The section at a station: a closed ring, bottom middle first. */
  readonly ringAt: (z: number) => Ring;
  /** The top of the body at a station and a distance from the middle. */
  readonly topAt: (z: number, x: number) => number;
  /** Where the glasshouse's foot is, from the middle, at a station. */
  readonly glassFootAt: (z: number) => number;
  /** The roof line along the glasshouse. */
  readonly roofAt: (z: number) => number;
  readonly rearAxleZ: number;
  /** The arch's radius: the tyre and its gap. */
  readonly archRadiusM: number;
}

export function bodyShape(design: VehicleDesign, detail: Detail): BodyShape {
  const t = TESSELLATION[detail];
  const { dims, body, cabin } = design;
  const shoulder = profile(body.shoulder);
  const floor = profile(body.floor);
  const plan = profile(body.plan);
  const rearAxleZ = dims.frontAxleZ - dims.wheelbaseM;
  const archR = dims.wheelRadiusM + dims.archGapM;

  const floorAt = (z: number): number => {
    let y = floor.at(z);
    for (const axle of [dims.frontAxleZ, rearAxleZ]) {
      const dz = Math.abs(z - axle);
      if (dz < archR) y = Math.max(y, dims.wheelRadiusM + Math.sqrt(archR * archR - dz * dz));
    }
    return y;
  };

  const halfRing = (z: number): Vector3[] => {
    const hw = plan.at(z);
    const yS = shoulder.at(z);
    const yF = floorAt(z);
    const yW = yF + body.waist * (yS - yF);
    const yTop = yS + body.crownM;
    const points: Vector3[] = [];
    for (let k = 0; k <= t.lower; k += 1) {
      const a = (Math.PI / 2) * (1 - k / t.lower);
      const c = Math.pow(Math.cos(a), 2 / body.lowerSquareness);
      const s = Math.pow(Math.sin(a), 2 / body.lowerSquareness);
      points.push(new Vector3(hw * c, yW - (yW - yF) * s, z));
    }
    for (let k = 1; k <= t.upper; k += 1) {
      const a = (Math.PI / 2) * (k / t.upper);
      const c = Math.pow(Math.cos(a), 2 / body.upperSquareness);
      const s = Math.pow(Math.sin(a), 2 / body.upperSquareness);
      points.push(new Vector3(hw * (1 - body.tuck * s) * c, yW + (yTop - yW) * s, z));
    }
    return points;
  };

  const ringAt = (z: number): Ring => {
    const half = halfRing(z);
    const mirrored = half
      .slice(1, -1)
      .reverse()
      .map((p) => new Vector3(-p.x, p.y, p.z));
    return [...half, ...mirrored];
  };

  const topAt = (z: number, x: number): number => {
    const upper = halfRing(z).slice(t.lower);
    const ax = Math.abs(x);
    for (let k = 0; k < upper.length - 1; k += 1) {
      const a = upper[k];
      const b = upper[k + 1];
      if (a === undefined || b === undefined) continue;
      if (ax <= a.x && ax >= b.x) {
        const f = a.x === b.x ? 0 : (a.x - ax) / (a.x - b.x);
        return a.y + (b.y - a.y) * f;
      }
    }
    return upper[0]?.y ?? shoulder.at(z);
  };

  const glassFootAt = (z: number): number =>
    plan.at(z) * (1 - body.tuck) - cabin.sillInsetM - SHOULDER_ROLL_M;

  const crestZ = cabin.screenTopZ - 0.3 * (cabin.screenTopZ - cabin.roofRearZ);
  const roof = profile([
    [cabin.tailZ, topAt(cabin.tailZ, 0)],
    [cabin.roofRearZ, cabin.roofY - cabin.roofDropM],
    [crestZ, cabin.roofY],
    [cabin.screenTopZ, cabin.roofY - 0.012],
    [cabin.cowlZ, topAt(cabin.cowlZ, 0)],
  ]);

  return {
    design,
    shoulder,
    plan,
    floorAt,
    ringAt,
    topAt,
    glassFootAt,
    roofAt: (z) => roof.at(z),
    rearAxleZ,
    archRadiusM: archR,
  };
}

/** Stations from `from` to `to`, every `step`, plus every z in `extra` between them. */
function stations(from: number, to: number, step: number, extra: readonly number[]): number[] {
  const out = new Set<number>();
  const n = Math.max(1, Math.ceil((to - from) / step));
  for (let i = 0; i <= n; i += 1) out.add(round(from + ((to - from) * i) / n));
  for (const z of extra) if (z > from && z < to) out.add(round(z));
  return [...out].sort((a, b) => a - b);
}

const round = (z: number): number => Math.round(z * 100_000) / 100_000;

/** Build the body skin, its end caps and the dark block between the wheels. */
export function buildBody(pieces: Pieces, shape: BodyShape, detail: Detail): void {
  const t = TESSELLATION[detail];
  const { dims, cabin } = shape.design;
  const nose = dims.lengthM / 2;
  const archR = shape.archRadiusM;
  const extra: number[] = [cabin.cowlZ, cabin.tailZ];
  for (const axle of [dims.frontAxleZ, shape.rearAxleZ]) {
    extra.push(axle - archR - 0.002, axle + archR + 0.002);
    const n = Math.ceil((archR * 2) / t.archSpacingM);
    for (let i = 0; i <= n; i += 1)
      extra.push(axle - archR + 0.001 + ((archR * 2 - 0.002) * i) / n);
  }
  // Round the ends: closer stations where the plan turns.
  for (const end of [nose, -nose]) {
    const s = Math.sign(end);
    for (const d of t.ends) extra.push(end - s * d);
  }
  const zs = stations(-nose, nose, t.spacingM, extra);
  const rings = zs.map((z) => shape.ringAt(z));
  const ringSize = rings[0]?.length ?? 0;
  const half = t.lower + t.upper;
  const glassFoot = (z: number): number => shape.glassFootAt(z);

  // The shoulder line along the widest point of each flank, and the edge
  // where the wing turns into the bonnet: creases, as on pressed panels.
  const edge = t.lower + Math.max(1, Math.round(t.upper * 0.45));
  const creases = new Set([t.lower, ringSize - t.lower, edge, ringSize - edge]);
  loft(
    pieces,
    rings,
    true,
    (i, j) => {
      // Segment j runs from point j to j + 1; mirror the far side onto the near one.
      const k = j < half ? j : ringSize - 1 - j;
      // Far away nobody sees the underside or into the cabin: leave them out.
      if (k < 1) return detail === 'far' ? null : 'under';
      const z0 = zs[i] ?? 0;
      const z1 = zs[i + 1] ?? 0;
      const zMid = (z0 + z1) / 2;
      // A pickup's bed: dark and open between its rails.
      const bed = shape.design.bed;
      if (
        bed !== undefined &&
        zMid > bed.fromZ &&
        zMid < bed.toZ &&
        k >= t.lower + Math.ceil(t.upper / 2)
      ) {
        return 'trim';
      }
      if (k >= t.lower && zMid > cabin.tailZ && zMid < cabin.cowlZ) {
        const ring = rings[i];
        const a = ring?.[j];
        const b = ring?.[(j + 1) % ringSize];
        const foot = glassFoot(zMid);
        if (a !== undefined && b !== undefined && Math.abs(a.x) < foot && Math.abs(b.x) < foot) {
          // A closed load box hides the floor behind the cab.
          const last = cabin.pillars[cabin.pillars.length - 1];
          const closed = cabin.rearQuarter === 'paint' && last !== undefined && zMid < last.z;
          return detail === 'far' || closed ? null : 'cabin';
        }
      }
      return 'paint';
    },
    false,
    creases,
  );
  const first = rings[0];
  const last = rings[rings.length - 1];
  if (first !== undefined) cap(pieces, first, 'paint', false);
  if (last !== undefined) cap(pieces, last, 'paint', true);

  // The dark block between the wheels: the inner wheel wells and the floor pan.
  const innerX = dims.trackM / 2 - dims.tyreWidthM / 2 - 0.05;
  const from = Math.max(-nose + 0.25, shape.rearAxleZ - archR - 0.2);
  const to = Math.min(nose - 0.25, dims.frontAxleZ + archR + 0.2);
  const bottom = Math.min(shape.floorAt(0), shape.floorAt(from + 0.3)) - 0.015;
  const top = dims.wheelRadiusM * 2 + dims.archGapM + 0.04;
  const block = new BoxGeometry(innerX * 2, top - bottom, to - from);
  block.translate(0, (top + bottom) / 2, (to + from) / 2);
  addPiece(pieces, 'under', block);
}

/** What the window trim is made of. */
function trimSlot(design: VehicleDesign): Slot {
  return design.cabin.windowTrim === 'chrome' ? 'chrome' : 'trim';
}

/** Build the glasshouse: glass, roof, pillars and, near the camera, a headliner. */
export function buildGlasshouse(pieces: Pieces, shape: BodyShape, detail: Detail): void {
  const t = TESSELLATION[detail];
  const { cabin } = shape.design;
  const extra: number[] = [cabin.screenTopZ, cabin.roofRearZ];
  for (const pillar of cabin.pillars) {
    extra.push(pillar.z - pillar.widthM / 2, pillar.z + pillar.widthM / 2);
  }
  const zs = stations(cabin.tailZ, cabin.cowlZ, t.spacingM * 0.8, extra);

  const halfAt = (z: number): Vector3[] => {
    const bx = shape.glassFootAt(z);
    const by = shape.topAt(z, bx);
    const yt = shape.roofAt(z);
    const roofHW = cabin.roofHalfWidthM;
    let rt = roofHW;
    if (z > cabin.screenTopZ) {
      rt = lerp(roofHW, bx, smooth((z - cabin.screenTopZ) / (cabin.cowlZ - cabin.screenTopZ)));
    } else if (z < cabin.roofRearZ) {
      rt = lerp(roofHW, bx, smooth((cabin.roofRearZ - z) / (cabin.roofRearZ - cabin.tailZ)));
    }
    const crown = ROOF_CROWN_M * (rt / Math.max(roofHW, 0.01));
    const edgeY = yt - crown;
    const rise = Math.max(0, edgeY - by);
    const cd = Math.min(0.07, rise * 0.3);
    const sideAt = (y: number): number => (rise <= 1e-6 ? rt : bx + (rt - bx) * ((y - by) / rise));
    const p1 = new Vector3(sideAt(edgeY - cd), edgeY - cd, z);
    const edge = new Vector3(rt, edgeY, z);
    const p2x = Math.max(0, rt - cd * 1.3);
    const p2 = new Vector3(p2x, yt - crown * Math.pow(p2x / Math.max(rt, 0.01), 2), z);
    const points: Vector3[] = [];
    const base = new Vector3(bx, by, z);
    for (const f of t.side) points.push(base.clone().lerp(p1, f));
    for (let k = 1; k <= t.corner; k += 1) {
      const u = k / t.corner;
      points.push(bezier(p1, edge, p2, u, z));
    }
    for (let k = 1; k <= t.roof; k += 1) {
      const x = p2x * (1 - k / t.roof);
      points.push(new Vector3(x, yt - crown * Math.pow(x / Math.max(rt, 0.01), 2), z));
    }
    // Where the glasshouse is still only a line on the bonnet, lay it on the bonnet.
    for (const p of points) p.y = Math.max(p.y, shape.topAt(z, p.x));
    return points;
  };

  const ringAt = (z: number): Ring => {
    const half = halfAt(z);
    const mirrored = half
      .slice(0, -1)
      .reverse()
      .map((p) => new Vector3(-p.x, p.y, p.z));
    return [...half, ...mirrored];
  };

  const rings = zs.map(ringAt);
  const sideSegs = t.side.length - 1;
  const halfSegs = sideSegs + t.corner + t.roof;
  const trim = trimSlot(shape.design);
  const last = cabin.pillars[cabin.pillars.length - 1];
  const closedFrom = cabin.rearQuarter === 'paint' && last !== undefined ? last.z : -Infinity;

  const slotOf = (i: number, j: number): Slot | null => {
    const k = j < halfSegs ? j : 2 * halfSegs - 1 - j;
    const zMid = ((zs[i] ?? 0) + (zs[i + 1] ?? 0)) / 2;
    const zone = zMid > cabin.screenTopZ ? 'screen' : zMid < cabin.roofRearZ ? 'rear' : 'roof';
    if (k < sideSegs) {
      if (zMid < closedFrom) return 'paint';
      for (const pillar of cabin.pillars) {
        if (Math.abs(zMid - pillar.z) < pillar.widthM / 2) return 'pillar';
      }
      const edgeBand = sideSegs > 1 && (k === 0 || k === sideSegs - 1);
      return edgeBand ? trim : 'glass';
    }
    if (k < sideSegs + t.corner) return 'paint';
    if (zone === 'roof') return 'paint';
    // A closed load box has doors at the back, not a rear screen.
    if (zone === 'rear' && closedFrom > -Infinity) return 'paint';
    return 'glass';
  };
  loft(pieces, rings, false, slotOf);

  if (detail === 'near') {
    // The headliner and the inside of the pillars, a hair inside the skin.
    const inner = rings.map((ring) => ring.map((p) => new Vector3(p.x * 0.975, p.y - 0.014, p.z)));
    loft(
      pieces,
      inner,
      false,
      (i, j) => {
        // Only the roof and the pillars' faces need lining; the trims are
        // glass-thin, and a closed load box behind the cab is never seen into.
        const slot = slotOf(i, j);
        const zMid = ((zs[i] ?? 0) + (zs[i + 1] ?? 0)) / 2;
        if (zMid < closedFrom) return null;
        return slot === 'paint' || slot === 'pillar' ? 'headliner' : null;
      },
      true,
    );
  }
}

const lerp = (a: number, b: number, f: number): number => a + (b - a) * f;
const smooth = (f: number): number => {
  const c = Math.min(1, Math.max(0, f));
  return c * c * (3 - 2 * c);
};

function bezier(a: Vector3, c: Vector3, b: Vector3, u: number, z: number): Vector3 {
  const v = 1 - u;
  return new Vector3(
    v * v * a.x + 2 * v * u * c.x + u * u * b.x,
    v * v * a.y + 2 * v * u * c.y + u * u * b.y,
    z,
  );
}
