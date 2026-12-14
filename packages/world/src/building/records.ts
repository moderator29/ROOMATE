/**
 * What an assembling building learns about itself besides its looks, kept
 * in building-local metres until the end: doors, parking, sign slots and
 * the rectangles nobody can walk through.
 */

import type { LobbySoundZone } from '@roomate/content';
import type {
  DoorAnchor,
  Incline,
  LiftShaft,
  ParkingSlot,
  PlantingSlot,
  ShopfrontSlot,
} from './types.js';

/** A rectangle on the lot, building-local. */
export interface LocalRect {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

export interface LocalRecords {
  readonly doors: DoorAnchor[];
  readonly parking: ParkingSlot[];
  readonly shopfronts: ShopfrontSlot[];
  readonly solid: LocalRect[];
  /** Mouths of drives and paths at the street edge, building-local. */
  readonly access: { readonly a0: number; readonly a1: number; readonly kind: 'drive' | 'path' }[];
  /** Where Lane 28 plants: building-local, with the height of the ground it stands on. */
  readonly planting: (LocalRect & { readonly y: number; readonly kind: PlantingSlot['kind'] })[];
  /** Building-local, turned onto the street with the rest. */
  readonly lifts: LiftShaft[];
  readonly inclines: Incline[];
  /** Lift shafts and stair wells, by the volume whose floors they pass through. */
  readonly cores: (LocalRect & { readonly volume: string })[];
  readonly lobbies: (LocalRect & {
    readonly zone: LobbySoundZone;
    readonly y0: number;
    readonly y1: number;
  })[];
}

export function emptyRecords(): LocalRecords {
  return {
    doors: [],
    parking: [],
    shopfronts: [],
    solid: [],
    planting: [],
    access: [],
    lifts: [],
    inclines: [],
    cores: [],
    lobbies: [],
  };
}
