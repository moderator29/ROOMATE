/**
 * Lamp units: a lens set in a dark housing, laid on the shell.
 *
 * A lamp used to be the skin's own faces picked out in the lens colour, so
 * its edge followed the skin's triangles and stepped like a staircase. Now
 * each head and tail lamp is its own small mesh: a rounded rectangle in the
 * lamp's own frame (along the body's outline at that height, and up), bent
 * onto the face and round the corner onto the wing, the way a real lamp
 * wraps. A dark housing a little larger sits behind it, so the lens reads as
 * glass set into the body with a soft rim, not a sticker.
 *
 * The frame: `s` runs along the body's plan outline from the middle of the
 * face out to the corner and back along the wing; `y` is height. The face's
 * bulge (`capBulge`) and the flank's width (`flankHalf`) are the skin's own,
 * so the lamp never sinks into the paint.
 */

import { Color } from 'three';
import { VEHICLE_LOOK, type CarBody, type LampPatch, type VehicleKind } from '@roomate/content';
import { lampCode, type Vec, type VehicleSinks } from './buffer.ts';
import { capBulge, capScales, flankHalf } from './plan.ts';

/** The housing round each lens. */
const HOUSING = '#1d2024';
/** How far the housing shows round the lens, in metres. */
const HOUSING_M = 0.012;
/** Off the skin: the housing, then the lens in front of it. */
const HOUSING_LIFT_M = 0.004;
const LENS_LIFT_M = 0.008;
/** The lens edge against its middle: glass catches less light at its rim. */
const LENS_EDGE_SHARE = 0.5;

/** Where the outline samples the wing, as shares of the length from the end. */
const WING_DEPTHS = [0.006, 0.014, 0.025, 0.04, 0.06, 0.09, 0.14, 0.2] as const;

interface PlanPoint {
  readonly x: number;
  readonly z: number;
  /** Arc length from the middle of the face. */
  readonly s: number;
}

interface Outline {
  readonly points: readonly PlanPoint[];
  /** The index of the point where the face turns onto the wing. */
  readonly corner: number;
}

/**
 * The plan outline of one end, from the middle of the face round onto the
 * wing, through the very points the skin was lofted through: flat inside
 * the face's smallest ring, then ring by ring out to the flank.
 */
function outline(d: CarBody, kind: VehicleKind, nose: boolean): Outline {
  const sign = nose ? 1 : -1;
  const end = kind.length / 2;
  const w0 = flankHalf(d, kind, nose ? 0 : 1);
  const rings = capScales(d, nose ? 'nose' : 'tail', 'near');
  const first = rings[0] ?? 1;
  const raw: [number, number][] = [];
  for (const share of [0, ...rings, 1]) {
    raw.push([share * w0, sign * (end + capBulge(Math.max(share, first)))]);
  }
  const corner = raw.length - 1;
  /* Along the wing, close at first where the plan still turns. */
  for (const depth of WING_DEPTHS) {
    const u = nose ? depth : 1 - depth;
    raw.push([flankHalf(d, kind, u), sign * (end - depth * kind.length)]);
  }
  let s = 0;
  const points = raw.map(([x, z], i) => {
    const before = raw[i - 1];
    if (before !== undefined) s += Math.hypot(x - before[0], z - before[1]);
    return { x, z, s };
  });
  return { points, corner };
}

/** Arc length where the face reaches `share` of its half width. */
function sOnFace({ points, corner }: Outline, share: number, w0: number): number {
  const x = share * w0;
  for (let i = 0; i + 1 < points.length; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (a === undefined || b === undefined) continue;
    if (x >= a.x && x <= b.x && b.x > a.x) return a.s + ((x - a.x) / (b.x - a.x)) * (b.s - a.s);
  }
  return points[corner]?.s ?? 0;
}

/** Arc length at `depth` (a share of the length) back along the wing. */
function sOnWing({ points, corner }: Outline, depth: number, kind: VehicleKind): number {
  const at = points[corner];
  if (at === undefined) return 0;
  const target = Math.abs(at.z) - depth * kind.length;
  for (let i = corner; i + 1 < points.length; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (a === undefined || b === undefined) continue;
    const za = Math.abs(a.z);
    const zb = Math.abs(b.z);
    if (target <= za && target >= zb) return a.s + ((za - target) / (za - zb)) * (b.s - a.s);
  }
  return points.at(-1)?.s ?? 0;
}

