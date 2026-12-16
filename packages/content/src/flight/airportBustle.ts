/**
 * Riverside International, busy (the founder, 16 December: "busy people
 * around especially in malls airports"). The travellers who pass through
 * round the posted staff, the queue and the seated few of `AIRPORT_CROWD`:
 * in at the doors pulling cases, a stop at a desk or a kiosk, through
 * security, a look at the shop or the cafe, a seat at the gate, and out
 * through the gate; people off the train who check the arrivals board and
 * head for the cabs; people off a flight who wander airside before the next.
 *
 * Places only (`city/bustle.ts`): routes come from the terminal's floor.
 */

import type { PlaceBustleDef } from '../city/bustle.js';

export const AIRPORT_BUSTLE: PlaceBustleDef = {
  seed: 'riverside-intl-bustle',
  people: 46,
  busyByHour: [
    0.12, 0.1, 0.1, 0.12, 0.25, 0.55, 0.85, 1, 1, 0.9, 0.8, 0.75, 0.8, 0.8, 0.75, 0.8, 0.9, 1, 0.95,
    0.85, 0.7, 0.5, 0.3, 0.18,
  ],
  pace: { min: 0.95, max: 1.3 },
  doors: [
    { id: 'front', x: 7, z: 33.3, inward: 180, outsideM: 3 },
    { id: 'rail', x: 12, z: 33.3, inward: 180, outsideM: 3 },
    /* The jet bridges, beyond the gate desks: boarding is going through them. */
    { id: 'gate-1', x: 27, z: 14.9, inward: 0, outsideM: 0 },
    { id: 'gate-2', x: 43, z: 14.9, inward: 0, outsideM: 0 },
  ],
  spots: [
    {
      id: 'desk-4',
      x: 11.4,
      z: 18.55,
      facing: 180,
      linger: { min: 14, max: 28 },
      spread: 0.15,
      busy: true,
    },
    {
      id: 'kiosk-1',
      x: 15.45,
      z: 23.4,
      facing: 90,
      linger: { min: 10, max: 20 },
      spread: 0.1,
      busy: true,
    },
    {
      id: 'kiosk-3',
      x: 15.45,
      z: 26.2,
      facing: 90,
      linger: { min: 10, max: 20 },
      spread: 0.1,
      busy: true,
    },
    { id: 'board-landside', x: 2.7, z: 24, facing: 270, linger: { min: 6, max: 14 }, spread: 1.1 },
    {
      id: 'board-arrivals',
      x: 2.7,
      z: 28.6,
      facing: 270,
      linger: { min: 6, max: 14 },
      spread: 0.6,
    },
    { id: 'info', x: 9.6, z: 28.9, facing: 180, linger: { min: 8, max: 16 }, spread: 0.4 },
    {
      id: 'board-airside',
      x: 19.1,
      z: 27.2,
      facing: 270,
      linger: { min: 6, max: 12 },
      spread: 0.9,
    },
    {
      id: 'shop',
      x: 22.65,
      z: 30.4,
      facing: 270,
      linger: { min: 10, max: 24 },
      spread: 0.45,
      busy: true,
    },
    { id: 'cafe', x: 32.4, z: 31.45, facing: 0, linger: { min: 14, max: 28 }, spread: 0.3 },
    { id: 'cafe-table', x: 34.9, z: 28.7, facing: 90, linger: { min: 18, max: 40 }, spread: 0.2 },
    { id: 'window', x: 36.5, z: 15.3, facing: 180, linger: { min: 14, max: 36 }, spread: 1.1 },
  ],
  seats: [
    {
      id: 'gate-seats',
      objects: ['air-gate-row-1', 'air-gate-row-2', 'air-gate-row-3', 'air-gate-row-4'],
      linger: { min: 40, max: 110 },
    },
    { id: 'bench-recombine', objects: ['air-bench-recombine'], linger: { min: 8, max: 16 } },
    { id: 'bench-landside', objects: ['air-bench-landside'], linger: { min: 20, max: 50 } },
  ],
  trips: [
    {
      id: 'departing',
      weight: 6,
      from: ['front', 'rail'],
      steps: [
        { at: ['board-landside'], chance: 0.3 },
        { at: ['desk-4', 'kiosk-1', 'kiosk-3'], chance: 0.55 },
        { at: ['bench-recombine'], chance: 0.2 },
        { at: ['board-airside', 'shop', 'cafe', 'cafe-table', 'window'], chance: 0.7 },
        { at: ['gate-seats'], chance: 0.9 },
      ],
      to: ['gate-1', 'gate-2'],
      carry: { case: 0.8, coffee: 0.1 },
    },
    {
      id: 'arriving',
      weight: 3,
      from: ['rail', 'front'],
      steps: [
        { at: ['board-arrivals', 'info'], chance: 0.6 },
        { at: ['bench-landside'], chance: 0.2 },
      ],
      to: ['front', 'rail'],
      carry: { case: 0.85 },
    },
    {
      id: 'connecting',
      weight: 2,
      from: ['gate-1', 'gate-2'],
      steps: [
        { at: ['shop', 'cafe', 'board-airside'] },
        { at: ['cafe-table', 'window'], chance: 0.5 },
        { at: ['gate-seats'], chance: 0.7 },
      ],
      to: ['gate-1', 'gate-2'],
      carry: { case: 0.5, coffee: 0.3 },
    },
    {
      id: 'meeting',
      weight: 2,
      from: ['front', 'rail'],
      steps: [{ at: ['board-arrivals'] }, { at: ['bench-landside', 'info'], chance: 0.6 }],
      to: ['front', 'rail'],
      carry: { coffee: 0.3, phone: 0.3 },
    },
  ],
};
