import { EVENING_HOURS } from '@roomate/content';
import { lightHour } from '../../world/winter/light.ts';

/** The hours the light is turning over, morning and evening, with a little to spare. */
const TURNING = [
  [EVENING_HOURS.offFrom - 0.5, EVENING_HOURS.offBy + 0.5],
  [EVENING_HOURS.onFrom - 0.5, EVENING_HOURS.onBy + 0.5],
] as const;

/**
 * The hour a home is lit for, held between steps so the scene is told only
 * when there is something to see: a tenth of an hour while the lamps come up
 * or go down, half an hour through the rest of the day.
 */
export function lightStep(clock: number): number {
  const light = lightHour(clock);
  const step = TURNING.some(([from, to]) => light >= from && light <= to) ? 0.1 : 0.5;
  return Math.round(clock / step) * step;
}
