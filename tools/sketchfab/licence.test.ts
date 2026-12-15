import { describe, expect, it } from 'vitest';
import { chooseScale, slugify } from './categories.ts';
import { contentScreen, licenceGate, readModelRecord, type ModelRecord } from './licence.ts';

const UID = '0123456789abcdef0123456789abcdef';

function raw(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    uid: UID,
    name: 'Modern office tower',
    viewerUrl: `https://sketchfab.com/3d-models/tower-${UID}`,
    isDownloadable: true,
    isAgeRestricted: false,
    price: null,
    faceCount: 24000,
    license: { slug: 'by', label: 'CC Attribution' },
    user: { username: 'maker', displayName: 'A Maker', profileUrl: 'https://sketchfab.com/maker' },
    tags: [{ name: 'architecture' }, { name: 'glass' }],
    ...overrides,
  };
}

const record = (overrides: Record<string, unknown> = {}): ModelRecord =>
  readModelRecord(raw(overrides));

describe('the licence gate', () => {
  it('lets CC0 through with no credit', () => {
    const verdict = licenceGate(record({ license: { slug: 'cc0', label: 'CC0 Public Domain' } }));
    expect(verdict.ok).toBe(true);
    if (verdict.ok) {
      expect(verdict.licence.name).toBe('CC0 1.0');
      expect(verdict.credit).toBeNull();
    }
  });

  it('lets CC BY through and writes the credit line it asks for', () => {
    const verdict = licenceGate(record());
    expect(verdict.ok).toBe(true);
    if (verdict.ok) {
      expect(verdict.licence.name).toBe('CC BY 4.0');
      expect(verdict.credit).toContain('"Modern office tower"');
      expect(verdict.credit).toContain('A Maker');
      expect(verdict.credit).toContain(`https://sketchfab.com/3d-models/${UID}`);
      expect(verdict.credit).toContain('creativecommons.org/licenses/by/4.0');
    }
  });

  it.each(['by-nc', 'by-nc-sa', 'by-nc-nd', 'by-nd', 'by-sa', 'st', 'ed', 'something-new'])(
    'refuses the %s licence',
    (slug) => {
      expect(licenceGate(record({ license: { slug, label: slug } })).ok).toBe(false);
    },
  );

  it('refuses Editorial by its label even under an accepted slug', () => {
    const verdict = licenceGate(record({ license: { slug: 'by', label: 'Editorial' } }));
    expect(verdict).toEqual({ ok: false, reason: expect.stringMatching(/editorial/i) as string });
  });

  it('refuses a record with no licence', () => {
    expect(licenceGate(record({ license: null })).ok).toBe(false);
  });

  it('refuses a paid model, a locked download and an age-restricted model', () => {
    expect(licenceGate(record({ price: 4.99 })).ok).toBe(false);
    expect(licenceGate(record({ isDownloadable: false })).ok).toBe(false);
    expect(licenceGate(record({ isAgeRestricted: true })).ok).toBe(false);
  });

  it('refuses brands, landmarks, rips and cartoon styles in the title or tags', () => {
    expect(licenceGate(record({ name: 'Porsche 911 street car' })).ok).toBe(false);
    expect(licenceGate(record({ tags: [{ name: 'logo' }] })).ok).toBe(false);
    expect(licenceGate(record({ name: 'Empire State tower' })).ok).toBe(false);
    expect(licenceGate(record({ name: 'Ripped city block' })).ok).toBe(false);
    expect(licenceGate(record({ name: 'Low Poly Office' })).ok).toBe(false);
    expect(licenceGate(record({ tags: [{ name: 'lowpoly' }] })).ok).toBe(false);
    expect(licenceGate(record({ tags: [{ name: 'stylized' }] })).ok).toBe(false);
  });

  it('matches whole words only, so modern and taxidermy are fine', () => {
    expect(contentScreen({ name: 'Modern sofa', tags: [] })).toBeNull();
    expect(contentScreen({ name: 'Cartoonish', tags: [] })).toBeNull();
    expect(
      contentScreen({ name: 'Mid-century armchair', tags: [{ name: 'interior' }] }),
    ).toBeNull();
  });

  it('refuses to read a record that lacks what the gate needs', () => {
    expect(() => readModelRecord(raw({ uid: 'nope' }))).toThrow();
    expect(() => readModelRecord(raw({ isDownloadable: 'yes' }))).toThrow();
    expect(() => readModelRecord(raw({ user: null }))).toThrow();
    expect(() => readModelRecord('not a record')).toThrow();
  });
});

describe('scale to real metres', () => {
  it('keeps a model that is already in metres', () => {
    expect(chooseScale(2.1, [0.05, 3])).toMatchObject({ ok: true, factor: 1 });
  });

  it('reads centimetres and scales them down', () => {
    expect(chooseScale(85, [0.05, 3])).toMatchObject({ ok: true, factor: 0.01 });
  });

  it('uses the given size exactly', () => {
    const choice = chooseScale(10, [40, 320], 120);
    expect(choice).toMatchObject({ ok: true });
    if (choice.ok) expect(choice.factor).toBeCloseTo(12);
  });

  it('asks for the size when no unit fits', () => {
    expect(chooseScale(5_000_000, [0.3, 9]).ok).toBe(false);
    expect(chooseScale(0, [0.3, 9]).ok).toBe(false);
  });
});

describe('file names', () => {
  it('makes a short hyphenated slug', () => {
    expect(slugify('[FREE] Modern Glass Office Tower 3D model')).toBe('modern-glass-office-tower');
    expect(slugify('Café chair — oak')).toBe('cafe-chair-oak');
    expect(slugify('***')).toBe('model');
  });
});
