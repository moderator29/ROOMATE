import { describe, expect, it } from 'vitest';
import { barsFor } from './passBars.ts';

describe('the stripes on a pass', () => {
  it('prints the same code the same way, five bars a letter, one to three wide', () => {
    expect(barsFor('KX4P2M')).toEqual(barsFor('KX4P2M'));
    expect(barsFor('KX4P2M')).toHaveLength(30);
    for (const width of barsFor('KX4P2M')) {
      expect(width).toBeGreaterThanOrEqual(1);
      expect(width).toBeLessThanOrEqual(3);
    }
  });
  it('prints a different code differently', () => {
    expect(barsFor('KX4P2M')).not.toEqual(barsFor('AB23CD'));
  });
});
