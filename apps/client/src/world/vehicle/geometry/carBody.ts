/**
 * A car, a van or a bus, lofted from its design sheet into one smooth shell.
 *
 * The design (`VEHICLE_BODIES` in `@roomate/content`) is a set of lines seen
 * from the side and from above. This walks along the vehicle in stations,
 * cuts a rounded cross-section at each one — a sill, a flank, a shoulder,
 * the side glass leaning in, a rounded roof edge, a crowned roof — and joins
 * them into one surface. The windscreen is that surface where it climbs from
 * the bonnet to the roof; the wheel arches are that surface lifting over
 * each wheel; a headlamp is that surface where the nose turns the corner.
 *
 * Then every face is sorted: glass into the glass mesh, lenses into the lamp
 * mesh with their role, grille, plate, cladding, seams and arch liners into
 * the body as dark trim, and everything else is paint. A small cabin (a
 * lining, seats, a dash and a wheel) sits behind the glass so a window shows
 * an inside, and mirrors, rails, a roof sign or a spoiler are added on top.
 *
 * Space: metres, nose along +Z, up +Y, the driver on +X. The road is y = 0.
 */

import { Color, type BufferGeometry } from 'three';
import {
  VEHICLE_LOOK,
  bodyHalfWidth,
  carAxles,
  carCabinLayout,
  vehicleShape,
  type CarBody,
  type LampPatch,
  type RimFinish,
  type TrimPatch,
  type VehicleKind,
} from '@roomate/content';
import { lampCode, vehicleSinks, type Vec, type VehicleSinks } from './buffer.ts';
import { smoothLine, type Point } from './line.ts';
import { buildLampUnits, isLampUnit } from './lens.ts';
import { archRadius, capBulge, capScales, flankHalf, type Detail } from './plan.ts';

export type { Detail };
import { box, ring, shell, tube } from './parts.ts';

export interface WheelMount {
  /** Centre of the wheel, in the vehicle's space. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
  readonly width: number;
  /** Front wheels steer. */
  readonly steers: boolean;
}

export interface BuiltVehicle {
  readonly body: BufferGeometry;
  readonly glass: BufferGeometry | null;
  readonly lamps: BufferGeometry | null;
  readonly wheels: readonly WheelMount[];
  readonly rim: RimFinish | 'spoked';
}

type Role = 'under' | 'corner' | 'side' | 'shoulder' | 'glass' | 'edge' | 'top';

interface RingPoint {
  readonly x: number;
  readonly y: number;
  readonly role: Role;
}

interface Station {
  readonly u: number;
  readonly z: number;
  readonly bot: number;
  readonly belt: number;
  readonly top: number;
  readonly half: number;
  /** 1 on the body; less on the caps that close the nose and the tail. */
  readonly scale: number;
  readonly ring: readonly RingPoint[];
}

/** One corner of a face, with everything the sorter needs to know about it. */
interface Corner {
  readonly p: Vec;
  readonly u: number;
  readonly across: number;
  readonly role: Role;
  readonly cap: boolean;
}

const PAINT = '#ffffff';
const TRIM = '#1c1e21';
const ARCH = '#0c0d0e';
const SEAM = '#26282b';
const CARGO = '#ecebe7';
const BED = '#232528';

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The points on a line, in order and never two at the same `u`. */
function line(points: readonly Point[]): ReturnType<typeof smoothLine> {
  const clean: Point[] = [];
  for (const point of [...points].sort((a, b) => a[0] - b[0])) {
    const last = clean.at(-1);
    if (last !== undefined && point[0] - last[0] < 1e-4) continue;
    clean.push(point);
  }
  return smoothLine(clean);
}

/** The roof, bonnet and boot line, from the nose to the tail. */
function topLine(d: CarBody): ReturnType<typeof smoothLine> {
  const rise = d.bonnetM - d.noseM;
  const points: Point[] = [
    [0, d.noseM],
    [Math.min(0.025, d.cowl * 0.3), d.noseM + rise * 0.5],
    [Math.min(0.07, d.cowl * 0.55), d.noseM + rise * 0.78],
    [d.cowl * 0.8, d.bonnetM - 0.012],
    [d.cowl, d.bonnetM],
    [lerp(d.cowl, d.roofFront, 0.5), lerp(d.bonnetM, d.roofM, 0.56)],
    [d.roofFront, d.roofM - 0.022],
    [lerp(d.roofFront, d.roofBack, 0.45), d.roofM],
    [d.roofBack, d.roofM - 0.025],
  ];
  const deck = d.deck;
  switch (d.tail) {
    case 'notch':
    case 'fastback':
      if (deck !== null) {
        points.push(
          [
            lerp(d.roofBack, deck.at, 0.5),
            lerp(d.roofM, deck.heightM, d.tail === 'notch' ? 0.6 : 0.5),
          ],
          [deck.at, deck.heightM],
          [lerp(deck.at, 1, 0.72), deck.heightM - 0.012],
        );
      }
      points.push([1, d.tailM]);
      break;
    case 'hatch':
      points.push(
        [lerp(d.roofBack, 1, 0.55), lerp(d.roofM, d.tailM, 0.52)],
        [0.975, d.tailM + 0.025],
        [1, d.tailM - 0.05],
      );
      break;
    case 'estate':
      points.push([0.965, lerp(d.roofM, d.tailM, 0.4)], [1, d.tailM]);
      break;
    case 'bed':
      if (deck !== null) {
        points.push(
          [deck.at - 0.006, d.roofM - 0.09],
          [deck.at, deck.heightM],
          [0.995, deck.heightM],
        );
      }
      points.push([1, d.tailM]);
      break;
    case 'box':
      if (deck !== null) {
        /* A cab with a taller load box behind it. */
        points.push([deck.at - 0.008, d.roofM], [deck.at, deck.heightM], [0.996, deck.heightM]);
      } else {
        points.push([0.996, d.roofM - 0.03]);
      }
      points.push([1, d.tailM]);
      break;
  }
  return line(points);
}

