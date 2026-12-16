/**
 * The five needs, and what time does to them.
 *
 * Higher is always better. Everything here is a pure function of its
 * arguments: the same needs, the same step and the same modifiers give the
 * same answer on the client and on the server.
 */

import { HUD_METERS, NEED_KEYS, NEEDS, type HudMeterKey, type NeedKey } from '@roomate/content';

export type Needs = Readonly<Record<NeedKey, number>>;

export type NeedState = 'ok' | 'low' | 'critical';

export interface NeedModifiers {
  /** Multiplies a need's decay. 0 freezes it, 2 doubles it. */
  readonly rateScale?: Partial<Record<NeedKey, number>>;
  /** Points added per sim hour: sleeping fills energy, a shower fills hygiene. */
  readonly gainPerHour?: Partial<Record<NeedKey, number>>;
}

function clamp(value: number): number {
  return Math.min(NEEDS.max, Math.max(NEEDS.min, value));
}

export function createNeeds(overrides: Partial<Record<NeedKey, number>> = {}): Needs {
  const out: Record<NeedKey, number> = { ...NEEDS.start };
  for (const key of NEED_KEYS) {
    const override = overrides[key];
    if (override !== undefined) out[key] = clamp(override);
  }
  return out;
}

export function needState(value: number): NeedState {
  if (value < NEEDS.criticalBelow) return 'critical';
  if (value < NEEDS.complainBelow) return 'low';
  return 'ok';
}

/** The needs currently in the critical band, in a stable order. */
export function criticalNeeds(needs: Needs): readonly NeedKey[] {
  return NEED_KEYS.filter((key) => needs[key] < NEEDS.criticalBelow);
}

/**
 * One step of decay.
 *
 * Needs below the critical line cost sanity on top of their own decay, so
 * ignoring hunger and hygiene is what sends a raccoon over the edge. Sanity
 * is exempt from its own penalty: it is the thing being paid out of.
 */
export function stepNeeds(needs: Needs, dtHours: number, modifiers: NeedModifiers = {}): Needs {
  if (dtHours <= 0) return needs;

  const criticalCount = criticalNeeds(needs).filter((key) => key !== 'sanity').length;
  const out: Record<NeedKey, number> = { ...needs };

  for (const key of NEED_KEYS) {
    const scale = modifiers.rateScale?.[key] ?? 1;
    const gain = modifiers.gainPerHour?.[key] ?? 0;
    let next = needs[key] - NEEDS.decayPerHour[key] * scale * dtHours + gain * dtHours;
    if (key === 'sanity' && criticalCount > 0) {
      next -= NEEDS.sanityPenaltyPerCriticalNeed * criticalCount * dtHours;
    }
    out[key] = clamp(next);
  }

  return out;
}

/** Applies an interaction's or an event's deltas, clamped. */
/**
 * What an action has given so far, `fraction` of the way through: a night cut
 * short still paid the rest it got. Clamped to nought and one.
 */
export function partialNeedDeltas(
  deltas: Partial<Record<NeedKey, number>>,
  fraction: number,
): Partial<Record<NeedKey, number>> {
  const share = Math.min(1, Math.max(0, fraction));
  if (share === 0) return {};
  const out: Partial<Record<NeedKey, number>> = {};
  for (const key of NEED_KEYS) {
    const delta = deltas[key];
    if (delta !== undefined) out[key] = delta * share;
  }
  return out;
}

export function applyNeedDeltas(needs: Needs, deltas: Partial<Record<NeedKey, number>>): Needs {
  const out: Record<NeedKey, number> = { ...needs };
  for (const key of NEED_KEYS) {
    const delta = deltas[key];
    if (delta !== undefined) out[key] = clamp(out[key] + delta);
  }
  return out;
}

/**
 * An action's deltas paid out to the share of it that was done: a sleep cut
 * short at half time rests half as much. `done` is clamped to 0..1.
 */
export function paidSoFar(
  deltas: Partial<Record<NeedKey, number>>,
  done: number,
): Partial<Record<NeedKey, number>> {
  const share = Math.min(1, Math.max(0, done));
  const out: Partial<Record<NeedKey, number>> = {};
  for (const key of NEED_KEYS) {
    const delta = deltas[key];
    if (delta !== undefined) out[key] = delta * share;
  }
  return out;
}

export interface NeedCrossing {
  readonly need: NeedKey;
  readonly from: NeedState;
  readonly to: NeedState;
}

/**
 * Which needs changed band between two readings. This is what drives the
 * complaint bubbles and the pulse on the HUD, so it reports both directions.
 */
export function needCrossings(before: Needs, after: Needs): readonly NeedCrossing[] {
  const out: NeedCrossing[] = [];
  for (const key of NEED_KEYS) {
    const from = needState(before[key]);
    const to = needState(after[key]);
    if (from !== to) out.push({ need: key, from, to });
  }
  return out;
}

/** One HUD meter, averaged from the needs its definition names. */
function meterValue(needs: Needs, key: HudMeterKey): number {
  const def = HUD_METERS.find((m) => m.key === key);
  if (!def || def.from.length === 0) return 0;
  const total = def.from.reduce((sum, need) => sum + needs[need], 0);
  return total / def.from.length;
}

/**
 * The three meters the HUD board shows, derived from the five the sim runs.
 * Health is the average of energy and hygiene; the rest pass through.
 */
export function hudMeters(needs: Needs): Readonly<Record<HudMeterKey, number>> {
  return {
    health: meterValue(needs, 'health'),
    hunger: meterValue(needs, 'hunger'),
    sanity: meterValue(needs, 'sanity'),
  };
}
