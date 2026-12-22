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
  mallLetBrands,
  CONCOURSE_STALLS,
  DOUGHNUT_SHRINE,
  LONG_QUEUE,
  ORIGINAL_BIN,
  UPPER_ARRIVALS,
  STALL_SIZE,
  ESCALATOR,
  MALL_BENCHES,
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
import { openAt } from '../ShopFronts.tsx';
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
        z: bench.z,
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
      [f.chairOffset, 0],
      [-f.chairOffset, 0],
      [0, f.chairOffset],
      [0, -f.chairOffset],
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

/**
 * The people at the mall's three jokes (`mall/concourse.ts`): the line for
 * nothing on Level 1, the mourners round the doughnut on Level 2, and the
 * admirers at the Original Bin. The line keeps the same length for as long as
 * there is anybody in the mall to be in it.
 */
function jokePeople(busy: number): StillPerson[] {
  if (busy === 0) return [];
  const out: StillPerson[] = [];
  const q = LONG_QUEUE;
  const gap = (q.z1 - q.z0) / q.lanes;
  /* Back from the front of the queue, down one lane and up the next. */
  const perLane = Math.ceil(q.waiting / q.lanes);
  for (let i = 0; i < q.waiting; i += 1) {
    const back = Math.floor(i / perLane);
    const lane = q.lanes - 1 - back;
    const along = 0.6 + ((i % perLane) + 0.5) * ((q.x1 - q.x0 - 1.2) / perLane);
    const east = back % 2 === 0;
    out.push({
      id: `long-queue-${i}`,
      role: 'mall-shopper',
      x: east ? q.x1 - along : q.x0 + along,
      y: mallLevelY('l1'),
      z: q.z0 + gap * (lane + 0.5),
      facing: east ? Math.PI / 2 : -Math.PI / 2,
      activity: 'queuing',
      seatY: null,
    });
  }
  q.tail.forEach((spot, i) => {
    const next = i === 0 ? { x: q.x0, z: q.z0 + gap / 2 } : (q.tail[i - 1] ?? spot);
    /* The last has turned to see who has joined. */
    const to = i === q.tail.length - 1 ? UPPER_ARRIVALS.l1 : next;
    out.push({
      id: `long-queue-tail-${i}`,
      role: 'mall-shopper',
      x: spot.x,
      y: mallLevelY('l1'),
      z: spot.z,
      facing: Math.atan2(to.x - spot.x, to.z - spot.z),
      activity: 'queuing',
      seatY: null,
    });
  });
  const round = (
    id: string,
    spot: { x: number; y: number; z: number; r: number },
    count: number,
    from: number,
  ): void => {
    for (let i = 0; i < count; i += 1) {
      const a = from + (i * Math.PI) / Math.max(1, count);
      out.push({
        id: `${id}-${i}`,
        role: 'mall-shopper',
        x: spot.x + Math.sin(a) * spot.r,
        y: spot.y,
        z: spot.z + Math.cos(a) * spot.r,
        facing: a + Math.PI,
        activity: 'standing',
        seatY: null,
      });
    }
  };
  const d = DOUGHNUT_SHRINE;
  const mourners = Math.round(d.mourners * Math.min(1, busy * 1.5));
  round('mourner', { x: d.x, y: mallLevelY('l2'), z: d.z, r: d.tape + 0.75 }, mourners, -0.6);
  const bin = ORIGINAL_BIN;
  round('admirer', { x: bin.x, y: 0, z: bin.z, r: bin.rope + 0.75 }, Math.round(3 * busy), 0.4);
  return out;
}

/** Each kiosk's seller inside the hatch, and whoever is waiting at it. */
function kioskPeople(hour: number, busy: number, rand: Rand): StillPerson[] {
  const out: StillPerson[] = [];
  for (const kiosk of MALL_KIOSKS) {
    const brand = mallTenantById(kiosk.brandId);
    /* A kiosk outside its hours is shut: nobody at the hatch. */
    if (brand === undefined || !openAt(brand, hour * 60)) continue;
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

/** Whoever minds each market stall, behind its counter, and one person thinking about it. */
function stallKeepers(busy: number): StillPerson[] {
  if (busy === 0) return [];
  return CONCOURSE_STALLS.flatMap((stall): StillPerson[] => {
    const facing = stall.faces > 0 ? 0 : Math.PI;
    const keeper: StillPerson = {
      id: `${stall.id}-keeper`,
      role: 'mall-cashier',
      x: stall.x,
      y: 0,
      z: stall.z - stall.faces * (STALL_SIZE.depth / 2 + 0.35),
      facing,
      activity: 'standing',
      seatY: null,
      coat: stall.stripes[0],
    };
    if (busy < 0.35) return [keeper];
    const buyer: StillPerson = {
      id: `${stall.id}-buyer`,
      role: 'mall-shopper',
      x: stall.x + 0.2,
      y: 0,
      z: stall.z + stall.faces * (STALL_SIZE.depth / 2 + 1.15),
      facing: facing + Math.PI,
      activity: 'standing',
      seatY: null,
    };
    return [keeper, buyer];
  });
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
      ...stallKeepers(busy),
      ...jokePeople(busy),
    ],
    moving: [...staff.moving, ...shoppers(busy, rand)],
  };
}
