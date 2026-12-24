/**
 * Everybody in Glasswharf at an hour: who they are, where they stand or sit,
 * and the loop each walker keeps.
 *
 * - Shoppers on the gallery loops of every level, on the escalators, and
 *   in the food hall, a share with a shopping bag.
 * - On the benches down the spine, at the food court's tables, and in small
 *   groups talking by the planters.
 * - The shops' own people (`shopPeople.ts`).
 * - The mall's staff from the workers rota (workplace `the-mall`): the
 *   guards on their beat, the cleaners with their carts, the information
 *   desk. Whoever is off shift is simply not here.
 *
 * Numbers are `MALL_CROWD`, scaled by how busy the hour is. Pure and
 * deterministic: the same hour gives the same mall.
 */

import {
  brandOpenAt,
  kneesOver,
  mallLetBrands,
  ESCALATOR,
  MALL_BENCHES,
  MALL_BENCH_DEPTH,
  MALL_BENCH_SEAT_Y,
  MALL_CROWD,
  MALL_FOOD_COURT,
  MALL_INFO_DESK,
  MALL_TALK_SPOTS,
  MALL_UNIFORMS,
  MALL_KIOSKS,
  MALL_KIOSK_SIZE,
  MALL_UNITS,
  mallTenantById,
  foodCourtTables,
  mallBusyAt,
  mallLevelY,
  type MallRole,
} from '@roomate/content';
import { createClock, presentAtMinute, rotaMinute } from '@roomate/sim';
import {
  between,
  cleanerRound,
  escalatorLoop,
  galleryLoop,
  guardRound,
  hallLoop,
  pickOf,
  seeded,
  type Rand,
} from './loops.ts';
import { routePlan, type RoutePlan } from './route.ts';
import { shopPeople, type StillPerson } from './shopPeople.ts';

/** Somebody on the move round a loop. */
export interface MovingPerson {
  readonly id: string;
  readonly role: MallRole;
  readonly plan: RoutePlan;
  /** Seconds into the loop at time nought, so a loop's walkers are spread round it. */
  readonly offset: number;
  readonly coat?: string;
  /** The colour of the bag they carry, or null. */
  readonly bag: string | null;
  /** A cleaner pushing a cart. */
  readonly cart: boolean;
}

export interface MallCast {
  readonly still: readonly StillPerson[];
  readonly moving: readonly MovingPerson[];
}

/** The day the harness and the first visit read the rota on. */
const ROTA_DAY = 1;

/** Bag colours: the primaries of the brands that trade in the mall. */
function bagColours(): readonly string[] {
  return mallLetBrands([...MALL_UNITS, ...MALL_KIOSKS]).map((brand) => brand.palette.primary);
}

function shoppers(busy: number, rand: Rand): MovingPerson[] {
  const out: MovingPerson[] = [];
  const bags = bagColours();
  const pace = (): number => between(rand, MALL_CROWD.pace.min, MALL_CROWD.pace.max);
  const bag = (): string | null =>
    rand() < MALL_CROWD.bagShare ? (pickOf(rand, bags) ?? null) : null;
  for (const level of ['g', 'l1', 'l2'] as const) {
    const count = Math.round(MALL_CROWD.walkers[level] * busy);
    for (let i = 0; i < count; i += 1) {
      const plan = routePlan(galleryLoop(level, rand), pace(), ESCALATOR.speed);
      out.push({
        id: `walk-${level}-${i}`,
        role: 'mall-shopper',
        plan,
        offset: rand() * plan.seconds,
        bag: bag(),
        cart: false,
      });
    }
  }
  for (const pair of ['g', 'l1'] as const) {
    const count = Math.round(MALL_CROWD.ridersPerPair * busy);
    for (let i = 0; i < count; i += 1) {
      const plan = routePlan(escalatorLoop(pair, rand), pace(), ESCALATOR.speed);
      /* Spread evenly round the loop, so the steps carry a steady stream. */
      out.push({
        id: `ride-${pair}-${i}`,
        role: 'mall-shopper',
        plan,
        offset: (i / Math.max(1, count)) * plan.seconds,
        bag: bag(),
        cart: false,
      });
    }
  }
  const hall = Math.round(MALL_CROWD.hallWalkers * busy);
  for (let i = 0; i < hall; i += 1) {
    const plan = routePlan(hallLoop(rand), pace() * 0.8, ESCALATOR.speed);
    out.push({
      id: `hall-${i}`,
      role: 'mall-shopper',
      plan,
      offset: rand() * plan.seconds,
      bag: bag(),
      cart: false,
    });
  }
  return out;
}

function sitters(busy: number, rand: Rand): StillPerson[] {
  const out: StillPerson[] = [];
  MALL_BENCHES.forEach((bench, b) => {
    for (const along of [-0.55, 0.55]) {
      if (rand() > MALL_CROWD.benchShare * busy) continue;
      out.push({
        id: `bench-${b}-${along}`,
        role: 'mall-shopper',
        x: bench.x + along,
        y: 0,
        z: bench.z + bench.faces * kneesOver(MALL_BENCH_DEPTH),
        facing: bench.faces > 0 ? 0 : Math.PI,
        activity: 'sitting',
        seatY: MALL_BENCH_SEAT_Y,
      });
    }
  });
  const f = MALL_FOOD_COURT;
  const y = mallLevelY(f.level);
  foodCourtTables().forEach((table, t) => {
    /* Tables fill as groups: a table is taken or not, then its chairs. */
    if (rand() > MALL_CROWD.diningShare * busy * 1.3) return;
    const chairs: readonly (readonly [number, number])[] = [
      [f.sitterOffset, 0],
      [-f.sitterOffset, 0],
      [0, f.sitterOffset],
      [0, -f.sitterOffset],
    ];
    chairs.forEach(([dx, dz], c) => {
      if (c > 0 && rand() > 0.62) return;
      out.push({
        id: `dine-${t}-${c}`,
        role: 'mall-shopper',
        x: table.x + dx,
        y,
        z: table.z + dz,
        facing: Math.atan2(-dx, -dz),
        activity: 'sitting',
        seatY: f.seatY,
      });
    });
  });
  return out;
}

