import { describe, expect, it } from 'vitest';
import { HOME_TIERS } from './tiers.js';

describe('home tiers', () => {
  it('prices only the tiers a player owns', () => {
    const wrong = HOME_TIERS.filter(
      (tier) => (tier.tenure === 'own') !== (tier.priceMinor !== null),
    ).map((tier) => tier.id);
    expect(wrong).toEqual([]);
  });
});
