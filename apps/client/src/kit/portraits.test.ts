import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '@roomate/content';

const CAST = fileURLToPath(new URL('../../public/kit/cast/', import.meta.url));

describe('the cast’s cut-outs', () => {
  it('has a face for everybody who can be met: no key or row with an empty circle', () => {
    const faceless = CHARACTERS.filter(({ model }) => model !== null)
      .map(({ id }) => id)
      .filter((id) => !existsSync(`${CAST}${id}.webp`));
    expect(faceless).toEqual([]);
  });
});
