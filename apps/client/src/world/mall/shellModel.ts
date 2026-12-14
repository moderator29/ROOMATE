/**
 * The mall's fixed fabric, laid into a builder: slabs and their polished
 * finish, the clad slab edges with their light lines, glass balustrades,
 * columns, timber soffits, shop fronts and the units behind them, the
 * entrance hall's glass wall and canopy, the skylight, the toilet core, the
 * car-park lift lobby and the planted spine of the atrium.
 *
 * Moving things (escalator steps, lift cars, doors) are drawn elsewhere.
 * The layout numbers come from `packages/content/src/mall/`; the edges and
 * floors from `plan.ts`. `docs/design/MALL.md` §3.
 */

import {
  ATRIUM_PLANTERS,
  ENTRANCE_HALL,
  MALL_FOOTPRINT,
  MALL_LIFTS,
  MALL_LIFT,
  MALL_ROOF_Y,
  MALL_STOREY,
  MALL_UNITS,
  MALL_VOID,
  SERVICE_CORE,
  SHOPFRONT_Z,
  SOUTH_PASSAGE,
  mallLevelY,
  type MallLevelId,
  type PlanRect,
  type ShopUnitSlot,
} from '@roomate/content';
import type { MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';
import {
  BACK_OF_HOUSE,
  floorRects,
  liftShafts,
  subtractRect,
  voidEdges,
  type VoidEdge,
} from './plan.ts';

type Builder = MallBuilder<MallMaterialKey>;

const H = MALL_STOREY.height;
const SLAB = MALL_STOREY.slab;
/** The dropped ceiling over galleries and in the units, above each floor. */
export const CEILING = 3.7;
/** Where the glass of a shop front stops and the fascia begins. */
const FASCIA_FROM = 3.05;
const FINISH = 0.02;

const PUBLIC_LEVELS: readonly MallLevelId[] = ['g', 'l1', 'l2'];

/** The rectangle a unit occupies on plan. */
export function unitRect(unit: ShopUnitSlot): PlanRect {
  if (unit.category === 'supermarket' || unit.id.endsWith('anchor')) {
    return { x0: unit.x0, x1: unit.x1, z0: MALL_FOOTPRINT.z0, z1: MALL_FOOTPRINT.z1 };
  }
  return unit.side === 'south'
    ? { x0: unit.x0, x1: unit.x1, z0: MALL_FOOTPRINT.z0, z1: -SHOPFRONT_Z }
    : { x0: unit.x0, x1: unit.x1, z0: SHOPFRONT_Z, z1: MALL_FOOTPRINT.z1 };
}

/** Everything on a level that is not the public mall: units, the core, the closed service fronts. */
function privateRects(level: MallLevelId): PlanRect[] {
  const out = MALL_UNITS.filter((unit) => unit.level === level).map(unitRect);
  out.push(SERVICE_CORE);
  if (level === 'g') {
    out.push({ x0: -7.5, x1: SOUTH_PASSAGE.x0, z0: MALL_FOOTPRINT.z0, z1: -SHOPFRONT_Z });
    out.push({ x0: SOUTH_PASSAGE.x1, x1: 7.5, z0: MALL_FOOTPRINT.z0, z1: -SHOPFRONT_Z });
  }
  if (level === 'l2') out.push({ x0: 30, x1: 40, z0: MALL_FOOTPRINT.z0, z1: MALL_FOOTPRINT.z1 });
  return out;
}

function publicRects(level: MallLevelId): PlanRect[] {
  let rects = floorRects(level);
  for (const hole of privateRects(level)) rects = subtractRect(rects, hole);
  /* Level 2's east end is the food court hall: public, though behind the shop line. */
  if (level === 'l2') rects.push({ x0: 30, x1: 40, z0: -SHOPFRONT_Z, z1: SHOPFRONT_Z });
  return rects;
}

function lay(
  b: Builder,
  key: MallMaterialKey,
  rects: readonly PlanRect[],
  y0: number,
  y1: number,
): void {
  for (const r of rects) b.span(key, r.x0, y0, r.z0, r.x1, y1, r.z1);
}

/** Slabs, the terrazzo in the mall and the lighter floor in the units, and the dark band at the void. */
function floors(b: Builder, level: MallLevelId): void {
  const y = mallLevelY(level);
  const slab = floorRects(level);
  lay(b, 'plaster', slab, y - SLAB, y - FINISH);
  const open = publicRects(level);
  lay(b, 'floor', open, y - FINISH, y);
  let closed = slab;
  for (const r of open) closed = subtractRect(closed, r);
  lay(b, 'unitFloor', closed, y - FINISH, y);
  if (level === 'g') {
    /* The back rooms still stand on a slab, and the hall's matting is cut in. */
    lay(b, 'plaster', BACK_OF_HOUSE, -SLAB, 0);
    /* A dark band outlines the void above, so the ground floor reads the atrium overhead. */
    const v = MALL_VOID;
    b.span('inlay', v.x0, 0, v.z0 - 0.3, v.x1, 0.003, v.z0 + 0.3);
    b.span('inlay', v.x0, 0, v.z1 - 0.3, v.x1, 0.003, v.z1 + 0.3);
    b.span('inlay', v.x0 - 0.3, 0, v.z0, v.x0 + 0.3, 0.003, v.z1);
    /* And cross bands on the column grid. */
    for (let x = -22.5; x <= 22.5; x += 7.5)
      b.span('inlay', x - 0.15, 0, v.z0, x + 0.15, 0.003, v.z1);
    return;
  }
  for (const edge of voidEdges(level, false)) {
    const band = 0.6;
    const r = edgeStrip(edge, 0, band);
    b.span('inlay', r.x0, y - FINISH, r.z0, r.x1, y + 0.003, r.z1);
  }
}

/** A strip along an edge, from `from` to `to` metres back from it into the floor. */
function edgeStrip(edge: VoidEdge, from: number, to: number): PlanRect {
  if (edge.nz !== 0) {
    const za = edge.z0 - edge.nz * from;
    const zb = edge.z0 - edge.nz * to;
    return { x0: edge.x0, x1: edge.x1, z0: Math.min(za, zb), z1: Math.max(za, zb) };
  }
  const xa = edge.x0 - edge.nx * from;
  const xb = edge.x0 - edge.nx * to;
  return { x0: Math.min(xa, xb), x1: Math.max(xa, xb), z0: edge.z0, z1: edge.z1 };
}

/** A strip standing out past the edge over the void, from `from` to `to` metres out. */
function proud(edge: VoidEdge, from: number, to: number): PlanRect {
  return edgeStrip(edge, -from, -to);
}

/** The clad slab edge: a white bulkhead down to the ceiling line, a light line under it, a dark shoe on top. */
function slabEdges(b: Builder, level: MallLevelId): void {
  const y = mallLevelY(level);
  const under = y - H + CEILING;
  for (const edge of voidEdges(level, false)) {
    const face = proud(edge, 0, 0.12);
    b.span('plaster', face.x0, under, face.z0, face.x1, y, face.z1);
    const line = edgeStrip(edge, 0.12, 0.2);
    b.span('lightLine', line.x0, under - 0.03, line.z0, line.x1, under, line.z1);
    const lip = proud(edge, 0.02, 0.1);
    b.span('steel', lip.x0, under - 0.02, lip.z0, lip.x1, under, lip.z1);
  }
  for (const edge of voidEdges(level, true)) {
    const shoe = edgeStrip(edge, 0, 0.12);
    b.span('darkMetal', shoe.x0, y, shoe.z0, shoe.x1, y + 0.12, shoe.z1);
    const pane = edgeStrip(edge, 0.05, 0.07);
    b.span('glass', pane.x0, y + 0.12, pane.z0, pane.x1, y + MALL_STOREY.balustrade, pane.z1);
    const rail = edgeStrip(edge, 0.03, 0.09);
    b.span(
      'steel',
      rail.x0,
      y + MALL_STOREY.balustrade,
      rail.z0,
      rail.x1,
      y + MALL_STOREY.balustrade + 0.05,
      rail.z1,
    );
  }
}

/** Ceilings under the next floor up: timber slats over the walkways, with light lines. */
function ceilings(b: Builder, level: MallLevelId): void {
  const y = mallLevelY(level);
  const above: PlanRect[] = level === 'l2' ? roofRects() : publicRects(level === 'g' ? 'l1' : 'l2');
  const top = y + H - SLAB;
  const drop = y + CEILING;
  for (const r of above) {
    b.span('timber', r.x0, drop, r.z0, r.x1, drop + 0.05, r.z1);
    b.span('plaster', r.x0, drop + 0.05, r.z0, r.x1, top, r.z1);
    const wide = r.x1 - r.x0 >= r.z1 - r.z0;
    const along = wide ? r.z1 - r.z0 : r.x1 - r.x0;
    if (along < 1.5) continue;
    const lines = along > 5 ? [0.3, 0.7] : [0.5];
    for (const t of lines) {
      if (wide) {
        const z = r.z0 + along * t;
        b.span('lightLine', r.x0 + 0.4, drop - 0.02, z - 0.04, r.x1 - 0.4, drop, z + 0.04);
      } else {
        const x = r.x0 + along * t;
        b.span('lightLine', x - 0.04, drop - 0.02, r.z0 + 0.4, x + 0.04, drop, r.z1 - 0.4);
      }
    }
  }
}

/** The skylight's opening in the roof: the void less the end bay over the lifts. */
export const SKYLIGHT: PlanRect = { x0: MALL_VOID.x0, x1: 22, z0: MALL_VOID.z0, z1: MALL_VOID.z1 };

function roofRects(): PlanRect[] {
  let rects: PlanRect[] = [MALL_FOOTPRINT];
  rects = subtractRect(rects, SKYLIGHT);
  for (const hole of privateRects('l2')) rects = subtractRect(rects, hole);
  rects.push({ x0: 30, x1: 40, z0: -SHOPFRONT_Z, z1: SHOPFRONT_Z });
  return rects;
}

/** Height of the skylight's barrel above its springing line, across the void. */
export function skylightArch(z: number): number {
  const half = (SKYLIGHT.z1 - SKYLIGHT.z0) / 2;
  const t = z / half;
  return MALL_STOREY.skylightRise * (1 - t * t);
}

function roofAndSkylight(b: Builder): void {
  const y = MALL_ROOF_Y;
  let slab: PlanRect[] = [MALL_FOOTPRINT];
  slab = subtractRect(slab, SKYLIGHT);
  lay(b, 'plaster', slab, y - SLAB, y);
  const s = SKYLIGHT;
  const spring = y + 0.5;
  /* The upstand round the opening. */
  b.span('plaster', s.x0 - 0.3, y - SLAB, s.z0 - 0.3, s.x1 + 0.3, spring, s.z0);
  b.span('plaster', s.x0 - 0.3, y - SLAB, s.z1, s.x1 + 0.3, spring, s.z1 + 0.3);
  b.span('plaster', s.x0 - 0.3, y - SLAB, s.z0, s.x0, spring, s.z1);
  b.span('plaster', s.x1, y - SLAB, s.z0, s.x1 + 0.3, spring, s.z1);
  /* A light line round the inside of the upstand washes the skylight at night. */
  b.span('lightLine', s.x0, y - SLAB - 0.03, s.z0 - 0.06, s.x1, y - SLAB, s.z0);
  b.span('lightLine', s.x0, y - SLAB - 0.03, s.z1, s.x1, y - SLAB, s.z1 + 0.06);
  const segments = 12;
  const points: [number, number][] = [];
  for (let i = 0; i <= segments; i += 1) {
    const z = s.z0 + ((s.z1 - s.z0) * i) / segments;
    /* Local x of a sweep turned a quarter is world -z. */
    points.push([-z, spring + skylightArch(z)]);
  }
  for (let x = s.x0; x <= s.x1 + 1e-6; x += 3) {
    b.sweep('darkMetal', points, { height: 0.2, depth: 0.1 }, { x, z: 0, rotY: Math.PI / 2 });
  }
  const length = s.x1 - s.x0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const c = points[i];
    if (a === undefined || c === undefined) continue;
    const dx = c[0] - a[0];
    const dy = c[1] - a[1];
    const mid: [number, number] = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
    b.box('skyGlass', (s.x0 + s.x1) / 2, mid[1] + 0.12, -mid[0], Math.hypot(dx, dy), 0.02, length, {
      rotY: Math.PI / 2,
      rotZ: Math.atan2(dy, dx),
    });
    if (i % 3 === 0) b.box('darkMetal', (s.x0 + s.x1) / 2, a[1] + 0.06, -a[0], length, 0.12, 0.12);
  }
}