function bottomLine(d: CarBody): ReturnType<typeof smoothLine> {
  const [front, rear] = d.bumperM;
  return line([
    [0, front],
    [Math.max(0.02, d.plan.noseRound * 0.8), lerp(front, d.sillM, 0.7)],
    [Math.max(0.05, d.plan.noseRound * 1.6), d.sillM],
    [1 - Math.max(0.05, d.plan.tailRound * 1.6), d.sillM],
    [1 - Math.max(0.02, d.plan.tailRound * 0.8), lerp(rear, d.sillM, 0.7)],
    [1, rear],
  ]);
}

function beltLine(d: CarBody): ReturnType<typeof smoothLine> {
  const end = Math.max(d.sideGlass[1], d.roofBack, d.rearGlassEnd);
  return line([
    [d.cowl, d.beltM[0]],
    [lerp(d.cowl, end, 0.5), lerp(d.beltM[0], d.beltM[1], 0.55)],
    [end, d.beltM[1]],
  ]);
}

/**
 * The right half of a cross-section, from the middle of the floor round to
 * the middle of the roof. Always the same number of points in the same
 * order, so neighbouring sections join face to face; where a section has no
 * glasshouse (the bonnet), the window points fold onto the roof edge.
 */
/**
 * Every height a lamp or a trim patch starts or ends at. The flank's ring
 * points are snapped to these, so a lamp's top and bottom edges run along
 * the body's own lines instead of stepping across its triangles.
 */
function patchHeights(d: CarBody): readonly number[] {
  const marks = new Set<number>();
  for (const patch of [...d.lamps, ...d.trim]) {
    marks.add(patch.height[0]);
    marks.add(patch.height[1]);
  }
  return [...marks].sort((a, b) => a - b);
}

/** Heights for the six flank points: evenly spread, each pulled onto a patch edge near it. */
function flankHeights(low: number, high: number, marks: readonly number[]): number[] {
  const step = (high - low) / 6;
  const used = new Set<number>();
  const out: number[] = [];
  for (let k = 1; k <= 6; k += 1) {
    const even = low + step * k;
    let best = even;
    let bestAway = step * 0.5;
    for (const mark of marks) {
      if (used.has(mark) || mark <= low || mark >= high) continue;
      const away = Math.abs(mark - even);
      if (away < bestAway) {
        best = mark;
        bestAway = away;
      }
    }
    if (best !== even) used.add(best);
    out.push(best);
  }
  /* Kept in order, so a snapped point never folds the flank over itself. */
  for (let k = 1; k < out.length; k += 1) out[k] = Math.max(out[k] ?? 0, (out[k - 1] ?? 0) + 1e-4);
  return out;
}

function halfRing(
  d: CarBody,
  bot: number,
  beltIn: number,
  top: number,
  w: number,
  marks: readonly number[],
): RingPoint[] {
  const belt = Math.min(beltIn, top);
  const g = Math.max(0, top - belt);
  const height = Math.max(0.05, top - bot);
  const rb = Math.min(d.round.bottom, Math.max(0.01, (belt - bot) * 0.4), w * 0.3, height * 0.3);
  const rr = Math.min(d.round.roof, Math.max(0.012, height * 0.3), w * 0.3);
  const rs = Math.min(d.round.shoulder, Math.max(0.004, (belt - bot) * 0.2));
  const roofHalf = w - g * d.tumble;
  const open = clamp(g / (rr + 0.05), 0, 1);
  const points: RingPoint[] = [];
  const push = (x: number, y: number, role: Role): void => {
    points.push({ x: Math.max(0, x), y, role });
  };

  /* The floor is flat: its middle and its edge are all it needs. */
  push(0, bot, 'under');
  push(w - rb, bot, 'under');
  for (const a of [-Math.PI / 3, -Math.PI / 6, 0]) {
    push(w - rb + rb * Math.cos(a), bot + rb + rb * Math.sin(a), 'corner');
  }

  /* Closed (no glass): the flank runs up to the roof edge's arc. */
  const closedSideTop = top - rr;
  const openSideTop = belt - rs;
  const sideTop = lerp(closedSideTop, openSideTop, open);
  for (const y of flankHeights(bot + rb, sideTop, marks)) push(w, y, 'side');

  const shoulderEnd = { x: lerp(w, w - rs * 0.6, open), y: lerp(closedSideTop, belt, open) };
  push(lerp(w, w - rs * 0.3, open), lerp(closedSideTop, belt - rs * 0.35, open), 'shoulder');
  push(shoulderEnd.x, shoulderEnd.y, 'shoulder');

  const start = Math.min(0.5, Math.atan(d.tumble) * open);
  const cx = lerp(w, roofHalf, open) - rr;
  const cy = top - rr;
  const arcStart = { x: cx + rr * Math.cos(start), y: cy + rr * Math.sin(start) };
  /* The window starts exactly at the shoulder, so the glass fills the band. */
  for (const t of [0, 0.5, 1]) {
    push(lerp(shoulderEnd.x, arcStart.x, t), lerp(shoulderEnd.y, arcStart.y, t), 'glass');
  }
  for (const t of [1 / 3, 2 / 3, 1]) {
    const a = lerp(start, Math.PI / 2, t);
    push(cx + rr * Math.cos(a), cy + rr * Math.sin(a), 'edge');
  }
  const crown = Math.min(0.03, rr * 0.35);
  /* From the very end of the roof edge, so a windscreen runs pillar to pillar. */
  for (const t of [0, 0.5, 1]) {
    const x = cx * (1 - t);
    push(x, top + crown * (1 - (1 - t) * (1 - t)), 'top');
  }
  return points;
}

