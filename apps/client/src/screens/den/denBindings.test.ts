/**
 * The tree and the wiring, kept in step.
 *
 * `DEN` is content and this is the client's answer to it. The two can drift
 * in three ways and each one costs the player something real: a row that
 * does nothing when pressed, a row that quietly vanishes, and a picker that
 * writes a value the save file refuses. All three fail here.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEN, denRows, STICK_FEELS, STICK_LOOKS, STICK_MODES, STICK_SIZES } from '@roomate/content';
import {
  CHOICE_BINDINGS,
  NOT_YET,
  READABLE,
  isWired,
  optionIdFor,
  switchKeyFor,
  targetFor,
  wiredDen,
  type SetSetting,
} from './denBindings.ts';
import { GRAPHICS_QUALITIES, REACH_CHOICES, STICK_SIDES, TEXT_SIZES } from '../../state/profile.ts';

/** Every value any bound field will accept, by field. */
const ACCEPTED: Readonly<Record<string, readonly string[]>> = {
  textSize: TEXT_SIZES,
  stickSide: STICK_SIDES,
  stickMode: STICK_MODES,
  stickSize: STICK_SIZES,
  stickFeel: STICK_FEELS,
  stickLook: STICK_LOOKS,
  quality: GRAPHICS_QUALITIES,
  whoCanSend: REACH_CHOICES,
  whoCanAsk: REACH_CHOICES,
};

/* The whole tree: with sending shut its two rows go (`state/sendCoin.test.ts`). */
beforeEach(() => {
  vi.stubEnv('VITE_SEND_COIN', '1');
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe('every row of the Den', () => {
  it('is either wired to something or named as not yet built', () => {
    const orphans = denRows()
      .filter((row) => !isWired(row) && !(row.id in NOT_YET))
      .map((row) => row.id);
    expect(orphans).toEqual([]);
  });

  it('is never both wired and named as not yet built', () => {
    const both = denRows()
      .filter((row) => row.id in NOT_YET && isWired(row))
      .map((row) => row.id);
    expect(both).toEqual([]);
  });

  it('names a row that no longer exists in neither list', () => {
    const ids = new Set(denRows().map((row) => row.id));
    const stale = Object.keys(NOT_YET).filter((id) => !ids.has(id));
    expect(stale).toEqual([]);
  });
});

describe('the rendered tree', () => {
  it('keeps the order of the tree and drops nothing that is wired', () => {
    const drawn = wiredDen({ nosy: true });
    const wired = DEN.map((section) => section.rows.filter(isWired)).filter(
      (rows) => rows.length > 0,
    );
    expect(drawn.map((section) => section.rows.length)).toEqual(wired.map((rows) => rows.length));
    expect(drawn.map((section) => section.id)).toEqual(
      DEN.filter((section) => section.rows.some(isWired)).map((section) => section.id),
    );
  });

  it('draws no row a player could press for nothing', () => {
    for (const section of wiredDen({ nosy: true })) {
      for (const row of section.rows) {
        if (row.kind === 'open') expect(targetFor(row.goes)).toBeDefined();
        if (row.kind === 'switch') expect(switchKeyFor(row.id)).toBeDefined();
        if (row.kind === 'choice') expect(CHOICE_BINDINGS[row.id]).toBeDefined();
        if (row.kind === 'read') expect(READABLE).toContain(row.reads);
      }
    }
  });
});

describe("Nosy's switches", () => {
  it('stay out of the Den until Nosy is in the game', () => {
    expect(wiredDen({ nosy: false }).map((section) => section.id)).not.toContain('nosy');
    expect(wiredDen({ nosy: true }).map((section) => section.id)).toContain('nosy');
  });

  it('each hold a setting of their own', () => {
    const nosy = DEN.find((section) => section.id === 'nosy');
    const keys = (nosy?.rows ?? [])
      .filter((row) => row.kind === 'switch' && isWired(row))
      .map((row) => switchKeyFor(row.id));
    expect(keys.length).toBeGreaterThan(0);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('a choice row', () => {
  const choices = denRows().filter((row) => row.kind === 'choice');

  it('offers the options the binding knows, and only those', () => {
    for (const row of choices) {
      const binding = CHOICE_BINDINGS[row.id];
      expect(binding, row.id).toBeDefined();
      if (binding === undefined) continue;
      expect((row.options ?? []).map((option) => option.id).sort(), row.id).toEqual(
        Object.keys(binding.values).sort(),
      );
    }
  });

  it('writes only values the save file accepts', () => {
    for (const row of choices) {
      const binding = CHOICE_BINDINGS[row.id];
      if (binding === undefined) continue;
      const accepted = ACCEPTED[binding.key] ?? [];
      for (const option of row.options ?? []) {
        const written: string[] = [];
        const set = ((_key: string, value: string) => {
          written.push(value);
        }) as unknown as SetSetting;
        binding.apply(set, option.id);
        expect(written, `${row.id}/${option.id}`).toHaveLength(1);
        expect(accepted, `${row.id}/${option.id}`).toContain(written[0]);
      }
    }
  });

  it('finds its way back from a stored value to the option that wrote it', () => {
    for (const row of choices) {
      const binding = CHOICE_BINDINGS[row.id];
      if (binding === undefined) continue;
      for (const option of row.options ?? []) {
        const stored = binding.values[option.id];
        expect(stored).toBeDefined();
        expect(optionIdFor(binding, String(stored))).toBe(option.id);
      }
    }
  });
});
