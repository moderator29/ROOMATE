/**
 * The airliner's cabin as a place (AP-14, FLY-004 and FLY-011 to FLY-019).
 *
 * A single-aisle cabin, three seats each side of the aisle, built from
 * instanced parts in `apps/client/src/world/airport/cabin`. All lengths are
 * metres, in the cabin's own frame: x across (+x to the left looking
 * forward), y up from the cabin floor, z along it with the nose at +z.
 */

import type { CharacterId } from '../characters.js';
import { SEATED_HIP_AHEAD_M, SEAT_CUSHION_M } from '../clips/kit.js';
import { SEAT_BODY_DEFAULT, seatBody } from '../clips/seatBody.js';
import { FLIGHTS, type CabinId } from './routes.js';

/** Somebody in a seat: row, seat (0 to 2 left, 3 to 5 right) and who. */
export type CabinPassenger = readonly [row: number, seat: number, who: CharacterId];

export const AIRLINER_CABIN = {
  /** Rows of three-and-three, front to back: the rows the desk sells seats in. */
  rows: FLIGHTS.jetRows,
  /**
   * Seat pitch: from one row to the next. Sized for a raccoon, not a
   * person: his back stands a hand's width off his hips, so his knees need
   * the room (`SEAT_BACK_DEPTH_M`).
   */
  pitch: 0.88,
  /** The first row's seat back, back from the forward bulkhead. */
  firstRowZ: -1.6,
  /**
   * One seat's width between armrest centres, and the aisle between the
   * blocks. A raccoon is 0.42 to 0.64 m across the hips sat down, so the
   * seat is cut to him; a person's 0.46 m put every armrest through his fur
   * (16 December).
   */
  seatWidth: 0.68,
  aisle: 0.56,
  /**
   * Cushion top, and the top of the seat back. The cushion is at a
   * raccoon's knee (`SEAT_CUSHION_M`, like `RAIL_SEAT`): sat with his
   * origin on the floor, the `seated` clip puts his soles flat on it.
   */
  cushionY: SEAT_CUSHION_M,
  /**
   * The cushion's back and front edges, ahead of the seat back. A raccoon's
   * back stands a hand off his hips, so he sits well forward; a person's
   * cushion stopped short of his knees and from the aisle his thighs
   * looked to hover over its edge (Film 3, 16 December). It reaches under
   * his knees.
   */
  cushionBackAhead: 0.03,
  cushionFrontAhead: 0.64,
  /** The armrests' top, above the cushion. */
  armrestAbove: 0.18,
  backTopY: 1.12,
  /** The fuselage inside: its radius (wide enough for raccoon-sized seats) and the floor's height above the circle's middle. */
  innerRadius: 2.62,
  floorBelowCentre: 0.6,
  /** Window centres, height, and how many there are per row. */
  windowY: 1.08,
  windowSize: [0.24, 0.34] as const,
  /** Overhead bins: lid hinge height, depth, and length of one bin door. */
  binHingeY: 1.98,
  binDepth: 0.52,
  binLength: 1.58,
  /** The rows whose bin stands open, and the one that will not shut (FLY-017). */
  openBins: [3, 11, 17] as const,
  stuckBin: 11,
  /** A tray table down with a cup on it, by row and seat (FLY-014). */
  trayDown: [
    [6, 2],
    [14, 4],
  ] as const,
  /** Sliding blinds: the share of each window pulled down, by row, repeating. */
  blindPattern: [0, 0.15, 0, 0.6, 0, 0, 1, 0.3] as const,
  /** Reading lights lit, by row and seat. */
  readingLights: [
    [1, 2],
    [4, 0],
    [6, 5],
    [9, 5],
    [10, 3],
    [14, 0],
    [16, 4],
    [19, 1],
    [22, 2],
  ] as const,
  /**
   * The cabin's mood light: the warm amber cove over the bins, a lavender
   * wash on the ceiling between them, the down-light pools' warmth and
   * strength, and how much the far end dims (a share of full).
   */
  mood: {
    cove: '#ffc58a',
    ceiling: '#ece4f1',
    pool: '#ffd9a6',
    poolGlow: 0.32,
    readingGlow: 0.9,
    falloff: 0.32,
  },
  /**
   * The share of the other seats the city's people fill (the airline's load
   * factor), and how far ahead of the seat back a crowd sitter is placed
   * (the crowd renderer sits a figure with its hips over this point).
   */
  loadFactor: 0.8,
  crowdSitForward: 0.3,
  /** The crew's galley trolley: where it stands in the aisle, by row. */
  trolleyRow: 8,
  /**
   * Who is already sitting down when the player boards: the working city,
   * never a flatmate, so nobody meets their own raccoon in row 4. The ones
   * on a lit reading light or a lowered tray are the ones using them.
   */
  passengers: [
    [0, 1, 'banker'],
    [1, 4, 'musician'],
    [2, 0, 'nurse'],
    [2, 5, 'techbro'],
    [3, 2, 'shopkeeper'],
    [4, 0, 'influencer'],
    [5, 3, 'landlord'],
    [6, 2, 'cook'],
    [7, 4, 'caretaker'],
    [9, 5, 'meterreader'],
    [10, 1, 'rider'],
    [12, 3, 'student'],
  ] as readonly CabinPassenger[],
  /** The cabin crew at the trolley, facing aft down the aisle to serve. */
  crew: { who: 'server' as CharacterId, aheadOfTrolley: 0.62 },
  /**
   * From a row's seat back forward to the backrest's face at a seated
   * raccoon's hip height (the back leans `SEAT_BACK_LEAN`).
   */
  backFaceAhead: 0.105,
  /** From a row's seat back forward to where a seated passenger of middling build stands (`cabinSitForward`). */
  sitForward: 0.105 + SEAT_BODY_DEFAULT.back - SEATED_HIP_AHEAD_M,
  /**
   * The cabin's classes (16 December, the founder: "brand need to be number
   * and for sit"): the front rows are business, then comfort, then economy,
   * as the desk sells them (`FLIGHTS.businessRows`, `comfortRows`). Each has
   * its own seat; a partition and a curtain stand at each change.
   */
  classRows: { business: FLIGHTS.businessRows, comfort: FLIGHTS.comfortRows },
  /** The overwing exit rows (0 first): EXIT signs over the aisle, the doors in the wall. */
  exitRows: [11, 12] as const,
  /** A folded blanket and a pillow left on these empty seats, by row and seat. */
  blankets: [
    [0, 2],
    [1, 0],
    [3, 5],
    [5, 1],
    [8, 0],
    [13, 5],
    [16, 2],
    [20, 4],
  ] as const,
  /**
   * Row placards under the bins' aisle edge: the row number and its three
   * letters, lit, the way a passenger finds 14C. Size in metres.
   */
  rowPlacard: [0.3, 0.055] as const,
  colours: {
    seat: '#2f4a66',
    /** Comfort: a deeper blue cloth; business: cream leather on an indigo shell. */
    seatComfort: '#26405e',
    seatBusiness: '#e7dcc8',
    businessShell: '#263553',
    /** Headrest covers: plain cloth in each class's own shade, no words on them. */
    headrest: '#d9dde2',
    headrestComfort: '#e9e4d8',
    headrestBusiness: '#f2ece0',
    curtain: '#2b3a5c',
    partition: '#e6e2da',
    /** The aisle's floor path light, and the row placards' lit ink. */
    pathLight: '#fff1d6',
    placard: '#1d232b',
    shell: '#f1efea',
    binLid: '#e9e7e2',
    carpet: '#4a5563',
    carpetStripe: '#c9a046',
    plastic: '#d8d6d1',
    dark: '#2a2d31',
    metal: '#a9adb2',
    trolley: '#c4c8cc',
  },
} as const;

