import { describe, expect, it } from 'vitest';
import { signText } from './signLines.ts';

/** Every letter as wide as `each`: a W is about a whole letter's height, most are 0.55. */
const letters = (each: number) => (line: string) => line.length * each;
const aspect = 0.58 / 0.27;

describe('a name on the sign', () => {
  it('fills the paper when it is short', () => {
    expect(signText('Mo', aspect, letters(0.55))).toEqual({ lines: ['Mo'], size: 0.52 });
  });

  it('goes over two lines when one would be too small to read', () => {
    const { lines, size } = signText('WWWWWWWWWWWWWW', aspect, letters(1));
    expect(lines).toEqual(['WWWWWWW-', 'WWWWWWW']);
    expect(size).toBeGreaterThan(0.23);
  });

  it('breaks at the space nearest the middle, without a hyphen', () => {
    expect(signText('Sir Bin Raccoon', aspect, letters(0.8)).lines).toEqual(['Sir Bin', 'Raccoon']);
  });

  it('never runs off the paper, whatever the name', () => {
    for (const each of [0.3, 0.55, 0.8, 1, 1.2])
      for (let n = 1; n <= 20; n += 1) {
        const { lines, size } = signText('W'.repeat(n), aspect, letters(each));
        for (const line of lines) expect(letters(each)(line) * size).toBeLessThan(aspect);
        expect(size * lines.length).toBeLessThan(0.7);
      }
  });
});
