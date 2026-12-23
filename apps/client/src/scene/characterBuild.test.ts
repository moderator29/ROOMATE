import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BUILD_PRESETS, CHARACTERS, CHARACTER_SIZE } from '@roomate/content';
import { buildScale } from './CharacterRig.tsx';

const AS_MODELLED = [1, 1, 1];

/** What draws the player: none of it may ask his profile how he is built. */
const DRAWS_THE_PLAYER = [
  '../scene/LocalPlayer.tsx',
  '../net/RemoteRaccoons.tsx',
  '../scene/Roommates.tsx',
  '../world/airport/cabin/play/CabinRide.tsx',
  '../world/rail/ride/TrainRide.tsx',
];

describe('how big a raccoon is drawn', () => {
  it('draws the cast as they were modelled', () => {
    expect(buildScale()).toEqual(AS_MODELLED);
  });

  it.each(DRAWS_THE_PLAYER)('%s passes on no build, saved or cast', (file) => {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    expect(source).not.toMatch(/\bbuild=\{|\.build\b/);
  });

  it('lets the background differ a little, never squashed', () => {
    for (const { build } of [...BUILD_PRESETS, ...CHARACTERS]) {
      const [x, y, z] = buildScale(build);
      expect([x, z]).toEqual([y, y]);
      if (build.young === true) continue;
      expect(y).toBeGreaterThanOrEqual(CHARACTER_SIZE.folk.min);
      expect(y).toBeLessThanOrEqual(CHARACTER_SIZE.folk.max);
    }
    const { min, max } = CHARACTER_SIZE.folk;
    expect(buildScale({ height: 0.1, girth: 9 })).toEqual([min, min, min]);
    expect(buildScale({ height: 9, girth: -4 })).toEqual([max, max, max]);
  });

  it('makes a child smaller the same amount every way, never squashed', () => {
    const { height } = CHARACTER_SIZE.young;
    expect(buildScale({ height, girth: 0.94, young: true })).toEqual([height, height, height]);
  });
});