/** Which class a row (0 first) is in. */
export function cabinClassOf(row: number): CabinId {
  const { business, comfort } = AIRLINER_CABIN.classRows;
  if (row < business) return 'business';
  return row < business + comfort ? 'comfort' : 'economy';
}

/** Where a row's seat back stands along the cabin. */
export function cabinRowZ(row: number): number {
  return AIRLINER_CABIN.firstRowZ - row * AIRLINER_CABIN.pitch;
}

/**
 * From a row's seat back forward to where this raccoon's origin goes when
 * he sits there: his back on the backrest's face, his hips over the cushion
 * (a seated clip puts his hip bone `SEATED_HIP_AHEAD_M` ahead of his origin).
 */
export function cabinSitForward(who: CharacterId): number {
  return AIRLINER_CABIN.backFaceAhead + seatBody(who).back - SEATED_HIP_AHEAD_M;
}

/** A seat's middle across the cabin: seats 0 to 2 on the left, 3 to 5 on the right. */
export function cabinSeatX(seat: number): number {
  const { seatWidth, aisle } = AIRLINER_CABIN;
  const block = seat < 3 ? 1 : -1;
  const inBlock = seat < 3 ? 2 - seat : seat - 3;
  return block * (aisle / 2 + seatWidth / 2 + inBlock * seatWidth);
}

/** What the screen says in the cabin while the flight is in the air. */
export const CABIN_RIDE_COPY = {
  seat: 'Seat',
  skip: 'Skip to landing',
  skipNote: 'Seatbelt on',
  off: 'Off the plane',
  offNote: 'Bags and all',
} as const;
