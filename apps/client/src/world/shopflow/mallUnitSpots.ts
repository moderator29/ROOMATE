/**
 * A Quay Galleria unit's flow spots (`PlaceFlowSpots`), read off the marks
 * its own fit-out leaves for people (`shopFit.ts`): the till marks give the
 * tills and the cashiers, the queue marks the line, the browse marks the
 * shelves, stocked from the brand's own shelf stock; the fit's standing
 * pieces are the footprints the walks go round. Until a place declares
 * its spots itself, this is how the mall's shops get the flows.
 */

import {
  MALL_CROWD,
  MALL_UNITS,
  brandShelfStock,
  mallTenantById,
  unitContract,
  type FlowSpot,
  type PlaceFlowSpots,
  type ShelfSpot,
  type TillSpot,
} from '@roomate/content';
import { face, place } from '../mall/people/shopPeople.ts';
import { fitFootprints, fitMarks, type FitMark } from '../mall/shopFit.ts';
import type { FitFootprint } from '../mall/fitKit.ts';

/** Items a mall shelf shows full. */
const SHELF_CAPACITY = 6;
/** Spots in a till's line, the first one included. */
const QUEUE_SPOTS = 5;
/** How far in from the shop line the door spot and the stockroom door stand. */
const DOOR_IN_M = 0.6;
const STOCKROOM_IN_M = 0.5;
/** Room the stockroom door needs clear of the fit, and the steps it is looked for in along the back. */
const STOCKROOM_CLEAR_M = 0.3;
const STOCKROOM_STEP_M = 0.4;

/** The flow spots of the let unit `unitId`, or null when it is empty or sells nothing off a shelf. */
export function mallUnitSpots(unitId: string): PlaceFlowSpots | null {
  const index = MALL_UNITS.findIndex((u) => u.id === unitId);
  const unit = MALL_UNITS[index];
  const brandId = unit?.brandId ?? null;
  const brand = brandId === null ? undefined : mallTenantById(brandId);
  if (unit === undefined || brand === undefined) return null;
  const stock = brandShelfStock(brand);
  if (stock.length === 0) return null;
  const contract = unitContract(unit);
  /* The same seed the shop front is fitted with, so the marks are on the fit that was built. */
  const marks = fitMarks(contract, brand, index * 7);
  const spot = (u: number, d: number, du: number, dd: number): FlowSpot => {
    const at = place(contract, u, d);
    return { x: at.x, z: at.z, facing: face(contract, du, dd) };
  };
  const queues = marks.filter((m) => m.kind === 'queue');
  const tills: TillSpot[] = marks
    .filter((m) => m.kind === 'till')
    .map((m, i): TillSpot => {
      const line = nearest(queues, m);
      const cashier = spot(m.u, m.d, m.du, m.dd);
      /* The customer stands across the counter from the cashier, at the head of the line. */
      const head = line ?? { ...m, d: m.d + 1.1 * m.dd, faceU: -m.du, faceD: -m.dd };
      const queue = Array.from({ length: QUEUE_SPOTS }, (_, k) => {
        const gap = MALL_CROWD.queueGap * (k + 1);
        return spot(head.u + head.du * gap, head.d + head.dd * gap, -head.du, -head.dd);
      });
      return {
        ...spot(head.u, head.d, head.faceU ?? -m.du, head.faceD ?? -m.dd),
        id: `${unit.id}-till-${i}`,
        cashier,
        queue,
      };
    });
  const shelves: ShelfSpot[] = marks
    .filter((m) => m.kind === 'browse')
    .map((m, i) => ({
      ...spot(m.u, m.d, m.du, m.dd),
      id: `${unit.id}-shelf-${i}`,
      holds: [0, 1].flatMap((k) => {
        const item = stock[(i * 2 + k) % stock.length];
        return item === undefined ? [] : [item.id];
      }),
      capacity: SHELF_CAPACITY,
    }));
  if (tills.length === 0 || shelves.length === 0) return null;
  /* A piece a mark stands someone on (a try-on bench, a low plinth) is not walked round. */
  const stood = [...shelves, ...tills, ...tills.map((t) => t.cashier)];
  const blocked = fitFootprints(contract, brand, index * 7).filter(
    (b) => !stood.some((p) => Math.abs(p.x - b.x) < b.halfX && Math.abs(p.z - b.z) < b.halfZ),
  );
  return {
    placeId: unit.id,
    brandId: brand.id,
    door: spot(0, DOOR_IN_M, 0, -1),
    stockroom: stockroomDoor(
      contract.frontage,
      contract.depth,
      (u, d) => spot(u, d, 0, -1),
      blocked,
    ),
    tills,
    shelves,
    blocked,
  };
}

/**
 * The stockroom door: the middle of the back wall, or the nearest place the
 * fit leaves clear, along the back first and then forward from it.
 */
function stockroomDoor(
  frontage: number,
  depth: number,
  at: (u: number, d: number) => FlowSpot,
  blocked: readonly FitFootprint[],
): FlowSpot {
  const free = (p: FlowSpot): boolean =>
    blocked.every(
      (b) =>
        Math.abs(p.x - b.x) >= b.halfX + STOCKROOM_CLEAR_M ||
        Math.abs(p.z - b.z) >= b.halfZ + STOCKROOM_CLEAR_M,
    );
  for (let d = depth - STOCKROOM_IN_M; d > depth / 2; d -= STOCKROOM_STEP_M) {
    for (let k = 0; k * STOCKROOM_STEP_M < frontage / 2 - STOCKROOM_CLEAR_M; k += 1) {
      for (const u of k === 0 ? [0] : [k * STOCKROOM_STEP_M, -k * STOCKROOM_STEP_M]) {
        const door = at(u, d);
        if (free(door)) return door;
      }
    }
  }
  return at(0, depth - STOCKROOM_IN_M);
}

/** The queue mark nearest a till mark. */
function nearest(queues: readonly FitMark[], till: FitMark): FitMark | undefined {
  let best: FitMark | undefined;
  let gap = Infinity;
  for (const q of queues) {
    const d = Math.hypot(q.u - till.u, q.d - till.d);
    if (d < gap) {
      best = q;
      gap = d;
    }
  }
  return best;
}

/** Every mall unit whose spots read, for the harness's list. */
export function mallUnitsWithSpots(): readonly string[] {
  return MALL_UNITS.flatMap((u) => (mallUnitSpots(u.id) === null ? [] : [u.id]));
}
