/**
 * Nobody's soles go through the floor when they sit.
 *
 * The Gym Bro's boots dipped 2 cm on the sofa and the Meter Reader's 4 cm on
 * a chair (22 December): a foot on the floor kept the clip's tilt, and a foot
 * nearly on it still hung its toes the whole way down.
 */
import { describe, expect, it } from 'vitest';
import { CHARACTERS, REST } from '@roomate/content';
import { loadBody } from './posedBody.testkit.ts';

/** Metres. */
const MAY_DIP = 0.003;
/** The Gym Bro's trainers are skinned half to the shin at the heel: its hidden back edge follows the shin. The Meter Reader's boots, a little. */
const HEEL_FOLLOWS_SHIN: Readonly<Record<string, number>> = { gymbro: 0.015, meterreader: 0.008 };

const SEATS = [
  { seat: 'the sofa', surface: REST.seat.cut.cushionM, hipOver: REST.seat.hipOverSoftM },
  { seat: 'a firm seat', surface: REST.seat.cut.cushionM, hipOver: undefined },
  { seat: 'a low bench', surface: 0.22, hipOver: undefined },
] as const;

describe('soles, sat down', () => {
  for (const { id, model } of CHARACTERS) {
    if (model === null) continue;
    it(id, { timeout: 60_000 }, async () => {
      const body = await loadBody(model);
      for (const { seat, surface, hipOver } of SEATS) {
        const { points } = body.sit({
          origin: { x: 0, y: surface - REST.sitSink, z: 0 },
          head: { x: 0, z: 0 },
          facing: 0,
          pose: 'sit',
          front: 0.2,
          back: 0.2,
          hipOver,
        });
        const lowest = points.reduce((low, { y }) => Math.min(low, y), Infinity);
        expect(lowest, seat).toBeGreaterThan(-(HEEL_FOLLOWS_SHIN[id] ?? MAY_DIP));
      }
    });
  }
});