/** Round stone columns on the gallery line, through every floor to the roof. */
function columns(b: Builder): void {
  for (let x = -22.5; x <= 22.5; x += 7.5) {
    for (const z of [MALL_VOID.z0 - 1, MALL_VOID.z1 + 1]) {
      b.cylinder('stone', x, 0, z, 0.36, MALL_ROOF_Y - SLAB, 24);
      for (const level of PUBLIC_LEVELS) {
        b.cylinder('darkMetal', x, mallLevelY(level), z, 0.38, 0.1, 24);
      }
    }
  }
}

/** A glazed shop front between two stone piers, with a dark fascia over it and the bulkhead above. */
function shopFront(
  b: Builder,
  y: number,
  along: 'x' | 'z',
  at: number,
  from: number,
  to: number,
  facing: 1 | -1,
): void {
  /* `along` is the axis the front runs on; `at` is where it stands on the other axis. */
  const put = (
    key: MallMaterialKey,
    a0: number,
    y0: number,
    d0: number,
    a1: number,
    y1: number,
    d1: number,
  ): void => {
    if (along === 'x') b.span(key, a0, y0, at + d0 * facing, a1, y1, at + d1 * facing);
    else b.span(key, at + d0 * facing, y0, a0, at + d1 * facing, y1, a1);
  };
  const width = to - from;
  put('stone', from, y, -0.15, from + 0.35, y + CEILING, 0.12);
  put('stone', to - 0.35, y, -0.15, to, y + CEILING, 0.12);
  const glassFrom = from + 0.35;
  const glassTo = to - 0.35;
  const door = Math.min(2.6, width * 0.35);
  const mid = (from + to) / 2;
  put('glass', glassFrom, y + 0.08, -0.02, mid - door / 2, y + FASCIA_FROM, 0.0);
  put('glass', mid + door / 2, y + 0.08, -0.02, glassTo, y + FASCIA_FROM, 0.0);
  put('darkMetal', glassFrom, y, -0.06, glassTo, y + 0.08, 0.04);
  put('darkMetal', glassFrom, y + FASCIA_FROM - 0.06, -0.06, glassTo, y + FASCIA_FROM, 0.04);
  for (const m of [glassFrom, mid - door / 2, mid + door / 2, glassTo]) {
    put('darkMetal', m - 0.04, y, -0.06, m + 0.04, y + FASCIA_FROM, 0.04);
  }
  for (const m of [(glassFrom + mid - door / 2) / 2, (mid + door / 2 + glassTo) / 2]) {
    if (Math.abs(m - mid) > door)
      put('darkMetal', m - 0.03, y + 0.08, -0.05, m + 0.03, y + FASCIA_FROM, 0.03);
  }
  put('fascia', from + 0.35, y + FASCIA_FROM, -0.05, to - 0.35, y + CEILING, 0.1);
  put('lightLine', from + 0.5, y + FASCIA_FROM - 0.0, 0.1, to - 0.5, y + FASCIA_FROM + 0.025, 0.13);
  put('plaster', from, y + CEILING, -0.15, to, y + H - SLAB, 0.05);
}

