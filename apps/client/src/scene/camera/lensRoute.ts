/**
 * The way for the lens round whatever stands between it and where it goes:
 * a flood over a small grid about the two of them, asked only while it cannot go there
 * straight.
 */
import { clearReach, insideAny, type SolidBox } from './clearance.ts';

/** The grid: how wide a cell, and how many each way. Seven metres, with him and the lens about its middle. */
const CELL_M = 0.12;
const SIDE = 59;

const steps = new Int16Array(SIDE * SIDE);
const queue = new Int16Array(SIDE * SIDE);

/** Where it goes first, and how far it is from there on. */
export const route = { x: 0, z: 0, long: 0 };

export function goesTo(
  boxes: readonly SolidBox[],
  x: number,
  y: number,
  z: number,
  toX: number,
  toZ: number,
  spare: number,
): boolean {
  const far = Math.sqrt((toX - x) ** 2 + (toZ - z) ** 2);
  if (far < 1e-3) return true;
  const dx = (toX - x) / far;
  const dz = (toZ - z) / far;
  /* Already as near a corner as that, it may come off it. */
  const least = spare * 0.85;
  const keeps = !insideAny(boxes, x, y, z, spare)
    ? spare
    : insideAny(boxes, x, y, z, least)
      ? 0
      : least;
  return clearReach(boxes, x, y, z, dx, dz, y, far, keeps) >= far - 1e-6;
}

/** The cell on one side of another, or -1 where the grid ends. */
function beside(cell: number, way: number): number {
  if (way === 0) return cell % SIDE > 0 ? cell - 1 : -1;
  if (way === 1) return cell % SIDE < SIDE - 1 ? cell + 1 : -1;
  if (way === 2) return cell - SIDE;
  return cell + SIDE < SIDE * SIDE ? cell + SIDE : -1;
}

/** Fills `route` with the furthest spot on the shortest way that can be gone to straight. False where there is no way. */
export function routeRound(
  boxes: readonly SolidBox[],
  him: { readonly x: number; readonly z: number },
  from: { readonly x: number; readonly y: number; readonly z: number },
  toX: number,
  toZ: number,
  spare: number,
): boolean {
  const left = (him.x + from.x) / 2 - (SIDE * CELL_M) / 2;
  const back = (him.z + from.z) / 2 - (SIDE * CELL_M) / 2;
  const cellOf = (x: number, z: number): number => {
    const i = Math.floor((x - left) / CELL_M);
    const j = Math.floor((z - back) / CELL_M);
    return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? -1 : j * SIDE + i;
  };
  const start = cellOf(from.x, from.z);
  const goal = cellOf(toX, toZ);
  if (start < 0 || goal < 0) return false;
  steps.fill(0);
  steps[goal] = 1;
  queue[0] = goal;
  let last = 1;
  for (let at = 0; at < last && steps[start] === 0; at += 1) {
    const cell = queue[at] ?? 0;
    for (let way = 0; way < 4; way += 1) {
      const next = beside(cell, way);
      if (next < 0 || steps[next] !== 0) continue;
      const x = left + ((next % SIDE) + 0.5) * CELL_M;
      const z = back + (Math.floor(next / SIDE) + 0.5) * CELL_M;
      const shut = next !== start && insideAny(boxes, x, from.y, z, spare);
      steps[next] = shut ? -1 : (steps[cell] ?? 0) + 1;
      if (!shut) {
        queue[last] = next;
        last += 1;
      }
    }
  }
  if ((steps[start] ?? 0) <= 0) return false;
  /* Down the steps to the goal, as far as it can go there straight. */
  let cell = start;
  let found = false;
  while (cell !== goal) {
    const less = (steps[cell] ?? 0) - 1;
    let on = goal;
    for (let way = 3; way >= 0; way -= 1) {
      const next = beside(cell, way);
      if (next >= 0 && steps[next] === less) on = next;
    }
    cell = on;
    const x = left + ((cell % SIDE) + 0.5) * CELL_M;
    const z = back + (Math.floor(cell / SIDE) + 0.5) * CELL_M;
    if (!goesTo(boxes, from.x, from.y, from.z, x, z, spare)) {
      if (found) break;
      continue;
    }
    found = true;
    route.x = x;
    route.z = z;
    route.long = less * CELL_M;
  }
  return found;
}

/** How far every cell is from the lens by a way that is clear, and not through him. */
const reached = new Int16Array(SIDE * SIDE);
const corner = new Float64Array(2);
/** Four ways to step make a slanting way longer than it is: about this much of it is true. */
const SLANT = 0.85;
/** In steps: what is further than this the lens would not reach in half a second, and is not looked at. */
const FURTHEST = 38;

/** Floods the grid from the lens; he takes up `wide` metres round himself, from where he is to where he will be. */
export function floodFrom(
  boxes: readonly SolidBox[],
  eye: { readonly x: number; readonly y: number; readonly z: number },
  him: { readonly x: number; readonly z: number },
  soon: { readonly x: number; readonly z: number },
  spare: number,
  wide: number,
): void {
  const left = (him.x + eye.x) / 2 - (SIDE * CELL_M) / 2;
  const back = (him.z + eye.z) / 2 - (SIDE * CELL_M) / 2;
  corner[0] = left;
  corner[1] = back;
  reached.fill(0);
  const start = Math.floor((eye.z - back) / CELL_M) * SIDE + Math.floor((eye.x - left) / CELL_M);
  if (start < 0 || start >= SIDE * SIDE) return;
  const goesX = soon.x - him.x;
  const goesZ = soon.z - him.z;
  const long = Math.max(goesX * goesX + goesZ * goesZ, 1e-6);
  reached[start] = 1;
  queue[0] = start;
  let last = 1;
  for (let at = 0; at < last; at += 1) {
    const cell = queue[at] ?? 0;
    if ((reached[cell] ?? 0) > FURTHEST) break;
    for (let way = 0; way < 4; way += 1) {
      const next = beside(cell, way);
      if (next < 0 || reached[next] !== 0) continue;
      const x = left + ((next % SIDE) + 0.5) * CELL_M;
      const z = back + (Math.floor(next / SIDE) + 0.5) * CELL_M;
      const on = Math.min(1, Math.max(0, ((x - him.x) * goesX + (z - him.z) * goesZ) / long));
      const offX = x - him.x - goesX * on;
      const offZ = z - him.z - goesZ * on;
      const shut = offX * offX + offZ * offZ < wide * wide || insideAny(boxes, x, eye.y, z, spare);
      reached[next] = shut ? -1 : (reached[cell] ?? 0) + 1;
      if (shut) continue;
      queue[last] = next;
      last += 1;
    }
  }
}

/** How far the lens has to go to a spot, in metres, after `floodFrom`; endless where it cannot. */
export function wayTo(x: number, z: number): number {
  const i = Math.floor((x - (corner[0] ?? 0)) / CELL_M);
  const j = Math.floor((z - (corner[1] ?? 0)) / CELL_M);
  if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) return Number.POSITIVE_INFINITY;
  const steps = reached[j * SIDE + i] ?? 0;
  return steps <= 0 ? Number.POSITIVE_INFINITY : (steps - 1) * CELL_M * SLANT;
}
