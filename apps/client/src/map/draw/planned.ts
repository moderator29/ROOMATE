/**
 * The districts that are laid out and not built, sketched.
 *
 * The plan says where each one is, how big, and what it is like
 * (`DistrictPlot.character`), and that is all it says. So the map draws a
 * sketch: buildings of the right size and spacing for that character, inside
 * the plot and nowhere else, in the pale of an architect's model. Nothing in
 * a sketch is a place, has a name or can be pressed. When a district is built
 * and joins `KIT_DISTRICTS`, its sketch is not drawn at all.
 */

import type { DistrictCharacter, DistrictPlot } from '@roomate/content';
import { blob, boxOf, lineGap, pickFrom, rollFrom, roundedBox } from './shapes.ts';
import type {
  CityPoint,
  DrawnArea,
  DrawnRoad,
  DrawnSolid,
  DrawnTree,
  SolidShape,
} from './types.ts';

export interface Sketch {
  readonly solids: readonly DrawnSolid[];
  readonly areas: readonly DrawnArea[];
  readonly roads: readonly DrawnRoad[];
  readonly trees: readonly DrawnTree[];
}

/** The roofs a district is known by from above, before its name is read. */
export const ROOFS: Readonly<Record<DistrictCharacter, readonly string[]>> = {
  'high-street': [],
  'towers-and-plazas': [],
  airport: [],
  'transport-hub': ['#e3b04a', '#edc97c'],
  nightlife: ['#7a55c9', '#9a78dd', '#5f45a8'],
  'pedestrian-retail': ['#e27ba4', '#f09cbc'],
  'old-town': ['#a94f38', '#bf6a4c', '#8f4634'],
  'park-and-lake': ['#c98a4b'],
  waterfront: ['#2f93bd', '#e8efe9', '#5fb4d3'],
  'family-homes': ['#e0713f', '#ea8d58', '#d65f3a'],
  'hillside-homes': ['#f4f6f5', '#dfe8e8'],
  'gated-villas': ['#d8a24a', '#e4b866'],
};

/** Whether something this big, here, stays clear of roads, water and real places. */
export type Clear = (x: number, z: number, margin: number) => boolean;

interface Pen {
  readonly plot: DistrictPlot;
  readonly roll: () => number;
  readonly clear: Clear;
  readonly solids: DrawnSolid[];
  readonly areas: DrawnArea[];
  readonly roads: DrawnRoad[];
  readonly trees: DrawnTree[];
  /** How far its streets wander from straight, metres, and where each wave starts. */
  readonly bend: number;
  readonly phase: readonly [number, number];
}

const WAVE = { x: 58, z: 66 } as const;

/** A point of the sketch's own grid, where its wandering streets really put it. */
const bent = (pen: Pen, x: number, z: number): CityPoint => ({
  x: x + Math.sin(z / WAVE.z + pen.phase[0]) * pen.bend,
  z: z + Math.sin(x / WAVE.x + pen.phase[1]) * pen.bend,
});

/** The turn a street has at a point of the grid, for the houses that face it. */
const turnAt = (pen: Pen, x: number): number =>
  -Math.atan((pen.bend / WAVE.x) * Math.cos(x / WAVE.x + pen.phase[1]));

/** 0 in the middle of a plot, 1 on the round edge that just touches its sides. */
const outness = (plot: DistrictPlot, x: number, z: number): number =>
  Math.hypot(
    (x - plot.centre.x) / (plot.size.width / 2),
    (z - plot.centre.z) / (plot.size.depth / 2),
  );

/** Whether a building stands here: always in the middle, seldom at the edge. */
const settled = (pen: Pen, x: number, z: number): boolean =>
  pen.roll() > Math.max(0, outness(pen.plot, x, z) - 0.7) / 0.42;

interface Block {
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly shape?: SolidShape;
  readonly out?: number;
  readonly base?: number;
}

const between = (pen: Pen, from: number, to: number): number => from + pen.roll() * (to - from);

/** Metres kept inside the plot's own edge. */
const EDGE = 9;

function inside(plot: DistrictPlot, x: number, z: number, margin: number): boolean {
  return (
    Math.abs(x - plot.centre.x) < plot.size.width / 2 - margin &&
    Math.abs(z - plot.centre.z) < plot.size.depth / 2 - margin
  );
}

