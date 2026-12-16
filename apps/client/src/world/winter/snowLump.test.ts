import { describe, expect, it } from 'vitest';
import { snowLumpGeometry, snowNoise } from './snowLump.ts';

describe('snowLumpGeometry', () => {
  it('is uneven: the crest height varies round the lump, not a smooth tube', () => {
    const geometry = snowLumpGeometry(0);
    const position = geometry.getAttribute('position');
    const tops: number[] = [];
    for (let i = 0; i < position.count; i += 1) {
      if (position.getY(i) > 0.15) tops.push(position.getY(i));
    }
    const mean = tops.reduce((a, b) => a + b, 0) / tops.length;
    const spread = Math.sqrt(tops.reduce((a, b) => a + (b - mean) ** 2, 0) / tops.length);
    expect(spread).toBeGreaterThan(0.04);
  });

  it('sits on the road: its foot is pressed flat near y = 0', () => {
    const geometry = snowLumpGeometry(13);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    expect(box?.min.y ?? -1).toBeGreaterThan(-0.12);
    expect(box?.max.y ?? 0).toBeGreaterThan(0.25);
  });

  it('is grey at the foot and white on top', () => {
    const geometry = snowLumpGeometry(26);
    const position = geometry.getAttribute('position');
    const colour = geometry.getAttribute('color');
    let low = 1;
    let high = 0;
    for (let i = 0; i < position.count; i += 1) {
      const g = colour.getY(i);
      if (position.getY(i) < 0) low = Math.min(low, g);
      if (position.getY(i) > 0.3) high = Math.max(high, g);
    }
    expect(high - low).toBeGreaterThan(0.3);
  });

  it('noise is the same every call', () => {
    expect(snowNoise(1.3, 2.7, 0.4, 5)).toBe(snowNoise(1.3, 2.7, 0.4, 5));
  });
});
