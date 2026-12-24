/**
 * A volume's walls, bay by bay.
 *
 * Every wall is cut, not painted: a window is a hole in the wall with real
 * jambs, a recessed frame, a sill, glass and a room behind it, so the reveal
 * catches the sun and the glass sits back in shadow the way image 2's do. At
 * the middle level of detail a face becomes one slab with its openings laid
 * on it, which keeps the silhouette and the lit rooms and drops the frames.
 */

import {
  OPENING,
  STOREY_HEIGHT,
  type BayDef,
  type BayRow,
  type FaceDef,
  type FaceSide,
  type FinishId,
  type KitTier,
  type StoreyUse,
  type VolumeDef,
} from '@roomate/content';
import { PartSink, type Face } from './sink.js';
import type { RoomView } from './types.js';
import type { LocalRecords } from './records.js';

const JAMB = 0.15;
const FRAME = 0.06;
const FRAME_DEPTH = 0.1;
/** A mid-tier pane stands this far proud of its slab, and its room just behind it. */
const PROUD_GLASS = 0.014;
const PROUD_ROOM = 0.008;
/** The widest pane before a mullion divides it. */
const PANE_MAX = 2.2;
/** Curtain-wall spandrel height: the opaque band at each slab. */
const SPANDREL = 0.9;
/** Rooms behind a curtain wall are this wide. */
const OFFICE_ROOM = 4.5;

/** How deep a room is behind its glass, by what the storey is for. */
const ROOM_DEPTH: Readonly<Record<StoreyUse, number>> = {
  residential: 4.2,
  office: 7,
  shop: 8,
  lobby: 9,
  parking: 0,
  plant: 0,
  core: 3,
};

/** The four faces of a volume, in its own frame. Sides sit between front and back. */
export function facesOf(volume: VolumeDef): Record<FaceSide, Face> {
  const { x, z, width, depth } = volume;
  const side = Math.max(0.1, depth - OPENING.wall * 2);
  return {
    front: { ox: x + width / 2, oz: z + depth, theta: 0, width },
    back: { ox: x + width / 2, oz: z, theta: Math.PI, width },
    right: { ox: x + width, oz: z + depth / 2, theta: Math.PI / 2, width: side },
    left: { ox: x, oz: z + depth / 2, theta: -Math.PI / 2, width: side },
  };
}

/** How deep the volume runs behind a face: a garage's car has to fit. */
function inwardOf(volume: VolumeDef, side: FaceSide): number {
  return side === 'front' || side === 'back' ? volume.depth : volume.width;
}

export interface Storey {
  readonly level: number;
  readonly use: StoreyUse;
  readonly y0: number;
  readonly h: number;
}

export function storeysOf(volume: VolumeDef): Storey[] {
  let y = volume.base;
  return volume.storeys.map((use, level) => {
    const storey = { level, use, y0: y, h: STOREY_HEIGHT[use] };
    y += storey.h;
    return storey;
  });
}

function rowFor(face: FaceDef, storey: Storey, count: number): BayRow {
  if (storey.level === 0 && face.ground !== undefined) return face.ground;
  if (storey.level === count - 1 && face.top !== undefined) return face.top;
  return face.typical;
}

/** Where each bay starts along the face, centred, shrunk to fit if it must. */
function layOut(row: BayRow, width: number): { bay: BayDef; a0: number; a1: number }[] {
  const total = row.reduce((sum, bay) => sum + bay.width, 0);
  const k = total > width ? width / total : 1;
  let a = -(total * k) / 2;
  return row.map((bay) => {
    const a0 = a;
    a += bay.width * k;
    return { bay, a0, a1: a };
  });
}

interface FaceContext {
  readonly sink: PartSink;
  readonly records: LocalRecords;
  readonly volume: VolumeDef;
  readonly side: FaceSide;
  readonly face: Face;
  readonly finish: FinishId;
  readonly tier: KitTier;
  /** Varies the rooms; the same building always has the same rooms. */
  readonly seed: number;
  /** Vertical mullion runs, merged across storeys: key is the position along the face. */
  readonly mullions: Map<string, { a: number; y0: number; y1: number }>;
  /** Storeys that are real space behind clear glass (a lobby), not painted rooms. */
  readonly open: ReadonlySet<number>;
}

const T = OPENING.wall;
const NONE_OPEN: ReadonlySet<number> = new Set();
const GLASS_B = -OPENING.glassSetback;

