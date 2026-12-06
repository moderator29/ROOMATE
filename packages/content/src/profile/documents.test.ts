import { describe, expect, it } from 'vitest';
import {
  DOCUMENTS,
  allowed,
  daysLeft,
  documentById,
  documentValid,
  documentsGranting,
  expiringSoon,
} from './documents.js';

const HELD = { id: 'transit-pass', issuedDay: 10 };

describe('the papers themselves', () => {
  it('names and explains every one', () => {
    for (const doc of DOCUMENTS) {
      expect(doc.name.split(/\s+/).length, doc.id).toBeLessThanOrEqual(4);
      expect(doc.line.split(/\s+/).length, doc.id).toBeLessThanOrEqual(12);
      expect(doc.line.length, doc.id).toBeGreaterThan(8);
    }
  });

  it('gives every one a unique id', () => {
    expect(new Set(DOCUMENTS.map((d) => d.id)).size).toBe(DOCUMENTS.length);
  });

  it('MENTIONS NO REAL COUNTRY, AGENCY OR CURRENCY', () => {
    // CLAUDE.md section 5: the engine has no nationality. The reference
    // screens are full of one country's real agencies; ours are inventions.
    const banned =
      /\b(nin|cac|frsc|nigeria|lagos|england|britain|america|usa|india|china|japan|dollar|euro|pound|naira|rupee|yen)\b/i;
    for (const doc of DOCUMENTS) {
      const text = `${doc.id} ${doc.name} ${doc.line} ${doc.office}`;
      expect(text, doc.id).not.toMatch(banned);
      expect(text, doc.id).not.toMatch(/[$€£₦¥₹]/);
    }
  });

  it('gives everything an office that issues it', () => {
    for (const doc of DOCUMENTS) expect(doc.office.length, doc.id).toBeGreaterThan(3);
  });

  it('unlocks something with every paper, so none is a trophy', () => {
    for (const doc of DOCUMENTS) expect(doc.unlocks.length, doc.id).toBeGreaterThan(0);
  });

  it('starts a new player with one free paper and no others', () => {
    const free = DOCUMENTS.filter((doc) => doc.feeMinor === 0);
    expect(free.map((doc) => doc.id)).toEqual(['resident-card']);
  });

  it('prices every other paper in whole minor units', () => {
    for (const doc of DOCUMENTS) {
      expect(Number.isInteger(doc.feeMinor), doc.id).toBe(true);
      expect(doc.feeMinor, doc.id).toBeGreaterThanOrEqual(0);
    }
  });

  it('NEVER ASKS FOR A PAPER THAT DOES NOT EXIST', () => {
    // A document whose prerequisite is a typo locks a player out of a
    // permission with no way to find out why.
    for (const doc of DOCUMENTS) {
      if (doc.needs === undefined) continue;
      expect(documentById(doc.needs), `${doc.id} needs ${doc.needs}`).toBeDefined();
    }
  });

  it('never makes a paper its own prerequisite', () => {
    for (const doc of DOCUMENTS) expect(doc.needs).not.toBe(doc.id);
  });

  it('can be reached: the free one asks for nothing', () => {
    expect(documentById('resident-card')?.needs).toBeUndefined();
  });
});

describe('looking one up', () => {
  it('finds it by id', () => {
    expect(documentById('driving-licence')?.name).toBe('Driving licence');
    expect(documentById('nothing-like-it')).toBeUndefined();
  });

  it('names what grants a permission, so a gate can point somewhere', () => {
    expect(documentsGranting('board-a-flight').map((d) => d.id)).toEqual(['travel-document']);
    expect(documentsGranting('ride-transit').length).toBeGreaterThan(1);
  });
});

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
