import { describe, expect, it } from 'vitest';
import { GROUND_SHADOW } from '@roomate/content';

describe('a shadow on the ground', () => {
  it('lies just over whatever its owner stands on, with no pavement hidden in the number', () => {
    /* It was 0.155, to clear a kerb: on a mall's floor it floated over everybody's feet. */
    expect(GROUND_SHADOW.heightMetres).toBeGreaterThan(0.005);
    expect(GROUND_SHADOW.heightMetres).toBeLessThanOrEqual(0.02);
  });

  it('darkens the darkest floor: a shadow is never the light patch on a carpet', () => {
    const channels = (GROUND_SHADOW.colour.match(/[0-9a-f]{2}/g) ?? []).map(
      (c) => parseInt(c, 16) / 255,
    );
    expect(channels).toHaveLength(3);
    expect(Math.max(...channels)).toBeLessThan(0.08);
  });
});
