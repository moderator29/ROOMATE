import { describe, expect, it } from 'vitest';
import { MARKET_ROW, NIGHT_WINDOWS, LAMPS } from '@roomate/content';
import { generateDistrict } from './generate.js';
import { buildingParts, paneGlow } from './kit.js';

const layout = generateDistrict(MARKET_ROW);

const HOURS = {
  lampsOn: LAMPS.onHour,
  sleepFrom: NIGHT_WINDOWS.sleepFrom,
  sleepTo: NIGHT_WINDOWS.sleepTo,
  fade: NIGHT_WINDOWS.fadeHours,
};

/** Every lit pane in the district, with the phase it keeps its hours by. */
const phases = layout.buildings
  .flatMap((building) =>
    buildingParts(building, 'near', MARKET_ROW.palette.glass, MARKET_ROW.palette.nightGlow),
  )
  .filter((part) => part.part === 'glow')
  .map((part) => part.glowPhase)
  .filter((phase): phase is number => phase !== undefined);

/** How much of the block is burning at this hour, 0 to 1. */
function litShare(hour: number): number {
  const lit = phases.filter((phase) => paneGlow(phase, hour, HOURS) > 0.5).length;
  return lit / phases.length;
}

describe('a window keeps its own hours', () => {
  it('gives every lit pane a phase, the same one every time', () => {
    expect(phases.length).toBeGreaterThan(100);
    for (const phase of phases) {
      expect(phase).toBeGreaterThanOrEqual(0);
      expect(phase).toBeLessThan(1);
    }
    const again = buildingParts(
      layout.buildings[0] ??
        (() => {
          throw new Error('no building');
        })(),
      'near',
      MARKET_ROW.palette.glass,
      MARKET_ROW.palette.nightGlow,
    );
    expect(again).toEqual(
      buildingParts(
        layout.buildings[0] ??
          (() => {
            throw new Error('no building');
          })(),
        'near',
        MARKET_ROW.palette.glass,
        MARKET_ROW.palette.nightGlow,
      ),
    );
  });

  it('comes on over the evening rather than all at once', () => {
    expect(litShare(18)).toBe(0);
    expect(litShare(19.2)).toBeGreaterThan(0.2);
    expect(litShare(21)).toBeGreaterThan(0.9);
  });

  it('empties the block over the small hours: four is not nine', () => {
    const nine = litShare(21);
    const two = litShare(2);
    const four = litShare(4);
    expect(two).toBeLessThan(nine * 0.75);
    expect(four).toBeLessThan(two);
    /* Somebody is always up. A block with every light out is a power cut. */
    expect(four).toBeGreaterThan(0);
    expect(litShare(7)).toBe(0);
  });
});
