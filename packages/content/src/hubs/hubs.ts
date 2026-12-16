/**
 * The city's other front doors, built to Riverside International's standard
 * (the founder, 16 December: "more areas like that but different name and
 * looks ... would make it a whole city vibes ... clean and vibrant"). Each
 * hub has its own invented name, its own architecture, its own job and its
 * own colour of light, so a traveller knows which door they are at by the
 * silhouette and the glow before they can read the sign:
 *
 * - **Harbourlight**, the ferry and cruise terminal: a rolling wave roof
 *   over a glass hall, boarding bridges out to the quay, sea-teal light.
 * - **Central**, the rail and coach interchange: one great arched roof with
 *   a glazed lunette, a clock in the arch and a departures wall, ember light.
 * - **Fernhollow Regional**, the small airport: a warm timber-and-glass
 *   front under a low pitched roof, a little tower, spring-green light.
 *
 * Every hub is drawn in its own frame: x along the front, z out toward the
 * road, the hall's glass face at z 0, the canopy over the walk, the kerb,
 * then the road. Nothing here names a real place, operator or brand.
 */

import type { CharacterId } from '../characters.js';

export type HubId = 'harbourlight' | 'central' | 'fernhollow';

/** The roof that makes a hub's silhouette. */
export type HubRoof = 'wave' | 'arch' | 'pitched';

export interface HubVehicle {
  readonly kind: 'taxi' | 'bus' | 'coach' | 'car';
  /** Along the kerb, metres. */
  readonly x: number;
  /** Which lane: 0 is the kerb lane. */
  readonly lane: number;
  readonly colour: string;
}

export interface HubTraveller {
  readonly model: CharacterId;
  readonly x: number;
  readonly z: number;
  /** Degrees, 0 is +z (toward the road). */
  readonly facing: number;
  readonly busy: boolean;
  /** The bag at their side, if any. */
  readonly bag?: {
    readonly kind: 'check' | 'cabin' | 'duffel' | 'backpack';
    readonly colour: string;
  };
}

export interface HubDef {
  readonly id: HubId;
  /** The lit name: the lead word in the hub's accent, the rest in white. */
  readonly lead: string;
  readonly rest: string;
  /** What it is for, on the kerb signs. */
  readonly job: string;
  readonly roof: HubRoof;
  readonly colours: {
    /** The lead word's light and the badge ground. */
    readonly accent: string;
    readonly badge: string;
    /** The line of light along the canopy edge, and the pools on the paving. */
    readonly line: string;
    /** The glazing's glow at night. */
    readonly glass: string;
    /** The cladding's tint by day. */
    readonly cladding: string;
  };
  /** The hall: its front's length, its depth back from the glass, the glass's height. */
  readonly hall: { readonly length: number; readonly depth: number; readonly height: number };
  /** The canopy over the walk: its depth out from the glass and its height. */
  readonly canopy: { readonly depth: number; readonly height: number };
  /** The kerb's distance out from the glass, and the road's lanes beyond it. */
  readonly kerbZ: number;
  readonly lanes: number;
  readonly vehicles: readonly HubVehicle[];
  readonly travellers: readonly HubTraveller[];
  /** Pictogram on the name's badge. */
  readonly picto: 'ship' | 'train' | 'plane';
}

const LANE_M = 3.4;

/** Where a lane's middle is, out from the glass. */
export function hubLaneZ(hub: HubDef, lane: number): number {
  return hub.kerbZ + LANE_M * (lane + 0.5);
}

/** How wide the road is, kerb to far edge. */
export function hubRoadWidth(hub: HubDef): number {
  return hub.lanes * LANE_M;
}

const NAVY = '#2f4a5c';
const BRICK = '#8c3b32';
const TAN = '#b99460';
const MOSS = '#3e5e4a';
const MUSTARD = '#c99a2e';
const PLUM = '#7a4a63';
const CREAM = '#d8d2c6';

