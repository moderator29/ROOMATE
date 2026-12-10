/**
 * Keeping the cat: the shopping, the five things you can do about it, and
 * what each one refuses to do without.
 */

import { describe, expect, it } from 'vitest';
import { CAT, catAction } from '@roomate/content';
import { createCat, type CatState } from './cat.js';
import { addCatJob, createCatLedger, openCatJobs, type CatLedger } from './jobs.js';
import {
  buyCatSupplies,
  careForCat,
  catShopPrice,
  createCatSupplies,
  type CatCareInput,
  type CatSupplies,
} from './upkeep.js';

const PURSE = 100_000;

function input(over: Partial<CatCareInput> = {}): CatCareInput {
  return {
    cat: createCat(1),
    ledger: createCatLedger(),
    supplies: createCatSupplies(),
    purseMinor: PURSE,
    who: 'boss',
    day: 3,
    ...over,
  };
}

describe('the shopping', () => {
  it('arrives with one bag of each, as the tuning says', () => {
    const start = createCatSupplies();
    expect(start.foodPortions).toBe(CAT.price.portionsPerBag);
    expect(start.litterFills).toBe(CAT.tray.fillsPerBag);
  });

  it('charges the price off the table and nothing passed in', () => {
    const bought = buyCatSupplies({ foodPortions: 0, litterFills: 0 }, 'food', PURSE);
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    expect(bought.value.moneyDelta).toBe(-CAT.price.foodBag);
    expect(bought.value.supplies.foodPortions).toBe(CAT.price.portionsPerBag);
    expect(catShopPrice('litter')).toBe(CAT.price.litterBag);
  });

  it('refuses rather than taking the jar negative', () => {
    /* Red if the purse check is dropped: a flat that cannot afford litter
       has a problem a screen should say out loud, not a negative balance. */
    const broke = buyCatSupplies(createCatSupplies(), 'litter', CAT.price.litterBag - 1);
    expect(broke.ok).toBe(false);
    if (broke.ok) return;
    expect(broke.reason).toBe('no-coins');
  });

  it('affords it at exactly the price', () => {
    const exact = buyCatSupplies(createCatSupplies(), 'litter', CAT.price.litterBag);
    expect(exact.ok).toBe(true);
  });
});

describe('feeding it', () => {
  it('uses a portion, fills the cat, and leaves a bowl to wash', () => {
    const fed = careForCat('feed', input({ cat: { ...createCat(1), fed: 10 } }));
    expect(fed.ok).toBe(true);
    if (!fed.ok) return;
    expect(fed.value.cat.fed).toBe(10 + CAT.care.feedFed);
    expect(fed.value.supplies.foodPortions).toBe(CAT.price.portionsPerBag - 1);
    expect(openCatJobs(fed.value.ledger, 'bowl')).toHaveLength(1);
    expect(fed.value.moneyDelta).toBe(0);
  });

  it('refuses when the bag is empty, and changes nothing', () => {
    /* Red if the portion check goes: a flat with no food in could otherwise
       feed a cat for ever and the whole hunger route would be unreachable. */
    const empty: CatSupplies = { foodPortions: 0, litterFills: 4 };
    const refused = careForCat('feed', input({ supplies: empty }));
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason).toBe('no-food');
  });

  it('never fills the cat past full', () => {
    const fed = careForCat('feed', input({ cat: { ...createCat(1), fed: CAT.max } }));
    if (!fed.ok) throw new Error('the feed refused');
    expect(fed.value.cat.fed).toBe(CAT.max);
  });
});

