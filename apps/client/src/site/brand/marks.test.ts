import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { CROWN_BAND, CROWN_ON_WORDMARK, CROWN_PEAKS, LETTERS, WORDMARK_VIEWBOX } from './marks.ts';

const file = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`../../../public/brand/${name}`, import.meta.url)), 'utf8');

it('draws the official wordmark, unaltered', () => {
  for (const name of ['wordmark.svg', 'wordmark-mono.svg']) {
    const official = file(name);
    for (const letter of LETTERS) {
      expect(official).toContain(`translate(${String(letter.x)} 0)" d="${letter.d}"`);
    }
    expect(official).toContain(CROWN_PEAKS);
    expect(official).toContain(CROWN_BAND);
    expect(official).toContain(CROWN_ON_WORDMARK);
  }
  expect(file('wordmark.svg')).toContain(`viewBox="${WORDMARK_VIEWBOX}"`);
});