/** The inside of a unit before its brand fits it out: lit back wall, party walls, ceiling, a table and two racks. */
function unitShell(b: Builder, y: number, r: PlanRect, frontZ: number): void {
  const top = y + CEILING;
  b.span('plaster', r.x0, y, r.z0, r.x0 + 0.2, top, r.z1);
  b.span('plaster', r.x1 - 0.2, y, r.z0, r.x1, top, r.z1);
  b.span('plaster', r.x0, top, r.z0, r.x1, top + 0.05, r.z1);
  const backZ = frontZ < 0 ? r.z0 : r.z1;
  b.span('shopGlow', r.x0 + 0.2, y, backZ - 0.1, r.x1 - 0.2, top, backZ + 0.1);
  const midZ = (frontZ + backZ) / 2;
  for (const t of [0.3, 0.7]) {
    const z = frontZ + (backZ - frontZ) * t;
    b.span('lightLine', r.x0 + 0.8, top - 0.02, z - 0.04, r.x1 - 0.8, top, z + 0.04);
  }
  const cx = (r.x0 + r.x1) / 2;
  b.span('timber', cx - 1.0, y + 0.72, midZ - 0.6, cx + 1.0, y + 0.8, midZ + 0.6);
  b.span('darkMetal', cx - 0.9, y, midZ - 0.5, cx + 0.9, y + 0.72, midZ + 0.5);
  const inward = Math.sign(backZ - frontZ);
  const z0 = Math.min(frontZ + inward * 1.6, backZ - inward * 0.6);
  const z1 = Math.max(frontZ + inward * 1.6, backZ - inward * 0.6);
  for (const x of [r.x0 + 0.5, r.x1 - 0.5]) {
    b.span('darkMetal', x - 0.25, y, z0, x + 0.25, y + 2.4, z0 + 0.05);
    b.span('darkMetal', x - 0.25, y, z1 - 0.05, x + 0.25, y + 2.4, z1);
    for (const h of [0.4, 1.1, 1.8])
      b.span('timber', x - 0.25, y + h, z0, x + 0.25, y + h + 0.04, z1);
  }
}

