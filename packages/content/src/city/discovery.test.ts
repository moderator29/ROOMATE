/**
 * The reward table, held to the founder's two rules: the amount is
 * configuration, and nought means nothing happens rather than a reward that
 * rounds away.
 */

import { describe, expect, it } from 'vitest';
import { ECONOMY } from '../economy.js';
import { t } from '../copy.js';
import { coins } from '../money.js';
import { DISCOVERY_REWARD, discoveryReward } from './discovery.js';
import { PLACE_PURPOSES } from './purpose.js';

describe('what finding a place is worth', () => {
  it('has an amount for every purpose a place can have', () => {
    for (const purpose of Object.keys(PLACE_PURPOSES)) {
      expect(DISCOVERY_REWARD, purpose).toHaveProperty(purpose);
    }
  });

  it('pays in whole minor units, never a fraction of a coin', () => {
    for (const [purpose, amount] of Object.entries(DISCOVERY_REWARD)) {
      expect(Number.isInteger(amount), purpose).toBe(true);
      expect(amount, purpose).toBeGreaterThanOrEqual(0);
    }
  });

  it('PAYS NOTHING FOR YOUR OWN FLAT, OR FOR OPENING A MAP LEVEL', () => {
    expect(discoveryReward('home')).toBe(0);
    expect(discoveryReward('area')).toBe(0);
  });

  it('keeps the whole city worth less than a week of rent', () => {
    const everything = Object.values(DISCOVERY_REWARD).reduce((sum, amount) => sum + amount, 0);
    expect(everything).toBeLessThan(ECONOMY.rentAmount);
  });
});

describe('the words that carry the amount', () => {
  /*
   * A bare number on a map row reads as minutes, not money: the first shot
   * of this card said "First visit pays 20" beside "Walk, 1 min, free".
   * Everywhere else in the game names the unit — "Rent is 1,200 Coins" —
   * and there is no symbol to use instead, because ROOMATE has no country.
   */
  it('names the unit, as every other amount on screen does', () => {
    expect(t('map.discovery.pays', { coins: '20' })).toContain('Coins');
    expect(t('discovery.paid', { coins: '20' })).toContain('Coins');
  });

  it('never pays so little that the plural would be a lie', () => {
    for (const [purpose, amount] of Object.entries(DISCOVERY_REWARD)) {
      if (amount === 0) continue;
      expect(amount, purpose).toBeGreaterThan(coins(1));
    }
  });
});