/** Solid wall between two points of the face. */
function wall(c: FaceContext, a0: number, a1: number, y0: number, y1: number): void {
  if (a1 - a0 < 0.005 || y1 - y0 < 0.005) return;
  c.sink.faceBox(c.face, c.finish, a0, a1, y0, y1, -T, 0);
}

function roomFor(
  c: FaceContext,
  storey: Storey,
  u: number,
  v: number,
  width: number,
  height: number,
  index: number,
): RoomView | undefined {
  const depth = ROOM_DEPTH[storey.use];
  if (depth <= 0 || c.open.has(storey.level)) return undefined;
  return {
    u,
    v,
    width,
    height,
    depth,
    use: storey.use,
    seed: (c.seed * 31 + storey.level * 7919 + index * 104729) % 1000003,
  };
}

/** A pane of glass with its room behind it, sized to the opening. */
function pane(
  c: FaceContext,
  storey: Storey,
  a0: number,
  a1: number,
  y0: number,
  y1: number,
  index: number,
  glassB: number,
  roomB: number,
): void {
  const ceiling = storey.h - OPENING.slab;
  const roomWidth = Math.max(3.2, a1 - a0 + 1.6);
  const room = roomFor(
    c,
    storey,
    (roomWidth - (a1 - a0)) / 2,
    y0 - storey.y0,
    roomWidth,
    ceiling,
    index,
  );
  if (room !== undefined) c.sink.faceRoom(c.face, a0, a1, y0, y1, roomB, room);
  c.sink.faceQuad(c.face, 'glass', a0, a1, y0, y1, glassB);
}

/** A black frame round an opening, with mullions so no pane is wider than `PANE_MAX`. */
function frame(c: FaceContext, a0: number, a1: number, y0: number, y1: number): void {
  const b0 = GLASS_B - FRAME_DEPTH / 2;
  const b1 = GLASS_B + FRAME_DEPTH / 2;
  const s = c.sink;
  s.faceBox(c.face, 'metal-black', a0, a1, y1 - FRAME, y1, b0, b1);
  s.faceBox(c.face, 'metal-black', a0, a1, y0, y0 + FRAME, b0, b1);
  s.faceBox(c.face, 'metal-black', a0, a0 + FRAME, y0 + FRAME, y1 - FRAME, b0, b1);
  s.faceBox(c.face, 'metal-black', a1 - FRAME, a1, y0 + FRAME, y1 - FRAME, b0, b1);
  const panes = Math.ceil((a1 - a0) / PANE_MAX);
  for (let i = 1; i < panes; i += 1) {
    const m = a0 + ((a1 - a0) * i) / panes;
    s.faceBox(c.face, 'metal-black', m - FRAME / 2, m + FRAME / 2, y0 + FRAME, y1 - FRAME, b0, b1);
  }
}

/** A window cut through the wall: jambs, sill, lintel, frame, glass, room. */
function windowBay(
  c: FaceContext,
  storey: Storey,
  a0: number,
  a1: number,
  index: number,
  kind: 'window' | 'tall' | 'box',
): void {
  const { y0, h } = storey;
  const o0 = a0 + JAMB;
  const o1 = Math.max(o0 + 0.4, a1 - JAMB);
  const sill = kind === 'tall' ? y0 + 0.02 : y0 + OPENING.sill;
  const head = kind === 'tall' ? y0 + h - OPENING.slab : y0 + h - OPENING.slab - OPENING.lintel;

  if (c.tier !== 'near') {
    pane(c, storey, o0, o1, sill, head, index, PROUD_GLASS, PROUD_ROOM);
    return;
  }
  wall(c, a0, o0, y0, y0 + h);
  wall(c, o1, a1, y0, y0 + h);
  wall(c, o0, o1, y0, sill);
  wall(c, o0, o1, head, y0 + h);
  frame(c, o0, o1, sill, head);
  pane(
    c,
    storey,
    o0 + FRAME,
    o1 - FRAME,
    sill + FRAME,
    head - FRAME,
    index,
    GLASS_B + 0.002,
    GLASS_B - 0.02,
  );
  if (kind !== 'tall') {
    c.sink.faceBox(c.face, 'metal-black', o0 - 0.04, o1 + 0.04, sill - 0.04, sill, GLASS_B, 0.05);
  }
  if (kind === 'box') {
    /* Image 2's deep picture frame: a dark border standing out of the cladding. */
    const rim = 0.14;
    const out = 0.36;
    const s = c.sink;
    s.faceBox(c.face, 'metal-graphite', o0 - rim, o1 + rim, head - 0.015, head + rim, GLASS_B, out);
    s.faceBox(c.face, 'metal-graphite', o0 - rim, o1 + rim, sill - rim, sill + 0.015, GLASS_B, out);
    s.faceBox(
      c.face,
      'metal-graphite',
      o0 - rim,
      o0 + 0.015,
      sill + 0.015,
      head - 0.015,
      GLASS_B,
      out,
    );
    s.faceBox(
      c.face,
      'metal-graphite',
      o1 - 0.015,
      o1 + rim,
      sill + 0.015,
      head - 0.015,
      GLASS_B,
      out,
    );
  }
}

