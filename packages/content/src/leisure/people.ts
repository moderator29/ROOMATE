/**
 * Who is at the Overnight, and where: staff first, then guests, seats first,
 * never more than a place can hold (`docs/design/LEISURE.md` §7).
 *
 * The three rules are Lane 1's people-in-a-place rules, written down in
 * `docs/BUILD-FLOW.md`: **staff lead** (a place has its staff before it has
 * a single guest), **seat first** (a guest takes a seat, a lounger or a
 * step before anybody is put standing), and **a density cap** per area and
 * per hour. Lane 1's system was not on any branch when the Overnight was
 * built, so the rules run in `packages/sim/src/stay/occupancy.ts` over this
 * data, shaped so the shared system can take it over without a change here.
 *
 * The models are the cast's own, on their own clips; the costumes are
 * whatever the cast wears today, and Lane 22 dresses staff in uniforms.
 */

import type { CharacterId } from '../characters.js';
import type { RoundsDef } from '../city/hospital.js';
import {
  OVERNIGHT_FLOOR_9,
  OVERNIGHT_LOBBY,
  OVERNIGHT_ROOF,
  OVERNIGHT_ROOM_904,
} from '../city/places.js';
import { OVERNIGHT_BAR_STAFF_AT, OVERNIGHT_IDS, OVERNIGHT_POOL } from './overnight.js';

/** Somebody on duty, standing at their post facing the way they serve. */
export interface StaffDef {
  readonly id: string;
  readonly place: string;
  readonly name: string;
  readonly role: string;
  readonly model: CharacterId;
  readonly build?: { readonly height: number; readonly girth: number };
  readonly x: number;
  readonly z: number;
  /** Degrees, 0 is +Z. */
  readonly facing: number;
  /** Hands busy: typing, pouring, folding. */
  readonly busy: boolean;
  /** On duty between these sim hours; the close may pass midnight. */
  readonly from: number;
  readonly to: number;
}

/** Where a guest can be: on a seat (an object's rest anchor), in the water, or standing. */
export type GuestSpot =
  | { readonly kind: 'seat'; readonly objectId: string; readonly seat: number }
  | {
      readonly kind: 'swim';
      readonly x: number;
      readonly z: number;
      readonly facing: number;
    }
  | {
      readonly kind: 'stand';
      readonly x: number;
      readonly z: number;
      readonly facing: number;
    };

export interface GuestSlotDef {
  readonly id: string;
  readonly area: string;
  readonly model: CharacterId;
  readonly build?: { readonly height: number; readonly girth: number };
  readonly spot: GuestSpot;
}

/**
 * An area of a place with its own crowd: the hours it is used and how many
 * guests it holds at each, as a fraction of its cap.
 */
export interface AreaDef {
  readonly id: string;
  readonly place: string;
  /** Never more guests than this, whatever the hour. */
  readonly cap: number;
  /** Open between these sim hours; nobody is put here outside them. */
  readonly from: number;
  readonly to: number;
  /** The busiest hour, when the area is at its cap. */
  readonly peak: number;
  /** Hours either side of the peak before it falls to a quarter. */
  readonly spread: number;
}

const POOL_TOP = OVERNIGHT_POOL.z - OVERNIGHT_POOL.depth / 2;

/**
 * Calm, not crowded: the founder's "neat street" ruling holds indoors too,
 * so every cap is low and a place reads as used, never packed.
 */
export const OVERNIGHT_AREAS: readonly AreaDef[] = [
  { id: 'lobby', place: OVERNIGHT_LOBBY, cap: 4, from: 6, to: 24, peak: 15, spread: 7 },
  { id: 'lounge', place: OVERNIGHT_LOBBY, cap: 2, from: 7, to: 23, peak: 18, spread: 5 },
  { id: 'corridor', place: OVERNIGHT_FLOOR_9, cap: 1, from: 8, to: 23, peak: 12, spread: 6 },
  { id: 'pool', place: OVERNIGHT_ROOF, cap: 3, from: 7, to: 22, peak: 14, spread: 4 },
  { id: 'loungers', place: OVERNIGHT_ROOF, cap: 3, from: 8, to: 20, peak: 14, spread: 4 },
  { id: 'steps', place: OVERNIGHT_ROOF, cap: 3, from: 9, to: 24, peak: 20, spread: 4 },
  { id: 'bar', place: OVERNIGHT_ROOF, cap: 3, from: 11, to: 25, peak: 21, spread: 4 },
];

