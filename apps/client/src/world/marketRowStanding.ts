/**
 * Everything on Market Row that can stand between the lens and him, with its
 * real height: lamps, traffic lights, speed signs, trees, benches, the stops'
 * posts and boards, what the shops put out, the square's play corner, and the
 * cars at the kerb. The street lens reads it (`scene/camera/streetThings.ts`).
 *
 * Read from the same rules that place the pieces, so furniture that is moved
 * is moved here too.
 */

import {
  FRONTAGE,
  LOOP_ROUTE,
  SIGNAL_HARDWARE,
  SPECIES,
  SQUARE_SURFACE_Y,
  STREET_KIT,
  squareObjects,
  vehicleKind,
  type InteriorObjectDef,
} from '@roomate/content';
import { plantObstacles, type Bounds, type KitInstance } from '@roomate/world';
import { solidBox, type SolidBox } from '../scene/camera/clearance.ts';
import { AWNING_REACH_M, awningOf, type KitPlot } from './kit/kitBuilding.ts';
import { KIT_COUNTER, type KitCounterSpot } from './kit/kitCounter.ts';
import { MARKET_ROW_KIT_PLAN } from './marketRow.ts';
import { MARKET_ROW_LAYOUT } from './marketRowLayout.ts';
import { marketRowParts } from './marketRowParts.ts';
import { marketRowFrontage, marketRowPlanting, marketRowRoads } from './marketRowSolid.ts';
import { furnitureDoors } from './road/doors.ts';
import { streetPieces, type StreetPiece } from './road/furnish.ts';
import { signalPoles, type SignalPole } from './road/signalPoles.ts';
import { streetlightSpots } from './road/streetlights.ts';
import { KERB_POST } from './rail/kerbPosts.ts';
import type { DrawnVehicle } from './vehicle/drawn.ts';

/** The top of the pavement, which everything here stands on. */
const G = SQUARE_SURFACE_Y;
const K = STREET_KIT;

const post = (x: number, z: number, half: number, from: number, to: number): SolidBox =>
  solidBox(x, z, half, half, 0, G + from, G + to);

const bounds = (b: Bounds, top: number): SolidBox =>
  solidBox(
    (b.minX + b.maxX) / 2,
    (b.minZ + b.maxZ) / 2,
    (b.maxX - b.minX) / 2,
    (b.maxZ - b.minZ) / 2,
    0,
    G,
    G + top,
  );

/** One piece of the furniture line; its long side is along the kerb. */
function pieceBoxes({ kind, at: { x, z }, toRoad }: StreetPiece): readonly SolidBox[] {
  const turn = Math.atan2(toRoad.x, toRoad.z);
  const block = (width: number, depth: number, top: number): SolidBox =>
    solidBox(x, z, width / 2, depth / 2, turn, G, G + top);
  switch (kind) {
    case 'tree':
      return [post(x, z, K.tree.trunkRadius, 0, K.tree.trunkHeight)];
    case 'bench':
      return [block(K.bench.length, K.bench.depth, 0.7)];
    case 'bin':
      return [post(x, z, K.bin.radius, 0, K.bin.height)];
    case 'hoops':
      return [block(K.hoops.gap * (K.hoops.count - 1) + 0.1, K.hoops.radius * 2, 0.7)];
    case 'cabinet':
      return [block(K.cabinet.width, K.cabinet.depth, K.cabinet.height + 0.1)];
    case 'hydrant':
      return [post(x, z, K.hydrant.radius, 0, K.hydrant.height)];
    case 'bollard':
      return [post(x, z, K.bollard.radius, 0, K.bollard.height)];
    case 'sign':
      /* The plate faces the traffic, so it stands across the kerb. */
      return [
        post(x, z, K.sign.poleR, 0, K.sign.pole),
        solidBox(
          x,
          z,
          K.sign.clearM,
          K.sign.face / 2,
          turn,
          G + K.sign.pole - K.sign.face,
          G + K.sign.pole,
        ),
      ];
  }
}