/** A shut leaf in its opening, the sidelight beside it, the number over it and the step before it. */
function leafAndStep(
  c: FaceContext,
  storey: Storey,
  bay: BayDef,
  index: number,
  at: Readonly<Record<'a0' | 'a1' | 'o1' | 'door0' | 'door1' | 'head', number>>,
): void {
  const { a0, a1, o1, door0, door1, head } = at;
  const { y0 } = storey;
  const mid = (door0 + door1) / 2;
  const s = c.sink;
  /* The leaf, recessed, with a tall steel pull. */
  s.faceBox(c.face, bay.finish ?? 'metal-black', door0, door1, y0, head, -0.24, -0.18);
  s.faceBox(c.face, 'steel', door1 - 0.16, door1 - 0.12, y0 + 0.7, y0 + 1.6, -0.18, -0.13);
  /* A sidelight where the bay is wider than the leaf. */
  if (o1 - door1 > 0.25) {
    frame(c, door1, o1, y0, head);
    pane(
      c,
      storey,
      door1 + FRAME,
      o1 - FRAME,
      y0 + FRAME,
      head - FRAME,
      index,
      GLASS_B + 0.002,
      GLASS_B - 0.02,
    );
  } else {
    wall(c, door1, o1, y0, head);
  }
  /* The house number plate above the door, backlit. Numerals are wayfinding (D-012). */
  s.faceBox(c.face, 'steel', mid - 0.13, mid + 0.13, head + 0.18, head + 0.38, 0, 0.02);
  s.faceQuad(c.face, 'lamp', mid - 0.11, mid + 0.11, head + 0.2, head + 0.22, 0.021);
  if (y0 < 0.01) {
    /* The step, and a dark mat let into it. */
    s.faceBox(c.face, 'concrete-pale', a0 - 0.1, a1 + 0.1, 0, 0.12, 0, 1.0);
    s.faceBox(c.face, 'rubber', door0 + 0.05, door1 - 0.05, 0.12, 0.13, 0.1, 0.7);
  }
}