/** Which ring points the coarse shell keeps. */
const FAR_RING = [0, 3, 6, 10, 12, 13, 15, 19, 21] as const;

function fullRing(half: readonly RingPoint[]): RingPoint[] {
  const ring = [...half];
  for (let i = half.length - 2; i >= 1; i -= 1) {
    const point = half[i];
    if (point !== undefined) ring.push({ x: -point.x, y: point.y, role: point.role });
  }
  return ring;
}

/** Where along the vehicle to cut sections. Denser where the shape turns. */
function stationsAlong(d: CarBody, kind: VehicleKind, detail: Detail): number[] {
  const count = detail === 'near' ? Math.round(clamp(kind.length * 2, 9, 24)) : 6;
  const us = new Set<number>();
  for (let i = 0; i <= count; i += 1) us.add(i / count);
  const keys = [
    d.cowl,
    d.roofFront,
    d.roofBack,
    d.rearGlassEnd,
    d.sideGlass[0],
    d.sideGlass[1],
    d.deck?.at ?? 0,
    d.extras.cargoFrom ?? 0,
    d.plan.noseRound,
    1 - d.plan.tailRound,
  ];
  for (const k of keys) us.add(clamp(k, 0, 1));
  for (const end of detail === 'near' ? [0.008, 0.022, 0.04] : [0.03]) {
    us.add(end);
    us.add(1 - end);
  }
  /* The arches: their ends exactly, and enough in between for a round. */
  const archR = archRadius(kind);
  for (const axle of carAxles(kind)) {
    const span = archR / kind.length;
    us.add(clamp(axle - span, 0, 1));
    us.add(clamp(axle + span, 0, 1));
    const steps = detail === 'near' ? 6 : 3;
    for (let i = 1; i < steps; i += 1) us.add(clamp(axle - span + (2 * span * i) / steps, 0, 1));
  }
  if (detail === 'near') {
    /* The back edge of every lamp that wraps round a corner, so the lens
       ends on a line across the wing rather than a staircase. */
    for (const lamp of d.lamps) {
      if (lamp.depth[1] < 0.03) continue;
      us.add(lamp.from === 'nose' ? lamp.depth[1] : 1 - lamp.depth[1]);
    }
    const edges = [
      ...d.pillars.flat(),
      ...(d.extras.doors ?? []).flat(),
      ...(d.extras.bedCover ?? []),
    ];
    for (const e of edges) us.add(clamp(e, 0, 1));
    for (const seam of d.seams) {
      us.add(clamp(seam - 0.0025, 0, 1));
      us.add(clamp(seam + 0.0025, 0, 1));
    }
    const half = VEHICLE_LOOK.shutLine.halfWidth;
    for (const line of shutLines(d).across) {
      us.add(clamp(line - half, 0, 1));
      us.add(clamp(line + half, 0, 1));
    }
  }
  const sorted = [...us].sort((a, b) => a - b);
  const out: number[] = [];
  for (const u of sorted) {
    const last = out.at(-1);
    if (last !== undefined && u - last < (detail === 'near' ? 0.004 : 0.02)) continue;
    out.push(u);
  }
  if (out.at(-1) !== 1) out.push(1);
  return out;
}

function buildStations(d: CarBody, kind: VehicleKind, detail: Detail): Station[] {
  const top = topLine(d);
  const bottom = bottomLine(d);
  const belt = beltLine(d);
  const archR = archRadius(kind);
  const marks = patchHeights(d);
  const sections: Station[] = [];

  const section = (u: number, scale: number, nudge: number): Station => {
    const z = kind.length / 2 - u * kind.length + nudge;
    let bot = bottom.at(u);
    for (const axle of carAxles(kind)) {
      const dz = (u - axle) * kind.length;
      if (Math.abs(dz) <= archR + 1e-6) {
        bot = Math.max(bot, kind.wheelRadius + Math.sqrt(Math.max(0, archR * archR - dz * dz)));
      }
    }
    const t = top.at(u);
    const b = Math.min(bot, t - 0.06);
    const w = flankHalf(d, kind, u);
    const half = halfRing(d, b, belt.at(u), t, w, marks);
    const chosen =
      detail === 'near' ? half : FAR_RING.map((i) => half[i]).filter((p) => p !== undefined);
    const kept = (p: RingPoint): boolean =>
      scale === 1 || p.role === 'side' || p.role === 'shoulder' || p.role === 'corner';
    const keptYs = chosen.filter(kept).map((p) => p.y);
    const floor = keptYs.length > 0 ? Math.min(...keptYs) : (b + t) / 2;
    const ceiling = keptYs.length > 0 ? Math.max(...keptYs) : (b + t) / 2;
    const squeeze = lerp(scale, 1, 0.35);
    const ringPoints = fullRing(chosen).map((p) => ({
      x: p.x * scale,
      /* The flank's heights stay put on the cap, so a lamp's top and
         bottom edges carry straight on round the corner onto the face.
         The roof and the floor close in on the flank's own top and
         bottom, never past them, so a ring never folds over itself. */
      y: kept(p)
        ? p.y
        : p.y > ceiling
          ? ceiling + (p.y - ceiling) * squeeze
          : p.y < floor
            ? floor - (floor - p.y) * squeeze
            : p.y,
      role: p.role,
    }));
    return { u, z, bot: b, belt: belt.at(u), top: t, half: w, scale, ring: ringPoints };
  };

  /* The nose cap: rings shrinking inwards, rolled forward round the rim
     and domed across the face (`capBulge`). */
  for (const scale of capScales(d, 'nose', detail))
    sections.push(section(0, scale, capBulge(scale)));
  for (const u of stationsAlong(d, kind, detail)) sections.push(section(u, 1, 0));
  for (const scale of [...capScales(d, 'tail', detail)].reverse()) {
    sections.push(section(1, scale, -capBulge(scale)));
  }
  return sections;
}

