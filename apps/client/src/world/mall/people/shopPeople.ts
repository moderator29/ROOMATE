/**
 * The people inside the shops: a cashier at every till, an assistant at
 * every staff mark, cooks in the food-court kitchens, customers queued at the
 * counters, shoppers browsing the rails and shelves, and people sat in the
 * cafes and the barber's chairs. Every spot is one the shop's own fit-out
 * left for a person (`shopFit.ts` marks), so nobody stands in a display.
 */

import {
  MALL_CROWD,
  MALL_UNIFORMS,
  MALL_UNITS,
  mallTenantById,
  unitContract,
  type MallRole,
  type UnitContract,
} from '@roomate/content';
import type { CrowdActivity } from '@roomate/sim';
import { openAt } from '../ShopFronts.tsx';
import { fitMarks, type FitMark } from '../shopFit.ts';
import { seeded, type Rand } from './loops.ts';

/** Somebody who stays where they are: at a post, in a queue, on a seat. */
export interface StillPerson {
  readonly id: string;
  readonly role: MallRole;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians, 0 is +z. */
  readonly facing: number;
  readonly activity: CrowdActivity;
  readonly seatY: number | null;
  /** A work colour over their own coat, or none. */
  readonly coat?: string;
}

/** A unit-local spot, placed in the mall. */
export function place(contract: UnitContract, u: number, d: number): { x: number; z: number } {
  const { front } = contract;
  const alongX = front.nz !== 0;
  return {
    x: front.x + (alongX ? u : 0) - front.nx * d,
    z: front.z + (alongX ? 0 : u) - front.nz * d,
  };
}

/** A unit-local direction as a facing in the mall. */
export function face(contract: UnitContract, du: number, dd: number): number {
  const { front } = contract;
  const alongX = front.nz !== 0;
  const dx = (alongX ? du : 0) - front.nx * dd;
  const dz = (alongX ? 0 : du) - front.nz * dd;
  return Math.atan2(dx, dz);
}

/** Shuffle a copy, seeded. */
function shuffled<T>(list: readonly T[], rand: Rand): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a === undefined || b === undefined) continue;
    out[i] = b;
    out[j] = a;
  }
  return out;
}

function unitPeople(
  contract: UnitContract,
  marks: readonly FitMark[],
  busy: number,
  coat: string,
  rand: Rand,
): StillPerson[] {
  const id = contract.unit.id;
  const y = contract.floorY;
  const out: StillPerson[] = [];
  const at = (mark: FitMark): { x: number; z: number } => place(contract, mark.u, mark.d);
  const food = contract.unit.category === 'food-court';
  let n = 0;
  const add = (
    role: MallRole,
    mark: FitMark,
    activity: CrowdActivity,
    extra: Partial<StillPerson> = {},
  ): void => {
    const p = at(mark);
    out.push({
      id: `${id}-${role}-${n}`,
      role,
      x: p.x,
      y,
      z: p.z,
      facing: face(contract, mark.du, mark.dd),
      activity,
      seatY: null,
      ...extra,
    });
    n += 1;
  };
  for (const mark of marks) {
    if (mark.kind === 'till')
      add('mall-cashier', mark, 'standing', { coat: food ? MALL_UNIFORMS.cook : coat });
    if (mark.kind === 'staff') add('mall-assistant', mark, 'standing', { coat });
    if (mark.kind === 'cook') add('mall-cook', mark, 'standing', { coat: MALL_UNIFORMS.cook });
  }
  if (busy <= 0) return out;
  for (const mark of marks) {
    if (mark.kind === 'queue') {
      const waiting = Math.round(rand() * MALL_CROWD.queueMax * busy) + (rand() < busy ? 1 : 0);
      for (let k = 0; k < waiting; k += 1) {
        const gap = MALL_CROWD.queueGap * k;
        const facing =
          k === 0
            ? face(contract, mark.faceU ?? 0, mark.faceD ?? 1)
            : face(contract, -mark.du, -mark.dd);
        const p = place(contract, mark.u + mark.du * gap, mark.d + mark.dd * gap);
        out.push({
          id: `${id}-queue-${k}-${n}`,
          role: 'mall-shopper',
          x: p.x,
          y,
          z: p.z,
          facing,
          activity: 'queuing',
          seatY: null,
        });
      }
      n += 1;
    }
    if (mark.kind === 'seat' && rand() < MALL_CROWD.diningShare * busy + 0.15) {
      add('mall-shopper', mark, 'sitting', { seatY: mark.seatY ?? 0.46 });
    }
  }
  const browse = marks.filter((mark) => mark.kind === 'browse');
  const wanted = Math.round(
    (contract.frontage / 7.5) * MALL_CROWD.browsersPerBay * busy * (0.6 + rand() * 0.8),
  );
  for (const mark of shuffled(browse, rand).slice(0, wanted)) add('mall-shopper', mark, 'standing');
  return out;
}

/** Everybody in every let unit that trades at this hour. */
export function shopPeople(
  hour: number,
  busy: number,
  skip: readonly string[] = [],
): StillPerson[] {
  const out: StillPerson[] = [];
  MALL_UNITS.forEach((unit, index) => {
    const brand = unit.brandId === null ? undefined : mallTenantById(unit.brandId);
    if (brand === undefined || !openAt(brand, hour * 60) || skip.includes(unit.id)) return;
    const contract = unitContract(unit);
    /* The same seed `buildShopFronts` fits the unit with, so the marks are on the fit that was built. */
    const marks = fitMarks(contract, brand, index * 7);
    const rand = seeded(`glasswharf:${unit.id}:${Math.floor(hour)}`);
    out.push(...unitPeople(contract, marks, busy, brand.palette.primary, rand));
  });
  return out;
}
