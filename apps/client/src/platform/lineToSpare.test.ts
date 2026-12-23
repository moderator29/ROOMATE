import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lineToSpare } from './lineToSpare.ts';

const asksForLess = (yes: boolean): void => {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: yes }) });
};

describe('fetching ahead of need', () => {
  beforeEach(() => {
    asksForLess(false);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is fine on a good line, and where the browser says nothing about it', () => {
    expect(lineToSpare({ effectiveType: '4g', saveData: false })).toBe(true);
    vi.stubGlobal('navigator', {});
    expect(lineToSpare()).toBe(true);
  });

  it('is never done with data saving on', () => {
    expect(lineToSpare({ effectiveType: '4g', saveData: true })).toBe(false);
    asksForLess(true);
    expect(lineToSpare({ effectiveType: '4g' })).toBe(false);
  });

  it('is never done on a slow line', () => {
    for (const effectiveType of ['slow-2g', '2g', '3g'])
      expect(lineToSpare({ effectiveType })).toBe(false);
  });
});