function doorBay(
  c: FaceContext,
  storey: Storey,
  bay: BayDef,
  a0: number,
  a1: number,
  index: number,
): void {
  const { y0, h } = storey;
  const o0 = a0 + JAMB;
  const o1 = a1 - JAMB;
  const leaf = Math.min(1.1, o1 - o0);
  const head = y0 + OPENING.doorHeight;
  const door0 = o0;
  const door1 = o0 + leaf;
  const mid = (door0 + door1) / 2;
  const outside = PartSink.at(c.face, mid, 0.8);
  c.records.doors.push({
    id: `${c.volume.id}-${c.side}-door-${index}`,
    x: outside.x,
    z: outside.z,
    rotationY: c.face.theta + Math.PI,
    width: leaf,
    height: OPENING.doorHeight,
    opens: bay.opens ?? null,
    kind: 'door',
  });

  if (c.tier !== 'near') {
    c.sink.faceBox(c.face, bay.finish ?? 'metal-black', door0, door1, y0, head, 0, 0.03);
    if (o1 - door1 > 0.25)
      pane(c, storey, door1, o1, y0 + 0.05, head, index, PROUD_GLASS, PROUD_ROOM);
    return;
  }
  const s = c.sink;
  wall(c, a0, o0, y0, y0 + h);
  wall(c, o1, a1, y0, y0 + h);
  wall(c, o0, o1, head, y0 + h);
  if (bay.walkThrough === true) {
    /* The place hangs its own leaves here: a flush sill, and nothing in the way. */
    s.faceBox(c.face, 'concrete-pale', a0 - 0.1, a1 + 0.1, 0, 0.02, -0.2, 1.0);
  } else {
    leafAndStep(c, storey, bay, index, { a0, a1, o1, door0, door1, head });
  }
  if (bay.canopy === true) {
    /* A steel canopy with a lit soffit and two downlights over the step. */
    s.faceBox(c.face, 'metal-black', a0 - 0.45, a1 + 0.45, head + 0.42, head + 0.54, 0, 1.3);
    s.faceBox(c.face, 'lamp', a0 - 0.3, a1 + 0.3, head + 0.41, head + 0.42, 1.12, 1.18);
    for (const a of [a0 + 0.1, a1 - 0.1]) {
      const at = PartSink.at(c.face, a, 0.75);
      s.cylinder('lamp', at.x, head + 0.4, at.z, 0.07, 0.02, { segments: 10, under: true });
    }
  } else if (y0 < 0.01) {
    /* A wall light beside the door: a black box washing down and up. */
    const a = o1 - door1 > 0.25 ? a0 - 0.22 : a1 + 0.22;
    s.faceBox(c.face, 'metal-black', a - 0.07, a + 0.07, head - 0.25, head + 0.05, 0, 0.12);
    s.faceBox(c.face, 'lamp', a - 0.05, a + 0.05, head - 0.26, head - 0.25, 0.01, 0.1);
    s.faceBox(c.face, 'lamp', a - 0.05, a + 0.05, head + 0.05, head + 0.06, 0.01, 0.1);
  }
}

function garageBay(
  c: FaceContext,
  storey: Storey,
  bay: BayDef,
  a0: number,
  a1: number,
  index: number,
): void {
  const { y0, h } = storey;
  const o0 = a0 + JAMB;
  const o1 = a1 - JAMB;
  const head = y0 + OPENING.garageHeight;
  const inward = inwardOf(c.volume, c.side);
  const slotDepth = Math.min(5.6, inward - T * 2);
  const cars = Math.max(1, Math.floor((o1 - o0) / 2.7));
  for (let car = 0; car < cars; car += 1) {
    const along = o0 + ((o1 - o0) * (car + 0.5)) / cars;
    const at = PartSink.at(c.face, along, -T - slotDepth / 2);
    c.records.parking.push({
      id: `${c.volume.id}-${c.side}-garage-${index}-${car}`,
      x: at.x,
      y: y0,
      z: at.z,
      rotationY: c.face.theta + Math.PI,
      width: (o1 - o0) / cars,
      depth: slotDepth,
      kind: 'garage',
    });
  }
  const outside = PartSink.at(c.face, (o0 + o1) / 2, 1.2);
  c.records.doors.push({
    id: `${c.volume.id}-${c.side}-garage-${index}`,
    x: outside.x,
    z: outside.z,
    rotationY: c.face.theta + Math.PI,
    width: o1 - o0,
    height: OPENING.garageHeight,
    opens: bay.opens ?? 'garage',
    kind: 'garage',
  });

  if (c.tier !== 'near') {
    c.sink.faceBox(c.face, 'garage-door', o0, o1, y0, head, 0, 0.03);
    return;
  }
  wall(c, a0, o0, y0, y0 + h);
  wall(c, o1, a1, y0, y0 + h);
  wall(c, o0, o1, head, y0 + h);
  const s = c.sink;
  s.faceBox(c.face, 'garage-door', o0, o1, y0, head, -0.2, -0.12);
  /* Sectional panels: a shadow line every half metre. */
  for (let y = y0 + 0.5; y < head - 0.2; y += 0.5) {
    s.faceBox(c.face, 'metal-black', o0 + 0.02, o1 - 0.02, y - 0.012, y + 0.012, -0.12, -0.115);
  }
}

function balconyBay(c: FaceContext, storey: Storey, a0: number, a1: number, index: number): void {
  const { y0 } = storey;
  const depth = OPENING.balconyDepth;
  /* French doors behind it. */
  windowBay(c, storey, a0, a1, index, 'tall');
  const s = c.sink;
  s.faceBox(c.face, 'concrete-pale', a0 + 0.05, a1 - 0.05, y0 - 0.22, y0 + 0.02, 0, depth);
  const top = y0 + OPENING.balustrade;
  balustrade(c, a0 + 0.1, a1 - 0.1, y0 + 0.04, top, depth - 0.08, true);
}

