/**
 * A place's afternoon of shopping, decided ahead from a seed: shoppers come
 * in, look along the shelves, pick something up, sometimes put it back and
 * try another shelf, queue at a till, pay and leave; a cashier stands at
 * every till; the staff watch the shelves and carry stock out from the
 * stockroom when one runs low. It runs in any place that declares its spots
 * (`PlaceFlowSpots`), whatever its rooms look like.
 *
 * The shelves' stock is one ledger of timed events (taken, put back,
 * filled). Nobody takes from a shelf that would be empty at any moment
 * after, and nobody fills one past full, so what a camera sees on a shelf
 * is always what the people did to it.
 *
 * The shoppers here are the place's own people: their sales are theirs, not
 * a player's, and no player's money moves. A player pays at a till through
 * `orderAtCounter`, on the server when there is one.
 *
 * Pure: seeded, no clock, no I/O.
 */

import { SHOP_FLOW, type FlowSpot, type PlaceFlowSpots, type TillSpot } from '@roomate/content';
import { chance, createRng, nextInt, nextRandom, type RngState } from '../core/rng.js';
import { floorPlan, wayBetween, wayLength, type FloorPlan } from './route.js';
import { poseOn, standLeg, walkLeg, type Leg, type ShopActivity, type ShopPose } from './track.js';

const F = SHOP_FLOW;

export interface StockEvent {
  readonly at: number;
  readonly shelfId: string;
  readonly delta: number;
  readonly kind: 'take' | 'return' | 'fill';
  readonly who: string;
}

export interface ShopSale {
  readonly at: number;
  readonly tillId: string;
  readonly who: string;
  readonly itemId: string;
}

export interface ShopPerson {
  readonly id: string;
  readonly role: 'shopper' | 'cashier' | 'staff';
  readonly legs: readonly Leg[];
}

export interface ShopRun {
  readonly spots: PlaceFlowSpots;
  readonly people: readonly ShopPerson[];
  readonly events: readonly StockEvent[];
  readonly sales: readonly ShopSale[];
  readonly untilS: number;
}

export interface ShopRunOptions {
  readonly seed: number;
  /** Shoppers through the door, one every `everyS` seconds from the start. */
  readonly shoppers: number;
  readonly everyS: number;
  /** Members of staff who restock, from the stockroom. */
  readonly staff: number;
  /** How often an idle member of staff looks over the shelves. */
  readonly checkEveryS: number;
  readonly untilS: number;
}

/* ---------------------------------------------------------------- stock */

function capacityOf(spots: PlaceFlowSpots, shelfId: string): number {
  return spots.shelves.find((s) => s.id === shelfId)?.capacity ?? 0;
}

/** Items on a shelf at `t`: full at the start, then every event up to `t`. */
export function stockAt(
  spots: PlaceFlowSpots,
  events: readonly StockEvent[],
  shelfId: string,
  t: number,
): number {
  let n = capacityOf(spots, shelfId);
  for (const e of events) if (e.shelfId === shelfId && e.at <= t) n += e.delta;
  return n;
}

/** The fewest and the most on a shelf from `t` on, given what is already planned. */
function rangeFrom(
  spots: PlaceFlowSpots,
  events: readonly StockEvent[],
  shelfId: string,
  t: number,
): { least: number; most: number } {
  const times = [t, ...events.filter((e) => e.shelfId === shelfId && e.at > t).map((e) => e.at)];
  const counts = times.map((at) => stockAt(spots, events, shelfId, at));
  return { least: Math.min(...counts), most: Math.max(...counts) };
}

/* ----------------------------------------------------------------- ways */

/** Metres on foot from `a` to `b`, round what stands between. */
function metres(plan: FloorPlan, a: FlowSpot, b: FlowSpot): number {
  return wayLength(wayBetween(plan, a, b));
}

/** A walk from `a` to `b`, round what stands between. */
function walk(
  plan: FloorPlan,
  from: number,
  a: FlowSpot,
  b: FlowSpot,
  mps: number,
  carrying: string | null,
  activity: ShopActivity = 'walk',
): Leg {
  return walkLeg(from, a, b, mps, carrying, activity, wayBetween(plan, a, b).slice(1, -1));
}

/* ------------------------------------------------------------- shoppers */

