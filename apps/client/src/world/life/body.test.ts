import { describe, expect, it } from 'vitest';
import {
  BUILD_SCALE,
  COMMONEST_BUILD,
  CROWD_KINDS,
  FIGURE_HEIGHT_M,
  PERSON_HEIGHT_M,
  PERSON_SCALE,
  TOWNSPERSON_HEIGHT_M,
} from '@roomate/content';
import { FIGURE } from './body.ts';

const HEIGHT = FIGURE.headY + FIGURE.headRadius - (FIGURE.bodyY + FIGURE.soleY);

describe("the city's ruler", () => {
  it('stands the figure at the height the content ruler was set against', () => {
    expect(HEIGHT).toBeCloseTo(FIGURE_HEIGHT_M, 2);
  });

  it('keeps the furniture on the ruler it was built for', () => {
    expect(HEIGHT * COMMONEST_BUILD * BUILD_SCALE).toBeCloseTo(TOWNSPERSON_HEIGHT_M, 2);
  });

  it('stands the commonest townsperson as tall as the player', () => {
    /* 14 December: people are smaller than the world (`size.ts`), the crowd and the player alike. */
    const commonest = [...CROWD_KINDS].sort((a, b) => b.weight - a.weight)[0];
    expect(HEIGHT * (commonest?.heightScale ?? 0) * PERSON_SCALE).toBeCloseTo(PERSON_HEIGHT_M, 2);
    expect(PERSON_HEIGHT_M).toBeLessThan(TOWNSPERSON_HEIGHT_M);
  });

  it('keeps the soles on the paving', () => {
    expect(FIGURE.bodyY + FIGURE.soleY).toBe(0);
  });
});
