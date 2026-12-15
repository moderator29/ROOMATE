import { describe, expect, it } from 'vitest';
import { EVICTION, buyable } from '@roomate/content';
import { openWallet, type WalletClock } from '../economy/wallet.js';
import { countOf, emptyInventory } from '../items/owned.js';
import type { Holdings } from '../items/purchase.js';
import { createNeeds } from '../needs/needs.js';
import { applyComedyRipple, settleComedyBuys, type FlatLife } from './apply.js';
import type { ResolvedRipple } from './scene.js';

const AT: WalletClock = { day: 3, minuteOfDay: 120 };

const NOTHING: ResolvedRipple = {
  needs: [],
  bonds: [],
  grudges: [],
  fondness: [],
  cleanliness: 0,
  patience: 0,
  buys: [],
  cooks: [],
  scars: [],
  clearScars: [],
  nicknames: [],
};

function life(): FlatLife {
  return {
    needs: { a: createNeeds({ social: 50 }), b: createNeeds() },
    relationships: {},
    grievances: {},
    fondness: {},
    cleanliness: 50,
    landlord: { patience: 98, servedDay: 0, graceUntilDay: 0 },
  };
}

function purse(id: string, balance: number): Holdings {
  return { wallet: openWallet(id, balance, AT), inventory: emptyInventory() };
}

describe('the ripple, through the real game', () => {
  it('moves needs, bonds, grudges, good moments and the flat', () => {
    const after = applyComedyRipple(
      life(),
      {
        ...NOTHING,
        needs: [{ who: 'a', deltas: { social: 10 } }],
        bonds: [{ who: 'b', toward: 'a', warmth: -5, trust: -3 }],
        grudges: [{ who: 'b', about: 'a' }],
        fondness: [{ who: 'a', about: 'b' }],
        cleanliness: -20,
      },
      3,
      'run-1',
    );
    expect(after.needs.a?.social).toBe(60);
    expect(after.relationships.b?.find((r) => r.withId === 'a')).toBeDefined();
    expect(after.grievances.b?.[0]?.kind).toBe('pulled-a-fast-one');
    expect(after.fondness.a?.[0]?.aboutId).toBe('b');
    expect(after.cleanliness).toBe(30);
  });

  it('keeps the landlord inside his own limits', () => {
    const up = applyComedyRipple(life(), { ...NOTHING, patience: 50 }, 3, 'run-1');
    expect(up.landlord.patience).toBe(EVICTION.patienceMax);
    const down = applyComedyRipple(life(), { ...NOTHING, patience: -500 }, 3, 'run-1');
    expect(down.landlord.patience).toBe(EVICTION.patienceMin);
  });
});

describe('money only through the real purse', () => {
  const lock = buyable('fridge-lock');

  it('charges the catalogue price and earns a receipt', () => {
    if (lock === undefined) throw new Error('the fridge lock is in the shop');
    const settled = settleComedyBuys(
      { a: purse('a', 500_000) },
      { ...NOTHING, buys: [{ who: 'a', buyableId: 'fridge-lock' }] },
      AT,
    );
    const after = settled.holdings.a;
    expect(after === undefined ? 0 : countOf(after.inventory, 'fridge-lock')).toBe(1);
    expect(after?.wallet.balanceMinor).toBe(500_000 - lock.priceMinor);
    expect(settled.receipts).toEqual([
      { who: 'a', chip: { kind: 'receipt', buyableId: 'fridge-lock' } },
    ]);
  });

  it('moves nothing and earns no receipt when the purse says no', () => {
    const broke = { a: purse('a', 0) };
    const settled = settleComedyBuys(
      broke,
      { ...NOTHING, buys: [{ who: 'a', buyableId: 'fridge-lock' }] },
      AT,
    );
    expect(settled.holdings).toEqual(broke);
    expect(settled.receipts).toEqual([]);
  });
});
