import { describe, expect, it } from 'vitest';
import { BUILD_PRESETS, BUILD_RANGE, CHARACTERS, CHARACTER_SIZE } from '@roomate/content';
import { buildScale } from './CharacterRig.tsx';

const AS_MODELLED = [1, 1, 1];

describe('how big a raccoon is drawn', () => {
  it('draws every one of the cast as he was modelled', () => {
    expect(buildScale()).toEqual(AS_MODELLED);
    for (const { build } of CHARACTERS) expect(buildScale(build)).toEqual(AS_MODELLED);
  });

  it('ignores the build a saved profile carries', () => {
    for (const { build } of BUILD_PRESETS.filter((preset) => preset.build.young !== true))
      expect(buildScale(build)).toEqual(AS_MODELLED);
    expect(buildScale({ height: 9, girth: -4 })).toEqual(AS_MODELLED);
    expect(buildScale({ height: BUILD_RANGE.height.min, girth: BUILD_RANGE.girth.max })).toEqual(
      AS_MODELLED,
    );
  });

  it('makes a child smaller the same amount every way, never squashed', () => {
    const { height } = CHARACTER_SIZE.young;
    expect(buildScale({ height, girth: 0.94, young: true })).toEqual([height, height, height]);
  });
});
