import { describe, expect, it } from 'vitest';
import {
  BUILD_SCALE,
  COMMONEST_BUILD,
  CROWD_KINDS,
  FIGURE_HEIGHT_M,
  TOWNSPERSON_HEIGHT_M,
} from '@roomate/content';
import { FIGURE } from './body.ts';

const HEIGHT = FIGURE.headY + FIGURE.headRadius - (FIGURE.bodyY + FIGURE.soleY);

describe("the city's ruler", () => {
  it('stands the figure at the height the content ruler was set against', () => {
    expect(HEIGHT).toBeCloseTo(FIGURE_HEIGHT_M, 2);
  });

  it('puts the commonest townsperson at the ruler', () => {
    const commonest = [...CROWD_KINDS].sort((a, b) => b.weight - a.weight)[0];
    expect(commonest?.heightScale).toBeCloseTo(COMMONEST_BUILD, 3);
    expect(HEIGHT * COMMONEST_BUILD * BUILD_SCALE).toBeCloseTo(TOWNSPERSON_HEIGHT_M, 2);
  });

  it('keeps the soles on the paving', () => {
    expect(FIGURE.bodyY + FIGURE.soleY).toBe(0);
  });
});
