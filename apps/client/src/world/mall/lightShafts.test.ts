import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { MALL_LIGHT, MALL_ROOF_Y } from '@roomate/content';
import { shaftGeometry } from './LightShafts.tsx';

it('leans the way the sun does, is gone at the floor, and costs next to nothing', () => {
  const sun = new Vector3(0.5, 1, -0.3);
  const geometry = shaftGeometry(sun);
  const at = geometry.getAttribute('position');
  const light = geometry.getAttribute('color');
  let top = 0;
  let foot = 0;
  let feet = 0;
  for (let i = 0; i < at.count; i += 1) {
    if (at.getY(i) > MALL_ROOF_Y - 0.01) top += at.getX(i);
    if (at.getY(i) > 0.01) continue;
    foot += at.getX(i);
    feet += 1;
    expect(light.getX(i)).toBe(0);
  }
  /* The sun is to the east, so the light falls west. */
  expect(foot / feet).toBeLessThan(top / feet - 1);
  expect((geometry.index?.count ?? 0) / 3).toBeLessThanOrEqual(MALL_LIGHT.shafts.count * 36);
});