function build(pen: Pen, gridX: number, gridZ: number, block: Block): boolean {
  const reach = Math.max(block.width, block.depth) / 2;
  const { x, z } = bent(pen, gridX, gridZ);
  if (!inside(pen.plot, gridX, gridZ, reach + 2) || !pen.clear(x, z, reach)) return false;
  pen.solids.push({
    id: `${pen.plot.id}/sketch-${String(pen.solids.length)}`,
    group: null,
    place: null,
    district: pen.plot.id,
    x,
    z,
    width: block.width,
    depth: block.depth,
    out: (block.out ?? 0) + turnAt(pen, gridX),
    base: block.base ?? 0,
    height: block.height,
    floors: Math.max(1, Math.round(block.height / 3.2)),
    shape: block.shape ?? 'box',
    face: 'plain',
    wall: '#f6f2e9',
    roof: pickFrom(ROOFS[pen.plot.character], pen.roll(), '#ffffff'),
    shop: null,
    state: 'planned',
    rank: 'fill',
  });
  return true;
}

function plant(
  pen: Pen,
  gridX: number,
  gridZ: number,
  r: number,
  kind: DrawnTree['kind'] = 'round',
): void {
  const { x, z } = bent(pen, gridX, gridZ);
  if (!inside(pen.plot, gridX, gridZ, r) || !pen.clear(x, z, r * 0.6)) return;
  pen.trees.push({ x, z, r, kind, tone: pen.roll(), state: 'planned' });
}

function lane(pen: Pen, points: readonly CityPoint[], width = 7, path = false): void {
  pen.roads.push({
    id: `${pen.plot.id}/lane-${String(pen.roads.length)}`,
    name: null,
    rank: path ? 'path' : 'lane',
    points,
    width,
    pavement: path ? 0 : 1.6,
    state: 'planned',
    district: pen.plot.id,
    drivable: false,
  });
}

function area(pen: Pen, kind: DrawnArea['kind'], ring: readonly CityPoint[]): void {
  pen.areas.push({
    id: `${pen.plot.id}/${kind}-${String(pen.areas.length)}`,
    kind,
    ring,
    state: 'planned',
    district: pen.plot.id,
  });
}

const edges = (plot: DistrictPlot) => ({
  minX: plot.centre.x - plot.size.width / 2,
  maxX: plot.centre.x + plot.size.width / 2,
  minZ: plot.centre.z - plot.size.depth / 2,
  maxZ: plot.centre.z + plot.size.depth / 2,
});

/** A straight street of the grid, bent, and stopped where the houses thin out. */
function street(pen: Pen, from: CityPoint, to: CityPoint): void {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 10);
  const end = 0.86 + pen.roll() * 0.18;
  const points: CityPoint[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const x = from.x + ((to.x - from.x) * k) / steps;
    const z = from.z + ((to.z - from.z) * k) / steps;
    if (outness(pen.plot, x, z) < end) points.push(bent(pen, x, z));
  }
  if (points.length > 2) lane(pen, points);
}

/** Streets both ways, with a run of buildings along each side of every east-west one. */
function terraces(
  pen: Pen,
  options: {
    readonly rows: number;
    readonly columns: number;
    readonly set: number;
    readonly step: readonly [number, number];
    readonly make: () => Block;
    readonly tree: number;
  },
): void {
  const { minX, maxX, minZ, maxZ } = edges(pen.plot);
  const rowGap = (maxZ - minZ) / options.rows;
  const columnGap = (maxX - minX) / options.columns;
  for (let k = 0; k < options.rows; k += 1) {
    const z = minZ + rowGap * (k + 0.5);
    street(pen, { x: minX + EDGE, z }, { x: maxX - EDGE, z });
  }
  for (let k = 1; k < options.columns; k += 1) {
    const x = minX + columnGap * k;
    street(pen, { x, z: minZ + rowGap / 2 }, { x, z: maxZ - rowGap / 2 });
  }
  for (let k = 0; k < options.rows; k += 1) {
    const z = minZ + rowGap * (k + 0.5);
    for (const side of [-1, 1] as const) {
      let x = minX + EDGE + 4;
      while (x < maxX - EDGE) {
        const block = options.make();
        const at = x + block.width / 2;
        const crossing = Math.abs(((at - minX + columnGap / 2) % columnGap) - columnGap / 2);
        const front = z + side * (options.set + block.depth / 2);
        const room = crossing > block.width / 2 + 5 || options.columns === 1;
        if (settled(pen, at, front) && room)
          build(pen, at, front, { ...block, out: side === 1 ? Math.PI : 0 });
        if (pen.roll() < options.tree)
          plant(
            pen,
            at + block.width * 0.6,
            z + side * (options.set - 2.5),
            between(pen, 2.6, 3.8),
          );
        x += block.width + between(pen, options.step[0], options.step[1]);
      }
    }
  }
}