function signalBoxes({ at, faces, across, mastReach }: SignalPole): readonly SolidBox[] {
  const { poleRadius, poleHeight, mast, headY, head, walkY, walkHead } = SIGNAL_HARDWARE;
  const hung = (
    size: { readonly width: number; readonly depth: number; readonly height: number },
    y: number,
    way: number,
    out: number,
  ): SolidBox =>
    solidBox(
      at.x + Math.cos(way) * out,
      at.z + Math.sin(way) * out,
      size.depth / 2,
      size.width / 2,
      -way,
      G + y - size.height / 2,
      G + y + size.height / 2,
    );
  return [
    post(at.x, at.z, poleRadius, 0, mastReach > 0 ? mast.height : poleHeight),
    hung(walkHead, walkY, across, 0.12),
    /* At the end of its mast it hangs over the lanes, out of the way. */
    ...(mastReach > 0 ? [] : [hung(head, headY, faces, 0)]),
  ];
}

/** The square's taller pieces are frames he is seen through: their posts, not their outline. */
function squareBoxes(o: InteriorObjectDef): readonly SolidBox[] {
  const turn = (o.rotation * Math.PI) / 180;
  const at = (x: number, z: number, w: number, d: number, from: number, to: number): SolidBox =>
    solidBox(
      o.x + x * Math.cos(turn) + z * Math.sin(turn),
      o.z - x * Math.sin(turn) + z * Math.cos(turn),
      w / 2,
      d / 2,
      turn,
      G + from,
      G + to,
    );
  const { width: w, depth: d, height: h } = o;
  const corners = (halfX: number, halfZ: number, thick: number, middle = 0): SolidBox[] =>
    [-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) => at(middle + sx * halfX, sz * halfZ, thick, thick, 0, h)),
    );
  switch (o.kind) {
    case 'park-tree':
      /* Its trunk is the planting's. */
      return [];
    case 'park-lamp':
      return [at(0, 0, w * 0.32, w * 0.32, 0, h * 0.8), at(0, 0, w * 0.62, w * 0.62, h * 0.8, h)];
    case 'park-arch':
      return [-1, 1].map((side) => at(side * w * 0.415, 0, w * 0.18, d, 0, h * 0.7));
    case 'swing-set':
      return corners(w / 2 - 0.2, d * 0.3, 0.2);
    case 'climbing-frame':
      return [
        ...corners(w * 0.21 - 0.07, d * 0.4, 0.14, -w * 0.18),
        at(-w * 0.18, 0, w * 0.5, d * 0.8, h * 0.42, h * 0.66),
        at(-w * 0.18, 0, w * 0.6, d * 0.8, h * 0.74, h),
        at(w * 0.24, d * 0.1, w * 0.4, 0.6, 0, h * 0.4),
      ];
    case 'bandstand':
      return [...corners(w * 0.42, d * 0.42, 0.2), at(0, 0, w, d, 0, 0.5)];
    default:
      return [at(0, 0, w, d, 0, h)];
  }
}

function plantBoxes(): readonly SolidBox[] {
  return marketRowPlanting().plants.flatMap((plant): readonly SolidBox[] => {
    const [footprint] = plantObstacles([plant]);
    if (footprint === undefined) return [];
    const { clearStem } = SPECIES[plant.species];
    /* A tree is its trunk up to its first limbs; anything else is as tall as it grows. */
    return [bounds(footprint, plant.height * (clearStem > 0.2 ? clearStem : 1))];
  });
}

function stopBoxes({ x, z }: { readonly x: number; readonly z: number }): readonly SolidBox[] {
  const { pole, poleHeight, panel, panelY, flag, flagY } = KERB_POST;
  return [
    solidBox(x, z, pole, pole, 0, 0, poleHeight),
    /* The panel runs along the kerb, the flag stands across it. */
    solidBox(x, z, panel.width / 2, 0.04, 0, panelY - panel.height / 2, panelY + panel.height / 2),
    solidBox(x, z, 0.04, flag / 2, 0, flagY - flag / 2, flagY + flag / 2),
  ];
}