/** The point and outward normal at arc length `s`, on the right-hand side. */
function along(
  points: readonly PlanPoint[],
  s: number,
  nose: boolean,
): { x: number; z: number; nx: number; nz: number } {
  /* Outward, per segment: the face looks along the car, the wing to the side. */
  const segment = (i: number): [number, number] => {
    const a = points[Math.max(0, Math.min(points.length - 2, i))];
    const b = points[Math.max(1, Math.min(points.length - 1, i + 1))];
    if (a === undefined || b === undefined) return [0, nose ? 1 : -1];
    const tx = b.x - a.x;
    const tz = b.z - a.z;
    const length = Math.hypot(tx, tz) || 1;
    return [(nose ? -tz : tz) / length, (nose ? tx : -tx) / length];
  };
  /* At a point, the mean of the segments either side, so a lens bends
     round the corner in one piece instead of opening a crack there. */
  const atPoint = (i: number): [number, number] => {
    const [ax, az] = segment(i - 1);
    const [bx, bz] = segment(i);
    const length = Math.hypot(ax + bx, az + bz) || 1;
    return [(ax + bx) / length, (az + bz) / length];
  };
  for (let i = 0; i + 1 < points.length; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    if (a === undefined || b === undefined) continue;
    if (s <= b.s || i + 2 === points.length) {
      const t = b.s > a.s ? Math.min(1, Math.max(0, (s - a.s) / (b.s - a.s))) : 0;
      const [n0x, n0z] = i === 0 ? segment(0) : atPoint(i);
      const [n1x, n1z] = atPoint(i + 1);
      const nx = n0x + (n1x - n0x) * t;
      const nz = n0z + (n1z - n0z) * t;
      const length = Math.hypot(nx, nz) || 1;
      return {
        x: a.x + (b.x - a.x) * t,
        z: a.z + (b.z - a.z) * t,
        nx: nx / length,
        nz: nz / length,
      };
    }
  }
  return { x: 0, z: 0, nx: 0, nz: nose ? 1 : -1 };
}

/** Whether the outline bends at point `i` by more than a few degrees. */
function turns(points: readonly PlanPoint[], i: number): boolean {
  const a = points[i - 1];
  const b = points[i];
  const c = points[i + 1];
  if (a === undefined || b === undefined || c === undefined) return false;
  const ux = b.x - a.x;
  const uz = b.z - a.z;
  const vx = c.x - b.x;
  const vz = c.z - b.z;
  const cos = (ux * vx + uz * vz) / ((Math.hypot(ux, uz) || 1) * (Math.hypot(vx, vz) || 1));
  return cos < Math.cos((8 * Math.PI) / 180);
}

/** Where a rounded rectangle's sides stand at height `y`. */
function sidesAt(
  s0: number,
  s1: number,
  y0: number,
  y1: number,
  r: number,
  y: number,
): [number, number] {
  const fromEdge = Math.min(y - y0, y1 - y);
  const inset = fromEdge >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - fromEdge) ** 2));
  return [s0 + inset, s1 - inset];
}

interface Cells {
  readonly rows: number;
  readonly columns: number;
}

interface Panel {
  readonly s: readonly [number, number];
  readonly y: readonly [number, number];
}

/**
 * Lay a rounded rectangle on the outline as a grid of cells, on both sides
 * of the car, `lift` off the skin, with a colour by how far in from its edge
 * a corner is.
 */