/** Whether a corner lies inside a lamp or trim patch. */
function inPatch(c: Corner, patch: LampPatch | TrimPatch): boolean {
  const depth = patch.from === 'nose' ? c.u : 1 - c.u;
  return (
    depth >= patch.depth[0] - 1e-6 &&
    depth <= patch.depth[1] + 1e-6 &&
    c.p[1] >= patch.height[0] &&
    c.p[1] <= patch.height[1] &&
    c.across >= patch.across[0] - 1e-6 &&
    c.across <= patch.across[1] + 1e-6
  );
}

const within = (u: number, span: readonly [number, number]): boolean =>
  u >= span[0] - 1e-6 && u <= span[1] + 1e-6;

function isGlass(d: CarBody, corners: readonly Corner[]): boolean {
  if (corners.some((c) => c.cap)) return false;
  if (corners.every((c) => c.role === 'glass')) {
    if (!corners.every((c) => within(c.u, d.sideGlass))) return false;
    /* Stations stand exactly on every pillar's edges, so a face is either
       all pillar or not pillar at all. */
    return !d.pillars.some((pillar) => corners.every((c) => within(c.u, pillar)));
  }
  const onTop = corners.every((c) => c.role === 'top');
  if (onTop) {
    const screen: readonly [number, number] = [d.cowl, d.roofFront];
    const rear: readonly [number, number] = [d.roofBack, d.rearGlassEnd];
    if (corners.every((c) => within(c.u, screen))) return true;
    if (d.rearGlassEnd > d.roofBack && corners.every((c) => within(c.u, rear))) return true;
  }
  /* A bus's doors are glass nearly to the floor. */
  for (const door of d.extras.doors ?? []) {
    if (
      corners.every(
        (c) =>
          within(c.u, door) &&
          (c.role === 'side' || c.role === 'shoulder' || c.role === 'glass') &&
          c.p[1] > d.sillM + 0.22 &&
          c.p[0] < 0,
      )
    ) {
      return true;
    }
  }
  return false;
}

/**
 * The bonnet's and the boot lid's shut lines: across the top just short of
 * the windscreen and the rear window (`across`, as `u`), and along each
 * shoulder from there to the end (`along`).
 */
function shutLines(d: CarBody): { across: number[]; along: (readonly [number, number])[] } {
  const inset = VEHICLE_LOOK.shutLine.inset;
  const bonnet = d.cowl - inset;
  const across = [bonnet];
  const along: (readonly [number, number])[] = [[0.004, bonnet]];
  if (d.tail === 'notch' || d.tail === 'fastback') {
    const boot = d.rearGlassEnd + inset;
    across.push(boot);
    along.push([boot, 0.996]);
  }
  return { across, along };
}

