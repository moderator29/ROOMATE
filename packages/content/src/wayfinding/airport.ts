/**
 * Riverside International, signed the way real airports are: numbers
 * everywhere and the brand almost nowhere. The kerb has its drop-off zones
 * by number, taxis, buses, the Glide and parking, each on its own post; the
 * road in has a gantry that says where the lanes go; inside, the self
 * check-in kiosks are numbered, and each gate has its boarding zones painted
 * on the floor and named on a blade beside the desk.
 *
 * Everything is placed in the terminal's own frame, which is also the
 * airfield's (`flight/terminal.ts` and the landside plan in
 * `apps/client/src/world/airport/buildings/landsidePlan.ts`): metres, x east,
 * z south, the doors on the south wall at z 34, the forecourt kerb at z 47.8.
 * The lit identity (the terminal's name, the desks' airline headers) is
 * drawn by the client from `flight/identity.ts`; this file is the kit's.
 */

import { AIRPORT_SIGN_COPY, BOARDING_ZONES } from '../flight/identity.js';
import { AIRPORT_GATES, RIVERSIDE_INTL } from '../flight/terminal.js';
import type { PlacedSign, SignFace } from './kit.js';

const S = AIRPORT_SIGN_COPY;

/** The forecourt's top, where the kerb posts stand. */
const FORECOURT_Y = 0.18;
/** The kerb posts stand just in from the kerb edge, facing the road. */
const KERB_Z = 47.0;
/** The canopy's underside over the doors. */
const CANOPY_UNDER = 6.25;

/** A sign on a post at the kerb, read from a car pulling in. */
function kerbTotem(
  x: number,
  face: SignFace,
  size: readonly [number, number] = [0.95, 1.25],
): PlacedSign {
  return {
    kind: 'totem',
    at: [x, FORECOURT_Y + 1.15 + size[1] / 2, KERB_Z],
    size,
    face,
    back: face,
  };
}

/** The kerb from west to east: buses, taxis, the two drop-off zones, no waiting, the Glide, parking. */
const KERB: readonly PlacedSign[] = [
  kerbTotem(-46, { tone: 'service', pictos: ['bus'], label: S.bus }),
  kerbTotem(-20, { tone: 'exit', pictos: ['taxi'], label: S.taxi, sub: S.taxiSub }, [1.1, 1.25]),
  kerbTotem(2, { tone: 'exit', badge: '1', label: S.dropOff, sub: S.dropOffSub }, [1.1, 1.25]),
  kerbTotem(26, { tone: 'exit', badge: '2', label: S.dropOff, sub: S.dropOffSub }, [1.1, 1.25]),
  kerbTotem(14, { tone: 'service', label: S.noStopping, sub: S.dropOffSub }),
  kerbTotem(36, { tone: 'service', pictos: ['train'], label: S.glide }),
  kerbTotem(64, { tone: 'platform', badge: 'P', label: S.parking, sub: S.shortStay }),
  kerbTotem(-70, { tone: 'platform', badge: 'P', label: S.parking, sub: S.longStay }),
];

/**
 * Under the canopy, over the two doors: the zone and what is behind the
 * door, in the airport's signal yellow on charcoal.
 */
const CANOPY: readonly PlacedSign[] = [
  {
    kind: 'hanging',
    at: [7, CANOPY_UNDER - 0.9, 45.2],
    size: [2.6, 0.62],
    hangTo: CANOPY_UNDER,
    face: { tone: 'exit', badge: '1', pictos: ['plane'], label: S.departures, sub: S.desks },
  },
  {
    kind: 'hanging',
    at: [26, CANOPY_UNDER - 0.9, 45.2],
    size: [2.6, 0.62],
    hangTo: CANOPY_UNDER,
    face: { tone: 'exit', badge: '2', pictos: ['plane'], label: S.departures, sub: S.desks },
  },
  {
    kind: 'hanging',
    at: [12, CANOPY_UNDER - 2.2, 35.4],
    size: [2.2, 0.5],
    hangTo: CANOPY_UNDER,
    face: { tone: 'service', pictos: ['train'], label: S.glide, arrow: 'ahead' },
    back: { tone: 'exit', pictos: ['checkIn'], label: S.checkIn, arrow: 'ahead' },
  },
];

