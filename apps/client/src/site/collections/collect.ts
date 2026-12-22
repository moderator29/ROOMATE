/**
 * The collections, read from the game's own content so the page can never
 * list a raccoon, a garment or a place the game does not have.
 */

import {
  ACCESSORY_PIECES,
  CHARACTERS,
  COLLECTION_MODELS,
  GARMENTS,
  SEED_PLACES,
  VEHICLE_KINDS,
  VEHICLE_MAKERS,
  catalogueItem,
  type CharacterId,
} from '@roomate/content';
import type { Status } from '../copy/sections.ts';

export interface RaccoonCard {
  readonly id: CharacterId;
  readonly name: string;
  readonly tagline: string;
  readonly playable: boolean;
}

export function raccoons(): readonly RaccoonCard[] {
  return CHARACTERS.map((c) => ({
    id: c.id,
    name: c.name,
    tagline: c.tagline,
    playable: c.playable,
  }));
}

export type Slot = 'body' | 'outer' | 'legs' | 'head' | 'neck' | 'back' | 'face';
export const SLOT_ORDER: readonly Slot[] = [
  'body',
  'outer',
  'legs',
  'head',
  'face',
  'neck',
  'back',
];

export interface Wearable {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  readonly colour: string;
  readonly trim: string;
}

export function wearables(): readonly {
  readonly slot: Slot;
  readonly items: readonly Wearable[];
}[] {
  const all = [...GARMENTS, ...ACCESSORY_PIECES];
  return SLOT_ORDER.map((slot) => ({
    slot,
    items: all.flatMap((g) => {
      const item = catalogueItem(g.itemId);
      if (g.slot !== slot || item === undefined) return [];
      return [{ id: g.itemId, name: item.name, line: item.line, colour: g.colour, trim: g.trim }];
    }),
  })).filter((group) => group.items.length > 0);
}

/** The named doors in the city a player can walk through today. */
export const VENUE_IDS: readonly string[] = [
  'flat-3b',
  'market-hall',
  'late-shelf',
  'green-crate',
  'second-thread',
  'nail-and-bucket',
  'long-room',
  'the-long-night',
  'the-deep-end',
  'the-mend',
  'short-lease',
  'the-overnight',
  'riverside-international',
  'glasswharf-plaza',
  'forkyard',
  'keyturn-motors',
  'keyhole-lettings',
];

export interface PlaceCard {
  readonly id: string;
  readonly name: string;
  readonly line: string;
  readonly status: Status;
}

const leaf = (id: string): string => id.slice(id.lastIndexOf('/') + 1);
const depth = (id: string): number => id.split('/').length;

/**
 * The districts the seed lists as shut whose streets are already built in the
 * game's code. The ids are the seed places'.
 */
const BUILDING: ReadonlySet<string> = new Set(['lampside', 'the-green', 'saltmere']);

function asStatus(status: string, id = ''): Status {
  if (status === 'open') return 'available';
  return BUILDING.has(id) ? 'building' : 'planned';
}

export function venues(): readonly PlaceCard[] {
  return VENUE_IDS.flatMap((id) => {
    const place = SEED_PLACES.find((p) => leaf(p.id) === id);
    if (place === undefined) return [];
    return [{ id, name: place.name, line: place.line, status: asStatus(place.status) }];
  });
}

/** The city's districts and the coast: one level under the city, plus places on the mainland. */
export function districts(): readonly PlaceCard[] {
  return SEED_PLACES.filter(
    (p) =>
      (p.id.startsWith('mainland/riverside/') && depth(p.id) === 3) ||
      (p.id.startsWith('mainland/') && depth(p.id) === 2 && leaf(p.id) !== 'riverside'),
  ).map((p) => ({
    id: leaf(p.id),
    name: p.name,
    line: p.line,
    status: asStatus(p.status, leaf(p.id)),
  }));
}

export type VehicleClass = (typeof VEHICLE_KINDS)[number]['class'];
export const CLASS_ORDER: readonly VehicleClass[] = [
  'cycle',
  'city',
  'family',
  'utility',
  'luxury',
  'service',
];

export function roadKinds(): readonly {
  readonly cls: VehicleClass;
  readonly kinds: readonly string[];
}[] {
  return CLASS_ORDER.map((cls) => ({
    cls,
    kinds: VEHICLE_KINDS.filter((k) => k.class === cls).map((k) => k.label),
  })).filter((group) => group.kinds.length > 0);
}

export interface MakerCard {
  readonly id: string;
  readonly name: string;
  readonly tagline: string;
  readonly tier: string;
}

export function makers(): readonly MakerCard[] {
  return VEHICLE_MAKERS.map((m) => ({ id: m.id, name: m.name, tagline: m.tagline, tier: m.tier }));
}

export interface GarageModel {
  readonly id: string;
  readonly name: string;
  readonly maker: string;
  readonly paints: readonly {
    readonly id: string;
    readonly name: string;
    readonly colour: string;
  }[];
  readonly specs: readonly { readonly label: string; readonly value: string }[];
}

export function garage(): readonly GarageModel[] {
  return COLLECTION_MODELS.map((m) => ({
    id: m.id,
    name: m.name,
    maker: VEHICLE_MAKERS.find((maker) => maker.id === m.makerId)?.name ?? '',
    paints: m.paints,
    specs: m.specs,
  }));
}