/** The colour and paint weight of a face that is not glass or a lens. */
function surfaceOf(
  d: CarBody,
  corners: readonly Corner[],
  kind: VehicleKind,
): { colour: string; paint: number } {
  const centre = centreOf(corners);
  for (const patch of d.trim) {
    if (inPatch(centre, patch)) return { colour: patch.colour, paint: 0 };
  }
  const maxY = Math.max(...corners.map((c) => c.p[1]));
  const minY = Math.min(...corners.map((c) => c.p[1]));
  const us = corners.map((c) => c.u);
  const uMin = Math.min(...us);
  const uMax = Math.max(...us);
  /* Under the body and up inside each arch: black. */
  if (corners.every((c) => c.role === 'under' || c.role === 'corner')) {
    const archR = archRadius(kind) / kind.length;
    /* Overlapping the arch, not only inside it: the wall where the sill
       drops back down at each end of the arch is the arch's, and dark. */
    if (carAxles(kind).some((axle) => uMax > axle - archR + 1e-6 && uMin < axle + archR - 1e-6)) {
      return { colour: ARCH, paint: 0 };
    }
    if (corners.every((c) => c.role === 'under')) return { colour: TRIM, paint: 0 };
  }
  const shut = shutLines(d);
  const lineHalf = VEHICLE_LOOK.shutLine.halfWidth + 1e-4;
  const overTop = corners.every(
    (c) => c.role !== 'side' && c.role !== 'corner' && c.role !== 'under',
  );
  for (const line of shut.across) {
    if (overTop && uMin >= line - lineHalf && uMax <= line + lineHalf)
      return { colour: SEAM, paint: 0 };
  }
  if (corners.every((c) => c.role === 'shoulder' && !c.cap)) {
    for (const [from, to] of shut.along) {
      if (uMin >= from - 1e-6 && uMax <= to + 1e-6) return { colour: SEAM, paint: 0 };
    }
  }
  for (const seam of d.seams) {
    if (
      uMin >= seam - 0.0026 &&
      uMax <= seam + 0.0026 &&
      corners.every((c) => c.role === 'side' || c.role === 'shoulder' || c.role === 'corner')
    ) {
      return { colour: SEAM, paint: 0 };
    }
  }
  if (
    d.extras.bedCover !== undefined &&
    corners.every((c) => c.role === 'top' || c.role === 'edge')
  ) {
    const cover = d.extras.bedCover;
    if (uMin >= cover[0] - 1e-6 && uMax <= cover[1] + 1e-6) return { colour: BED, paint: 0 };
  }
  if (
    d.extras.cargoFrom !== undefined &&
    uMin >= d.extras.cargoFrom - 1e-6 &&
    minY > d.sillM + 0.25
  ) {
    return { colour: CARGO, paint: 0 };
  }
  if (d.claddingM > 0 && maxY <= d.claddingM + 1e-6) return { colour: TRIM, paint: 0 };
  return { colour: PAINT, paint: 1 };
}

/** The middle of a face, as a corner, for the patch tests. */
function centreOf(corners: readonly Corner[]): Corner {
  const n = corners.length;
  let x = 0;
  let y = 0;
  let z = 0;
  let u = 0;
  let across = 0;
  for (const c of corners) {
    x += c.p[0];
    y += c.p[1];
    z += c.p[2];
    u += c.u;
    across += c.across;
  }
  const first = corners[0];
  return {
    p: [x / n, y / n, z / n],
    u: u / n,
    across: across / n,
    role: first?.role ?? 'side',
    cap: corners.some((c) => c.cap),
  };
}

/**
 * Whether a face is a lens. By its middle, so a lamp band narrower than a
 * face still gets the faces it runs through.
 */