function family(pen: Pen): void {
  terraces(pen, {
    rows: 5,
    columns: 3,
    set: 11,
    step: [6, 10],
    tree: 0.8,
    make: () => ({
      width: between(pen, 10, 13),
      depth: between(pen, 8, 10),
      height: between(pen, 5.5, 7),
      shape: 'gable',
    }),
  });
  scatter(pen, 90, [2.8, 4.4], 'round');
}

function hillside(pen: Pen): void {
  terraces(pen, {
    rows: 4,
    columns: 2,
    set: 11,
    step: [9, 15],
    tree: 0.7,
    make: () => ({
      width: between(pen, 14, 20),
      depth: between(pen, 10, 13),
      height: between(pen, 6, 9.5),
    }),
  });
  scatter(pen, 90, [3, 4.6], 'tall');
}

function villas(pen: Pen): void {
  const { minX, maxX, minZ, maxZ } = edges(pen.plot);
  const columns = 3;
  const rows = 3;
  const w = (maxX - minX) / columns;
  const d = (maxZ - minZ) / rows;
  for (let i = 0; i < columns; i += 1) {
    for (let j = 0; j < rows; j += 1) {
      const x = minX + w * (i + 0.5);
      const z = minZ + d * (j + 0.5);
      /* An estate has no square corners either. */
      if (i !== 1 && j !== 1 && pen.roll() < 0.4) continue;
      if (!pen.clear(x, z, 16)) continue;
      area(pen, 'park', roundedBox(boxOf(x, z, w - 18, d - 18), 7));
      build(pen, x - 8, z - 8, { width: 30, depth: 17, height: 8 });
      build(pen, x + 14, z + 1, { width: 13, depth: 20, height: 5 });
      area(pen, 'water', roundedBox(boxOf(x - 9, z + 17, 20, 9), 3));
      for (let k = 0; k < 6; k += 1)
        plant(pen, x - w / 2 + 14 + k * ((w - 28) / 5), z + d / 2 - 12, 3.2, 'tall');
    }
  }
  for (let k = 1; k < rows; k += 1)
    street(pen, { x: minX + EDGE, z: minZ + d * k }, { x: maxX - EDGE, z: minZ + d * k });
  scatter(pen, 60, [3, 4.4], 'tall');
}

function oldTown(pen: Pen): void {
  terraces(pen, {
    rows: 5,
    columns: 5,
    set: 6,
    step: [0.4, 1.6],
    tree: 0.12,
    make: () => {
      const gable = pen.roll() < 0.62;
      return {
        width: between(pen, 8, 15),
        depth: between(pen, 11, 14),
        height: between(pen, 8, 14),
        shape: gable ? 'gable' : 'box',
      };
    },
  });
}

function nightlife(pen: Pen): void {
  terraces(pen, {
    rows: 3,
    columns: 4,
    set: 8,
    step: [0.6, 3],
    tree: 0.15,
    make: () => ({
      width: between(pen, 13, 21),
      depth: between(pen, 14, 18),
      height: between(pen, 11, 30),
    }),
  });
}

function promenade(pen: Pen): void {
  const { minX, maxX } = edges(pen.plot);
  const { z } = pen.plot.centre;
  area(pen, 'square', roundedBox({ minX: minX + 6, maxX: maxX - 6, minZ: z - 8, maxZ: z + 8 }, 5));
  for (const side of [-1, 1] as const) {
    let x = minX + 9;
    while (x < maxX - 10) {
      const width = between(pen, 9, 13);
      build(pen, x + width / 2, z + side * 16.5, {
        width,
        depth: 13,
        height: between(pen, 9, 15),
        out: side === 1 ? Math.PI : 0,
      });
      x += width + 0.8;
    }
  }
  for (let x = minX + 14; x < maxX - 10; x += 13) plant(pen, x, z, 2.6);
}

