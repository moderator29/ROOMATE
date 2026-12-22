/**
 * The city between its districts: houses along the avenues, side streets off
 * them, small parks in the gaps, all thinning out towards the country.
 *
 * It is scenery and nothing more. The plan lays the avenues and says nothing
 * of what stands on them, so nothing here has a name, a district or a pin, and
 * nothing can be pressed. It gives the roads their reason and lets the
 * districts read as parts of one place.
 */

import type { DistrictPlot } from '@roomate/content';
import { mix } from './colours.ts';
import { ROOFS, type Clear, type Sketch } from './planned.ts';
import { blob, pickFrom, rollFrom } from './shapes.ts';
import type { CityPoint, DrawnArea, DrawnRoad, DrawnSolid, DrawnTree } from './types.ts';

/** The middle of the city, and how far out it is still a city. */
const HEART = { x: 60, z: -60 } as const;
const REACH = { full: 380, none: 860 } as const;

/** 1 where the city is thick, 0 in the country. */
export function cityness(x: number, z: number): number {
  const out = Math.hypot(x - HEART.x, (z - HEART.z) * 0.86);
  const t = Math.max(0, Math.min(1, (REACH.none - out) / (REACH.none - REACH.full)));
  return t * t * (3 - 2 * t);
}

const FRONT_STEP = 15.5;
const SIDE_STREET_EVERY = 5;
/** Metres kept between two houses, beyond their own halves. */
const PARTY_GAP = 1.5;
const WALLS = ['#efe4d2', '#e6d3c0', '#d9dcd6', '#ecdcc0', '#dfd0c4'] as const;
const PLAIN_ROOFS = ['#8d6f62', '#7c7f8a', '#a07a62', '#6f7b80', '#9a6455'] as const;

interface Standing {
  readonly x: number;
  readonly z: number;
  readonly reach: number;
}

const CELL_M = 40;

/** What stands where, in squares, so a new house only asks its neighbours. */
class Crowd {
  private readonly cells = new Map<string, Standing[]>();

  add(thing: Standing): void {
    const key = `${String(Math.floor(thing.x / CELL_M))},${String(Math.floor(thing.z / CELL_M))}`;
    const cell = this.cells.get(key);
    if (cell === undefined) this.cells.set(key, [thing]);
    else cell.push(thing);
  }

  free(x: number, z: number, reach: number): boolean {
    const i = Math.floor(x / CELL_M);
    const j = Math.floor(z / CELL_M);
    for (let a = -1; a <= 1; a += 1)
      for (let b = -1; b <= 1; b += 1)
        for (const thing of this.cells.get(`${String(i + a)},${String(j + b)}`) ?? [])
          if (Math.hypot(thing.x - x, thing.z - z) < thing.reach + reach) return false;
    return true;
  }
}

interface Step extends CityPoint {
  readonly dx: number;
  readonly dz: number;
}

/** Points along a line every `step` metres, each with the way the line runs there. */
function walk(points: readonly CityPoint[], step: number): readonly Step[] {
  const out: Step[] = [];
  let left = step / 2;
  for (let k = 0; k + 1 < points.length; k += 1) {
    const a = points[k];
    const b = points[k + 1];
    if (a === undefined || b === undefined) continue;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (length === 0) continue;
    const dx = (b.x - a.x) / length;
    const dz = (b.z - a.z) / length;
    while (left < length) {
      out.push({ x: a.x + dx * left, z: a.z + dz * left, dx, dz });
      left += step;
    }
    left -= length;
  }
  return out;
}

export interface SuburbInput {
  readonly avenues: readonly DrawnRoad[];
  readonly plots: readonly DistrictPlot[];
  /** Everything already drawn, which no house may touch. */
  readonly solids: readonly DrawnSolid[];
  readonly roads: readonly DrawnRoad[];
  readonly clear: Clear;
}