/** Whether a quad of the skin faces more up than out. */
function facesUp(corners: readonly Corner[]): boolean {
  const [a, b, c, e] = corners;
  if (a === undefined || b === undefined || c === undefined) return false;
  const far = e ?? c;
  const ux = far.p[0] - a.p[0];
  const uy = far.p[1] - a.p[1];
  const uz = far.p[2] - a.p[2];
  const vx = c.p[0] - b.p[0];
  const vy = c.p[1] - b.p[1];
  const vz = c.p[2] - b.p[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const length = Math.hypot(nx, ny, nz);
  return length > 1e-9 && Math.abs(ny) / length > 0.72;
}

function lampOf(d: CarBody, corners: readonly Corner[], detail: Detail): LampPatch | null {
  const centre = centreOf(corners);
  /* A lamp is set in the face and the wings, never laid flat on the bonnet
     or the boot: a lens that spills over the top is a staircase. Read off
     the way the quad faces, so a lamp still wraps the rounded corner. */
  if (facesUp(corners)) {
    return d.lamps.find((patch) => patch.role === 'sign' && inPatch(centre, patch)) ?? null;
  }
  for (const patch of d.lamps) {
    /* Near to, the head and tail lamps are units of their own (`lens.ts`). */
    if (detail === 'near' && isLampUnit(patch)) continue;
    if (inPatch(centre, patch)) return patch;
  }
  return null;
}

/** The nearest point along the ring, either way, that is not this one. */
function ringNeighbour(ring: readonly RingPoint[], i: number, step: 1 | -1): RingPoint {
  const count = ring.length;
  const here = ring[i] ?? { x: 0, y: 0, role: 'under' as Role };
  for (let k = 1; k < count; k += 1) {
    const p = ring[(i + step * k + count * k) % count];
    if (p !== undefined && Math.hypot(p.x - here.x, p.y - here.y) > 1e-5) return p;
  }
  return here;
}

/**
 * One smooth normal per point of the grid, from its neighbours along the
 * ring and along the vehicle. The surface is one curved skin, so this is
 * the truth about it: a window's edge and the paint beside it share a
 * normal, and the glass is lifted off along it without a crack.
 */
function gridNormals(stations: readonly Station[]): Vec[][] {
  return stations.map((st, s) => {
    const before = stations[Math.max(0, s - 1)] ?? st;
    const after = stations[Math.min(stations.length - 1, s + 1)] ?? st;
    return st.ring.map((p, i) => {
      const up = ringNeighbour(st.ring, i, 1);
      const down = ringNeighbour(st.ring, i, -1);
      const t1x = up.x - down.x;
      const t1y = up.y - down.y;
      const pa = after.ring[i] ?? p;
      const pb = before.ring[i] ?? p;
      const t2x = pa.x - pb.x;
      const t2y = pa.y - pb.y;
      const t2z = after.z - before.z;
      /* T2 x T1, with T1 lying in the section (z = 0). */
      let nx = t2y * 0 - t2z * t1y;
      let ny = t2z * t1x - t2x * 0;
      let nz = t2x * t1y - t2y * t1x;
      const length = Math.hypot(nx, ny, nz);
      if (length < 1e-9) return [p.x >= 0 ? 1 : -1, 0, 0] as Vec;
      nx /= length;
      ny /= length;
      nz /= length;
      return [nx, ny, nz] as Vec;
    });
  });
}

/** Skin the stations into faces and sort every face into its mesh. */
function skin(
  d: CarBody,
  kind: VehicleKind,
  stations: readonly Station[],
  sinks: VehicleSinks,
  detail: Detail,
): void {
  const endHalf = (u: number): number => bodyHalfWidth(d, kind.width, u);
  const normals = gridNormals(stations);
  for (let s = 0; s + 1 < stations.length; s += 1) {
    const a = stations[s];
    const b = stations[s + 1];
    const na = normals[s];
    const nb = normals[s + 1];
    if (a === undefined || b === undefined || na === undefined || nb === undefined) continue;
    const count = a.ring.length;
    const corner = (st: Station, i: number): Corner => {
      const p = st.ring[i % count] ?? { x: 0, y: 0, role: 'under' as Role };
      const half = st.scale === 1 ? st.half : endHalf(st.u);
      return {
        p: [p.x, p.y, st.z],
        u: st.u,
        across: half > 0 ? Math.abs(p.x) / half : 0,
        role: p.role,
        cap: st.scale !== 1,
      };
    };
    for (let i = 0; i < count; i += 1) {
      const j = (i + 1) % count;
      const c00 = corner(a, i);
      const c01 = corner(a, j);
      const c10 = corner(b, i);
      const c11 = corner(b, j);
      const n00 = na[i] ?? [0, 1, 0];
      const n01 = na[j] ?? [0, 1, 0];
      const n10 = nb[i] ?? [0, 1, 0];
      const n11 = nb[j] ?? [0, 1, 0];
      const quad = [c00, c01, c10, c11];
      /* a runs nose-ward of b, and the ring runs anticlockwise seen from the
         nose, so these windings face out. */
      const emit = (
        sink: 'body' | 'glass' | 'lamps',
        colour: string,
        extra: number,
        lift: number,
      ): void => {
        const off = (c: Corner, n: Vec): Vec => [
          c.p[0] + n[0] * lift,
          c.p[1] + n[1] * lift,
          c.p[2] + n[2] * lift,
        ];
        sinks[sink].triangle(
          off(c00, n00),
          off(c10, n10),
          off(c11, n11),
          n00,
          n10,
          n11,
          colour,
          extra,
        );
        sinks[sink].triangle(
          off(c00, n00),
          off(c11, n11),
          off(c01, n01),
          n00,
          n11,
          n01,
          colour,
          extra,
        );
      };
      const lamp = lampOf(d, quad, detail);
      if (lamp !== null) {
        const x = (c00.p[0] + c11.p[0]) / 2;
        emit('lamps', lampColour(lamp), lampCode(lamp.role, x), 0.004);
        continue;
      }
      if (isGlass(d, quad)) {
        emit('glass', PAINT, 0, 0.003);
        continue;
      }
      const surface = surfaceOf(d, quad, kind);
      if (surface.paint === 1 && detail === 'near') {
        const shade = (c: Corner): Color => lowerShade(d, c.p[1]);
        sinks.body.shaded(
          [c00.p, c10.p, c11.p],
          [n00, n10, n11],
          [shade(c00), shade(c10), shade(c11)],
          1,
        );
        sinks.body.shaded(
          [c00.p, c11.p, c01.p],
          [n00, n11, n01],
          [shade(c00), shade(c11), shade(c01)],
          1,
        );
        continue;
      }
      emit('body', surface.colour, surface.paint, 0);
    }
  }
}

/**
 * The paint's own colour, darkened towards the sill (`VEHICLE_LOOK.lowerShade`),
 * so the body reads as a shaped panel in its own shadow, not one flat shell.
 */
function lowerShade(d: CarBody, y: number): Color {
  const { share, fadeM } = VEHICLE_LOOK.lowerShade;
  const t = clamp((y - d.sillM) / fadeM, 0, 1);
  return new Color(PAINT).multiplyScalar(lerp(share, 1, t * t * (3 - 2 * t)));
}

/** How far out the outline of a ring's right half reaches at height `y`. */
function reachAt(half: readonly RingPoint[], y: number): number {
  let reach = 0;
  for (let i = 0; i + 1 < half.length; i += 1) {
    const p = half[i];
    const q = half[i + 1];
    if (p === undefined || q === undefined) continue;
    const low = Math.min(p.y, q.y);
    const high = Math.max(p.y, q.y);
    if (y < low - 1e-9 || y > high + 1e-9) continue;
    const x = high - low < 1e-9 ? Math.max(p.x, q.x) : lerp(p.x, q.x, (y - p.y) / (q.y - p.y));
    reach = Math.max(reach, x);
  }
  return reach;
}

/**
 * Close the face left inside the smallest ring of the nose and of the tail.
 *
 * Not a fan from the middle: a fan's wedges, sorted by their middles, cut
 * a grille or an intake into a bow tie. The face is laid in rows at the
 * ring's own heights and at every patch edge, and in columns at the side
 * edges of the patches set in the middle of the face, so a grille is a
 * clean panel with straight edges.
 */
function closeEnds(
  d: CarBody,
  kind: VehicleKind,
  stations: readonly Station[],
  sinks: VehicleSinks,
  detail: Detail,
): void {
  const ends: readonly { readonly st: Station | undefined; readonly nose: boolean }[] = [
    { st: stations[0], nose: true },
    { st: stations.at(-1), nose: false },
  ];
  for (const { st, nose } of ends) {
    if (st === undefined) continue;
    const halfCount = (st.ring.length + 2) / 2;
    const half = st.ring.slice(0, halfCount);
    const ys = half.map((p) => p.y);
    const low = Math.min(...ys);
    const high = Math.max(...ys);
    const end = nose ? 'nose' : 'tail';
    /* Far off, the face is one panel: rows at the ring's heights alone. */
    const patches =
      detail === 'far' ? [] : [...d.trim, ...d.lamps].filter((patch) => patch.from === end);
    const rows = [
      ...new Set(
        [...ys, ...patches.flatMap((patch) => patch.height)].filter(
          (y) => y >= low - 1e-9 && y <= high + 1e-9,
        ),
      ),
    ].sort((x, y) => x - y);
    const width = bodyHalfWidth(d, kind.width, st.u);
    const columns = [
      ...new Set([
        0,
        ...patches.flatMap((patch) => patch.across).map((share) => share * width),
        Infinity,
      ]),
    ].sort((x, y) => x - y);
    const z = st.z;
    for (let r = 0; r + 1 < rows.length; r += 1) {
      const y0 = rows[r] ?? 0;
      const y1 = rows[r + 1] ?? 0;
      if (y1 - y0 < 1e-6) continue;
      const x0 = reachAt(half, y0);
      const x1 = reachAt(half, y1);
      for (let c = 0; c + 1 < columns.length; c += 1) {
        const inner = columns[c] ?? 0;
        const outer = columns[c + 1] ?? 0;
        const a0 = Math.min(inner, x0);
        const b0 = Math.min(outer, x0);
        const a1 = Math.min(inner, x1);
        const b1 = Math.min(outer, x1);
        if (b0 - a0 < 1e-6 && b1 - a1 < 1e-6) continue;
        const middle = (a0 + b0 + a1 + b1) / 4;
        const corners: Corner[] = [
          {
            p: [middle, (y0 + y1) / 2, z],
            u: st.u,
            across: middle / width,
            role: 'side',
            cap: true,
          },
        ];
        const surface = surfaceOf(d, corners, kind);
        for (const side of [1, -1]) {
          const p00: Vec = [side * a0, y0, z];
          const p01: Vec = [side * b0, y0, z];
          const p10: Vec = [side * a1, y1, z];
          const p11: Vec = [side * b1, y1, z];
          /* Seen from outside the end, each cell runs anticlockwise. */
          const out = nose === side > 0;
          const normal: Vec = [0, 0, nose ? 1 : -1];
          const tri = (p: Vec, q: Vec, w: Vec): void => {
            const [i, j, k] = out ? [p, q, w] : [p, w, q];
            if (surface.paint === 1 && detail === 'near') {
              const shade = (v: Vec): Color => lowerShade(d, v[1]);
              sinks.body.shaded(
                [i, j, k],
                [normal, normal, normal],
                [shade(i), shade(j), shade(k)],
                1,
              );
            } else sinks.body.flat(i, j, k, surface.colour, surface.paint);
          };
          if (b0 - a0 > 1e-6) tri(p00, p01, p11);
          if (b1 - a1 > 1e-6) tri(p00, p11, p10);
        }
      }
    }
  }
}

function lampColour(patch: LampPatch): string {
  return VEHICLE_LOOK.lamps[patch.role];
}

/** The inside, seen through the glass: a lining, seats, a dash, a wheel. */
function cabin(
  d: CarBody,
  kind: VehicleKind,
  stations: readonly Station[],
  sinks: VehicleSinks,
): void {
  const look = VEHICLE_LOOK.interior;
  const from = d.cowl;
  const to = Math.max(d.sideGlass[1], d.rearGlassEnd, d.roofBack);
  const inside = stations.filter(
    (st) => st.scale === 1 && st.u >= from - 1e-6 && st.u <= to + 1e-6,
  );
  const thin = inside.filter((_, i) => i % 2 === 0 || i === inside.length - 1);
  const shrink = (st: Station, p: RingPoint): Vec => {
    const mid = (st.bot + st.top) / 2;
    return [p.x * 0.93, mid + (p.y - mid) * 0.94, st.z];
  };
  for (let s = 0; s + 1 < thin.length; s += 1) {
    const a = thin[s];
    const b = thin[s + 1];
    if (a === undefined || b === undefined) continue;
    const count = a.ring.length;
    for (let i = 0; i < count; i += 1) {
      const pa = a.ring[i];
      const pa2 = a.ring[(i + 1) % count];
      const pb = b.ring[i];
      const pb2 = b.ring[(i + 1) % count];
      if (pa === undefined || pa2 === undefined || pb === undefined || pb2 === undefined) continue;
      /* Only what shows through the glass: the floor and the lower flank
         inside are never seen. */
      if (pa.role === 'under' || pa.role === 'corner' || pa.role === 'side') continue;
      /* Reversed winding: the lining faces in. */
      const colour = pa.role === 'top' || pa.role === 'edge' ? '#3b3c40' : look.lining;
      sinks.body.flat(shrink(a, pa), shrink(a, pa2), shrink(b, pb2), colour, 0);
      sinks.body.flat(shrink(a, pa), shrink(b, pb2), shrink(b, pb), colour, 0);
    }
  }
  /* Seats, a dash and a wheel, where the vehicle's data shape puts them. */
  const zAt = (u: number): number => kind.length / 2 - u * kind.length;
  const layout = carCabinLayout(d);
  const seatBase = layout.seatBase;
  const seatTop = layout.beltMid + 0.18;
  const shape = vehicleShape(kind.id);
  const w = kind.width;
  const seat = (x: number, z: number, width: number): void => {
    sinks.body.geometry(box([x, seatBase + 0.12, z + 0.1], [width, 0.16, 0.5]), look.seat, 0);
    sinks.body.geometry(
      box([x, (seatBase + seatTop) / 2 + 0.06, z - 0.12], [width, seatTop - seatBase, 0.14], -0.22),
      look.seat,
      0,
    );
  };
  for (const place of shape.seats) {
    if (place.id === 'driver' || place.id === 'front-passenger')
      seat(place.hip.x, place.hip.z + 0.02, w * 0.28);
  }
  if (d.access.rearSeats === 2) seat(0, zAt(layout.rearRow), w * 0.68);
  const dashZ = zAt(layout.dashRow);
  sinks.body.geometry(box([0, layout.beltMid - 0.02, dashZ], [w * 0.82, 0.16, 0.32]), look.dash, 0);
  const wheel = shape.steering;
  sinks.body.geometry(ring([wheel.x, wheel.y, wheel.z], 0.17, 0.018, -0.5), look.dash, 0);
}

/** Mirrors, rails, a roof sign, a spoiler. */
function extras(d: CarBody, kind: VehicleKind, sinks: VehicleSinks): void {
  const zAt = (u: number): number => kind.length / 2 - u * kind.length;
  const top = topLine(d);
  const halfAt = (u: number): number => bodyHalfWidth(d, kind.width, u);
  /* Door mirrors on stalks, at the foot of the windscreen pillar. */
  const mu = d.sideGlass[0] + 0.012;
  /* On the door skin just under the glass, where a real one is bolted. */
  const my = d.beltM[0] + 0.01;
  for (const side of [1, -1]) {
    const x = side * (halfAt(mu) + 0.07);
    /* A rounded cap, not a box: the light rolls round it like the body. */
    sinks.body.geometry(shell([x, my, zAt(mu)], [0.085, 0.056, 0.045], 0, 8, 5), PAINT, 1);
    sinks.body.geometry(
      box([x - side * 0.008, my, zAt(mu) - 0.042], [0.14, 0.09, 0.01], 0, side * 0.18),
      '#5d6670',
      0,
    );
    sinks.body.geometry(
      box([x - side * 0.08, my - 0.02, zAt(mu) + 0.01], [0.06, 0.03, 0.03]),
      TRIM,
      0,
    );
  }
  if (d.extras.roofRails === true) {
    const from = lerp(d.roofFront, d.roofBack, 0.08);
    const to = lerp(d.roofFront, d.roofBack, 0.94);
    for (const side of [1, -1]) {
      const x = side * (halfAt(0.6) - (d.roofM - d.beltM[1]) * d.tumble - 0.08);
      sinks.body.geometry(
        tube([x, top.at(from) + 0.035, zAt(from)], [x, top.at(to) + 0.035, zAt(to)], 0.022, 6),
        TRIM,
        0,
      );
      for (const u of [from, to]) {
        sinks.body.geometry(box([x, top.at(u) + 0.015, zAt(u)], [0.05, 0.05, 0.09]), TRIM, 0);
      }
    }
  }
  if (d.extras.roofSign === true) {
    const u = lerp(d.roofFront, d.roofBack, 0.45);
    const y = top.at(u);
    sinks.body.geometry(box([0, y + 0.03, zAt(u)], [0.5, 0.05, 0.22]), TRIM, 0);
    const sign = box([0, y + 0.1, zAt(u)], [0.46, 0.1, 0.18]);
    sinks.lamps.geometry(sign, VEHICLE_LOOK.lamps.sign, 5);
  }
  if (d.extras.spoiler === true && d.deck !== null) {
    const u = 0.985;
    const y = top.at(u);
    sinks.body.geometry(
      box([0, y + 0.035, zAt(u)], [kind.width * 0.8, 0.025, 0.12], -0.15),
      PAINT,
      1,
    );
  }
}

/** The wheels, where the vehicle's data shape puts them. */
function wheelMounts(kind: VehicleKind): WheelMount[] {
  return vehicleShape(kind.id).wheels.map((wheel) => ({
    x: wheel.hub.x,
    y: wheel.hub.y,
    z: wheel.hub.z,
    radius: wheel.radius,
    width: wheel.width,
    steers: wheel.steers,
  }));
}

export function buildCar(kind: VehicleKind, design: CarBody, detail: Detail): BuiltVehicle {
  const sinks = vehicleSinks();
  const stations = buildStations(design, kind, detail);
  skin(design, kind, stations, sinks, detail);
  closeEnds(design, kind, stations, sinks, detail);
  if (detail === 'near') {
    cabin(design, kind, stations, sinks);
    extras(design, kind, sinks);
    buildLampUnits(design, kind, sinks);
  }
  return {
    body: sinks.body.build(),
    glass: sinks.glass.triangles > 0 ? sinks.glass.build() : null,
    lamps: sinks.lamps.triangles > 0 ? sinks.lamps.build() : null,
    wheels: wheelMounts(kind),
    rim: design.rim,
  };
}