function park(pen: Pen): void {
  const { minX, maxX, minZ, maxZ } = edges(pen.plot);
  const { x, z } = pen.plot.centre;
  area(pen, 'park', blob(x, z, (maxX - minX) * 0.48, (maxZ - minZ) * 0.47, 0.16, pen.roll));
  area(pen, 'water', blob(x - 62, z - 34, 58, 34, 0.24, pen.roll));
  const loop = blob(x, z, (maxX - minX) * 0.41, (maxZ - minZ) * 0.38, 0.1, pen.roll);
  const first = loop[0];
  lane(pen, first === undefined ? loop : [...loop, first], 4, true);
  build(pen, x + 48, z - 42, { width: 12, depth: 12, height: 5, shape: 'dome' });
  build(pen, x + 92, z + 34, { width: 22, depth: 10, height: 5, shape: 'gable' });
  scatter(pen, 150, [3.4, 5.6], 'round');
}

function harbour(pen: Pen): void {
  const { minX, maxX, maxZ } = edges(pen.plot);
  area(
    pen,
    'beach',
    blob((minX + maxX) / 2 + 6, maxZ - 42, (maxX - minX) * 0.36, 24, 0.24, pen.roll),
  );
  for (let x = minX + 18; x < maxX - 20; x += 17)
    build(pen, x, pen.plot.centre.z - 82, {
      width: 13,
      depth: 16,
      height: between(pen, 7, 9),
      shape: 'gable',
    });
  for (let x = minX + 18; x < maxX - 20; x += 24) plant(pen, x, maxZ - 63, 3.2, 'tall');
}

function hub(pen: Pen): void {
  const { x, z } = pen.plot.centre;
  build(pen, x + 34, z - 58, { width: 26, depth: 22, height: 24 });
  build(pen, x + 34, z + 58, { width: 30, depth: 20, height: 16 });
  build(pen, x + 2, z + 66, { width: 20, depth: 16, height: 10 });
}

/** Trees dropped wherever there is room for one. */
function scatter(
  pen: Pen,
  tries: number,
  size: readonly [number, number],
  kind: DrawnTree['kind'],
): void {
  const { minX, maxX, minZ, maxZ } = edges(pen.plot);
  for (let k = 0; k < tries; k += 1) {
    const x = between(pen, minX + 6, maxX - 6);
    const z = between(pen, minZ + 6, maxZ - 6);
    const r = between(pen, size[0], size[1]);
    const free = (thing: { readonly x: number; readonly z: number }, reach: number): boolean =>
      Math.abs(thing.x - x) > reach || Math.abs(thing.z - z) > reach;
    const clearOfHouses = pen.solids.every((s) => free(s, Math.max(s.width, s.depth) / 2 + r));
    const clearOfLanes = pen.roads.every((road) => lineGap(road.points, x, z) > road.width / 2 + r);
    if (clearOfHouses && clearOfLanes && pen.trees.every((tree) => free(tree, r)))
      plant(pen, x, z, r, kind);
  }
}

const DRAW: Readonly<Record<DistrictCharacter, (pen: Pen) => void>> = {
  'high-street': () => undefined,
  'towers-and-plazas': () => undefined,
  airport: () => undefined,
  'transport-hub': hub,
  nightlife,
  'pedestrian-retail': promenade,
  'old-town': oldTown,
  'park-and-lake': park,
  waterfront: harbour,
  'family-homes': family,
  'hillside-homes': hillside,
  'gated-villas': villas,
};

/** How far each kind of district's streets wander. A park's paths and a mall's walk do their own. */
const BEND: Partial<Readonly<Record<DistrictCharacter, number>>> = {
  'family-homes': 9,
  'hillside-homes': 11,
  'old-town': 7,
  nightlife: 5,
  'gated-villas': 5,
};

export function sketchOf(plot: DistrictPlot, clear: Clear): Sketch {
  const roll = rollFrom(`sketch:${plot.id}`);
  const pen: Pen = {
    plot,
    roll,
    clear,
    solids: [],
    areas: [],
    roads: [],
    trees: [],
    bend: BEND[plot.character] ?? 0,
    phase: [roll() * Math.PI * 2, roll() * Math.PI * 2],
  };
  DRAW[plot.character](pen);
  return pen;
}
