/**
 * The discovery store: the founder's rule, on the client side of it.
 *
 * The rules themselves are tested in `packages/sim`. What is tested here is
 * what only the client can get wrong — and what he explicitly forbade:
 *
 * - a player told they earned money when nothing moved;
 * - an announced amount that is not the amount that moved;
 * - a place that pays twice, which is the exploit he named by name.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { DISCOVERY_REWARD, GROCER, HOME_UNIT, HOSPITAL, SOCIAL_VENUE } from '@roomate/content';
import { wasRewarded } from '@roomate/sim';
import { useDiscoveries, parseDiscoveries } from './discoveries.ts';
import { useJar } from './jar.ts';
import { useProfile } from './profile.ts';

const AT = { day: 2, minuteOfDay: 600 };

beforeEach(() => {
  useProfile.getState().reset();
  useJar.getState().reset();
  useDiscoveries.getState().reset();
});

/** The purse, as the rest of the app reads it. */
function purse(): number {
  return useProfile.getState().coinsMinor;
}

describe('finding a place for the first time', () => {
  it('pays the configured amount, and writes it in the Trail', () => {
    const before = purse();
    const grant = useDiscoveries.getState().arrive(GROCER, 'The Green Crate', AT);
    expect(grant).not.toBeNull();
    if (grant === null) return;
    expect(grant.amountMinor).toBe(DISCOVERY_REWARD.food);
    expect(purse()).toBe(before + DISCOVERY_REWARD.food);
    const entry = useJar.getState().ledger.find((txn) => txn.id === grant.txnId);
    expect(entry).toBeDefined();
    expect(entry?.kind).toBe('earn');
    /*
     * The announced figure and the moved figure are the same number. A
     * grant that said one thing while the ledger said another is exactly
     * what the founder's rule forbids.
     */
    expect(entry?.amountMinor).toBe(grant.amountMinor);
  });

  it('GOING BACK PAYS NOTHING, HOWEVER MANY TIMES YOU GO', () => {
    const first = useDiscoveries.getState().arrive(GROCER, 'The Green Crate', AT);
    expect(first).not.toBeNull();
    const after = purse();
    const lines = useJar.getState().ledger.length;
    for (let visit = 0; visit < 5; visit += 1) {
      expect(useDiscoveries.getState().arrive(GROCER, 'The Green Crate', AT)).toBeNull();
    }
    expect(purse()).toBe(after);
    expect(useJar.getState().ledger.length).toBe(lines);
  });

  it('pays each place on its own, by what the place is for', () => {
    const bar = useDiscoveries.getState().arrive(SOCIAL_VENUE, 'The Long Night', AT);
    const mend = useDiscoveries.getState().arrive(HOSPITAL, 'The Mend', AT);
    expect(bar?.amountMinor).toBe(DISCOVERY_REWARD.night);
    expect(mend?.amountMinor).toBe(DISCOVERY_REWARD.care);
  });

  it('pays nothing for coming home, and says nothing about it', () => {
    const before = purse();
    expect(useDiscoveries.getState().arrive(HOME_UNIT, 'Flat 3B', AT)).toBeNull();
    expect(purse()).toBe(before);
    // The visit is still remembered. Only the money is refused.
    expect(useDiscoveries.getState().record.seen).toContain(HOME_UNIT);
    expect(wasRewarded(useDiscoveries.getState().record, HOME_UNIT)).toBe(false);
  });

  it('pays nothing for a place the world has never heard of', () => {
    const before = purse();
    expect(useDiscoveries.getState().arrive('nowhere/at/all', 'Nowhere', AT)).toBeNull();
    expect(purse()).toBe(before);
  });

  it('remembers what has been paid for, so a reload cannot pay again', () => {
    const grant = useDiscoveries.getState().arrive(GROCER, 'The Green Crate', AT);
    expect(grant).not.toBeNull();
    const saved = parseDiscoveries(JSON.parse(JSON.stringify(useDiscoveries.getState().record)));
    expect(wasRewarded(saved, GROCER)).toBe(true);
    useDiscoveries.setState({ record: saved });
    expect(useDiscoveries.getState().arrive(GROCER, 'The Green Crate', AT)).toBeNull();
  });

  it('throws away a save file it cannot read rather than trusting it', () => {
    expect(parseDiscoveries({ seen: 'everywhere' })).toEqual({ seen: [], rewarded: [] });
    expect(parseDiscoveries(null)).toEqual({ seen: [], rewarded: [] });
  });

  it('SAYS NOTHING WHEN THE JAR REFUSES, AND LEAVES THE REWARD UNCLAIMED', () => {
    /*
     * The founder's hard rule has two halves, and this is the second: a
     * player is never told they earned money unless the transaction really
     * happened. The Jar refuses only a bad amount today, so the refusal is
     * staged here rather than waited for — the branch is the thing being
     * proved, not the Jar.
     */
    const honest = useJar.getState().earn;
    const before = purse();
    useJar.setState({ earn: () => ({ ok: false, reason: 'the Jar said no' }) });
    expect(useDiscoveries.getState().arrive(GROCER, 'The Green Crate', AT)).toBeNull();
    expect(purse()).toBe(before);
    expect(wasRewarded(useDiscoveries.getState().record, GROCER)).toBe(false);

    /* And the reward is still there to be had once the Jar is itself again. */
    useJar.setState({ earn: honest });
    const grant = useDiscoveries.getState().arrive(GROCER, 'The Green Crate', AT);
    expect(grant?.amountMinor).toBe(DISCOVERY_REWARD.food);
    expect(purse()).toBe(before + DISCOVERY_REWARD.food);
  });

  it('starting again forgets every place, so a new raccoon can find them', () => {
    useDiscoveries.getState().arrive(GROCER, 'The Green Crate', AT);
    useDiscoveries.getState().reset();
    expect(useDiscoveries.getState().record).toEqual({ seen: [], rewarded: [] });
  });
});
