/**
 * The patches in the asphalt: relaid squares, never a line ruled across a
 * lane. One had its edge across the whole of the bay the first car stands in.
 */

import { describe, expect, it } from 'vitest';
import { ASPHALT, ROAD_CLASSES } from '@roomate/content';

const { cellM, minM, maxM, raggedM } = ASPHALT.patch;

describe('a patch in the road', () => {
  it('is narrower than any lane or bay, its ragged edge and all', () => {
    const lanes = Object.values(ROAD_CLASSES).flatMap((cls) =>
      cls.bands.filter((band) => band.kind === 'running' || band.kind === 'parking'),
    );
    expect(lanes.length).toBeGreaterThan(4);
    for (const lane of lanes) expect(maxM + raggedM * 2, lane.kind).toBeLessThan(lane.width - 0.25);
  });

  it('fits in its own square, so it is never cut off by the next', () => {
    expect(minM).toBeLessThan(maxM);
    expect(maxM + raggedM * 2).toBeLessThan(cellM);
  });
});
