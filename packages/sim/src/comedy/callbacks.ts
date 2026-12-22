/**
 * The flat remembers (`docs/design/COMEDY.md` §3.4): a bit comes back on a
 * later day, the nickname at breakfast, the padlock still on the fridge.
 * Callbacks are staged from the flat's memory and the original cast, so the
 * one who did it is the one it comes back to.
 */

import { COMEDY_BITS, type BitDef } from '@roomate/content';
import { callbacksDue, type FlatMemory } from '../ai/memory.js';
import { layBeats } from './stage.js';
import type { ComedyStage } from './scene.js';

/** Every callback that falls today, staged. Call once at the start of a day. */
export function callbacksFor(
  memory: FlatMemory,
  today: number,
  bits: readonly BitDef[] = COMEDY_BITS,
): readonly ComedyStage[] {
  const afterDaysOf = (bitId: string): readonly number[] =>
    bits.find((b) => b.id === bitId)?.callbacks.map((c) => c.afterDays) ?? [];
  return callbacksDue(memory, today, afterDaysOf).flatMap((bit) => {
    const def = bits.find((b) => b.id === bit.bitId);
    if (def === undefined) return [];
    return def.callbacks
      .filter((callback) => today - bit.day === callback.afterDays)
      .filter((callback) => callback.when === undefined || callback.when === bit.choice)
      .filter((callback) => bit.cast[callback.who] !== undefined)
      .map((callback): ComedyStage => ({
        runId: bit.runId,
        bitId: bit.bitId,
        part: 'callback',
        directions: layBeats(callback.beats, { cast: bit.cast, level: 0 }).directions,
      }));
  });
}
