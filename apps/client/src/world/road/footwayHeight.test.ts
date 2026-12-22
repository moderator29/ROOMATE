/**
 * The height the game stands people at, held to the pavement it draws. Every
 * point is checked against the highest drawn triangle under it.
 */

import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { KERB, PAVEMENT, ROAD_CLASSES, type RoadClassId, type RoadNetwork } from '@roomate/content';
import { footwayHeight } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { buildRoadGeometry } from './buildRoad.ts';
import { districtRoadNetwork } from './districtNetwork.ts';
import { kerbHeightAt, layoutRoads, type KerbRun, type RoadLayout } from './layout.ts';

/**
 * Tower Quay's roads, as its lane has drawn them (`TOWER_QUAY_ROADS`): two
 * wide roads with a planted median, crossed by shopping streets. Copied here
 * because that district is not on this branch yet; read the real one when it is.
 */
const TOWER_QUAY: RoadNetwork = {
  id: 'tower-quay-roads',
  seed: 'tower-quay',
  nodes: [
    { id: 'tq-west', x: -210, z: 20, control: 'end' },
    { id: 'tq-plumb', x: -40, z: 20, control: 'signals', box: true },
    { id: 'tq-halyard', x: 50, z: 20, control: 'signals' },
    { id: 'tq-east', x: 210, z: 20, control: 'end' },
    { id: 'tq-plumb-quay', x: -40, z: -30, control: 'end' },
    { id: 'tq-plumb-south', x: -40, z: 150, control: 'end' },
    { id: 'tq-halyard-quay', x: 50, z: -30, control: 'end' },
    { id: 'tq-halyard-south', x: 50, z: 150, control: 'end' },
  ],
  segments: (
    [
      ['quay-street-west', 'main', 'tq-west', 'tq-plumb', 96, 'zebra'],
      ['quay-street-mid', 'main', 'tq-plumb', 'tq-halyard', 30, 'signal'],
      ['quay-street-east', 'main', 'tq-halyard', 'tq-east', 40, 'zebra'],
      ['plumb-lane-quay', 'commercial', 'tq-plumb', 'tq-plumb-quay', null, 'zebra'],
      ['plumb-lane-south', 'commercial', 'tq-plumb', 'tq-plumb-south', 50, 'zebra'],
      ['halyard-street-quay', 'commercial', 'tq-halyard', 'tq-halyard-quay', null, 'zebra'],
      ['halyard-street-south', 'commercial', 'tq-halyard', 'tq-halyard-south', 46, 'zebra'],
    ] as const
  ).map(([id, classId, from, to, along, kind]) => ({
    id,
    classId,
    from,
    to,
    via: [],
    crossings: along === null ? [] : [{ along, kind }],
  })),
};

/** One straight road of each class with a zebra half way, so every section is tried. */
const ofClass = (classId: RoadClassId): RoadNetwork => ({
  id: `one-${classId}`,
  seed: 'one',
  nodes: [
    { id: 'a', x: -60, z: 0, control: 'end' },
    { id: 'b', x: 60, z: 0, control: 'end' },
  ],
  segments: [
    { id: 'ab', classId, from: 'a', to: 'b', via: [], crossings: [{ along: 60, kind: 'zebra' }] },
  ],
});