interface Approach {
  readonly id: string;
  readonly legs: Leg[];
  /** The item he will pay for, or null: he leaves without queuing. */
  readonly item: string | null;
  /** Where he stood last, and when he could be at the queue. */
  readonly from: FlowSpot;
  readonly ready: number;
}

function roll(rng: RngState, least: number, most: number): { rng: RngState; value: number } {
  const r = nextRandom(rng);
  return { rng: r.state, value: least + (most - least) * r.value };
}

/** One shopper, door to the queue: shelves looked at, things picked up and maybe put back. */
function browse(
  plan: FloorPlan,
  spots: PlaceFlowSpots,
  events: StockEvent[],
  id: string,
  start: number,
  seed: number,
): Approach {
  let rng = createRng(seed);
  const legs: Leg[] = [];
  let here: FlowSpot = spots.door;
  let t = start;
  let item: string | null = null;
  for (let tries = 0; tries < F.maxShelves && spots.shelves.length > 0; tries += 1) {
    /* Another shelf than the one he has just put something back on. */
    const others = spots.shelves.filter((x) => x !== here);
    const pickShelf = nextInt(rng, others.length);
    rng = pickShelf.state;
    const shelf = others[pickShelf.value];
    if (shelf === undefined) break;
    const there = walk(plan, t, here, shelf, F.walkMps, null);
    legs.push(there);
    const look = roll(rng, F.browseSeconds[0], F.browseSeconds[1]);
    rng = look.rng;
    legs.push(standLeg(there.to, look.value, shelf, 'browse', null));
    t = there.to + look.value;
    here = shelf;
    const holds = nextInt(rng, Math.max(1, shelf.holds.length));
    rng = holds.state;
    const thing = shelf.holds[holds.value];
    if (thing === undefined || rangeFrom(spots, events, shelf.id, t).least < 1) continue;
    events.push({ at: t, shelfId: shelf.id, delta: -1, kind: 'take', who: id });
    legs.push(standLeg(t, F.holdSeconds, shelf, 'hold', thing));
    t += F.holdSeconds;
    const back = chance(rng, F.putBackChance);
    rng = back.state;
    if (back.value && tries < F.maxShelves - 1) {
      events.push({ at: t, shelfId: shelf.id, delta: 1, kind: 'return', who: id });
      continue;
    }
    item = thing;
    break;
  }
  return { id, legs, item, from: here, ready: t };
}

/** The queue's spot `i` back from the till: declared ones, then on along the same line. */
function queueSpot(till: TillSpot, i: number): FlowSpot {
  const q = till.queue;
  const declared = q[i];
  if (declared !== undefined) return declared;
  const last = q[q.length - 1] ?? till;
  const before = q[q.length - 2] ?? till;
  const over = i - (q.length - 1);
  return {
    ...last,
    x: last.x + (last.x - before.x) * over,
    z: last.z + (last.z - before.z) * over,
  };
}

interface Booked {
  readonly approach: Approach;
  readonly till: number;
  /** When he would be at the till if nobody were ahead. */
  readonly arrive: number;
  /** When he steps up to the till. */
  readonly start: number;
}

/** Seconds from the front of a till's queue up to the till. */
function stepUpS(plan: FloorPlan, till: TillSpot): number {
  return metres(plan, queueSpot(till, 0), till) / F.walkMps;
}

/** When a shopper could be at a till, by way of the front of its queue. */
function arriveAt(plan: FloorPlan, a: Approach, till: TillSpot): number {
  return a.ready + metres(plan, a.from, queueSpot(till, 0)) / F.walkMps + stepUpS(plan, till);
}

/**
 * Every shopper with something to pay for, given a till in turn, first come
 * first served: whichever till would have him at it soonest. A till is free
 * again once its last one has paid and the next has stepped up.
 */
function bookTills(
  plan: FloorPlan,
  spots: PlaceFlowSpots,
  approaches: readonly Approach[],
): Booked[] {
  const free = spots.tills.map(() => 0);
  const booked: Booked[] = [];
  const paying = approaches
    .filter((a) => a.item !== null)
    .map((a) => ({ a, soonest: Math.min(...spots.tills.map((t) => arriveAt(plan, a, t))) }))
    .sort((x, y) => x.soonest - y.soonest);
  for (const { a } of paying) {
    let best = -1;
    let bestStart = Infinity;
    spots.tills.forEach((till, i) => {
      const start = Math.max(arriveAt(plan, a, till), free[i] ?? 0);
      if (start < bestStart) {
        best = i;
        bestStart = start;
      }
    });
    const till = spots.tills[best];
    if (till === undefined) continue;
    free[best] = bestStart + F.scanSeconds + F.paySeconds + stepUpS(plan, till);
    booked.push({ approach: a, till: best, arrive: arriveAt(plan, a, till), start: bestStart });
  }
  return booked;
}

