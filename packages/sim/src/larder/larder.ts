/**
 * The larder: the shelf, the chiller, and what is on each.
 *
 * This is not a second inventory. Every line in here is an `OwnedItem` from
 * `packages/sim/src/items/owned.ts`, created by `acquire` and taken away by
 * `release`, with `place` set to `stored` — food that has been put away is
 * owned, out of the bag, and not standing in a room. The one thing the four
 * `ItemPlace` values cannot say is *which* cupboard, so that single extra
 * fact is held beside the lines, keyed by line id.
 *
 * One deliberate rule: **shopping does not stack**. Two bags of tomatoes
 * bought three days apart are two lines, because they go off three days
 * apart, and a model that merged them would have to choose one of the two
 * days and lie about the other.
 *
 * Nothing here reads a wall clock or a random number. A day comes in as a
 * number; spoilage is a function of sim days and of nothing else.
 */

import {
  isMealItem,
  larderPlace,
  LARDER_PLACES,
  foodFor,
  type LarderPlaceId,
} from '@roomate/content';
import {
  acquire,
  emptyInventory,
  release,
  type Inventory,
  type OwnedItem,
} from '../items/owned.js';

export interface Larder {
  readonly inventory: Inventory;
  /** Which cupboard each line is in, by line id. */
  readonly places: Readonly<Record<number, LarderPlaceId>>;
}

export function emptyLarder(): Larder {
  return { inventory: emptyInventory(), places: {} };
}

export const LARDER_REFUSAL = {
  notFood: 'That is not food.',
  notPositive: 'That is not an amount of things.',
  full: 'No room in there.',
  notFound: 'There is none of that in the kitchen.',
  turned: 'That has turned. It goes in the bin.',
  samePlace: 'It is already in there.',
  stillGood: 'That is still good. Eat it, do not bin it.',
} as const;

export interface LarderRefusal {
  readonly ok: false;
  readonly reason: string;
}

export interface LarderChange {
  readonly ok: true;
  readonly larder: Larder;
  readonly line: OwnedItem;
}

export type LarderResult = LarderChange | LarderRefusal;

/** Whether this id is something the kitchen will hold at all. */
export function isKitchenItem(itemId: string): boolean {
  return isMealItem(itemId) || foodFor(itemId) !== undefined;
}

/** Everything in one cupboard, oldest first, so the list reads as a queue. */
export function contentsOf(larder: Larder, place: LarderPlaceId): readonly OwnedItem[] {
  return larder.inventory.items
    .filter((line) => larder.places[line.id] === place)
    .sort((a, b) => a.acquiredDay - b.acquiredDay || a.id - b.id);
}

/** Everything in the kitchen, both cupboards, oldest first. */
export function allContents(larder: Larder): readonly OwnedItem[] {
  return LARDER_PLACES.flatMap((place) => contentsOf(larder, place.id));
}

/** How many things are in a cupboard. A stack of four portions is four. */
export function usedSlots(larder: Larder, place: LarderPlaceId): number {
  return contentsOf(larder, place).reduce((sum, line) => sum + line.count, 0);
}

export function freeSlots(larder: Larder, place: LarderPlaceId): number {
  return Math.max(0, larderPlace(place).slots - usedSlots(larder, place));
}

/** Which cupboard a line is in, or undefined when the kitchen has no such line. */
export function placeOfLine(larder: Larder, lineId: number): LarderPlaceId | undefined {
  return larder.places[lineId];
}

export function lineById(larder: Larder, lineId: number): OwnedItem | undefined {
  return larder.inventory.items.find((line) => line.id === lineId);
}

export interface PutAway {
  readonly itemId: string;
  readonly count: number;
  readonly place: LarderPlaceId;
  /** What was paid for the lot, so a spoiled thing is an honest loss. */
  readonly paidMinor: number;
}

/**
 * Put shopping away.
 *
 * Refuses when the cupboard is full, which is the point of the cupboard
 * having a size: a player who comes home with twenty things has to decide
 * what gets the cold space.
 */
export function putAway(larder: Larder, batch: PutAway, day: number): LarderResult {
  if (!Number.isInteger(batch.count) || batch.count <= 0) {
    return { ok: false, reason: LARDER_REFUSAL.notPositive };
  }
  if (!isKitchenItem(batch.itemId)) return { ok: false, reason: LARDER_REFUSAL.notFood };
  if (batch.count > freeSlots(larder, batch.place)) {
    return { ok: false, reason: LARDER_REFUSAL.full };
  }
  const added = acquire(larder.inventory, batch.itemId, day, {
    place: 'stored',
    count: batch.count,
    paidMinor: batch.paidMinor,
    // Never stacked: see the file header. Each batch keeps its own day.
    stack: false,
  });
  if (!added.ok) return { ok: false, reason: added.reason };
  return {
    ok: true,
    larder: {
      inventory: added.inventory,
      places: { ...larder.places, [added.item.id]: batch.place },
    },
    line: added.item,
  };
}

/** Take some out: to eat, to cook with, or to throw away. */
export function takeOut(larder: Larder, lineId: number, count = 1): LarderResult {
  const line = lineById(larder, lineId);
  if (line === undefined || larder.places[lineId] === undefined) {
    return { ok: false, reason: LARDER_REFUSAL.notFound };
  }
  const gone = release(larder.inventory, lineId, count);
  if (!gone.ok) return { ok: false, reason: gone.reason };
  const places = { ...larder.places };
  if (gone.item.count === 0) delete places[lineId];
  return { ok: true, larder: { inventory: gone.inventory, places }, line: gone.item };
}

/** Move a line between the shelf and the chiller. */
export function moveToPlace(larder: Larder, lineId: number, place: LarderPlaceId): LarderResult {
  const line = lineById(larder, lineId);
  const from = larder.places[lineId];
  if (line === undefined || from === undefined) {
    return { ok: false, reason: LARDER_REFUSAL.notFound };
  }
  if (from === place) return { ok: false, reason: LARDER_REFUSAL.samePlace };
  if (line.count > freeSlots(larder, place)) return { ok: false, reason: LARDER_REFUSAL.full };
  return {
    ok: true,
    larder: { ...larder, places: { ...larder.places, [lineId]: place } },
    line,
  };
}

/** What the kitchen holds was worth, for the loss a spoiled thing is. */
export function valueOf(lines: readonly OwnedItem[]): number {
  return lines.reduce((sum, line) => sum + line.paidMinor, 0);
}
