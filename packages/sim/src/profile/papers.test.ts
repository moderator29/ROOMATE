import { describe, expect, it } from 'vitest';
import { allowed, daysLeft, documentValid, expiringSoon, lapsed } from './papers.js';


const HELD = { id: 'transit-pass', issuedDay: 10 };

describe('going out of date', () => {
  it('is valid inside its run', () => {
    expect(documentValid(HELD, 39)).toBe(true);
  });

  it('lapses the day its run is up', () => {
    expect(documentValid(HELD, 40)).toBe(false);
  });

  it('never lapses when it was issued for good', () => {
    expect(documentValid({ id: 'resident-card', issuedDay: 0 }, 9_999)).toBe(true);
    expect(daysLeft({ id: 'resident-card', issuedDay: 0 }, 50)).toBe(Number.POSITIVE_INFINITY);
  });

  it('counts the days left, and stops at nought', () => {
    expect(daysLeft(HELD, 10)).toBe(30);
    expect(daysLeft(HELD, 99)).toBe(0);
  });

  it('treats a paper the game no longer has as worthless', () => {
    expect(documentValid({ id: 'gone', issuedDay: 1 }, 2)).toBe(false);
  });
});

describe('what the player may do', () => {
  it('allows what a valid paper unlocks', () => {
    expect(allowed([HELD], 'ride-transit', 20)).toBe(true);
  });

  it('REFUSES ON A LAPSED PAPER', () => {
    // An expired document that still works makes renewal pointless, and
    // renewal is the whole loop.
    expect(allowed([HELD], 'ride-transit', 90)).toBe(false);
  });

  it('refuses what nothing held unlocks', () => {
    expect(allowed([HELD], 'board-a-flight', 20)).toBe(false);
  });

  it('refuses when the player holds nothing', () => {
    expect(allowed([], 'take-a-job', 1)).toBe(false);
  });
});

describe('the nudge on the profile', () => {
  it('lists what is about to lapse, soonest first', () => {
    const soon = expiringSoon(
      [
        { id: 'transit-pass', issuedDay: 10 },
        { id: 'health-card', issuedDay: 10 },
        { id: 'work-permit', issuedDay: 0 },
      ],
      35,
    );
    expect(soon.map((d) => d.id)).toEqual(['transit-pass']);
  });

  it('leaves out papers that never lapse', () => {
    expect(expiringSoon([{ id: 'resident-card', issuedDay: 0 }], 900)).toEqual([]);
  });
});

describe('what has run out', () => {
  it('lists the papers that need replacing, and nothing valid', () => {
    const held = [
      { id: 'transit-pass', issuedDay: 0 },
      { id: 'resident-card', issuedDay: 0 },
    ];
    expect(lapsed(held, 90).map((d) => d.id)).toEqual(['transit-pass']);
  });

  it('KEEPS A LAPSED PAPER OUT OF "ABOUT TO LAPSE"', () => {
    // It parked there at nought days for ever, beside one genuinely due.
    const dead = [{ id: 'transit-pass', issuedDay: 0 }];
    expect(expiringSoon(dead, 90)).toEqual([]);
    expect(lapsed(dead, 90)).toHaveLength(1);
  });

  it('ignores a paper the game no longer has at all', () => {
    expect(expiringSoon([{ id: 'gone', issuedDay: 1 }], 5)).toEqual([]);
  });
});