export const HUBS: Readonly<Record<HubId, HubDef>> = {
  harbourlight: {
    id: 'harbourlight',
    lead: 'Harbourlight',
    rest: '  Ferry and Cruise',
    job: 'Ferries · Cruise check-in',
    roof: 'wave',
    picto: 'ship',
    colours: {
      accent: '#5fe3da',
      badge: '#0f6a72',
      line: '#7ff0ff',
      glass: '#1a6f8c',
      cladding: '#eef2f3',
    },
    hall: { length: 64, depth: 26, height: 9 },
    canopy: { depth: 9, height: 5.6 },
    kerbZ: 12,
    lanes: 3,
    vehicles: [
      { kind: 'coach', x: -16, lane: 0, colour: '#e9ecef' },
      { kind: 'taxi', x: 4, lane: 0, colour: '#e8b92f' },
      { kind: 'taxi', x: 10, lane: 0, colour: '#e8b92f' },
      { kind: 'car', x: 21, lane: 0, colour: '#4a5868' },
      { kind: 'car', x: -2, lane: 1, colour: '#d2cbbb' },
    ],
    travellers: [
      {
        model: 'banker',
        x: -6,
        z: 3.2,
        facing: 160,
        busy: true,
        bag: { kind: 'check', colour: NAVY },
      },
      {
        model: 'influencer',
        x: -3.6,
        z: 5.8,
        facing: 30,
        busy: true,
        bag: { kind: 'cabin', colour: PLUM },
      },
      {
        model: 'student',
        x: 3,
        z: 2.6,
        facing: 190,
        busy: false,
        bag: { kind: 'backpack', colour: MOSS },
      },
      {
        model: 'rider',
        x: 7.4,
        z: 10.2,
        facing: 0,
        busy: false,
        bag: { kind: 'duffel', colour: TAN },
      },
      {
        model: 'techbro',
        x: 14,
        z: 4.4,
        facing: 220,
        busy: true,
        bag: { kind: 'check', colour: BRICK },
      },
      {
        model: 'shopkeeper',
        x: -12.5,
        z: 9.6,
        facing: 10,
        busy: false,
        bag: { kind: 'check', colour: MUSTARD },
      },
    ],
  },
  central: {
    id: 'central',
    lead: 'Central',
    rest: '  Rail and Coach',
    job: 'Trains · Coaches · Buses',
    roof: 'arch',
    picto: 'train',
    colours: {
      accent: '#ff8a4c',
      badge: '#a33a1a',
      line: '#ffb067',
      glass: '#3a4f9a',
      cladding: '#e7dfd2',
    },
    hall: { length: 56, depth: 40, height: 8 },
    canopy: { depth: 8, height: 5.2 },
    kerbZ: 11,
    lanes: 3,
    vehicles: [
      { kind: 'bus', x: -18, lane: 0, colour: '#d6452f' },
      { kind: 'bus', x: -4, lane: 0, colour: '#d6452f' },
      { kind: 'taxi', x: 9, lane: 0, colour: '#e8b92f' },
      { kind: 'taxi', x: 15, lane: 0, colour: '#e8b92f' },
      { kind: 'coach', x: 6, lane: 1, colour: '#2f5d8a' },
    ],
    travellers: [
      {
        model: 'student',
        x: -9,
        z: 3.4,
        facing: 170,
        busy: true,
        bag: { kind: 'backpack', colour: BRICK },
      },
      {
        model: 'cook',
        x: -6.6,
        z: 4,
        facing: 200,
        busy: false,
        bag: { kind: 'duffel', colour: NAVY },
      },
      {
        model: 'musician',
        x: 1.5,
        z: 9.2,
        facing: 0,
        busy: true,
        bag: { kind: 'cabin', colour: MOSS },
      },
      {
        model: 'banker',
        x: 5.5,
        z: 2.8,
        facing: 180,
        busy: true,
        bag: { kind: 'cabin', colour: CREAM },
      },
      {
        model: 'nurse',
        x: 12,
        z: 5.2,
        facing: 240,
        busy: false,
        bag: { kind: 'check', colour: PLUM },
      },
      {
        model: 'rider',
        x: 18.4,
        z: 9.6,
        facing: 20,
        busy: false,
        bag: { kind: 'check', colour: MUSTARD },
      },
    ],
  },
  fernhollow: {
    id: 'fernhollow',
    lead: 'Fernhollow',
    rest: '  Regional Airport',
    job: 'Departures · Arrivals',
    roof: 'pitched',
    picto: 'plane',
    colours: {
      accent: '#a6f07a',
      badge: '#2f6b2c',
      line: '#ffd48a',
      glass: '#2d6a54',
      cladding: '#efe6d6',
    },
    hall: { length: 44, depth: 22, height: 6.5 },
    canopy: { depth: 7, height: 4.4 },
    kerbZ: 10,
    lanes: 2,
    vehicles: [
      { kind: 'taxi', x: -8, lane: 0, colour: '#e8b92f' },
      { kind: 'car', x: 1, lane: 0, colour: '#7b2f2c' },
      { kind: 'bus', x: 14, lane: 0, colour: '#3e7d4a' },
      { kind: 'car', x: -16, lane: 1, colour: '#e6e4de' },
    ],
    travellers: [
      {
        model: 'shopkeeper',
        x: -5,
        z: 2.8,
        facing: 190,
        busy: true,
        bag: { kind: 'check', colour: TAN },
      },
      {
        model: 'techbro',
        x: -1.8,
        z: 6.4,
        facing: 10,
        busy: true,
        bag: { kind: 'cabin', colour: NAVY },
      },
      {
        model: 'influencer',
        x: 4.2,
        z: 3.4,
        facing: 150,
        busy: false,
        bag: { kind: 'check', colour: BRICK },
      },
      {
        model: 'cook',
        x: 9,
        z: 8.4,
        facing: 330,
        busy: false,
        bag: { kind: 'duffel', colour: MOSS },
      },
    ],
  },
};

export const HUB_IDS: readonly HubId[] = ['harbourlight', 'central', 'fernhollow'];
