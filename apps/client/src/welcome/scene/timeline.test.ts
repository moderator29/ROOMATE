import { describe, expect, it } from 'vitest';
import { FRONT_DOOR } from '@roomate/content';
import { crossingAt, tramArrivesAt, tramAt } from './timeline.ts';

/** Every tenth of a second over four loops. */
const SAMPLES = Array.from(
  { length: FRONT_DOOR.tramLoopSeconds * 40 },
  (_, index) => index / 10,
);

describe('the seafront crossing', () => {
  it('never has the tram on the deck with the arms up', () => {
    for (const s of SAMPLES) {
      const tram = tramAt(s);
      const tail = tram.nose - tram.heading * FRONT_DOOR.tramLengthMetres;
      const lo = Math.min(tram.nose, tail);
      const hi = Math.max(tram.nose, tail);
      const onDeck =
        tram.running &&
        hi >= -FRONT_DOOR.crossingHalfWidth &&
        lo <= FRONT_DOOR.crossingHalfWidth;
      if (onDeck) {
        const crossing = crossingAt(s);
        expect(crossing.warning, `warning at ${String(s)}`).toBe(true);
        expect(crossing.barrier, `arms at ${String(s)}`).toBeGreaterThan(0.99);
      }
    }
  });

  it('rings before the tram arrives and falls quiet in every loop', () => {
    const arrive = tramArrivesAt();
    expect(crossingAt(arrive - FRONT_DOOR.warnLeadSeconds + 0.1).warning).toBe(true);
    expect(crossingAt(arrive - FRONT_DOOR.warnLeadSeconds - 0.5).warning).toBe(false);
    expect(crossingAt(FRONT_DOOR.tramLoopSeconds - 0.2).warning).toBe(false);
    expect(crossingAt(FRONT_DOOR.tramLoopSeconds - 0.2).barrier).toBe(0);
  });

  it('flashes the two lamps in turn, never both', () => {
    const lit = new Set<number>();
    for (const s of SAMPLES) {
      const crossing = crossingAt(s);
      if (crossing.warning) lit.add(crossing.lamp);
      else expect(crossing.lamp).toBe(-1);
    }
    expect([...lit].sort()).toEqual([0, 1]);
  });

  it('alternates the direction the tram runs', () => {
    expect(tramAt(1).heading).toBe(1);
    expect(tramAt(FRONT_DOOR.tramLoopSeconds + 1).heading).toBe(-1);
  });
});
