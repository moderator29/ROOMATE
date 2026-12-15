/**
 * The life in a window view (wave 47, TIER-021 and TIER-023): cars parked
 * along the far kerb, a few raccoons out on the far pavement, and on a high
 * floor the plant rooms and water tanks on the roofs below.
 *
 * All of it is parts, merged with the rest of the surround, so a street of
 * cars costs a few draw calls. Everything stands behind the room only, under
 * the same `inFront` rule as the houses. Tuning is `VIEW_LIFE` in content.
 */

import { HOME_PROPS, VIEW_LIFE } from '@roomate/content';
import { ball, box, cylinder, round, type Part } from '../props/shapes.tsx';
import { inFront, type PlanBounds } from '../surround.ts';

const TYRE = '#26282a';
const GLASS = '#2b3540';
const REAR = '#9c2b25';
const FUR = '#8a8580';
const MASK = '#2e2c2b';
const PLANT = '#a7a39b';
const TANK = '#8d9196';

/** A small stable hash, so the same cars are parked on every visit. */
function hash(index: number): number {
  const h = Math.sin(index * 91.345 + 7.13) * 43758.5453;
  return h - Math.floor(h);
}

/** A badge-free car with its long axis along X, lamps lit once it is dark. */
function car(
  x: number,
  z: number,
  ground: number,
  index: number,
  glowing: boolean,
  glow: string,
): Part[] {
  const [l, w, h] = VIEW_LIFE.car;
  const paint = HOME_PROPS.carPaint[index % HOME_PROPS.carPaint.length] ?? TYRE;
  const wheel = 0.32;
  const facing = index % 2 === 0 ? 1 : -1;
  const parts: Part[] = [
    round(paint, [x, ground + wheel + h * 0.2, z], [l, h * 0.4, w]),
    round(paint, [x - facing * l * 0.05, ground + h * 0.74, z], [l * 0.55, h * 0.34, w * 0.88]),
    box(GLASS, [x - facing * l * 0.05, ground + h * 0.76, z], [l * 0.5, h * 0.24, w * 0.9]),
    box(
      glowing ? glow : '#e8e4da',
      [x + (facing * l) / 2, ground + wheel + h * 0.26, z],
      [0.04, 0.1, w * 0.7],
      {
        surface: glowing ? 'glow' : 'solid',
      },
    ),
    box(REAR, [x - (facing * l) / 2, ground + wheel + h * 0.26, z], [0.04, 0.09, w * 0.7]),
  ];
  for (const dx of [-l * 0.32, l * 0.32]) {
    for (const dz of [-w / 2 + 0.08, w / 2 - 0.08]) {
      parts.push(
        cylinder(TYRE, [x + dx, ground + wheel, z + dz], [wheel, wheel, 0.2], {
          turn: [Math.PI / 2, 0, 0],
        }),
      );
    }
  }
  return parts;
}

/** A raccoon out for a walk, seen from across the road: fur, mask, a ringed tail. */
function walker(x: number, z: number, ground: number, index: number): Part[] {
  const coat = HOME_PROPS.carPaint[(index + 1) % HOME_PROPS.carPaint.length] ?? FUR;
  const lean = index % 2 === 0 ? 1 : -1;
  return [
    box(FUR, [x - 0.08, ground + 0.22, z], [0.1, 0.44, 0.12]),
    box(FUR, [x + 0.08, ground + 0.22, z], [0.1, 0.44, 0.12]),
    round(coat, [x, ground + 0.72, z], [0.42, 0.6, 0.3]),
    ball(FUR, [x, ground + 1.18, z], 0.2),
    box(MASK, [x, ground + 1.2, z + 0.12], [0.3, 0.07, 0.12]),
    cylinder(MASK, [x - lean * 0.3, ground + 0.6, z - 0.1], [0.06, 0.09, 0.55], {
      turn: [0, 0, lean * 1.1],
    }),
  ];
}

/**
 * Cars along the far kerb at `parkZ`, and walkers on the pavement beyond,
 * between `fromX` and `toX`.
 */
export function kerbLife(
  bounds: PlanBounds,
  ground: number,
  fromX: number,
  toX: number,
  parkZ: number,
  glowing: boolean,
  glow: string,
): Part[] {
  const parts: Part[] = [];
  let i = 0;
  for (let x = fromX + VIEW_LIFE.carPitch; x < toX; x += VIEW_LIFE.carPitch) {
    if (hash(i) < VIEW_LIFE.carShare && !inFront(bounds, x, parkZ)) {
      parts.push(...car(x, parkZ, ground, i, glowing, glow));
    }
    i += 1;
  }
  const walkZ = parkZ - 2.4;
  const span = toX - fromX;
  for (let w = 0; w < VIEW_LIFE.walkers; w += 1) {
    const x = fromX + span * (0.3 + 0.2 * w + hash(w + 50) * 0.08);
    if (!inFront(bounds, x, walkZ)) parts.push(...walker(x, walkZ, ground, w));
  }
  return parts;
}

/** What stands on a flat roof seen from far above: a plant room, a tank, a vent. */
export function roofPlant(x: number, z: number, roof: number, index: number): Part[] {
  const dx = (hash(index + 9) - 0.5) * 2;
  return [
    box(PLANT, [x + dx, roof + 1.2, z], [2.6, 2, 2.2]),
    cylinder(TANK, [x - dx - 1.8, roof + 0.9, z + 1.2], [0.7, 0.7, 1.4]),
    box(TANK, [x + 1.6, roof + 0.7, z - 1.4], [0.6, 1, 0.6]),
  ];
}