/** A glass balustrade along a face at `b`, optionally returning to the wall at both ends. */
function balustrade(
  c: FaceContext,
  a0: number,
  a1: number,
  y0: number,
  y1: number,
  b: number,
  returns: boolean,
): void {
  const s = c.sink;
  s.faceQuad(c.face, 'glass', a0, a1, y0, y1, b);
  if (c.tier !== 'near') return;
  s.faceBox(c.face, 'steel', a0, a1, y1, y1 + 0.05, b - 0.03, b + 0.03);
  s.faceBox(c.face, 'metal-black', a0, a1, y0 - 0.02, y0 + 0.06, b - 0.05, b + 0.05);
  if (!returns) return;
  for (const a of [a0, a1]) {
    const centre = PartSink.at(c.face, a, b / 2);
    s.quad('glass', centre.x, (y0 + y1) / 2, centre.z, b, y1 - y0, c.face.theta + Math.PI / 2);
    const rail = PartSink.at(c.face, a, b / 2);
    s.box('steel', rail.x, y1 + 0.025, rail.z, b, 0.05, 0.05, c.face.theta + Math.PI / 2);
  }
}

function loggiaBay(c: FaceContext, storey: Storey, a0: number, a1: number, index: number): void {
  const { y0, h } = storey;
  const r = OPENING.balconyDepth;
  const ceiling = y0 + h - OPENING.slab;
  const s = c.sink;
  if (c.tier !== 'near') {
    pane(c, storey, a0 + JAMB, a1 - JAMB, y0 + 0.02, ceiling, index, PROUD_GLASS, PROUD_ROOM);
    s.faceQuad(
      c.face,
      'glass',
      a0 + JAMB,
      a1 - JAMB,
      y0 + 0.04,
      y0 + OPENING.balustrade,
      PROUD_GLASS + 0.01,
    );
    return;
  }
  /* The recess: two side walls, a floor, a soffit, the lintel. */
  wall(c, a0, a0 + JAMB, y0, y0 + h);
  wall(c, a1 - JAMB, a1, y0, y0 + h);
  s.faceBox(c.face, c.finish, a0 + JAMB, a0 + JAMB + 0.12, y0, ceiling, -r, -T);
  s.faceBox(c.face, c.finish, a1 - JAMB - 0.12, a1 - JAMB, y0, ceiling, -r, -T);
  wall(c, a0 + JAMB, a1 - JAMB, ceiling, y0 + h);
  s.faceBox(c.face, c.finish, a0 + JAMB, a1 - JAMB, ceiling, ceiling + 0.08, -r, -T);
  s.faceBox(c.face, 'concrete-pale', a0 + JAMB, a1 - JAMB, y0 - 0.02, y0 + 0.03, -r, 0);
  /* The glazed back wall. */
  const back: Face = {
    ...c.face,
    ox: PartSink.at(c.face, 0, -r).x,
    oz: PartSink.at(c.face, 0, -r).z,
  };
  const inner: FaceContext = { ...c, face: back };
  const g0 = a0 + JAMB + 0.12;
  const g1 = a1 - JAMB - 0.12;
  frame(inner, g0, g1, y0 + 0.02, ceiling);
  pane(
    inner,
    storey,
    g0 + FRAME,
    g1 - FRAME,
    y0 + 0.02 + FRAME,
    ceiling - FRAME,
    index,
    GLASS_B + 0.002,
    GLASS_B - 0.02,
  );
  s.faceBox(back, c.finish, g0, g1, y0, ceiling, -T - 0.4, GLASS_B - 0.06);
  balustrade(c, a0 + JAMB, a1 - JAMB, y0 + 0.04, y0 + OPENING.balustrade, -0.06, false);
}

