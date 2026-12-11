/**
 * The rule the founder wrote down himself: once, and only once.
 *
 * Every test here exists because breaking it would hand a player a money
 * printer — walk out, walk back, be paid again — or would tell them they
 * had earned something when nothing moved.
 */

import { describe, expect, it } from 'vitest';
import {
  claimDiscovery,
  hasSeen,
  noteVisit,
  wasRewarded,
  NO_DISCOVERIES,
  type DiscoveryRecord,
} from './discovery.js';

const SHOP = 'mainland/riverside/market-row/block-d/green-crate';
const BAR = 'mainland/riverside/market-row/fairlight-square/the-long-night';

describe('first-visit discovery', () => {
  it('pays the first time', () => {
    const claim = claimDiscovery(NO_DISCOVERIES, SHOP, 2500);
    expect(claim.ok).toBe(true);
    if (!claim.ok) return;
    expect(claim.amountMinor).toBe(2500);
    expect(wasRewarded(claim.record, SHOP)).toBe(true);
    expect(hasSeen(claim.record, SHOP)).toBe(true);
  });

  it('REFUSES THE SECOND VISIT, WHICH IS THE WHOLE POINT', () => {
    const first = claimDiscovery(NO_DISCOVERIES, SHOP, 2500);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const again = claimDiscovery(first.record, SHOP, 2500);
    expect(again.ok).toBe(false);
    if (again.ok) return;
    expect(again.reason).toBe('already-rewarded');
  });

  it('refuses every later visit, however many times a player goes back', () => {
    let record: DiscoveryRecord = NO_DISCOVERIES;
    let paid = 0;
    for (let visit = 0; visit < 20; visit += 1) {
      const claim = claimDiscovery(record, SHOP, 2500);
      if (claim.ok) {
        paid += claim.amountMinor;
        record = claim.record;
      }
    }
    expect(paid).toBe(2500);
    expect(record.rewarded).toEqual([SHOP]);
  });

  it('pays each place once, not each player once', () => {
    const first = claimDiscovery(NO_DISCOVERIES, SHOP, 2500);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = claimDiscovery(first.record, BAR, 4000);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.record.rewarded).toEqual([SHOP, BAR]);
  });

  it('grants nothing where the configuration says nothing', () => {
    const none = claimDiscovery(NO_DISCOVERIES, SHOP, 0);
    expect(none.ok).toBe(false);
    if (none.ok) return;
    expect(none.reason).toBe('no-reward');
  });

  it('refuses a negative or fractional amount rather than paying it', () => {
    for (const bad of [-100, 12.5, Number.NaN]) {
      const claim = claimDiscovery(NO_DISCOVERIES, SHOP, bad);
      expect(claim.ok).toBe(false);
    }
  });

  it('refuses a place with no id', () => {
    const claim = claimDiscovery(NO_DISCOVERIES, '', 2500);
    expect(claim.ok).toBe(false);
    if (claim.ok) return;
    expect(claim.reason).toBe('no-place');
  });

  it('A REFUSED CLAIM NEVER MARKS THE PLACE PAID', () => {
    // If it did, one unaffordable or mis-configured arrival would burn the
    // reward for good.
    const claim = claimDiscovery(NO_DISCOVERIES, SHOP, 0);
    expect(claim.ok).toBe(false);
    expect(wasRewarded(NO_DISCOVERIES, SHOP)).toBe(false);
  });

  it('leaves the record it was given alone', () => {
    const before: DiscoveryRecord = { seen: [SHOP], rewarded: [] };
    const claim = claimDiscovery(before, SHOP, 2500);
    expect(claim.ok).toBe(true);
    expect(before).toEqual({ seen: [SHOP], rewarded: [] });
  });

  it('remembers a visit that was never paid for, and still pays it later', () => {
    const seen = noteVisit(NO_DISCOVERIES, SHOP);
    expect(hasSeen(seen, SHOP)).toBe(true);
    expect(wasRewarded(seen, SHOP)).toBe(false);
    const claim = claimDiscovery(seen, SHOP, 2500);
    expect(claim.ok).toBe(true);
    if (!claim.ok) return;
    // The visit is not written down twice.
    expect(claim.record.seen).toEqual([SHOP]);
  });

  it('notes a visit once', () => {
    const once = noteVisit(NO_DISCOVERIES, SHOP);
    expect(noteVisit(once, SHOP)).toBe(once);
    expect(once.seen).toEqual([SHOP]);
  });
});
