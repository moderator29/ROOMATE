import { describe, expect, it } from 'vitest';
import {
  GIFT_IDS,
  PHRASE_IDS,
  REACH_IDS,
  REPORT_REASON_IDS,
} from '@roomate/shared';
import {
  GIFTS,
  GIFT_GUARD,
  LARGEST_GIFT_MINOR,
  PHRASES,
  PHRASE_GROUPS,
  REPORT_REASONS,
  SOCIAL_COPY,
  giftById,
  phraseById,
  phrasesIn,
  ts,
} from './index.js';
import { ECONOMY, SEND_GUARD } from '../economy.js';

describe('the wire and the words cannot drift apart', () => {
  it('writes a line for every phrase id the protocol allows', () => {
    expect([...PHRASES].map((phrase) => phrase.id).sort()).toEqual([...PHRASE_IDS].sort());
  });

  it('prices every gift id the protocol allows, and no others', () => {
    expect([...GIFTS].map((gift) => gift.id).sort()).toEqual([...GIFT_IDS].sort());
  });

  it('labels every report reason the protocol allows', () => {
    expect([...REPORT_REASONS].map((reason) => reason.id).sort()).toEqual(
      [...REPORT_REASON_IDS].sort(),
    );
  });

  it('offers the same three reaches the settings do', () => {
    expect([...REACH_IDS]).toEqual(['anyone', 'friends', 'nobody']);
  });
});

describe('the phrasebook', () => {
  it('puts every line in a group the sheet can draw', () => {
    const groups = PHRASE_GROUPS.map((group) => group.id);
    for (const phrase of PHRASES) expect(groups).toContain(phrase.group);
  });

  it('leaves no group empty', () => {
    for (const group of PHRASE_GROUPS) expect(phrasesIn(group.id).length).toBeGreaterThan(0);
  });

  it('keeps every line short enough to read on a phone', () => {
    for (const phrase of PHRASES) {
      expect(phrase.line.split(' ').length).toBeLessThanOrEqual(12);
      expect(phrase.line.trim()).not.toBe('');
    }
  });

  it('finds a line by id, and says so when it cannot', () => {
    expect(phraseById('hi')?.line).toBe('Hello.');
    expect(phraseById('whatever-this-is')).toBeUndefined();
  });
});

describe('the gift table', () => {
  it('prices everything in whole coins, above zero', () => {
    for (const gift of GIFTS) {
      expect(Number.isInteger(gift.amountMinor)).toBe(true);
      expect(gift.amountMinor).toBeGreaterThan(0);
      expect(gift.amountMinor % 100).toBe(0);
    }
  });

  it('cannot be used to clean somebody out: the largest is a fraction of a rent', () => {
    expect(LARGEST_GIFT_MINOR).toBeLessThan(ECONOMY.rentAmount / 2);
  });

  it('caps a day of giving below what a typed send may do', () => {
    expect(GIFT_GUARD.dayCapMinor).toBeLessThan(SEND_GUARD.sendCapMinor);
    expect(GIFT_GUARD.perPlayerDayCapMinor).toBeLessThan(GIFT_GUARD.dayCapMinor);
  });

  it('lets a day hold more than one gift, so the cap is not the first one', () => {
    expect(GIFT_GUARD.dayCapMinor).toBeGreaterThan(LARGEST_GIFT_MINOR);
  });

  it('finds a gift by id, and says so when it cannot', () => {
    expect(giftById('brew')?.label).toBe('A brew');
    expect(giftById('golden-ticket')).toBeUndefined();
  });
});

describe('what these screens say', () => {
  it('fills a placeholder, and leaves an unknown one alone', () => {
    expect(ts('near.level', { level: 4 })).toBe('Level 4');
    expect(ts('give.to', {})).toBe('To {name}');
  });

  it('writes no currency symbol, no emoji and no country', () => {
    for (const line of Object.values(SOCIAL_COPY)) {
      // Escaped, not literal: `packages/world`'s own neutrality guard
      // reads every file for currency symbols and would fail on this one.
      expect(line).not.toMatch(/[\u0024\u00A3\u20AC\u00A5\u20B9]/u);
      expect(line).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it('keeps every line inside the house measure', () => {
    for (const line of Object.values(SOCIAL_COPY)) {
      expect(line.split(' ').length).toBeLessThanOrEqual(12);
    }
  });

  it('never promises a typing field it does not have', () => {
    for (const line of Object.values(SOCIAL_COPY)) {
      expect(line.toLowerCase()).not.toContain('coming soon');
    }
  });
});
