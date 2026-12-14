import { describe, expect, it } from 'vitest';
import { BUILD_RANGE, CHARACTERS, clampBuild } from '../characters.js';
import { slotFor } from '../buyables.js';
import { BUILD_PRESETS, DEFAULT_BUILD_PRESET_ID, buildPresetFor } from './builds.js';
import { RACCOON_NAMES } from './names.js';
import { CHARACTER_SIZE } from '../size.js';
import {
  ACCESSORY_IDS,
  CREATE_ACCESSORIES,
  DEFAULT_ACCESSORY_IDS,
  accessoriesIn,
  toggleAccessory,
  NO_LOOK,
  lookIn,
} from './looks.js';

/** The creator's rows, with the ids each was asked to resolve. */
const ROWS = [{ name: 'accessories', ids: ACCESSORY_IDS, row: CREATE_ACCESSORIES }] as const;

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

  it('falls back to the empty tile when a save holds something long gone', () => {
    expect(lookIn(CREATE_ACCESSORIES, 'a-hat-we-deleted').id).toBe(NO_LOOK);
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

describe('whose face already has glasses on it', () => {
  /*
   * `ownEyewear` cannot be derived from anything: it is a fact about the
   * art, checked by eye against the rendered portraits in
   * `apps/client/public/assets/portraits/<id>-head.png`. Two of the cast
   * have no frames anywhere on them, and everybody else does — which is
   * why a shop pair is drawn on so few of them.
   *
   * So this is a record of that check rather than a derivation of it: flip
   * a flag without opening the portrait and this fails and says so. The
   * Bill-Payer and the Landlord were both marked false while wearing their
   * own frames, and every pair of glasses sold to them sat on their brow.
   */
  it('is the two raccoons whose portraits show none', () => {
    const bare = CHARACTERS.filter((one) => !one.ownEyewear).map((one) => one.id);
    expect([...bare].sort()).toEqual(['meterreader', 'rider']);
  });
});

describe('the build presets', () => {
  it('stays inside the range a slider could reach', () => {
    for (const preset of BUILD_PRESETS) {
      expect(clampBuild(preset.build), preset.id).toEqual(preset.build);
      const floor = preset.build.young === true ? CHARACTER_SIZE.young.min : BUILD_RANGE.height.min;
      expect(preset.build.height).toBeGreaterThanOrEqual(floor);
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
