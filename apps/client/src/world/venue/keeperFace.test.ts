import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CROWD_CASTING_KEEPERS, KEEPERS, VENUES } from '@roomate/content';
import { castFor, keeperModel } from '../life/crowdCasting.ts';

const PICTURES = resolve(import.meta.dirname, '../../../public/assets/portraits/cast');
const keepers = [...Object.values(KEEPERS), ...VENUES.map(({ keeper }) => keeper)];

describe('the face in a shop’s sheet', () => {
  it('is the raccoon who stands behind that counter', () => {
    for (const { id } of keepers) {
      expect(CROWD_CASTING_KEEPERS[id], id).toBeDefined();
      expect(keeperModel(id), id).toBe(castFor(`keeper-${id}`, undefined));
    }
  });

  it('is a picture of him we have', () => {
    for (const { id } of keepers)
      expect(existsSync(`${PICTURES}/${keeperModel(id)}.webp`), id).toBe(true);
    expect(existsSync(`${PICTURES}/nurse.webp`)).toBe(true);
  });
});
