import { describe, expect, it } from 'vitest';
import { glowQuad } from './glow.ts';

describe('the light a lamp throws on the road', () => {
  it('is bright at the bumper and fades away from it, facing up', () => {
    const quad = glowQuad();
    const position = quad.getAttribute('position');
    const uv = quad.getAttribute('uv');
    for (let i = 0; i < position.count; i += 1) {
      expect(quad.getAttribute('normal').getY(i)).toBeCloseTo(1);
      /* The texture is bright at v 0: that edge belongs at the lamp, z 0. */
      expect(uv.getY(i)).toBeCloseTo(position.getZ(i));
    }
  });
});
