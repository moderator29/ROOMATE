import { describe, expect, it } from 'vitest';
import { BUILD_RANGE, clampBuild } from '../characters.js';
import { slotFor } from '../buyables.js';
import { BUILD_PRESETS, DEFAULT_BUILD_PRESET_ID, buildPresetFor } from './builds.js';
import { RACCOON_NAMES } from './names.js';
import {
  ACCESSORY_IDS,
  BOTTOMS_IDS,
  CREATE_ACCESSORIES,
  CREATE_BOTTOMS,
  CREATE_STYLES,
  DEFAULT_ACCESSORY_IDS,
  DEFAULT_BOTTOMS_ID,
  DEFAULT_STYLE_ID,
  accessoriesIn,
  toggleAccessory,
  NO_LOOK,
  STYLE_IDS,
  lookIn,
} from './looks.js';

/** The creator's rows, with the ids each was asked to resolve. */
const ROWS = [
  { name: 'style', ids: STYLE_IDS, row: CREATE_STYLES },
  { name: 'bottoms', ids: BOTTOMS_IDS, row: CREATE_BOTTOMS },
  { name: 'accessories', ids: ACCESSORY_IDS, row: CREATE_ACCESSORIES },
] as const;

describe('the creator rows', () => {
  it('resolves every id it names: a row never loses a tile', () => {
    for (const { name, ids, row } of ROWS) {
      // One empty tile at the head, then one per id.
      expect(row.length, name).toBe(ids.length + 1);
    }
  });

  it('offers something only the shelves already sell, and that can be worn', () => {
    for (const { name, row } of ROWS) {
      for (const look of row) {
        if (look.id === NO_LOOK) continue;
        expect(slotFor(look.id), `${name}: ${look.id}`).toBeDefined();
        expect(look.slot, `${name}: ${look.id}`).toBe(slotFor(look.id));
      }
    }
  });

  it('names everything: no tile is art alone', () => {
    for (const { name, row } of ROWS) {
      for (const look of row) {
        expect(look.name.length, `${name}: ${look.id}`).toBeGreaterThan(1);
      }
    }
  });

  it('starts on a style and a pair of trousers that are really in the row', () => {
    expect(lookIn(CREATE_STYLES, DEFAULT_STYLE_ID).id).toBe(DEFAULT_STYLE_ID);
    expect(lookIn(CREATE_BOTTOMS, DEFAULT_BOTTOMS_ID).id).toBe(DEFAULT_BOTTOMS_ID);
  });

  it('falls back to the empty tile when a save holds something long gone', () => {
    expect(lookIn(CREATE_STYLES, 'a-coat-we-deleted').id).toBe(NO_LOOK);
  });

  it('dresses a new raccoon in things the row really holds', () => {
    expect(accessoriesIn(DEFAULT_ACCESSORY_IDS).map((look) => look.id)).toEqual([
      ...DEFAULT_ACCESSORY_IDS,
    ]);
  });

  it('has no duplicate in any row', () => {
    for (const { name, row } of ROWS) {
      expect(new Set(row.map((look) => look.id)).size, name).toBe(row.length);
    }
  });
});

describe('the accessories a raccoon wears at once', () => {
  it('puts one on and takes it off again', () => {
    const on = toggleAccessory([], 'dark-shades');
    expect(on).toEqual(['dark-shades']);
    expect(toggleAccessory(on, 'dark-shades')).toEqual([]);
  });

  it('keeps things that fill different slots', () => {
    let worn = toggleAccessory([], 'dark-shades');
    worn = toggleAccessory(worn, 'baseball-cap');
    worn = toggleAccessory(worn, 'gold-chain');
    expect([...worn].sort()).toEqual(['baseball-cap', 'dark-shades', 'gold-chain']);
  });

  it('takes the last hat off when a new one goes on: a raccoon has one head', () => {
    let worn = toggleAccessory([], 'baseball-cap');
    worn = toggleAccessory(worn, 'wool-beanie');
    expect(worn).toEqual(['wool-beanie']);
  });

  it('strips everything when the empty tile is tapped', () => {
    const worn = toggleAccessory(toggleAccessory([], 'baseball-cap'), 'gold-chain');
    expect(toggleAccessory(worn, NO_LOOK)).toEqual([]);
  });

  it('ignores an id no row holds', () => {
    expect(toggleAccessory(['gold-chain'], 'a-hat-we-deleted')).toEqual(['gold-chain']);
  });
});

describe('the build presets', () => {
  it('stays inside the range a slider could reach', () => {
    for (const preset of BUILD_PRESETS) {
      expect(clampBuild(preset.build), preset.id).toEqual(preset.build);
      expect(preset.build.height).toBeGreaterThanOrEqual(BUILD_RANGE.height.min);
      expect(preset.build.girth).toBeLessThanOrEqual(BUILD_RANGE.girth.max);
    }
  });

  it('round-trips: a build reads back as the preset it came from', () => {
    for (const preset of BUILD_PRESETS) {
      expect(buildPresetFor(preset.build).id, preset.id).toBe(preset.id);
    }
  });

  it('starts on one that exists', () => {
    expect(BUILD_PRESETS.some((p) => p.id === DEFAULT_BUILD_PRESET_ID)).toBe(true);
  });
});

describe('the name pool', () => {
  it('fits the profile rule: two to fourteen letters, numbers and spaces', () => {
    for (const name of RACCOON_NAMES) {
      expect(name.length, name).toBeGreaterThanOrEqual(2);
      expect(name.length, name).toBeLessThanOrEqual(14);
      expect(/^[\p{L}\p{N} ]+$/u.test(name), name).toBe(true);
    }
  });

  it('never rolls the same name twice', () => {
    expect(new Set(RACCOON_NAMES).size).toBe(RACCOON_NAMES.length);
  });
});
