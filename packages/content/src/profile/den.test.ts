import { describe, expect, it } from 'vitest';
import { DEN, defaultChoice, denRow, denRows, denSection, searchDen } from './den.js';

describe('the settings tree', () => {
  it('gives every row a unique id across the whole tree', () => {
    const ids = denRows().map((row) => row.id);
    expect(new Set(ids).size, 'two rows share an id').toBe(ids.length);
  });

  it('gives every section a unique id and at least one row', () => {
    expect(new Set(DEN.map((s) => s.id)).size).toBe(DEN.length);
    for (const section of DEN) expect(section.rows.length, section.id).toBeGreaterThan(0);
  });

  it('keeps every label short enough for a row', () => {
    for (const row of denRows()) {
      expect(row.label.split(/\s+/).length, `${row.id} label too long`).toBeLessThanOrEqual(5);
    }
  });

  it('keeps every hint to twelve words or fewer', () => {
    for (const row of denRows()) {
      if (row.hint === undefined) continue;
      expect(row.hint.split(/\s+/).length, `${row.id} hint too long`).toBeLessThanOrEqual(12);
    }
  });

  it('GIVES EVERY CHOICE ROW SOMETHING TO CHOOSE', () => {
    // A choice row with no options renders as a dead row with a chevron.
    for (const row of denRows()) {
      if (row.kind !== 'choice') continue;
      expect(row.options?.length ?? 0, `${row.id} has no options`).toBeGreaterThan(1);
      const ids = row.options?.map((o) => o.id) ?? [];
      expect(new Set(ids).size, `${row.id} repeats an option`).toBe(ids.length);
    }
  });

  it('GIVES EVERY OPEN ROW SOMEWHERE TO GO', () => {
    for (const row of denRows()) {
      if (row.kind !== 'open') continue;
      expect(row.goes, `${row.id} opens nothing`).toBeTruthy();
    }
  });

  it('GIVES EVERY READ ROW SOMETHING TO READ', () => {
    // A read row is a label and a value. Without the second it is a label.
    for (const row of denRows()) {
      if (row.kind !== 'read') continue;
      expect(row.reads, `${row.id} reads nothing`).toBeTruthy();
    }
  });

  it('gives nothing but a do row a weight', () => {
    for (const row of denRows()) {
      if (row.weight === undefined) continue;
      expect(row.kind, `${row.id} is weighted but not an action`).toBe('do');
    }
  });

  it('puts the one irreversible row last, furthest from a thumb', () => {
    const grave = denRows().filter((row) => row.weight === 'grave');
    expect(grave.map((row) => row.id)).toEqual(['wipe']);
    const last = DEN.at(-1);
    expect(last?.rows.at(-1)?.id).toBe('wipe');
  });

  it('MATCHES THE OPTION IDS THE SAVE FILE ACCEPTS', () => {
    // These two are validated by zod on load. A row that offered its own
    // spelling wrote a value the schema rejected, and the player's choice
    // silently did not stick.
    expect(denRow('textSize')?.options?.map((o) => o.id)).toEqual([
      'regular',
      'large',
      'larger',
    ]);
    expect(denRow('quality')?.options?.map((o) => o.id)).toEqual([
      'auto',
      'high',
      'medium',
      'low',
    ]);
    expect(denRow('stickSide')?.options?.map((o) => o.id)).toEqual(['left', 'right']);
  });

  // Labels lifted from a reference screen are caught for the whole
  // repository by `tools/guards/naming.test.ts`, which is the only place
  // allowed to spell them out.
});

describe('reading the tree', () => {
  it('finds a section and a row', () => {
    expect(denSection('money')?.title).toBe('Money');
    expect(denRow('stash')?.goes).toBe('stash');
    expect(denRow('nothing-like-it')).toBeUndefined();
  });

  it('takes the first option as the default', () => {
    expect(defaultChoice('stickSide')).toBe('left');
    expect(defaultChoice('wipe')).toBeUndefined();
  });

  it('searches labels and hints', () => {
    expect(searchDen('coins').length).toBeGreaterThan(0);
    expect(searchDen('STICK').map((r) => r.id)).toContain('stickSide');
  });

  it('returns nothing for an empty search, so the screen shows its own list', () => {
    expect(searchDen('  ')).toEqual([]);
  });
});
