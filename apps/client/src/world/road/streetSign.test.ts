import { describe, expect, it } from 'vitest';
import { STREET_KIT } from '@roomate/content';
import { signPlates } from './streetSign.ts';

describe('the round street sign', () => {
  const plates = signPlates(STREET_KIT.sign.clearM, 20);
  const position = plates.getAttribute('position');
  const normal = plates.getAttribute('normal');
  const uv = plates.getAttribute('uv');

  it('stands clear of its post on both sides', () => {
    expect(STREET_KIT.sign.clearM).toBeGreaterThan(STREET_KIT.sign.poleR);
    for (let i = 0; i < position.count; i += 1)
      expect(Math.abs(position.getZ(i))).toBeCloseTo(STREET_KIT.sign.clearM, 5);
  });

  it('reads the right way up and the right way round from either side', () => {
    for (let i = 0; i < position.count; i += 1) {
      const side = Math.sign(normal.getZ(i));
      expect(Math.sign(position.getZ(i))).toBe(side);
      /* The viewer's right is +x from in front and -x from behind. */
      expect(uv.getX(i)).toBeCloseTo(0.5 + (position.getX(i) * side) / 2, 5);
      expect(uv.getY(i)).toBeCloseTo(0.5 + position.getY(i) / 2, 5);
    }
  });
});
