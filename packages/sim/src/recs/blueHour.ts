/**
 * The blue hour on the sim clock (W-05).
 *
 * Pure: an hour in, three numbers out. `blue` is how far into the blue-hour
 * look the sky is (0 outside it, 1 at its middle), `lamps` is how far the
 * lamps and lit windows are up, and `night` is how far full night has come.
 * The rig mixes the game's own sky keys with the blue-hour palette by these.
 */

export interface BlueHourTuning {
  readonly sunsetHour: number;
  readonly minutes: number;
  readonly lampLeadMinutes: number;
}

export interface BlueHourState {
  /** 0 outside the blue hour, rising to 1 at its middle and back to 0 at full night. */
  readonly blue: number;
  /** Lamps and lit rooms: 0 by day, 1 from sunset to the off hour. */
  readonly lamps: number;
  /** 0 until the blue hour ends its first half, 1 at full night. */
  readonly night: number;
  /** 0 at sunset, 1 at full night; outside the hour it is clamped. */
  readonly progress: number;
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** The hour the lamps go off again in the morning. */
const DAWN_HOUR = 6.5;

export function blueHourAt(hours: number, tuning: BlueHourTuning): BlueHourState {
  const hour = ((hours % 24) + 24) % 24;
  const length = tuning.minutes / 60;
  const lead = tuning.lampLeadMinutes / 60;
  const progress = clamp01((hour - tuning.sunsetHour) / length);
  const inEvening = hour >= tuning.sunsetHour - lead;
  const beforeDawn = hour < DAWN_HOUR;

  /* A hill: up before and just after sunset, held, down over the last two fifths. */
  const rise = smooth(clamp01((hour - (tuning.sunsetHour - lead)) / (lead + length * 0.3)));
  const fall = 1 - smooth(clamp01((progress - 0.6) / 0.4));
  const blue = inEvening && progress < 1 ? rise * fall : 0;

  const lampsUp = smooth(clamp01((hour - (tuning.sunsetHour - lead)) / lead));
  const lampsDown = 1 - smooth(clamp01((hour - (DAWN_HOUR - 0.5)) / 0.5));
  const lamps = beforeDawn ? lampsDown : inEvening ? lampsUp : 0;

  const night = beforeDawn
    ? lampsDown
    : smooth(clamp01((progress - 0.5) / 0.5)) * (inEvening ? 1 : 0);
  return { blue, lamps, night, progress };
}

/** How long the blue hour lasts, in sim minutes: sunset to full night. */
export function blueHourMinutes(tuning: BlueHourTuning): number {
  return tuning.minutes;
}

export interface LightPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Which light slots become real lights: the nearest `budget` to the viewer.
 * Everything else stays a glowing point and a card, which cost nothing.
 */
export function nearestLights<T extends LightPoint>(
  slots: readonly T[],
  viewer: LightPoint,
  budget: number,
): T[] {
  if (budget <= 0) return [];
  return [...slots]
    .map((slot) => ({
      slot,
      range: Math.hypot(slot.x - viewer.x, slot.y - viewer.y, slot.z - viewer.z),
    }))
    .sort((a, b) => a.range - b.range)
    .slice(0, budget)
    .map((entry) => entry.slot);
}