export const OVERNIGHT_STAFF: readonly StaffDef[] = [
  {
    id: 'overnight-receptionist-a',
    place: OVERNIGHT_LOBBY,
    name: 'Opal',
    role: 'Reception',
    model: 'server',
    x: 4.6,
    z: 0.6,
    facing: 0,
    busy: true,
    from: 0,
    to: 24,
  },
  {
    id: 'overnight-receptionist-b',
    place: OVERNIGHT_LOBBY,
    name: 'Fenn',
    role: 'Reception',
    model: 'shopkeeper',
    build: { height: 0.95, girth: 0.96 },
    x: 2.0,
    z: 0.6,
    facing: 0,
    busy: false,
    from: 7,
    to: 23,
  },
  {
    id: 'overnight-doorkeeper',
    place: OVERNIGHT_LOBBY,
    name: 'Moss',
    role: 'Door',
    model: 'rider',
    x: 5.6,
    z: 9,
    facing: 60,
    busy: false,
    from: 6,
    to: 24,
  },
  {
    id: 'overnight-concierge',
    place: OVERNIGHT_LOBBY,
    name: 'Basil',
    role: 'Concierge',
    model: 'banker',
    x: 9.6,
    z: 0.35,
    facing: 0,
    busy: true,
    from: 7,
    to: 23,
  },
  {
    id: 'overnight-housekeeper',
    place: OVERNIGHT_FLOOR_9,
    name: 'Ines',
    role: 'Housekeeping',
    model: 'nurse',
    build: { height: 0.92, girth: 1.0 },
    x: 14.4,
    z: 1.55,
    facing: 180,
    busy: true,
    from: 8,
    to: 17,
  },
  {
    id: 'overnight-bartender',
    place: OVERNIGHT_ROOF,
    name: 'Cass',
    role: 'Bar',
    model: 'cook',
    x: OVERNIGHT_BAR_STAFF_AT.x,
    z: OVERNIGHT_BAR_STAFF_AT.z,
    facing: 0,
    busy: true,
    from: 11,
    to: 25,
  },
  {
    id: 'overnight-pool-attendant',
    place: OVERNIGHT_ROOF,
    name: 'Moss',
    role: 'Pool',
    model: 'caretaker',
    x: 20.6,
    z: 5.35,
    facing: 0,
    busy: false,
    from: 7,
    to: 22,
  },
];

/** The doorman, on the street under the canopy. Drawn by the street, not the lobby. */
export const OVERNIGHT_DOORMAN = {
  name: 'Hale',
  model: 'caretaker' as CharacterId,
  from: 6,
  to: 24,
} as const;

/** Every guest slot, in the order each area fills. Seats come first in every area. */
export const OVERNIGHT_GUESTS: readonly GuestSlotDef[] = [
  /* Lobby: the sofa and the armchairs first, then a guest at the desk queue. */
  {
    id: 'g-lobby-sofa-0',
    area: 'lobby',
    model: 'influencer',
    spot: { kind: 'seat', objectId: 'overnight-sofa', seat: 0 },
  },
  {
    id: 'g-lobby-armchair-b',
    area: 'lobby',
    model: 'techbro',
    spot: { kind: 'seat', objectId: 'overnight-armchair-b', seat: 0 },
  },
  {
    id: 'g-lobby-sofa-1',
    area: 'lobby',
    model: 'student',
    build: { height: 0.82, girth: 0.9 },
    spot: { kind: 'seat', objectId: 'overnight-sofa', seat: 1 },
  },
  {
    id: 'g-lobby-armchair-a',
    area: 'lobby',
    model: 'nightowl',
    spot: { kind: 'seat', objectId: 'overnight-armchair-a', seat: 0 },
  },
  {
    /* Waiting for a lift, on the phone: standing, never on the ottoman. */
    id: 'g-lobby-lift-wait',
    area: 'lobby',
    model: 'musician',
    spot: { kind: 'stand', x: 14.9, z: 2.5, facing: 180 },
  },
  {
    id: 'g-lobby-queue',
    area: 'lobby',
    model: 'rider',
    spot: { kind: 'stand', x: 8.9, z: 3.0, facing: -90 },
  },
  /* Lounge. */
  {
    id: 'g-lounge-chair-a1',
    area: 'lounge',
    model: 'banker',
    spot: { kind: 'seat', objectId: 'overnight-cafe-chair-a1', seat: 0 },
  },
  {
    id: 'g-lounge-armchair',
    area: 'lounge',
    model: 'boss',
    spot: { kind: 'seat', objectId: 'overnight-lounge-armchair', seat: 0 },
  },
  {
    id: 'g-lounge-chair-b1',
    area: 'lounge',
    model: 'cryptodegen',
    spot: { kind: 'seat', objectId: 'overnight-cafe-chair-b1', seat: 0 },
  },
  /* The ninth floor: somebody in a robe on the way to the lift. */
  {
    id: 'g-corridor',
    area: 'corridor',
    model: 'freeloader',
    spot: { kind: 'stand', x: 11.2, z: 2.9, facing: -90 },
  },
  /* Roof: loungers, then the pool, the steps and the bar. */
  ...[0, 2, 4, 1, 3].map((i, n): GuestSlotDef => ({
    id: `g-lounger-south-${String(i)}`,
    area: 'loungers',
    model: (['influencer', 'boss', 'student', 'musician', 'nurse'] as const)[n] ?? 'boss',
    spot: { kind: 'seat', objectId: `overnight-lounger-south-${String(i)}`, seat: 0 },
  })),
  ...[
    { x: 11.0, z: POOL_TOP + 1.3, facing: 70, model: 'caretaker' as const },
    { x: 15.2, z: POOL_TOP + 2.6, facing: -110, model: 'rider' as const },
    { x: 13.0, z: POOL_TOP + 3.4, facing: 160, model: 'techbro' as const },
    { x: 17.2, z: POOL_TOP + 1.2, facing: -30, model: 'student' as const },
  ].map(({ x, z, facing, model }, i): GuestSlotDef => ({
    id: `g-swim-${String(i)}`,
    area: 'pool',
    model,
    ...(model === 'student' ? { build: { height: 0.8, girth: 0.9 } } : {}),
    spot: { kind: 'swim', x, z, facing },
  })),
  ...[0, 5, 2, 7, 3].map((seatIndex, n): GuestSlotDef => ({
    id: `g-steps-${String(seatIndex)}`,
    area: 'steps',
    model:
      (['banker', 'cryptodegen', 'freeloader', 'meterreader', 'influencer'] as const)[n] ??
      'banker',
    spot: { kind: 'seat', objectId: 'overnight-steps', seat: seatIndex },
  })),
  ...[0, 2, 1].map((i, n): GuestSlotDef => ({
    id: `g-bar-stool-${String(i)}`,
    area: 'bar',
    model: (['server', 'techbro', 'boss'] as const)[n] ?? 'server',
    spot: { kind: 'seat', objectId: `overnight-bar-stool-${String(i)}`, seat: 0 },
  })),
  {
    id: 'g-bar-chair-a0',
    area: 'bar',
    model: 'musician',
    spot: { kind: 'seat', objectId: 'overnight-roof-chair-a0', seat: 0 },
  },
  {
    id: 'g-bar-chair-b1',
    area: 'bar',
    model: 'student',
    build: { height: 0.82, girth: 0.9 },
    spot: { kind: 'seat', objectId: 'overnight-roof-chair-b1', seat: 0 },
  },
];

