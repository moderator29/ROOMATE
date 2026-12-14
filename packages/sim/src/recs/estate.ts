/**
 * The estate gate and the clubhouse as rules (W-12).
 *
 * Pure. Who the guard lets in and what he says, where he is at an hour, the
 * visitor log, the gate's colliders with the barrier down or up, and
 * clubhouse bookings paid through the real wallet: a booking exists only if
 * the debit succeeded, and a refusal moves no money.
 */

import {
  BOOKING_REFUSAL,
  GATE_KIT,
  GATE_LINES,
  type EstateDef,
  type EstateGateDef,
  type EstateEvent,
  type FacilityDef,
  type FacilityId,
  type GuardPost,
} from '@roomate/content';
import { debit, type Wallet, type WalletClock } from '../economy/wallet.js';
import type { Bounds } from '../world/collision.js';

/** Where the guard is at an hour. */
export function guardPost(estate: EstateDef, hour: number): GuardPost {
  const h = ((hour % 24) + 24) % 24;
  return estate.routine.find((shift) => h >= shift.from && h < shift.to)?.post ?? 'window';
}

export interface GateLogEntry {
  readonly day: number;
  readonly minuteOfDay: number;
  readonly visitor: string;
  /** The house they asked for, or an empty string. */
  readonly visiting: string;
  readonly admitted: boolean;
}

export interface GateAnswer {
  readonly admitted: boolean;
  /** What the guard says. */
  readonly line: string;
  /** True when nobody is at the window to ask: come back in a minute. */
  readonly wait: boolean;
  readonly log: readonly GateLogEntry[];
}

/**
 * A visitor asks to come in. A resident goes through. Someone a resident
 * expects is let in and logged. Anyone else is turned away politely and
 * logged. While the guard is on his tea break, nobody is asked and nothing
 * is logged.
 */
export function requestEntry(
  estate: EstateDef,
  visitor: string,
  visitingHouse: string,
  at: WalletClock,
  log: readonly GateLogEntry[],
): GateAnswer {
  const hour = at.minuteOfDay / 60;
  const who = visitor.trim().toLowerCase();
  if (estate.residents.some((resident) => resident.username === who)) {
    return { admitted: true, line: GATE_LINES.resident, wait: false, log };
  }
  if (guardPost(estate, hour) === 'tea') {
    return { admitted: false, line: GATE_LINES.away, wait: true, log };
  }
  const host = estate.residents.find(
    (resident) => resident.house.toLowerCase() === visitingHouse.trim().toLowerCase(),
  );
  const admitted = host !== undefined && host.expects.includes(who);
  const entry: GateLogEntry = {
    day: at.day,
    minuteOfDay: at.minuteOfDay,
    visitor: who,
    visiting: host?.house ?? '',
    admitted,
  };
  return {
    admitted,
    line:
      host === undefined
        ? GATE_LINES.nobodyHome
        : admitted
          ? GATE_LINES.expected
          : GATE_LINES.stranger,
    wait: false,
    log: [...log, entry].slice(-GATE_KIT.logLength),
  };
}

/** How far up the barrier is, 0 down and 1 up, `seconds` after it started to lift. */
export function barrierLift(seconds: number): number {
  const t = Math.min(1, Math.max(0, seconds / GATE_KIT.barrierSeconds));
  return t * t * (3 - 2 * t);
}

function turn(def: EstateGateDef, lx: number, lz: number): { x: number; z: number } {
  const quarter = ((Math.round(def.rotation / 90) % 4) + 4) % 4;
  const [x, z] =
    quarter === 0 ? [lx, lz] : quarter === 1 ? [lz, -lx] : quarter === 2 ? [-lx, -lz] : [-lz, lx];
  return { x: def.x + x, z: def.z + z };
}

function turnedBox(def: EstateGateDef, lx: number, lz: number, w: number, d: number): Bounds {
  const a = turn(def, lx - w / 2, lz - d / 2);
  const b = turn(def, lx + w / 2, lz + d / 2);
  return {
    minX: Math.min(a.x, b.x),
    maxX: Math.max(a.x, b.x),
    minZ: Math.min(a.z, b.z),
    maxZ: Math.max(a.z, b.z),
  };
}

/** Where the gatehouse stands, in the gate's own space: beside the road, just outside the barrier. */
export function gatehouseLocal(def: EstateGateDef): { x: number; z: number } {
  return {
    x: def.gatehouseSide * (def.roadWidth / 2 + GATE_KIT.gatehouse.width / 2 + 0.5),
    z: -GATE_KIT.gatehouse.depth / 2 - 0.4,
  };
}

/** Where a visitor stands to speak to the guard, and the way they face. */
export function gateAskPoint(def: EstateGateDef): { x: number; z: number; facing: number } {
  const house = gatehouseLocal(def);
  const at = turn(
    def,
    house.x - def.gatehouseSide * (GATE_KIT.gatehouse.width / 2 + GATE_KIT.askDistance),
    house.z,
  );
  const toward = turn(def, house.x, house.z);
  return { x: at.x, z: at.z, facing: Math.atan2(toward.x - at.x, toward.z - at.z) };
}