function units(b: Builder): void {
  for (const unit of MALL_UNITS) {
    const y = mallLevelY(unit.level);
    const r = unitRect(unit);
    if (r.z1 - r.z0 > 30) {
      /* An anchor: its front faces west onto the lift lobby. */
      shopFront(b, y, 'z', r.x0, -SHOPFRONT_Z, SHOPFRONT_Z, -1);
      b.span('plaster', r.x0 - 0.2, y, r.z0, r.x0, y + H - SLAB, -SHOPFRONT_Z);
      b.span('plaster', r.x0 - 0.2, y, SHOPFRONT_Z, r.x0, y + H - SLAB, r.z1);
      b.span('plaster', r.x0, y + CEILING, r.z0, r.x1, y + CEILING + 0.05, r.z1);
      b.span('shopGlow', r.x1 - 0.2, y, r.z0, r.x1, y + CEILING, r.z1);
      for (let z = -9; z <= 9; z += 3)
        b.span(
          'lightLine',
          r.x0 + 1,
          y + CEILING - 0.02,
          z - 0.04,
          r.x1 - 1,
          y + CEILING,
          z + 0.04,
        );
      for (let z = -8; z <= 8; z += 4) {
        b.span('darkMetal', r.x0 + 3, y, z - 0.5, r.x1 - 2, y + 1.8, z + 0.5);
        b.span('timber', r.x0 + 3, y + 1.8, z - 0.5, r.x1 - 2, y + 1.84, z + 0.5);
      }
      continue;
    }
    const frontZ = unit.side === 'south' ? -SHOPFRONT_Z : SHOPFRONT_Z;
    shopFront(b, y, 'x', frontZ, unit.x0, unit.x1, unit.side === 'south' ? 1 : -1);
    unitShell(b, y, r, frontZ);
  }
}