function shopfrontBay(
  c: FaceContext,
  storey: Storey,
  bay: BayDef,
  a0: number,
  a1: number,
  index: number,
): void {
  const { y0, h } = storey;
  const pier = 0.3;
  const o0 = a0 + pier;
  const o1 = a1 - pier;
  const glassTop = y0 + Math.min(3.5, h - 0.9);
  const riser = y0 + 0.45;
  const doorWidth = 1.3;
  const door0 = o1 - doorWidth;
  const s = c.sink;

  const rect = (a: number, b: number, w: number, y: number, height: number) => ({
    ...PartSink.at(c.face, a, b),
    y,
    width: w,
    height,
  });
  c.records.shopfronts.push({
    id: `${c.volume.id}-${c.side}-shop-${index}`,
    opens: bay.opens ?? null,
    rotationY: c.face.theta,
    fascia: rect(
      (a0 + a1) / 2,
      0.1,
      a1 - a0 - 0.2,
      (glassTop + 0.1 + y0 + h - 0.1) / 2,
      y0 + h - glassTop - 0.2,
    ),
    glazing: rect((o0 + o1) / 2, GLASS_B, o1 - o0, (riser + glassTop) / 2, glassTop - riser),
    door: rect(
      door0 + doorWidth / 2,
      GLASS_B,
      doorWidth,
      y0 + (OPENING.doorHeight + 0.4) / 2,
      OPENING.doorHeight + 0.4,
    ),
    awning: rect((o0 + o1) / 2, 0.06, o1 - o0, glassTop + 0.05, 0.1),
    windows: [
      ...(door0 - o0 > 0.3
        ? [rect((o0 + door0) / 2, GLASS_B, door0 - o0, (riser + glassTop) / 2, glassTop - riser)]
        : []),
      ...(o1 - (door0 + doorWidth) > 0.3
        ? [
            rect(
              (door0 + doorWidth + o1) / 2,
              GLASS_B,
              o1 - door0 - doorWidth,
              (riser + glassTop) / 2,
              glassTop - riser,
            ),
          ]
        : []),
    ],
    bay: { width: a1 - a0, height: h },
    depth: inwardOf(c.volume, c.side) - T * 2,
    ceiling: h - OPENING.slab,
  });
  const outside = PartSink.at(c.face, door0 + doorWidth / 2, 0.8);
  c.records.doors.push({
    id: `${c.volume.id}-${c.side}-shop-${index}`,
    x: outside.x,
    z: outside.z,
    rotationY: c.face.theta + Math.PI,
    width: doorWidth,
    height: OPENING.doorHeight + 0.4,
    opens: bay.opens ?? null,
    kind: 'shop',
  });

  if (c.tier !== 'near') {
    pane(c, storey, o0, o1, riser, glassTop, index, PROUD_GLASS, PROUD_ROOM);
    s.faceBox(c.face, 'metal-graphite', a0 + 0.1, a1 - 0.1, glassTop + 0.1, y0 + h - 0.1, 0, 0.1);
    return;
  }
  wall(c, a0, o0, y0, y0 + h);
  wall(c, o1, a1, y0, y0 + h);
  wall(c, o0, o1, glassTop, y0 + h);
  /* The fascia: a dark panel standing off the wall, the sign slot. */
  s.faceBox(c.face, 'metal-graphite', a0 + 0.1, a1 - 0.1, glassTop + 0.1, y0 + h - 0.1, 0, 0.1);
  s.faceBox(c.face, 'stone-graphite', o0, door0, y0, riser, -0.26, -0.04);
  frame(c, o0, door0, riser, glassTop);
  pane(
    c,
    storey,
    o0 + FRAME,
    door0 - FRAME,
    riser + FRAME,
    glassTop - FRAME,
    index,
    GLASS_B + 0.002,
    GLASS_B - 0.02,
  );
  /* The door: glass in a black frame, a transom light above. */
  const doorHead = y0 + OPENING.doorHeight + 0.4;
  frame(c, door0, o1, y0, doorHead);
  frame(c, door0, o1, doorHead, glassTop);
  pane(
    c,
    storey,
    door0 + FRAME,
    o1 - FRAME,
    y0 + FRAME,
    glassTop - FRAME,
    index + 500,
    GLASS_B + 0.002,
    GLASS_B - 0.02,
  );
  s.faceBox(
    c.face,
    'steel',
    door0 + 0.12,
    door0 + 0.16,
    y0 + 0.8,
    y0 + 1.9,
    GLASS_B,
    GLASS_B + 0.08,
  );
}

