import { describe, expect, it } from 'vitest';
import { PAPER_REFUSAL, PAPER_WARNING_DAYS, documentById } from '@roomate/content';
import { allowed, applyForPaper, daysLeft, documentValid, expiringSoon, lapsed } from './papers.js';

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

describe('applying for a paper', () => {
  const RESIDENT = { id: 'resident-card', issuedDay: 1 };

  it('issues one on the day, at its fee, when what it needs is held', () => {
    const done = applyForPaper([RESIDENT], 'work-permit', 4);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.feeMinor).toBe(documentById('work-permit')?.feeMinor);
    expect(done.papers).toContainEqual({ id: 'work-permit', issuedDay: 4 });
    expect(allowed(done.papers, 'take-a-job', 4)).toBe(true);
  });

  it('refuses without the paper it needs', () => {
    expect(applyForPaper([], 'work-permit', 4)).toEqual({ ok: false, reason: PAPER_REFUSAL.needs });
  });

  it('refuses one already held and in date, and renews it near the end', () => {
    const permit = { id: 'work-permit', issuedDay: 4 };
    expect(applyForPaper([RESIDENT, permit], 'work-permit', 10)).toEqual({
      ok: false,
      reason: PAPER_REFUSAL.held,
    });
    const run = documentById('work-permit')?.validDays ?? 0;
    const renewed = applyForPaper([RESIDENT, permit], 'work-permit', 4 + run - PAPER_WARNING_DAYS);
    expect(renewed.ok).toBe(true);
    if (renewed.ok) expect(renewed.papers.filter((p) => p.id === 'work-permit')).toHaveLength(1);
  });

  it('refuses a paper nobody issues', () => {
    expect(applyForPaper([RESIDENT], 'moon-visa', 4)).toEqual({
      ok: false,
      reason: PAPER_REFUSAL.unknown,
    });
  });
});