function talkers(busy: number, rand: Rand): StillPerson[] {
  const out: StillPerson[] = [];
  MALL_TALK_SPOTS.forEach((spot, s) => {
    if (rand() > busy) return;
    const size = 2 + Math.floor(rand() * (MALL_CROWD.groupMax - 1));
    const turn = rand() * Math.PI * 2;
    for (let i = 0; i < size; i += 1) {
      const a = turn + (i / size) * Math.PI * 2;
      const r = size === 2 ? 0.42 : 0.55;
      out.push({
        id: `talk-${s}-${i}`,
        role: 'mall-shopper',
        x: spot.x + Math.sin(a) * r,
        y: mallLevelY(spot.level),
        z: spot.z + Math.cos(a) * r,
        facing: a + Math.PI,
        activity: 'talking',
        seatY: null,
      });
    }
  });
  return out;
}

/** Each kiosk's seller inside the hatch, and whoever is waiting at it. */
function kioskPeople(hour: number, busy: number, rand: Rand): StillPerson[] {
  const out: StillPerson[] = [];
  for (const kiosk of MALL_KIOSKS) {
    const brand = mallTenantById(kiosk.brandId);
    /* A kiosk outside its hours is shut: nobody at the hatch. */
    if (brand === undefined || !brandOpenAt(brand, hour * 60)) continue;
    const facing = kiosk.faces > 0 ? 0 : Math.PI;
    out.push({
      id: `${kiosk.id}-seller`,
      role: 'mall-cashier',
      x: kiosk.x,
      y: 0,
      z: kiosk.z - kiosk.faces * 0.15,
      facing,
      activity: 'standing',
      seatY: null,
      coat: brand.palette.primary,
    });
    const waiting = Math.round(rand() * (MALL_CROWD.queueMax + 1) * busy);
    for (let i = 0; i < waiting; i += 1) {
      out.push({
        id: `${kiosk.id}-queue-${i}`,
        role: 'mall-shopper',
        x: kiosk.x + (i === 0 ? 0 : (i % 2 === 0 ? 1 : -1) * 0.35),
        y: 0,
        z: kiosk.z + kiosk.faces * (MALL_KIOSK_SIZE.depth / 2 + 0.55 + i * MALL_CROWD.queueGap),
        facing: facing + Math.PI,
        activity: 'queuing',
        seatY: null,
      });
    }
  }
  return out;
}

/** The rota's people at the mall this hour: guards, cleaners and the desk. */
function rotaStaff(hour: number): { still: StillPerson[]; moving: MovingPerson[] } {
  const minute = rotaMinute(createClock(ROTA_DAY, hour));
  const present = presentAtMinute('the-mall', minute).filter(
    (entry) => entry.state.kind === 'on-post',
  );
  const still: StillPerson[] = [];
  const moving: MovingPerson[] = [];
  let guards = 0;
  let cleaners = 0;
  for (const { worker, state } of present) {
    const id = `rota-${worker.id}`;
    if (state.postId === 'info-desk') {
      still.push({
        id,
        role: 'mall-desk',
        x: MALL_INFO_DESK.x,
        y: 0,
        z: MALL_INFO_DESK.z,
        /* Facing the west doors, to greet whoever comes in. */
        facing: -Math.PI / 2,
        activity: 'standing',
        seatY: null,
        coat: MALL_UNIFORMS.desk,
      });
    }
    if (state.postId === 'security-round') {
      const plan = routePlan(
        guardRound(guards === 0 ? 'g' : 'l1'),
        MALL_CROWD.staffPace.guard,
        ESCALATOR.speed,
      );
      moving.push({
        id,
        role: 'mall-guard',
        plan,
        offset: guards * 37,
        coat: MALL_UNIFORMS.guard,
        bag: null,
        cart: false,
      });
      guards += 1;
    }
    if (state.postId === 'cleaning-round') {
      const plan = routePlan(
        cleanerRound(cleaners === 0 ? 'hall' : 'spine'),
        MALL_CROWD.staffPace.cleaner,
        ESCALATOR.speed,
      );
      moving.push({
        id,
        role: 'mall-cleaner',
        plan,
        offset: cleaners * 23,
        coat: MALL_UNIFORMS.cleaner,
        bag: null,
        cart: true,
      });
      cleaners += 1;
    }
  }
  return { still, moving };
}

/**
 * Everybody in the mall at an hour of the day. The shops in `ownFlows` run
 * their own day (`ShopFlowPeople`), so their people are left out here.
 */
export function mallCast(hour: number, ownFlows: readonly string[] = []): MallCast {
  const busy = mallBusyAt(hour);
  const rand = seeded(`glasswharf:${Math.floor(hour)}`);
  const staff = rotaStaff(hour);
  return {
    still: [
      ...staff.still,
      ...shopPeople(hour, busy, ownFlows),
      ...sitters(busy, rand),
      ...talkers(busy, rand),
      ...kioskPeople(hour, busy, rand),
    ],
    moving: [...staff.moving, ...shoppers(busy, rand)],
  };
}