function curtainRun(
  c: FaceContext,
  storey: Storey,
  a0: number,
  a1: number,
  edges: readonly number[],
  index: number,
): void {
  const { y0, h } = storey;
  const s = c.sink;
  const ceiling = h - OPENING.slab;
  const room = roomFor(c, storey, a0 + c.face.width / 2, SPANDREL, OFFICE_ROOM, ceiling, index);
  const b = c.tier === 'near' ? -0.05 : PROUD_GLASS;
  if (room !== undefined) s.faceRoom(c.face, a0, a1, y0 + SPANDREL, y0 + h, b - 0.02, room);
  s.faceQuad(c.face, 'glass-dark', a0, a1, y0, y0 + SPANDREL, b + 0.001);
  s.faceQuad(c.face, 'glass', a0, a1, y0 + SPANDREL, y0 + h, b + 0.001);
  if (c.tier !== 'near') return;
  s.faceBox(c.face, 'spandrel', a0, a1, y0, y0 + SPANDREL, -0.3, -0.08);
  s.faceBox(c.face, 'metal-graphite', a0, a1, y0 - 0.05, y0 + 0.05, -0.06, 0.07);
  for (const edge of edges) {
    const key = edge.toFixed(3);
    const run = c.mullions.get(key);
    if (run !== undefined && Math.abs(run.y1 - y0) < 0.01) run.y1 = y0 + h;
    else {
      if (run !== undefined) emitMullion(c, run);
      c.mullions.set(key, { a: edge, y0, y1: y0 + h });
    }
  }
}

function emitMullion(c: FaceContext, run: { a: number; y0: number; y1: number }): void {
  c.sink.faceBox(c.face, 'metal-graphite', run.a - 0.04, run.a + 0.04, run.y0, run.y1, -0.06, 0.24);
}

function openingBay(
  c: FaceContext,
  storey: Storey,
  bay: BayDef,
  a0: number,
  a1: number,
  last: boolean,
): void {
  const { y0, h } = storey;
  const s = c.sink;
  const column = 0.45;
  s.faceBox(c.face, c.finish, a0, a0 + column, y0, y0 + h, -column, 0);
  if (last) s.faceBox(c.face, c.finish, a1 - column, a1, y0, y0 + h, -column, 0);
  const entry = bay.opens === 'vehicle-entry';
  if (!entry)
    s.faceBox(
      c.face,
      c.finish,
      a0 + column,
      last ? a1 - column : a1,
      y0,
      y0 + OPENING.upstand,
      -0.25,
      0,
    );
  if (entry && storey.level === 0) {
    const outside = PartSink.at(c.face, (a0 + a1) / 2, 2);
    c.records.doors.push({
      id: `${c.volume.id}-${c.side}-entry`,
      x: outside.x,
      z: outside.z,
      rotationY: c.face.theta + Math.PI,
      width: a1 - a0,
      height: h - 0.6,
      opens: 'car-park',
      kind: 'vehicle',
    });
    /* The height bar over the way in. */
    s.faceBox(c.face, 'paint-yellow', a0 + column, a1, y0 + 2.2, y0 + 2.4, 0.2, 0.32);
  }
  if (storey.level < c.volume.storeys.length - 1) {
    s.faceBox(c.face, c.finish, a0, a1, y0 + h - 0.45, y0 + h, -0.3, 0);
  }
}

/**
 * A screen of vertical timber battens over a timber-clad bay: the villa
 * estate's warm vertical accent against white render.
 */
function finsBay(c: FaceContext, storey: Storey, a0: number, a1: number, finish: FinishId): void {
  const { y0, h } = storey;
  const s = c.sink;
  /* Behind the battens: dark glass, so the screen reads as a screen over a window. */
  s.faceBox(c.face, 'metal-black', a0, a1, y0, y0 + h, c.tier === 'near' ? -T : -0.04, -0.1);
  if (c.tier === 'near') s.faceQuad(c.face, 'glass-dark', a0, a1, y0, y0 + h, -0.09);
  if (c.tier !== 'near') {
    s.faceBox(c.face, finish, a0, a1, y0, y0 + h, 0, 0.06);
    return;
  }
  for (let a = a0 + 0.08; a < a1 - 0.04; a += 0.17) {
    s.faceBox(c.face, finish, a - 0.03, a + 0.03, y0, y0 + h, 0.02, 0.12);
  }
  s.faceBox(c.face, 'metal-black', a0, a1, y0 + h - 0.05, y0 + h, 0, 0.14);
}