/** The top of whatever the kit draws at a point, or null where it draws nothing. */
function drawnTop(layout: RoadLayout): (x: number, z: number) => number | null {
  const parts = buildRoadGeometry(layout);
  const cells = new Map<string, number[][]>();
  const shown: readonly BufferGeometry[] = [
    ...(parts.asphalt ?? []),
    ...(parts.gutter ?? []),
    ...(parts.kerb ?? []),
    ...(parts.paving ?? []),
    ...(parts.tactile ?? []),
    ...(parts.verge ?? []),
  ];
  for (const geometry of shown) {
    const at = geometry.getAttribute('position');
    const index = geometry.getIndex();
    const count = index === null ? at.count : index.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const t: number[] = [];
      for (let c = 0; c < 3; c += 1) {
        const v = index === null ? i + c : index.getX(i + c);
        t.push(at.getX(v), at.getY(v), at.getZ(v));
      }
      const [ax = 0, , az = 0, bx = 0, , bz = 0, cx = 0, , cz = 0] = t;
      for (let gx = Math.floor(Math.min(ax, bx, cx)); gx <= Math.max(ax, bx, cx); gx += 1) {
        for (let gz = Math.floor(Math.min(az, bz, cz)); gz <= Math.max(az, bz, cz); gz += 1) {
          const key = `${String(gx)}:${String(gz)}`;
          const list = cells.get(key);
          if (list === undefined) cells.set(key, [t]);
          else list.push(t);
        }
      }
    }
  }
  return (x, z) => {
    let top: number | null = null;
    for (const t of cells.get(`${String(Math.floor(x))}:${String(Math.floor(z))}`) ?? []) {
      const [ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, cx = 0, cy = 0, cz = 0] = t;
      const area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(area) < 1e-9) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / area;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const y = u * ay + v * by + (1 - u - v) * cy;
      if (top === null || y > top) top = y;
    }
    return top;
  };
}

/**
 * The one place the kit and the height differ, up to 9 cm for the 0.9 m before
 * a drop: on the way down to a crossing the kit leaves the grass standing level
 * beside the falling kerb, and on the way up it paves it. The height treats the
 * two sides alike, as a path.
 */
function onGrassRamp(run: KerbRun, s: number, back: number): boolean {
  if (run.verge <= 0 || back <= KERB.width || back >= KERB.width + run.verge) return false;
  return run.drops.some((d) => s >= d.from - KERB.dropRamp && s <= d.from + 1e-6);
}

/** Points along every kerb: on the road, on the stone, across the footway. */
function* places(layout: RoadLayout): Generator<readonly [number, number, string]> {
  for (const run of layout.kerbs) {
    const deep = KERB.width + run.verge + run.pavement;
    for (let k = 1; k < run.points.length; k += 1) {
      const a = run.points[k - 1];
      const b = run.points[k];
      if (a === undefined || b === undefined) continue;
      const long = Math.hypot(b.x - a.x, b.z - a.z);
      if (long < 0.05) continue;
      const side = run.outward[k];
      if (side === undefined) continue;
      let nx = -(b.z - a.z) / long;
      let nz = (b.x - a.x) / long;
      if (nx * side.x + nz * side.z < 0) {
        nx = -nx;
        nz = -nz;
      }
      const steps = Math.max(1, Math.round(long / 0.7));
      for (let i = 0; i < steps; i += 1) {
        const t = (i + 0.5) / steps;
        const s = (run.s[k - 1] ?? 0) + long * t;
        for (const back of [-1.5, -0.5, 0.15, 0.6, deep * 0.35, deep * 0.6, deep - 0.25]) {
          if (onGrassRamp(run, s, back)) continue;
          const x = a.x + (b.x - a.x) * t + nx * back;
          const z = a.z + (b.z - a.z) * t + nz * back;
          yield [x, z, `${run.id} at ${back.toFixed(2)} behind`];
        }
      }
    }
  }
}

/** Bottom of the road's camber, and the gutter: the road is not dead flat. */
const CLOSE_M = 0.03;

const NETWORKS: readonly (readonly [string, RoadNetwork])[] = [
  ['Market Row', districtRoadNetwork(MARKET_ROW_LAYOUT)],
  ['Tower Quay', TOWER_QUAY],
  ...(Object.keys(ROAD_CLASSES) as RoadClassId[]).map(
    (id) => [`one ${id} road`, ofClass(id)] as const,
  ),
];