/** What the shops put out is as tall as its tallest: the lockers, near enough a raccoon's height. */
const PUT_OUT_TOP_M = 1.2;
/** Under a parasol there is nothing, and its top is over the lens: the pole. */
const PARASOL = { half: 0.03, top: 2.4 } as const;

/** The shops' awnings hang at the height the lens goes by at. */
function awningBoxes(plot: KitPlot): readonly SolidBox[] {
  const hung = awningOf(plot);
  if (hung === null) return [];
  const out = plot.depth / 2 + AWNING_REACH_M / 2;
  return [
    solidBox(
      plot.x + Math.sin(plot.out) * out,
      plot.z + Math.cos(plot.out) * out,
      plot.width / 2,
      AWNING_REACH_M / 2,
      plot.out,
      hung.from,
      G + hung.to,
    ),
  ];
}

/** Parts smaller than this every way are marks on something else, and lower than this he is seen over. */
const PART = { leastM: 0.3, lowM: 0.5, overheadM: 3.2 } as const;

/**
 * The stalls, the counters and the dressed fronts, as they are drawn. A
 * leaning awning is its whole slab.
 */
function partBoxes({ x, y, z, rotationY, tiltX, sx, sy, sz }: KitInstance): readonly SolidBox[] {
  const lean = Math.abs(Math.sin(tiltX));
  const tall = sy * Math.abs(Math.cos(tiltX)) + sz * lean;
  const deep = sz * Math.abs(Math.cos(tiltX)) + sy * lean;
  const [base, top] = [y - tall / 2, y + tall / 2];
  if (Math.max(sx, sy, sz) < PART.leastM || top < PART.lowM || base > PART.overheadM) return [];
  return [solidBox(x, z, sx / 2, deep / 2, rotationY, base, top)];
}

/** A rebuilt shop's own counter, up to the goods laid out on it. */
const counterBox = ({ x, z, width, facing }: KitCounterSpot): SolidBox =>
  solidBox(x, z, width / 2, KIT_COUNTER.depth / 2, facing, 0, G + KIT_COUNTER.top + 0.25);

let made: readonly SolidBox[] | null = null;

/** All of it but the cars. Worked out the first time the street is opened, and kept. */
export function marketRowStanding(): readonly SolidBox[] {
  if (made !== null) return made;
  const roads = marketRowRoads();
  const doors = furnitureDoors(MARKET_ROW_LAYOUT);
  const { square } = MARKET_ROW_LAYOUT;
  const frontage = marketRowFrontage();
  made = [
    ...streetlightSpots(roads, doors).flatMap(({ foot, height }) => [
      post(foot.x, foot.z, 0.13, 0, 1.06),
      post(foot.x, foot.z, 0.062, 1.06, height),
    ]),
    ...signalPoles(roads).flatMap(signalBoxes),
    ...streetPieces(roads, doors).flatMap(pieceBoxes),
    ...LOOP_ROUTE.stops.flatMap(stopBoxes),
    ...plantBoxes(),
    ...marketRowParts().flatMap(partBoxes),
    ...MARKET_ROW_KIT_PLAN.counters.map(counterBox),
    ...MARKET_ROW_KIT_PLAN.plots.flatMap(awningBoxes),
    ...frontage.blocks.map((block) => bounds(block, PUT_OUT_TOP_M)),
    ...frontage.built
      .filter(({ kind }) => kind === 'parasol' || kind === 'heater')
      .map(({ x, z }) => post(x, z, PARASOL.half, FRONTAGE.surfaceY - G, PARASOL.top)),
    ...(square === null ? [] : squareObjects(square).flatMap(squareBoxes)),
  ];
  return made;
}

/** The cars at the kerb: a body, and the cabin on it. */
export function parkedBoxes(cars: readonly DrawnVehicle[]): readonly SolidBox[] {
  return cars.map((car) => {
    const { length, width, height } = vehicleKind(car.kindId);
    return solidBox(car.x, car.z, width / 2, length / 2, car.facing, 0, height);
  });
}