function louvreBay(c: FaceContext, storey: Storey, a0: number, a1: number): void {
  const { y0, h } = storey;
  const s = c.sink;
  s.faceBox(c.face, 'metal-black', a0, a1, y0, y0 + h, -0.9, -0.75);
  if (c.tier !== 'near') {
    s.faceBox(c.face, 'metal-graphite', a0, a1, y0, y0 + h, -0.2, 0);
    return;
  }
  for (let a = a0 + 0.12; a < a1 - 0.05; a += 0.3) {
    s.faceBox(c.face, 'metal-graphite', a - 0.025, a + 0.025, y0, y0 + h, -0.2, 0);
  }
  s.faceBox(c.face, 'metal-graphite', a0, a1, y0 + h - 0.12, y0 + h, -0.22, 0.02);
}

/** Every storey of one face of one volume. */
export function emitFace(
  sink: PartSink,
  records: LocalRecords,
  volume: VolumeDef,
  side: FaceSide,
  tier: KitTier,
  seed: number,
  open: ReadonlySet<number> = NONE_OPEN,
): void {
  const face = facesOf(volume)[side];
  const def = volume.faces[side];
  const finish = def?.finish ?? volume.finish;
  const storeys = storeysOf(volume);
  const top = storeys.reduce((y, storey) => Math.max(y, storey.y0 + storey.h), volume.base);
  const parking = volume.storeys.includes('parking');
  const c: FaceContext = {
    sink,
    records,
    volume,
    side,
    face,
    finish,
    tier,
    seed,
    mullions: new Map(),
    open,
  };

  if (def === undefined) {
    if (!parking)
      c.sink.faceBox(face, finish, -face.width / 2, face.width / 2, volume.base, top, -T, 0);
    return;
  }
  /* At a distance a face is one slab; its openings are laid on it. */
  const solid = tier !== 'near' && !parking;
  if (solid) c.sink.faceBox(face, finish, -face.width / 2, face.width / 2, volume.base, top, -T, 0);

  storeys.forEach((storey) => {
    const row = rowFor(def, storey, storeys.length);
    const laid = layOut(row, face.width);
    const first = laid[0];
    const last = laid[laid.length - 1];
    if (!solid && first !== undefined && last !== undefined) {
      wall(c, -face.width / 2, first.a0, storey.y0, storey.y0 + storey.h);
      wall(c, last.a1, face.width / 2, storey.y0, storey.y0 + storey.h);
    }
    if (volume.slabEdge !== undefined && storey.level > 0 && tier !== 'far') {
      sink.faceBox(
        face,
        volume.slabEdge,
        -face.width / 2,
        face.width / 2,
        storey.y0 - 0.12,
        storey.y0 + 0.08,
        0,
        0.04,
      );
    }
    let i = 0;
    while (i < laid.length) {
      const slot = laid[i];
      if (slot === undefined) break;
      const { bay, a0, a1 } = slot;
      const index = i;
      if (bay.module === 'curtain') {
        /* A run of curtain bays is one pane and one row of rooms. */
        let j = i;
        const edges: number[] = [];
        while (laid[j]?.bay.module === 'curtain') {
          edges.push(laid[j]?.a0 ?? 0);
          j += 1;
        }
        const end = laid[j - 1]?.a1 ?? a1;
        edges.push(end);
        curtainRun(c, storey, a0, end, edges, index);
        i = j;
        continue;
      }
      switch (bay.module) {
        case 'wall':
          if (!solid) wall(c, a0, a1, storey.y0, storey.y0 + storey.h);
          break;
        case 'window':
          windowBay(c, storey, a0, a1, index, 'window');
          break;
        case 'window-tall':
          windowBay(c, storey, a0, a1, index, 'tall');
          break;
        case 'window-box':
          windowBay(c, storey, a0, a1, index, 'box');
          break;
        case 'door':
          doorBay(c, storey, bay, a0, a1, index);
          break;
        case 'garage':
          garageBay(c, storey, bay, a0, a1, index);
          break;
        case 'balcony':
          balconyBay(c, storey, a0, a1, index);
          break;
        case 'loggia':
          loggiaBay(c, storey, a0, a1, index);
          break;
        case 'shopfront':
          shopfrontBay(c, storey, bay, a0, a1, index);
          break;
        case 'opening':
          openingBay(c, storey, bay, a0, a1, i === laid.length - 1);
          break;
        case 'louvre':
          louvreBay(c, storey, a0, a1);
          break;
        case 'fins':
          finsBay(c, storey, a0, a1, bay.finish ?? 'timber-honey');
          break;
      }
      i += 1;
    }
  });
  for (const run of c.mullions.values()) emitMullion(c, run);
}
