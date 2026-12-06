// guard: this file names forbidden words in order to forbid them.
import { describe, expect, it } from 'vitest';
import { DOCUMENTS, documentById, documentsGranting } from './documents.js';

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

