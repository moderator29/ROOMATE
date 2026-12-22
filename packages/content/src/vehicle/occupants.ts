/**
 * Who rides in the moving traffic (lane 4, 16 December): every car on the
 * move has a raccoon at the wheel, some have a passenger beside them or two
 * in the back, and a bus carries riders at its windows. Nobody is human and
 * nothing drives itself. Parked cars sit empty.
 *
 * Drawn low tier by the fleet (`apps/client/src/world/vehicle/fleet.ts`): a
 * head and shoulders each, instanced, so a street of forty cars and its
 * riders is two more draw calls.
 */

export const VEHICLE_OCCUPANTS = {
  /** From a seated raccoon's hip to the middle of its head, metres. */
  headAboveHipM: 0.47,
  /** Most riders drawn in one vehicle, the driver included. */
  maxPerVehicle: 8,
  /** Past this nobody can make out a head behind tinted glass, so none is drawn. */
  seenWithinM: 60,
  /** Chance, out of 100, that the front passenger's seat is taken. */
  frontPassengerPct: 38,
  /** Chance, out of 100, that each rear seat is taken. */
  rearPassengerPct: 18,
  /** A bus's window seats: rows this far apart, from this share of the length behind the driver. */
  busRowM: 1.15,
  busFirstRowBackM: 1.6,
  /** The window seats sit this share of the width out from the middle. */
  busSeatOut: 0.3,
  /** Chance, out of 100, that each bus window seat is taken. */
  busRiderPct: 62,
  /** Body sizes vary, the smallest and the largest as a share of the reference. */
  scale: [0.86, 1.08] as const,
  /** Fur shades: the instance colour multiplies the head's own grey. */
  fur: ['#ffffff', '#e6e2dc', '#c9c6c2', '#f3ece2', '#d8d3cb'] as const,
  /** Tops, calm and everyday: no brand, no logo. */
  tops: [
    '#3b5b7a',
    '#8c3b32',
    '#2f4a3c',
    '#c99a2e',
    '#e8e4dc',
    '#5a4a6a',
    '#2a2d33',
    '#b5654a',
    '#6f8f9e',
    '#d0b48a',
  ] as const,
} as const;