/** The toilet core on every level, and the closed fronts beside the south passage. */
function servicesFabric(b: Builder): void {
  const c = SERVICE_CORE;
  for (const level of PUBLIC_LEVELS) {
    const y = mallLevelY(level);
    const door0 = c.x0 + 2;
    const door1 = door0 + 1.8;
    b.span('stone', c.x0, y, c.z0, door0, y + CEILING, c.z0 + 0.25);
    b.span('stone', door1, y, c.z0, c.x1, y + CEILING, c.z0 + 0.25);
    b.span('stone', door0, y + 2.6, c.z0, door1, y + CEILING, c.z0 + 0.25);
    b.span('plaster', c.x0, y + CEILING, c.z0, c.x1, y + H - SLAB, c.z0 + 0.25);
    /* The short lit corridor behind the opening. */
    b.span('stone', door0 - 0.2, y, c.z0, door0, y + 2.6, c.z0 + 5);
    b.span('stone', door1, y, c.z0, door1 + 0.2, y + 2.6, c.z0 + 5);
    b.span('shopGlow', door0, y, c.z0 + 4.8, door1, y + 2.6, c.z0 + 5);
    b.span('plaster', door0, y + 2.6, c.z0, door1, y + 2.7, c.z0 + 5);
    b.span('lightLine', door0 + 0.85, y + 2.58, c.z0 + 0.5, door0 + 0.95, y + 2.6, c.z0 + 4.5);
  }
  for (const [x0, x1] of [
    [-7.5, SOUTH_PASSAGE.x0],
    [SOUTH_PASSAGE.x1, 7.5],
  ] as const) {
    b.span('stone', x0, 0, -SHOPFRONT_Z - 0.25, x1, CEILING, -SHOPFRONT_Z);
    b.span('plaster', x0, CEILING, -SHOPFRONT_Z - 0.25, x1, H - SLAB, -SHOPFRONT_Z);
  }
  const p = SOUTH_PASSAGE;
  b.span('stone', p.x0 - 0.25, 0, p.z0, p.x0, CEILING, p.z1);
  b.span('stone', p.x1, 0, p.z0, p.x1 + 0.25, CEILING, p.z1);
  b.span('plaster', p.x0, CEILING, p.z0, p.x1, CEILING + 0.05, p.z1);
  for (const x of [-1.2, 0, 1.2])
    b.span('lightLine', x - 0.04, CEILING - 0.02, p.z0 + 0.6, x + 0.04, CEILING, p.z1 - 0.3);
  /* The back rooms beside the entrance hall, closed on the hall side. */
  for (const room of BACK_OF_HOUSE) {
    const z = room.z0 < 0 ? room.z1 : room.z0;
    const t = room.z0 < 0 ? -0.25 : 0.25;
    for (const level of ['g', 'l1'] as const) {
      const y = mallLevelY(level);
      b.span('stone', room.x0, y, z, room.x1, y + H - SLAB, z + t);
    }
  }
}

