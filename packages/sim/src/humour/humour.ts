/**
 * Choosing what the game says when it has nothing it must say.
 *
 * The founder's directive of 10 December: humour is a system with a memory,
 * not a bag of jokes. One engine, and a line is chosen because it fits the
 * moment — the place, the personality, the hour, and what has already been
 * said — never because a screen hardcoded it.
 *
 * Pure, like the rest of the simulation: the seeded RNG decides, so two
 * clients watching the same flat hear the same roommate say the same thing,
 * and nothing here reads a clock or calls `Math.random`. The caller passes
 * the minute; the engine never asks for it.
 *
 * ## It reads state and never writes it
 *
 * This is the whole reason the comedy layer is safe. It is handed a context
 * that has already happened and it returns prose. It cannot pay anybody, it
 * cannot charge anybody, and because a `HumourLine` carries no placeholder
 * it cannot even name a sum. A joke that could fake a transaction would be
 * the founder's one hard rule broken; a joke that cannot interpolate cannot
 * break it.
 *
 * ## Saying nothing is a result
 *
 * `HUMOUR_TUNING.silence` means most occasions pass without a word, which
 * is deliberate — comedy needs contrast, and a flat that quips at every
 * turn is a flat nobody can live in. A caller must handle `undefined`, and
 * `undefined` is the common case.
 */

import {
  HUMOUR_LINES,
  HUMOUR_TUNING,
  type AmbientScene,
  type HumourLine,
  type HumourOccasion,
  type PersonalityId,
} from '@roomate/content';
import { chance, pickWeighted, type RngState } from '../core/rng.js';

/** What the engine is told about the moment. Everything but the occasion is optional. */
export interface HumourContext {
  readonly occasion: HumourOccasion;
  /** Minute of the day, 0 to 1439, for the lines written to an hour. */
  readonly minuteOfDay?: number;
  readonly scene?: AmbientScene;
  readonly personality?: PersonalityId;
}

/** One thing already said, and the sim minute it was said at. */
export interface HumourMemory {
  readonly id: string;
  readonly atMinute: number;
}

export interface HumourPick {
  readonly rng: RngState;
  /** The line, or undefined when the moment passes in silence. */
  readonly line: HumourLine | undefined;
  /** The history to carry forward, trimmed and with this line on the end. */
  readonly history: readonly HumourMemory[];
}

/** Is `hour` inside a window that may wrap midnight? */
function withinHours(hour: number, [from, to]: readonly [number, number]): boolean {
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

/**
 * Lines that fit this moment, before history is consulted.
 *
 * A line with no personality, scene or hours fits anywhere — that is what
 * makes the general set the floor under every specific one. A line that
 * names any of them must match it; a context that does not say where it is
 * cannot satisfy a line that insists.
 */
export function linesFor(context: HumourContext, lines = HUMOUR_LINES): readonly HumourLine[] {
  const hour =
    context.minuteOfDay === undefined ? undefined : Math.floor(context.minuteOfDay / 60) % 24;
  return lines.filter((line) => {
    if (line.occasion !== context.occasion) return false;
    if (line.personality !== undefined && line.personality !== context.personality) return false;
    if (line.scene !== undefined && line.scene !== context.scene) return false;
    if (line.hours !== undefined && (hour === undefined || !withinHours(hour, line.hours))) {
      return false;
    }
    return true;
  });
}

/**
 * Pick a line, or decide the moment passes quietly.
 *
 * The order matters and each step is a rule the founder set:
 *
 * 1. **Silence first**, so the roll that decides whether to speak is not
 *    spent on choosing words nobody hears, and so the odds of silence do
 *    not quietly change with how many lines an occasion happens to have.
 * 2. **Cooldown**, so a line heard recently is not heard again. The window
 *    is in content, not here.
 * 3. **Never the last thing said**, which is a separate rule from the
 *    cooldown and survives it: with three lines and a long session the
 *    cooldown can empty the pool, and immediate repetition is the one
 *    failure a player always notices.
 * 4. **Weight**, last, among whatever is left.
 *
 * If every line is on cooldown the moment passes in silence rather than
 * repeating. Silence is always a legal answer; a repeat is not.
 */
export function pickHumour(
  rng: RngState,
  context: HumourContext,
  history: readonly HumourMemory[] = [],
  nowMinute = 0,
): HumourPick {
  const quiet = chance(rng, HUMOUR_TUNING.silence);
  if (quiet.value) return { rng: quiet.state, line: undefined, history };

  const lastSaid = history[history.length - 1]?.id;
  const heardAt = new Map(history.map((memory) => [memory.id, memory.atMinute]));

  const fresh = linesFor(context).filter((line) => {
    if (line.id === lastSaid) return false;
    const heard = heardAt.get(line.id);
    return heard === undefined || nowMinute - heard >= HUMOUR_TUNING.cooldownMinutes;
  });

  const picked = pickWeighted(quiet.state, fresh, (line) => line.weight);
  if (picked.value === undefined) return { rng: picked.state, line: undefined, history };

  const grown = [...history, { id: picked.value.id, atMinute: nowMinute }];
  return {
    rng: picked.state,
    line: picked.value,
    history: grown.slice(-HUMOUR_TUNING.historyLength),
  };
}
