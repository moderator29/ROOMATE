/**
 * Which room the flat sounds like, and how much of each.
 *
 * Every room has a bed: boards and building hum through most of the flat, a
 * fridge in the kitchen, hollow tile in the bathroom, open air on the
 * balcony. Walking from one to the next must not be a switch you can hear,
 * so a room's bed starts bleeding through its doorway a metre before the
 * raccoon reaches it and the weights always add up to one.
 *
 * Pure: a point in, four numbers out. The component that plays them does no
 * arithmetic and this file plays no sound, so the blend can be tested
 * without a browser.
 */

import { FLAT_3B, type RoomId } from '@roomate/content';
import type { SoundId } from './sounds.ts';

export type ToneId = Extract<SoundId, 'toneRoom' | 'toneKitchen' | 'toneBathroom' | 'toneBalcony'>;

export const TONES: readonly ToneId[] = ['toneRoom', 'toneKitchen', 'toneBathroom', 'toneBalcony'];

/** The bed each room plays. Anything not named here is the flat's own quiet. */
const ROOM_TONE: Partial<Record<RoomId, ToneId>> = {
  kitchen: 'toneKitchen',
  laundry: 'toneKitchen',
  bathroom: 'toneBathroom',
  balcony: 'toneBalcony',
  terrace: 'toneBalcony',
};

/**
 * How far outside a room its bed can still be heard, in metres. A doorway is
 * about a metre wide, so this spreads the hand-over across roughly the width
 * of the opening: you hear the bathroom before you are in it.
 */
const BLEND = 1.1;

function distanceToRoom(x: number, z: number, room: (typeof FLAT_3B.rooms)[number]): number {
  const [minX, maxX] = room.x;
  const [minZ, maxZ] = room.z;
  const dx = Math.max(minX - x, 0, x - maxX);
  const dz = Math.max(minZ - z, 0, z - maxZ);
  return Math.hypot(dx, dz);
}

/**
 * How much the bathroom's tail is open, 0 to 1.
 *
 * This is not the bathroom's tone weight. A tone carries through a wall —
 * you can hear next door — but a room's reverb cannot: the ring belongs to
 * standing between the tiles. So the send follows how far inside the room
 * the raccoon is, opening across the width of the doorway and reaching
 * nothing on the far side of the wall.
 */
const WET_EDGE = 0.5;

export function bathroomWet(x: number, z: number): number {
  const bathroom = FLAT_3B.rooms.find((room) => room.id === 'bathroom');
  if (!bathroom) return 0;
  return Math.max(0, 1 - distanceToRoom(x, z, bathroom) / WET_EDGE);
}

export type ToneWeights = Readonly<Record<ToneId, number>>;

const SILENT: ToneWeights = { toneRoom: 0, toneKitchen: 0, toneBathroom: 0, toneBalcony: 0 };

/**
 * The mix at a point on the floor, as four weights that sum to one. A tone
 * takes the loudest claim of any room that plays it, so two tiled rooms
 * either side of a wall do not add up to twice the kitchen.
 */
export function toneWeights(x: number, z: number): ToneWeights {
  const raw: Record<ToneId, number> = { ...SILENT };
  for (const room of FLAT_3B.rooms) {
    const tone = ROOM_TONE[room.id] ?? 'toneRoom';
    const near = Math.max(0, 1 - distanceToRoom(x, z, room) / BLEND);
    if (near > raw[tone]) raw[tone] = near;
  }
  let total = 0;
  for (const tone of TONES) total += raw[tone];
  if (total === 0) return { ...SILENT, toneRoom: 1 };
  return {
    toneRoom: raw.toneRoom / total,
    toneKitchen: raw.toneKitchen / total,
    toneBathroom: raw.toneBathroom / total,
    toneBalcony: raw.toneBalcony / total,
  };
}