/** From the last shelf to the queue, up the queue as it moves, the till, and out. */
function checkout(
  plan: FloorPlan,
  spots: PlaceFlowSpots,
  b: Booked,
  all: readonly Booked[],
  sales: ShopSale[],
): Leg[] {
  const till = spots.tills[b.till];
  const item = b.approach.item;
  if (till === undefined || item === null) return [];
  /*
   * Those booked at this till before him still in the queue as he joins it:
   * he joins at the spot behind them, so when he gets there depends on how
   * many there are. Settle the two together.
   */
  const step = stepUpS(plan, till);
  const before = all
    .filter((o) => o !== b && o.till === b.till && o.start < b.start)
    .map((o) => o.start - step);
  const reach = (i: number): number =>
    b.approach.ready + metres(plan, b.approach.from, queueSpot(till, i)) / F.walkMps;
  let index = 0;
  for (let i = 0; i <= before.length; i += 1) {
    const waiting = before.filter((leave) => leave > reach(i)).length;
    index = waiting;
    if (waiting === i) break;
  }
  const ahead = before.filter((leave) => leave > reach(index)).sort((x, y) => x - y);
  const legs: Leg[] = [];
  const toQueue = walk(
    plan,
    b.approach.ready,
    b.approach.from,
    queueSpot(till, index),
    F.walkMps,
    item,
  );
  legs.push(toQueue);
  let here = toQueue.b;
  let t = toQueue.to;
  /* Each time the one in front steps up to the till, he steps up one. */
  for (const leave of ahead) {
    index -= 1;
    const next = queueSpot(till, index);
    const from = Math.max(t, leave);
    if (from > t) legs.push(standLeg(t, from - t, here, 'queue', item));
    const up = walk(plan, from, here, next, F.walkMps, item);
    legs.push(up);
    here = next;
    t = up.to;
  }
  const go = Math.max(t, b.start - metres(plan, here, till) / F.walkMps);
  if (go > t) legs.push(standLeg(t, go - t, here, 'queue', item));
  const toTill = walk(plan, go, here, till, F.walkMps, item);
  legs.push(toTill);
  const paid = toTill.to + F.scanSeconds + F.paySeconds;
  legs.push(standLeg(toTill.to, F.scanSeconds + F.paySeconds, till, 'pay', item));
  sales.push({ at: paid, tillId: till.id, who: b.approach.id, itemId: item });
  legs.push(walk(plan, paid, till, spots.door, F.walkMps, item));
  return legs;
}

/* ---------------------------------------------------------------- staff */

/** One trip out of the stockroom to the shelves that are low, and back. */
function restockTrip(
  plan: FloorPlan,
  spots: PlaceFlowSpots,
  events: StockEvent[],
  id: string,
  at: number,
  claimed: Set<string>,
): Leg[] {
  const low = spots.shelves
    .map((s) => ({ s, least: rangeFrom(spots, events, s.id, at).least }))
    .filter(({ s, least }) => !claimed.has(s.id) && least <= s.capacity * F.restockBelow)
    .sort((x, y) => x.least / x.s.capacity - y.least / y.s.capacity);
  if (low.length === 0) return [];
  const legs: Leg[] = [];
  let here = spots.stockroom;
  let t = at;
  let carried = 0;
  for (const { s } of low) {
    if (carried >= F.carryItems) break;
    const out = walk(plan, t, here, s, F.staffMps, 'stock', 'carry');
    const reach = rangeFrom(spots, events, s.id, out.to);
    const fill = Math.min(F.carryItems - carried, s.capacity - reach.most);
    if (fill <= 0) continue;
    claimed.add(s.id);
    legs.push(out);
    const stacked = out.to + fill * F.stackSeconds;
    legs.push(standLeg(out.to, fill * F.stackSeconds, s, 'stack', 'stock'));
    /* Filled as he finishes, and only up to full whatever is taken meanwhile. */
    const room = s.capacity - rangeFrom(spots, events, s.id, stacked).most;
    events.push({ at: stacked, shelfId: s.id, delta: Math.min(fill, room), kind: 'fill', who: id });
    here = s;
    t = stacked;
    carried += fill;
  }
  if (legs.length === 0) return [];
  legs.push(walk(plan, t, here, spots.stockroom, F.staffMps, null));
  return legs;
}