/** The west front: a double-height glass wall in a dark frame, two door sets, a draught lobby and a canopy. */
function entranceHall(b: Builder): void {
  const x = MALL_FOOTPRINT.x0;
  const hall = ENTRANCE_HALL;
  const glassTop = mallLevelY('l2') - SLAB;
  const doors = [
    [-4.6, -1.4],
    [1.4, 4.6],
  ] as const;
  /* Glass between the door sets and on either side, above the door head the full height. */
  const doorHead = 2.8;
  const panes: [number, number][] = [
    [hall.z0, doors[0][0]],
    [doors[0][1], doors[1][0]],
    [doors[1][1], hall.z1],
  ];
  for (const [z0, z1] of panes) b.span('glass', x - 0.02, 0, z0, x + 0.02, glassTop, z1);
  for (const [z0, z1] of doors) b.span('glass', x - 0.02, doorHead, z0, x + 0.02, glassTop, z1);
  for (let z = hall.z0; z <= hall.z1 + 1e-6; z += 1.5)
    b.span('darkMetal', x - 0.12, 0, z - 0.04, x + 0.08, glassTop, z + 0.04);
  for (const y of [doorHead, 5.6])
    b.span('darkMetal', x - 0.12, y - 0.05, hall.z0, x + 0.08, y + 0.05, hall.z1);
  b.span('darkMetal', x - 0.3, glassTop - 0.2, hall.z0, x + 0.1, glassTop + 0.3, hall.z1);
  /* Stone above the glass, where the cinema lobby is, and either side of the hall. */
  b.span(
    'stone',
    x - 0.4,
    glassTop + 0.3,
    MALL_FOOTPRINT.z0,
    x,
    MALL_ROOF_Y + 0.8,
    MALL_FOOTPRINT.z1,
  );
  b.span('stone', x - 0.4, -SLAB, MALL_FOOTPRINT.z0, x, glassTop + 0.3, hall.z0);
  b.span('stone', x - 0.4, -SLAB, hall.z1, x, glassTop + 0.3, MALL_FOOTPRINT.z1);
  /* The draught lobby: a glass box 3 m deep with the inner doors in line with the outer. */
  const inner = x + 3;
  b.span('matting', x, 0, -5.2, inner, 0.012, 5.2);
  for (const z of [-5.2, -0.2, 0.2, 5.2])
    b.span('glass', x, 0, z - 0.01, inner, doorHead, z + 0.01);
  for (const z of [-5.2, 5.2])
    b.span('darkMetal', x, doorHead - 0.05, z - 0.05, inner, doorHead + 0.05, z + 0.05);
  for (const [z0, z1] of doors) {
    b.span(
      'darkMetal',
      inner - 0.06,
      doorHead - 0.1,
      z0 - 0.1,
      inner + 0.06,
      doorHead + 0.1,
      z1 + 0.1,
    );
    b.span('darkMetal', inner - 0.06, 0, z0 - 0.1, inner + 0.06, doorHead, z0);
    b.span('darkMetal', inner - 0.06, 0, z1, inner + 0.06, doorHead, z1 + 0.1);
    b.span('darkMetal', x - 0.15, doorHead - 0.1, z0 - 0.1, x + 0.15, doorHead + 0.25, z1 + 0.1);
  }
  b.span('glass', inner - 0.01, 0, -5.2, inner + 0.01, doorHead, doors[0][0]);
  b.span('glass', inner - 0.01, 0, doors[0][1], inner + 0.01, doorHead, -0.2);
  b.span('glass', inner - 0.01, 0, 0.2, inner + 0.01, doorHead, doors[1][0]);
  b.span('glass', inner - 0.01, 0, doors[1][1], inner + 0.01, doorHead, 5.2);
  b.span('darkMetal', x, doorHead, -5.2, inner, doorHead + 0.08, 5.2);
  /* The canopy outside: deep, dark, lit from below. */
  b.span('darkMetal', x - 6, 4.6, -10, x, 5.1, 10);
  for (let z = -8.5; z <= 8.5; z += 2.5)
    b.span('lightLine', x - 5.2, 4.58, z - 0.03, x - 0.8, 4.6, z + 0.03);
  for (const z of [-9.6, 9.6]) b.span('darkMetal', x - 5.8, 0, z - 0.15, x - 5.5, 4.6, z + 0.15);
}

/** The south doors at the end of the passage. */
function southFront(b: Builder): void {
  const z = MALL_FOOTPRINT.z0;
  const p = SOUTH_PASSAGE;
  b.span('glass', p.x0, 0, z - 0.02, -1.5, 2.8, z + 0.02);
  b.span('glass', 1.5, 0, z - 0.02, p.x1, 2.8, z + 0.02);
  b.span('darkMetal', p.x0, 2.8, z - 0.12, p.x1, 3.05, z + 0.12);
  for (const x of [p.x0, -1.5, 1.5, p.x1])
    b.span('darkMetal', x - 0.05, 0, z - 0.1, x + 0.05, 2.8, z + 0.1);
  b.span('glass', p.x0, 3.05, z - 0.02, p.x1, CEILING, z + 0.02);
  b.span('matting', p.x0, 0, z, p.x1, 0.012, z + 3);
}

/** The outside walls, seen from the units' backs and the ends. */
function outerWalls(b: Builder): void {
  const f = MALL_FOOTPRINT;
  const top = MALL_ROOF_Y + 0.8;
  b.span('stone', f.x0 - 0.4, -SLAB, f.z0 - 0.4, f.x1 + 0.4, top, f.z0);
  b.span('stone', f.x0 - 0.4, -SLAB, f.z1, f.x1 + 0.4, top, f.z1 + 0.4);
  b.span('stone', f.x1, -SLAB, f.z0, f.x1 + 0.4, top, f.z1);
}