/** Where a visitor's bay is, by number from the gate outward. */
export function visitorBay(def: EstateGateDef, index: number): { x: number; z: number } {
  const side = -def.gatehouseSide;
  return turn(
    def,
    side * (def.roadWidth / 2 + GATE_KIT.bay.length / 2 + 0.3),
    -2.2 - GATE_KIT.bay.width / 2 - index * GATE_KIT.bay.width,
  );
}

/**
 * What blocks at the gate: the gatehouse, the walls either side, and the
 * barrier across the road while it is down. Let in, the barrier is not there.
 */
export function gateObstacles(def: EstateGateDef, barrierUp: boolean): Bounds[] {
  const house = gatehouseLocal(def);
  const reach = 30;
  const boxes: Bounds[] = [
    turnedBox(def, house.x, house.z, GATE_KIT.gatehouse.width, GATE_KIT.gatehouse.depth),
    turnedBox(def, def.roadWidth / 2 + 0.4 + reach / 2, 0, reach, 0.5),
    turnedBox(def, -(def.roadWidth / 2 + 0.4 + reach / 2), 0, reach, 0.5),
  ];
  if (!barrierUp) boxes.push(turnedBox(def, 0, 0, def.roadWidth + 0.8, 0.3));
  return boxes;
}

export interface Booking {
  readonly facility: FacilityId;
  readonly day: number;
  readonly hour: number;
  readonly username: string;
  readonly paidMinor: number;
}

export interface BookingDone {
  readonly ok: true;
  readonly booking: Booking;
  readonly bookings: readonly Booking[];
  readonly wallet: Wallet;
}

export interface BookingRefused {
  readonly ok: false;
  readonly reason: string;
}

export type BookingResult = BookingDone | BookingRefused;

/** What an hour costs this person: residents pay the resident price. */
export function slotPrice(estate: EstateDef, facility: FacilityDef, username: string): number {
  const resident = estate.residents.some((one) => one.username === username.trim().toLowerCase());
  return resident ? facility.residentMinor : facility.guestMinor;
}

export interface SlotState {
  readonly hour: number;
  readonly taken: number;
  readonly places: number;
  readonly free: boolean;
  readonly mine: boolean;
}

/** Every bookable hour of a facility on a day, and how full each is. */
export function slotsOn(
  facility: FacilityDef,
  day: number,
  bookings: readonly Booking[],
  username: string,
): SlotState[] {
  const slots: SlotState[] = [];
  for (let hour = facility.opens; hour < facility.closes; hour += 1) {
    const here = bookings.filter(
      (one) => one.facility === facility.id && one.day === day && one.hour === hour,
    );
    slots.push({
      hour,
      taken: here.length,
      places: facility.places,
      free: here.length < facility.places,
      mine: here.some((one) => one.username === username),
    });
  }
  return slots;
}

/**
 * Book an hour. The wallet is debited first; only if that succeeds does the
 * booking exist. A free hour (a resident's swim) is booked without a debit.
 */
export function bookSlot(
  estate: EstateDef,
  bookings: readonly Booking[],
  wallet: Wallet,
  facilityId: FacilityId,
  day: number,
  hour: number,
  now: WalletClock,
): BookingResult {
  const facility = estate.facilities.find((one) => one.id === facilityId);
  if (facility === undefined) return { ok: false, reason: BOOKING_REFUSAL.unknown };
  if (!Number.isInteger(hour) || hour < facility.opens || hour >= facility.closes) {
    return { ok: false, reason: BOOKING_REFUSAL.closed };
  }
  if (day < now.day || (day === now.day && hour * 60 + 60 <= now.minuteOfDay)) {
    return { ok: false, reason: BOOKING_REFUSAL.past };
  }
  const here = bookings.filter(
    (one) => one.facility === facilityId && one.day === day && one.hour === hour,
  );
  if (here.some((one) => one.username === wallet.username))
    return { ok: false, reason: BOOKING_REFUSAL.twice };
  if (here.length >= facility.places) return { ok: false, reason: BOOKING_REFUSAL.full };

  const price = slotPrice(estate, facility, wallet.username);
  let after = wallet;
  if (price > 0) {
    const paid = debit(
      wallet,
      price,
      'spend',
      `${estate.name}: ${facility.name}, ${hour}:00`,
      now,
      estate.id,
    );
    if (!paid.ok) return { ok: false, reason: paid.reason };
    after = paid.wallet;
  }
  const booking: Booking = {
    facility: facilityId,
    day,
    hour,
    username: wallet.username,
    paidMinor: price,
  };
  return { ok: true, booking, bookings: [...bookings, booking], wallet: after };
}

/** The events on the board for a day of the week, earliest first. */
export function eventsOn(estate: EstateDef, weekday: number): EstateEvent[] {
  return estate.events
    .filter((event) => event.weekday === ((weekday % 7) + 7) % 7)
    .sort((a, b) => a.hour - b.hour);
}