describe('the tray', () => {
  const full = (): CatState => ({ ...createCat(1), trayUses: CAT.tray.fullAt + 4 });
  const left = (ledger: CatLedger): CatLedger => addCatJob(ledger, 'tray', 2);

  it('empties, resets the count, and costs the one who did it', () => {
    const done = careForCat('empty-tray', input({ cat: full(), ledger: left(createCatLedger()) }));
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.value.cat.trayUses).toBe(0);
    expect(done.value.supplies.litterFills).toBe(CAT.tray.fillsPerBag - 1);
    expect(done.value.needDeltas.hygiene).toBeLessThan(0);
    expect(openCatJobs(done.value.ledger, 'tray')).toHaveLength(0);
  });

  it('refuses without litter in', () => {
    const dry: CatSupplies = { foodPortions: 8, litterFills: 0 };
    const refused = careForCat(
      'empty-tray',
      input({ cat: full(), ledger: left(createCatLedger()), supplies: dry }),
    );
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason).toBe('no-litter');
  });

  it('refuses when there is no tray job outstanding', () => {
    const refused = careForCat('empty-tray', input({ cat: full() }));
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason).toBe('no-job');
  });

  it('leaves the cat alone when it refuses', () => {
    /* Nothing here may half-succeed: a refused action must not have spent a
       bag of litter or reset the count on the way out. */
    const before = full();
    const refused = careForCat('empty-tray', input({ cat: before }));
    expect(refused.ok).toBe(false);
    expect(before.trayUses).toBe(CAT.tray.fullAt + 4);
  });
});

describe('playing with it and brushing it', () => {
  it('is the cheapest sanity in the game, and costs nothing', () => {
    const played = careForCat('play', input({ cat: { ...createCat(1), content: 20 } }));
    if (!played.ok) throw new Error('the play refused');
    expect(played.value.cat.content).toBe(20 + CAT.care.playContent);
    expect(played.value.moneyDelta).toBe(0);
    expect(played.value.needDeltas.sanity).toBeGreaterThan(0);
  });

  it('brushes the fur off the sofa as well as the cat', () => {
    const ledger = addCatJob(createCatLedger(), 'fur', 1);
    const brushed = careForCat('brush', input({ ledger }));
    if (!brushed.ok) throw new Error('the brush refused');
    expect(brushed.value.cleanlinessDelta).toBeGreaterThan(0);
    expect(openCatJobs(brushed.value.ledger, 'fur')).toHaveLength(0);
  });

  it('cannot brush fur that is not there', () => {
    const refused = careForCat('brush', input());
    expect(refused.ok).toBe(false);
  });
});

describe('the vet', () => {
  const poorly = (): CatState => ({
    ...createCat(1),
    poorly: true,
    doing: 'hiding',
    starvedHours: CAT.poorly.afterHours,
    fed: 4,
  });

  it('refuses a cat that is simply like that', () => {
    /* Red if `mends` stops gating on the state: a vet bill for a well cat
       is money taken for nothing, which this game never does. */
    const refused = careForCat('vet', input());
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason).toBe('not-poorly');
  });

  it('mends a poorly one and clears the count behind it', () => {
    const seen = careForCat('vet', input({ cat: poorly() }));
    if (!seen.ok) throw new Error('the vet refused');
    expect(seen.value.cat.poorly).toBe(false);
    expect(seen.value.cat.starvedHours).toBe(0);
    expect(seen.value.moneyDelta).toBe(-CAT.price.vet);
  });

  it('is never refused for want of money: the flat covers the rest', () => {
    /* The one door that must always be open. Red if the vet starts
       refusing on a short purse instead of splitting the bill. */
    const short = Math.round(CAT.price.vet / 4);
    const seen = careForCat('vet', input({ cat: poorly(), purseMinor: short }));
    expect(seen.ok).toBe(true);
    if (!seen.ok) return;
    expect(seen.value.moneyDelta).toBe(-short);
    expect(seen.value.bill?.coveredMinor).toBe(CAT.price.vet - short);
    expect(seen.value.bill?.bondEach).toBeLessThan(0);
  });

  it('takes nothing off the flat when the purse covers it', () => {
    const seen = careForCat('vet', input({ cat: poorly() }));
    if (!seen.ok) throw new Error('the vet refused');
    expect(seen.value.bill?.coveredMinor).toBe(0);
    expect(seen.value.bill?.bondEach).toBe(0);
  });

  it('is the only action with a bill at all', () => {
    for (const action of ['feed', 'play', 'brush', 'empty-tray'] as const) {
      expect(catAction(action).costMinor, action).toBeUndefined();
    }
    expect(catAction('vet').costMinor).toBe(CAT.price.vet);
  });
});