/**
 * An indoor tree's crown: many small lumps of leaves in an open, uneven
 * dome, two greens mixed, placed by a seeded hash so every tree differs
 * and every load draws the same tree.
 */
function crown(b: Builder, cx: number, cz: number, seed: number): void {
  let s = Math.abs(Math.floor(seed * 9301)) % 233280;
  const next = (): number => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = 0; i < 34; i += 1) {
    const angle = next() * Math.PI * 2;
    const reach = Math.sqrt(next()) * 1.9;
    const y = 4.9 + next() * 2.4 - (reach / 1.9) * 0.6;
    const radius = 0.38 + next() * 0.32;
    b.blob(
      next() < 0.55 ? 'leaf' : 'leafDark',
      cx + Math.cos(angle) * reach,
      y,
      cz + Math.sin(angle) * reach,
      radius,
      0.8,
      i,
    );
  }
  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2 + 0.4;
    b.sweep(
      'bark',
      [
        [0, 4.2],
        [1.2, 5.4],
      ],
      { height: 0.07, depth: 0.07 },
      { x: cx, z: cz, rotY: angle },
    );
  }
}

/** Raised stone planters down the spine, each with an indoor tree and a skirt of shrubs. */
function planting(b: Builder): void {
  for (const r of ATRIUM_PLANTERS) {
    const rim = 0.55;
    b.span('stone', r.x0, 0, r.z0, r.x1, rim, r.z0 + 0.3);
    b.span('stone', r.x0, 0, r.z1 - 0.3, r.x1, rim, r.z1);
    b.span('stone', r.x0, 0, r.z0, r.x0 + 0.3, rim, r.z1);
    b.span('stone', r.x1 - 0.3, 0, r.z0, r.x1, rim, r.z1);
    b.span('timber', r.x0 - 0.05, rim, r.z0 - 0.05, r.x1 + 0.05, rim + 0.06, r.z0 + 0.4);
    b.span('timber', r.x0 - 0.05, rim, r.z1 - 0.4, r.x1 + 0.05, rim + 0.06, r.z1 + 0.05);
    b.span('soil', r.x0 + 0.3, 0, r.z0 + 0.3, r.x1 - 0.3, rim - 0.08, r.z1 - 0.3);
    const cx = (r.x0 + r.x1) / 2;
    const cz = (r.z0 + r.z1) / 2;
    b.cylinder('bark', cx, rim - 0.1, cz, 0.16, 4.2, 10);
    b.cylinder('bark', cx + 0.5, rim + 1.6, cz + 0.2, 0.08, 2.6, 8);
    crown(b, cx, cz, r.x0 * 7 + r.z0);
    const span = r.x1 - r.x0 - 1;
    for (let i = 0; i < 6; i += 1) {
      const x = r.x0 + 0.8 + (span * i) / 5;
      b.blob(i % 2 === 0 ? 'leaf' : 'leafDark', x, rim + 0.1, r.z0 + 0.7, 0.38, 0.75, i);
      b.blob(i % 2 === 0 ? 'leafDark' : 'leaf', x + 0.3, rim + 0.1, r.z1 - 0.7, 0.38, 0.75, i + 3);
    }
  }
  /* Planters with grasses along the galleries' glass, every other bay. */
  for (const level of ['l1', 'l2'] as const) {
    const y = mallLevelY(level);
    for (const z of [MALL_VOID.z0 - 2.4, MALL_VOID.z1 + 2.4]) {
      for (const x of [-18.75, 11.25]) {
        b.span('darkMetal', x - 1.2, y, z - 0.4, x + 1.2, y + 0.5, z + 0.4);
        for (let i = 0; i < 4; i += 1) b.blob('leaf', x - 0.9 + i * 0.6, y + 0.55, z, 0.34, 0.9, i);
      }
    }
  }
}

/** Benches on the atrium floor either side of the spine. */
function seating(b: Builder): void {
  for (const x of [-15, 6, 20]) {
    for (const z of [-4.2, 4.2]) {
      b.span('timber', x - 1.2, 0.42, z - 0.3, x + 1.2, 0.48, z + 0.3);
      for (const dx of [-1, 1])
        b.span('darkMetal', x + dx - 0.05, 0, z - 0.25, x + dx + 0.05, 0.42, z + 0.25);
    }
  }
}