/** Room 904 is the player's: nobody else is ever put in it. */
export const OVERNIGHT_PRIVATE_PLACES: readonly string[] = [OVERNIGHT_ROOM_904];

/** The desk object every check-in is made at, for anything that needs its id. */
export const OVERNIGHT_DESK_ID = OVERNIGHT_IDS.desk;

/** Somebody on a loop of stops in a place, between two sim hours. */
export interface WalkerSlotDef {
  readonly place: string;
  readonly from: number;
  readonly to: number;
  readonly def: RoundsDef;
}

/**
 * The people who move: the porter between his trolley and the lifts, and a
 * guest in a towel between the changing rooms and the loungers. Every leg is
 * a straight line walked out on the plan, clear of furniture.
 */
export const OVERNIGHT_WALKERS: readonly WalkerSlotDef[] = [
  {
    place: OVERNIGHT_LOBBY,
    from: 6,
    to: 24,
    def: {
      id: 'overnight-porter',
      name: 'Rook',
      role: 'Porter',
      model: 'caretaker',
      pace: 0.9,
      stops: [
        { x: 9.25, z: 11.0, facing: 90, pause: 8, busy: true },
        { x: 11.5, z: 6.2, facing: 0, pause: 0, busy: false },
        { x: 13.2, z: 6.2, facing: 0, pause: 0, busy: false },
        { x: 14.0, z: 2.4, facing: 180, pause: 6, busy: false },
        { x: 13.2, z: 6.2, facing: 0, pause: 0, busy: false },
        { x: 11.5, z: 6.2, facing: 0, pause: 0, busy: false },
      ],
    },
  },
  {
    place: OVERNIGHT_ROOF,
    from: 8,
    to: 20,
    def: {
      id: 'overnight-towel-guest',
      name: 'A guest',
      role: 'Guest',
      model: 'rider',
      pace: 0.75,
      stops: [
        { x: 5.2, z: 8.0, facing: 90, pause: 5, busy: false },
        { x: 7.4, z: 12.0, facing: 90, pause: 0, busy: false },
        { x: 19.0, z: 12.0, facing: 90, pause: 0, busy: false },
        { x: 19.6, z: 7.0, facing: 90, pause: 7, busy: true },
        { x: 19.0, z: 12.0, facing: -90, pause: 0, busy: false },
        { x: 7.4, z: 12.0, facing: -90, pause: 0, busy: false },
      ],
    },
  },
];
