/**
 * What the residents of the Row remember of this raccoon: who has said
 * hello, how often, and who was walked into (`ResidentMemory` in
 * `packages/sim`). Kept on this device; an unreadable record is no record.
 */

import { z } from 'zod';
import { residentById } from '@roomate/content';
import type { ResidentMemory } from '@roomate/sim';

const STORAGE_KEY = 'roomate.residents.v1';

const count = z.number().int().nonnegative();
const memorySchema = z.record(
  z.string(),
  z.object({ hellos: count, lastHello: z.number(), bumps: count, lastBump: z.number() }),
);

export function parseResidentMemory(stored: unknown): ResidentMemory {
  const result = memorySchema.safeParse(stored);
  if (!result.success) return {};
  /* Somebody who no longer lives here remembers nothing. */
  return Object.fromEntries(
    Object.entries(result.data).filter(([id]) => residentById(id) !== undefined),
  );
}

export function readResidentMemory(): ResidentMemory {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? {} : parseResidentMemory(JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused, or a half-written record: they start as strangers. */
    return {};
  }
}

export function writeResidentMemory(memory: ResidentMemory): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    /* Nothing to do, and nothing worth saying in front of a player. */
  }
}