/** The car-park lift lobby on P1: stone walls, a dropped ceiling of light lines, doors to the car park. */
function parkingLobby(b: Builder): void {
  const y = mallLevelY('p1');
  const r: PlanRect = { x0: 18, x1: 34, z0: -8, z1: 8 };
  const top = -SLAB;
  let floor: PlanRect[] = [r];
  for (const shaft of liftShafts()) floor = subtractRect(floor, shaft);
  lay(b, 'floor', floor, y - 0.3, y);
  b.span('stone', r.x0 - 0.3, y, r.z0, r.x0, top, r.z1);
  b.span('stone', r.x1, y, r.z0, r.x1 + 0.3, top, r.z1);
  b.span('stone', r.x0, y, r.z1, r.x1, top, r.z1 + 0.3);
  b.span('stone', r.x0, y, r.z0 - 0.3, 27, top, r.z0);
  b.span('stone', 32, y, r.z0 - 0.3, r.x1, top, r.z0);
  b.span('stone', 27, y + 2.6, r.z0 - 0.3, 32, top, r.z0);
  /* Frosted doors to the car park. */
  b.span('shopGlow', 27, y, r.z0 - 0.4, 32, y + 2.6, r.z0 - 0.3);
  for (const x of [27, 29.5, 32])
    b.span('darkMetal', x - 0.05, y, r.z0 - 0.35, x + 0.05, y + 2.6, r.z0 - 0.15);
  const ceiling = y + 3.2;
  b.span('plaster', r.x0, ceiling, r.z0, r.x1, top, r.z1);
  for (let z = r.z0 + 2; z < r.z1; z += 2.5)
    b.span('lightLine', r.x0 + 1, ceiling - 0.02, z - 0.04, r.x1 - 1, ceiling, z + 0.04);
}

/** The lifts' glass shafts and their steel frames, P1 to above the roof line. */
function liftShaftsFabric(b: Builder): void {
  const bottom = mallLevelY('p1') - 1.2;
  const top = MALL_ROOF_Y - SLAB;
  for (const lift of MALL_LIFTS) {
    const hx = MALL_LIFT.shaftDepth / 2;
    const hz = MALL_LIFT.shaftWidth / 2;
    for (const [dx, dz] of [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ] as const) {
      b.span(
        'darkMetal',
        lift.x + dx * hx - 0.08,
        bottom,
        lift.z + dz * hz - 0.08,
        lift.x + dx * hx + 0.08,
        top,
        lift.z + dz * hz + 0.08,
      );
    }
    /* Back and sides glazed full height; the door side between landings. */
    b.span('glass', lift.x - hx, bottom, lift.z - hz, lift.x - hx + 0.02, top, lift.z + hz);
    b.span('glass', lift.x - hx, bottom, lift.z - hz, lift.x + hx, top, lift.z - hz + 0.02);
    b.span('glass', lift.x - hx, bottom, lift.z + hz - 0.02, lift.x + hx, top, lift.z + hz);
    const doorX = lift.x + lift.doorsFace * hx;
    for (const stop of lift.stops) {
      const y = mallLevelY(stop);
      b.span('glass', doorX - 0.01, y + 2.5, lift.z - hz, doorX + 0.01, y + H - 0.02, lift.z + hz);
      b.span('darkMetal', doorX - 0.1, y + 2.4, lift.z - hz, doorX + 0.1, y + 2.5, lift.z + hz);
      b.span(
        'steel',
        doorX - 0.08,
        y,
        lift.z - hz,
        doorX + 0.08,
        y + 2.4,
        lift.z - MALL_LIFT.doorWidth / 2 - 0.02,
      );
      b.span(
        'steel',
        doorX - 0.08,
        y,
        lift.z + MALL_LIFT.doorWidth / 2 + 0.02,
        doorX + 0.08,
        y + 2.4,
        lift.z + hz,
      );
      b.span(
        'steel',
        doorX,
        y - 0.01,
        lift.z - MALL_LIFT.doorWidth / 2,
        doorX + lift.doorsFace * 0.25,
        y + 0.005,
        lift.z + MALL_LIFT.doorWidth / 2,
      );
    }
    for (let y = bottom; y <= top; y += H) {
      b.span(
        'darkMetal',
        lift.x - hx,
        y - 0.06,
        lift.z - hz,
        lift.x + hx,
        y + 0.06,
        lift.z - hz + 0.1,
      );
      b.span(
        'darkMetal',
        lift.x - hx,
        y - 0.06,
        lift.z + hz - 0.1,
        lift.x + hx,
        y + 0.06,
        lift.z + hz,
      );
    }
    b.span(
      'darkMetal',
      lift.x - hx - 0.1,
      top - 0.6,
      lift.z - hz - 0.1,
      lift.x + hx + 0.1,
      top,
      lift.z + hz + 0.1,
    );
  }
}

/** Lay the whole fixed fabric of the mall into a builder. */
export function buildMallShell(b: Builder): void {
  for (const level of PUBLIC_LEVELS) {
    floors(b, level);
    slabEdges(b, level);
    ceilings(b, level);
  }
  roofAndSkylight(b);
  columns(b);
  units(b);
  servicesFabric(b);
  entranceHall(b);
  southFront(b);
  outerWalls(b);
  planting(b);
  seating(b);
  parkingLobby(b);
  liftShaftsFabric(b);
}