/* ------------------------------------------------------------------ run */

export function runShop(spots: PlaceFlowSpots, o: ShopRunOptions): ShopRun {
  const plan = floorPlan(spots);
  const events: StockEvent[] = [];
  const sales: ShopSale[] = [];
  const approaches: Approach[] = [];
  const staffLegs: Leg[][] = Array.from({ length: o.staff }, () => []);
  const busyUntil: number[] = Array.from({ length: o.staff }, () => 0);
  /* Arrivals and the staff's rounds, taken in time order so the ledger fills as it would. */
  const ticks: { at: number; kind: 'shopper' | 'check'; i: number }[] = [
    ...Array.from({ length: o.shoppers }, (_, i) => ({
      at: i * o.everyS,
      kind: 'shopper' as const,
      i,
    })),
    ...Array.from({ length: Math.floor(o.untilS / o.checkEveryS) + 1 }, (_, i) => ({
      at: i * o.checkEveryS,
      kind: 'check' as const,
      i,
    })),
  ].sort((a, b) => a.at - b.at || (a.kind === 'shopper' ? -1 : 1));
  for (const tick of ticks) {
    if (tick.kind === 'shopper') {
      approaches.push(
        browse(plan, spots, events, `shopper-${tick.i}`, tick.at, o.seed * 7919 + tick.i * 104729),
      );
      continue;
    }
    const claimed = new Set<string>();
    for (let s = 0; s < o.staff; s += 1) {
      if ((busyUntil[s] ?? 0) > tick.at) continue;
      const trip = restockTrip(plan, spots, events, `staff-${s}`, tick.at, claimed);
      const end = trip[trip.length - 1];
      if (end === undefined) continue;
      staffLegs[s]?.push(...trip);
      busyUntil[s] = end.to;
    }
  }
  const booked = bookTills(plan, spots, approaches);
  const people: ShopPerson[] = approaches.map((a) => {
    const b = booked.find((x) => x.approach === a);
    const tail =
      b === undefined
        ? [walk(plan, a.ready, a.from, spots.door, F.walkMps, null)]
        : checkout(plan, spots, b, booked, sales);
    return { id: a.id, role: 'shopper', legs: [...a.legs, ...tail] };
  });
  spots.tills.forEach((till) =>
    people.push({
      id: `cashier-${till.id}`,
      role: 'cashier',
      legs: [standLeg(0, o.untilS, till.cashier, 'serve', null)],
    }),
  );
  staffLegs.forEach((legs, s) => {
    /* Between trips he waits by the stockroom door. */
    const filled: Leg[] = [];
    let t = 0;
    for (const leg of legs) {
      if (leg.from > t) filled.push(standLeg(t, leg.from - t, spots.stockroom, 'wait', null));
      filled.push(leg);
      t = leg.to;
    }
    if (t < o.untilS) filled.push(standLeg(t, o.untilS - t, spots.stockroom, 'wait', null));
    people.push({ id: `staff-${s}`, role: 'staff', legs: filled });
  });
  return {
    spots,
    people,
    events: [...events].sort((a, b) => a.at - b.at),
    sales,
    untilS: o.untilS,
  };
}

export interface ShopFrame {
  readonly people: readonly (ShopPose & {
    readonly id: string;
    readonly role: ShopPerson['role'];
  })[];
  /** Items on each shelf, by shelf id. */
  readonly stock: Readonly<Record<string, number>>;
}

/** Everyone in the place and every shelf, at `t`. */
export function shopAt(run: ShopRun, t: number): ShopFrame {
  const people = run.people.flatMap((p) => {
    const pose = poseOn(p.legs, t);
    return pose === null ? [] : [{ ...pose, id: p.id, role: p.role }];
  });
  const stock = Object.fromEntries(
    run.spots.shelves.map((s) => [s.id, stockAt(run.spots, run.events, s.id, t)]),
  );
  return { people, stock };
}