export function suburbs({ avenues, plots, solids, roads, clear }: SuburbInput): Sketch {
  const roll = rollFrom('riverside-suburbs');
  const crowd = new Crowd();
  for (const solid of solids)
    crowd.add({ x: solid.x, z: solid.z, reach: Math.max(solid.width, solid.depth) / 2 });
  /* District streets are obstacles too: a house may face one, never stand on it. */
  for (const road of roads)
    for (const at of walk(road.points, 8))
      crowd.add({ ...at, reach: road.width / 2 + road.pavement });
  const houses: DrawnSolid[] = [];
  const parks: DrawnArea[] = [];
  const lanes: DrawnRoad[] = [];
  const trees: DrawnTree[] = [];

  /* A suburb borrows a little of the colour of the district it is on the way to. */
  const roofAt = (x: number, z: number): string => {
    const plain = pickFrom(PLAIN_ROOFS, roll(), '#7c7f8a');
    const far = (plot: DistrictPlot): number => Math.hypot(plot.centre.x - x, plot.centre.z - z);
    const nearest = [...plots].sort((a, b) => far(a) - far(b))[0];
    const own = nearest === undefined ? plain : pickFrom(ROOFS[nearest.character], roll(), plain);
    return mix(plain, own, 0.4);
  };

  const house = (at: CityPoint, nx: number, nz: number, back: number): void => {
    const thick = cityness(at.x, at.z);
    if (roll() > thick * 0.96) return;
    const tall = roll() < thick * 0.34;
    const width = tall ? 12 + roll() * 5 : 9 + roll() * 4.5;
    const depth = tall ? 11 + roll() * 4 : 8.5 + roll() * 2.5;
    const x = at.x + nx * (back + depth / 2);
    const z = at.z + nz * (back + depth / 2);
    const reach = Math.max(width, depth) / 2;
    if (!clear(x, z, reach * 0.8) || !crowd.free(x, z, reach * 0.92 + PARTY_GAP)) return;
    crowd.add({ x, z, reach });
    houses.push({
      id: `suburb/${String(houses.length)}`,
      group: null,
      place: null,
      district: null,
      x,
      z,
      width,
      depth,
      /* The front looks back at the road. */
      out: Math.atan2(-nx, -nz),
      base: 0,
      height: tall ? 9 + roll() * 9 * thick : 5 + roll() * 2.6,
      floors: tall ? 4 : 2,
      shape: tall ? 'box' : 'gable',
      face: 'plain',
      wall: pickFrom(WALLS, roll(), '#e6d3c0'),
      roof: roofAt(x, z),
      shop: null,
      state: 'scenery',
      rank: 'fill',
    });
  };

  const tree = (x: number, z: number, r: number): void => {
    if (!clear(x, z, r * 0.5) || !crowd.free(x, z, r * 0.8)) return;
    crowd.add({ x, z, reach: r * 0.7 });
    const kind = roll() < 0.35 ? 'tall' : 'round';
    trees.push({ x, z, r, kind, tone: roll(), state: 'scenery' });
  };

  const lane = (points: readonly CityPoint[]): void => {
    lanes.push({
      id: `suburb/lane-${String(lanes.length)}`,
      name: null,
      rank: 'lane',
      points,
      width: 6.4,
      pavement: 1.4,
      state: 'scenery',
      district: null,
      drivable: false,
    });
    for (const at of walk(points, 8)) crowd.add({ ...at, reach: 5 });
  };

  /** Off the avenue at a right angle, wandering a little, for as long as there is room. */
  const sideStreet = (from: CityPoint, nx: number, nz: number, start: number): void => {
    const length = 45 + 95 * cityness(from.x, from.z) * roll();
    const lean = (roll() - 0.5) * 14;
    const points: CityPoint[] = [from];
    for (let far = start + 6; far <= start + length; far += 9) {
      const aside = Math.sin((far / length) * Math.PI) * lean;
      const x = from.x + nx * far - nz * aside;
      const z = from.z + nz * far + nx * aside;
      if (!clear(x, z, 4) || !crowd.free(x, z, 4)) break;
      points.push({ x, z });
    }
    if (points.length < 5) return;
    lane(points);
    for (const at of walk(points.slice(1), FRONT_STEP - 2))
      for (const side of [-1, 1] as const) house(at, -at.dz * side, at.dx * side, 6.2);
  };

  /* Turnings first, so no house is standing in the mouth of a street. */
  for (const avenue of avenues) {
    const back = avenue.width / 2 + avenue.pavement;
    walk(avenue.points, FRONT_STEP).forEach((at, k) => {
      for (const side of [-1, 1] as const) {
        const turning = (k + (side === 1 ? 2 : 0)) % SIDE_STREET_EVERY === 0;
        if (turning && roll() < cityness(at.x, at.z) * 1.2)
          sideStreet(at, -at.dz * side, at.dx * side, back);
      }
    });
  }
  for (const avenue of avenues) {
    const back = avenue.width / 2 + avenue.pavement;
    for (const at of walk(avenue.points, FRONT_STEP))
      for (const side of [-1, 1] as const) {
        const nx = -at.dz * side;
        const nz = at.dx * side;
        house(at, nx, nz, back + 1.5);
        if (roll() < 0.5)
          tree(
            at.x + nx * (back + 1) + at.dx * 7,
            at.z + nz * (back + 1) + at.dz * 7,
            2.6 + roll(),
          );
      }
  }

  /* What is left over is gardens, small parks and trees. */
  for (let k = 0; k < 2600; k += 1) {
    const x = HEART.x + (roll() - 0.5) * 1500;
    const z = HEART.z + (roll() - 0.5) * 1600;
    if (roll() > cityness(x, z) + 0.12) continue;
    if (k % 60 !== 0 || !clear(x, z, 24) || !crowd.free(x, z, 26)) {
      tree(x, z, 2.6 + roll() * 2.2);
      continue;
    }
    parks.push({
      id: `suburb/park-${String(parks.length)}`,
      kind: 'park',
      ring: blob(x, z, 26 + roll() * 10, 20 + roll() * 8, 0.3, roll),
      state: 'scenery',
      district: null,
    });
    for (let i = 0; i < 9; i += 1)
      tree(x + (roll() - 0.5) * 48, z + (roll() - 0.5) * 36, 3 + roll() * 2);
  }
  return { solids: houses, areas: parks, roads: lanes, trees };
}