describe('the height of the pavement', () => {
  it.each(NETWORKS)('is where the kit draws it: %s', (_name, network) => {
    const layout = layoutRoads(network);
    const height = footwayHeight(layout);
    const top = drawnTop(layout);
    const wrong: string[] = [];
    let tried = 0;
    for (const [x, z, where] of places(layout)) {
      const drawn = top(x, z);
      if (drawn === null) continue;
      tried += 1;
      const said = height(x, z);
      if (Math.abs(said - drawn) > CLOSE_M) {
        wrong.push(
          `${where} (${x.toFixed(2)}, ${z.toFixed(2)}): said ${said.toFixed(3)}, drawn ${drawn.toFixed(3)}`,
        );
      }
    }
    expect(tried).toBeGreaterThan(500);
    expect(
      wrong.length,
      `${String(wrong.length)} of ${String(tried)}\n${wrong.slice(0, 25).join('\n')}`,
    ).toBe(0);
  });

  const row = layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT));

  /** A point `back` metres behind a kerb, `s` along it. */
  function behind(layout: RoadLayout, id: string, s: number, back: number): number {
    const run = layout.kerbs.find((r) => r.id === id);
    if (run === undefined) throw new Error(`no kerb ${id}`);
    const k = run.s.findIndex((v) => v >= s);
    const a = run.points[k - 1];
    const b = run.points[k];
    const out = run.outward[k];
    if (a === undefined || b === undefined || out === undefined) throw new Error('off the kerb');
    const t = (s - (run.s[k - 1] ?? 0)) / ((run.s[k] ?? 0) - (run.s[k - 1] ?? 0));
    return footwayHeight(layout)(
      a.x + (b.x - a.x) * t + out.x * back,
      a.z + (b.z - a.z) * t + out.z * back,
    );
  }

  const crossed = row.kerbs.find((r) => !r.island && r.drops.some((d) => d.kind === 'crossing'));

  it('is a full step up from the road on an ordinary pavement', () => {
    const run = row.kerbs.find((r) => !r.island && r.drops.length === 0 && (r.s.at(-1) ?? 0) > 6);
    expect(run).toBeDefined();
    if (run === undefined) return;
    const mid = (run.s.at(-1) ?? 0) / 2;
    expect(behind(row, run.id, mid, 2)).toBeCloseTo(KERB.height, 5);
    expect(behind(row, run.id, mid, 0.15)).toBeCloseTo(KERB.height, 5);
    expect(behind(row, run.id, mid, -1)).toBe(0);
  });

  it('falls to the road at a crossing, and climbs again behind it', () => {
    expect(crossed).toBeDefined();
    const drop = crossed?.drops.find((d) => d.kind === 'crossing');
    if (crossed === undefined || drop === undefined) return;
    const mid = (drop.from + drop.to) / 2;
    const deep = KERB.width + crossed.verge + crossed.pavement;
    const [front, half, back] = [0.15, deep / 2, deep - 0.02].map((b) =>
      behind(row, crossed.id, mid, b),
    );
    expect(front).toBeCloseTo(kerbHeightAt(crossed, mid), 5);
    expect(front).toBeCloseTo(KERB.droppedHeight, 5);
    expect(half).toBeGreaterThan(front ?? 1);
    expect(half).toBeLessThan(back ?? 0);
    expect(back).toBeCloseTo(KERB.height, 2);
  });

  it('is raised on the refuge in the middle of a wide road, and only there', () => {
    const layout = layoutRoads(TOWER_QUAY);
    const islands = layout.kerbs.filter((r) => r.island);
    expect(islands.length).toBeGreaterThan(0);
    for (const run of islands) {
      const long = run.s.at(-1) ?? 0;
      expect(behind(layout, run.id, long / 2, 0.15)).toBeCloseTo(KERB.height, 5);
      expect(behind(layout, run.id, long / 2, 0.6)).toBeCloseTo(
        KERB.height - PAVEMENT.vergeDrop,
        5,
      );
      expect(behind(layout, run.id, long / 2, -1)).toBe(0);
    }
  });

  it('is nought in the middle of a junction and far from any road', () => {
    expect(footwayHeight(layoutRoads(TOWER_QUAY))(-40, 20)).toBe(0);
    expect(footwayHeight(row)(9999, 9999)).toBe(0);
  });

  it('is worked out once for each layout', () => {
    expect(footwayHeight(row)).toBe(footwayHeight(row));
  });
});