function lay(
  points: readonly PlanPoint[],
  nose: boolean,
  panel: Panel,
  lift: number,
  cells: Cells,
  emit: (
    corners: [Vec, Vec, Vec],
    normals: [Vec, Vec, Vec],
    inner: [number, number, number],
    side: number,
  ) => void,
): void {
  const [s0, s1] = panel.s;
  const [y0, y1] = panel.y;
  const r = Math.min(0.03, (y1 - y0) / 2.2, (s1 - s0) / 2.2);
  /* Columns evenly across, plus one on every point of the outline inside,
     so the grid bends exactly where the body turns its corner. */
  const columns = [
    ...new Set([
      ...Array.from({ length: cells.columns + 1 }, (_, i) => s0 + ((s1 - s0) * i) / cells.columns),
      ...points
        .filter((_, i) => turns(points, i))
        .map((p) => p.s)
        .filter((s) => s > s0 && s < s1),
    ]),
  ].sort((a, b) => a - b);
  const grid: { p: Vec; n: Vec; inner: number }[][] = [];
  for (let j = 0; j <= cells.rows; j += 1) {
    /* Rows packed towards the top and bottom, where the corners turn. */
    const t = 0.5 - 0.5 * Math.cos((j / cells.rows) * Math.PI);
    const y = y0 + (y1 - y0) * t;
    const [left, right] = sidesAt(s0, s1, y0, y1, r, y);
    const row: { p: Vec; n: Vec; inner: number }[] = [];
    for (const column of columns) {
      const s = Math.min(right, Math.max(left, column));
      const c = s1 > s0 ? (s - s0) / (s1 - s0) : 0.5;
      const at = along(points, s, nose);
      const edge = Math.min(1, (Math.min(c, 1 - c) * 2 + Math.min(t, 1 - t) * 2) / 1.2);
      row.push({
        p: [at.x + at.nx * lift, y, at.z + at.nz * lift],
        n: [at.nx, 0, at.nz],
        inner: edge,
      });
    }
    grid.push(row);
  }
  for (const side of [1, -1]) {
    const flip = (v: Vec): Vec => [v[0] * side, v[1], v[2]];
    for (let j = 0; j < cells.rows; j += 1) {
      for (let i = 0; i + 1 < columns.length; i += 1) {
        const a = grid[j]?.[i];
        const b = grid[j]?.[i + 1];
        const c = grid[j + 1]?.[i + 1];
        const e = grid[j + 1]?.[i];
        if (a === undefined || b === undefined || c === undefined || e === undefined) continue;
        /* s runs out from the middle and y up: anticlockwise seen from
           outside on the right of the nose; mirrored ends turn it round. */
        const out = nose === side > 0;
        const tri = (p: typeof a, q: typeof a, w: typeof a): void => {
          const order = out ? [p, q, w] : [p, w, q];
          const [o0, o1, o2] = order as [typeof a, typeof a, typeof a];
          emit(
            [flip(o0.p), flip(o1.p), flip(o2.p)],
            [flip(o0.n), flip(o1.n), flip(o2.n)],
            [o0.inner, o1.inner, o2.inner],
            side,
          );
        };
        tri(a, b, c);
        tri(a, c, e);
      }
    }
  }
}

/** Which lamps are built as units: all but a sign, which is a box of its own. */
export function isLampUnit(patch: LampPatch): boolean {
  return patch.role !== 'sign';
}

/** Head and tail lamps get a finer grid and a housing; a small lamp is a lens alone. */
function cellsFor(patch: LampPatch): { lens: Cells; housing: Cells | null } {
  return patch.role === 'head' || patch.role === 'tail'
    ? { lens: { rows: 4, columns: 5 }, housing: { rows: 3, columns: 3 } }
    : { lens: { rows: 3, columns: 3 }, housing: null };
}

/** Every head and tail lamp of a car, as a housing and a lens. */
export function buildLampUnits(d: CarBody, kind: VehicleKind, sinks: VehicleSinks): void {
  for (const nose of [true, false]) {
    const end = nose ? 'nose' : 'tail';
    const units = d.lamps.filter((patch) => patch.from === end && isLampUnit(patch));
    if (units.length === 0) continue;
    const plan = outline(d, kind, nose);
    const w0 = flankHalf(d, kind, nose ? 0 : 1);
    for (const patch of units) {
      const cells = cellsFor(patch);
      const s0 = sOnFace(plan, patch.across[0], w0);
      const s1 =
        patch.across[1] >= 1
          ? sOnWing(plan, patch.depth[1], kind)
          : sOnFace(plan, patch.across[1], w0);
      const lens: Panel = { s: [s0, s1], y: patch.height };
      const housing: Panel = {
        s: [s0 - HOUSING_M, s1 + HOUSING_M],
        y: [patch.height[0] - HOUSING_M, patch.height[1] + HOUSING_M],
      };
      if (cells.housing !== null) {
        lay(plan.points, nose, housing, HOUSING_LIFT_M, cells.housing, (corners, normals) => {
          sinks.body.triangle(...corners, ...normals, HOUSING, 0);
        });
      }
      const base = new Color(VEHICLE_LOOK.lamps[patch.role]);
      const shade = (inner: number): Color =>
        base.clone().multiplyScalar(LENS_EDGE_SHARE + (1 - LENS_EDGE_SHARE) * inner);
      lay(plan.points, nose, lens, LENS_LIFT_M, cells.lens, (corners, normals, inner, side) => {
        sinks.lamps.shaded(
          corners,
          normals,
          [shade(inner[0]), shade(inner[1]), shade(inner[2])],
          lampCode(patch.role, side),
        );
      });
    }
  }
}