/**
 * The road in: a gantry over the kerb lanes before the terminal, the kerb
 * lanes ahead to departures, the through lanes on to parking. Faced to a
 * driver coming from the west (looking +x).
 */
export const AIRPORT_GANTRY = { x: -150, posts: [47.5, 76.5], top: 7.6 } as const;

const ROAD: readonly PlacedSign[] = [
  {
    kind: 'wall',
    at: [AIRPORT_GANTRY.x - 0.2, 6.2, 54],
    turn: -Math.PI / 2,
    size: [5.6, 1.6],
    face: {
      tone: 'platform',
      pictos: ['plane'],
      label: S.departures,
      sub: `Terminal 1 · ${S.dropOff}`,
      arrow: 'ahead',
    },
  },
  {
    kind: 'wall',
    at: [AIRPORT_GANTRY.x - 0.2, 6.2, 70],
    turn: -Math.PI / 2,
    size: [5.6, 1.6],
    face: {
      tone: 'platform',
      badge: 'P',
      label: S.parking,
      sub: `${S.shortStay} · ${S.longStay}`,
      arrow: 'aheadRight',
    },
  },
];

/** The self check-in kiosks: numbered, with one hanging sign over the three. */
function kiosks(): PlacedSign[] {
  const placed = RIVERSIDE_INTL.objects.filter((o) => o.kind === 'checkin-kiosk');
  const signs: PlacedSign[] = placed.map((kiosk, i) => ({
    kind: 'plate',
    bare: true,
    /* On the kiosk's body under the screen, facing the hall (west). */
    at: [kiosk.x - 0.21, 1.12, kiosk.z],
    turn: -Math.PI / 2,
    size: [0.24, 0.16],
    face: { tone: 'platform', badge: String(i + 1) },
  }));
  if (placed.length > 0) {
    const z = placed.reduce((sum, k) => sum + k.z, 0) / placed.length;
    signs.push({
      kind: 'hanging',
      at: [15.6, 2.75, z],
      turn: -Math.PI / 2,
      size: [2.4, 0.5],
      face: { tone: 'service', pictos: ['checkIn'], label: S.selfCheckIn },
    });
  }
  return signs;
}

/**
 * Each of ROOMATE's gates: its boarding zones painted on the floor in front
 * of the desk, a lane each, and a blade on the desk's side naming them.
 */
function gateZones(): PlacedSign[] {
  const signs: PlacedSign[] = [];
  for (const { gate, deskId } of AIRPORT_GATES) {
    const desk = RIVERSIDE_INTL.objects.find((o) => o.id === deskId);
    if (desk === undefined) continue;
    /* Gate 2's lanes run east of its seats; gate 1's west of them. */
    const side = gate === '1' ? -1 : 1;
    BOARDING_ZONES.forEach((zone, i) => {
      signs.push({
        kind: 'floor',
        at: [desk.x + side * (i - 1) * 0.85, 0, desk.z + 2.1],
        size: [0.62, 0.62],
        face: { tone: 'paintWarn', badge: zone },
      });
    });
    signs.push({
      kind: 'totem',
      at: [desk.x - side * 1.55, 1.35, desk.z + 0.9],
      size: [0.62, 1.1],
      face: {
        tone: 'platform',
        rows: BOARDING_ZONES.map((zone) => ({ badge: zone, label: `${S.zone} ${zone}` })),
        label: `${S.gates} ${gate}`,
      },
    });
  }
  return signs;
}

/** Every kit sign at the airport, landside and airside. */
export function airportSigns(): readonly PlacedSign[] {
  return [...KERB, ...CANOPY, ...ROAD, ...kiosks(), ...gateZones()];
}
