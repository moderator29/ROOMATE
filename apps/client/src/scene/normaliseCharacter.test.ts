import { describe, expect, it } from 'vitest';
import { Group } from 'three';
import { loadFile } from './clips/posedBody.testkit.ts';
import { applyNormalisation, measureNormalisation } from './normaliseCharacter.ts';

describe('measuring a raccoon', () => {
  it('finds him where he stands before anything has been drawn', async () => {
    const { scene } = await loadFile('/assets/raccoon/techbro.glb');
    const body = new Group();
    body.add(scene);
    const atHome = measureNormalisation(body);

    /* Walked in at the shop's door, behind the loading card: no frame has moved a matrix. */
    const again = await loadFile('/assets/raccoon/techbro.glb');
    const wrapper = new Group();
    wrapper.add(again.scene);
    const place = new Group();
    place.position.set(5.2, 0, 8.3);
    place.add(wrapper);
    const inShop = measureNormalisation(wrapper);
    applyNormalisation(wrapper, inShop);

    expect(inShop.offset.distanceTo(atHome.offset)).toBeLessThan(1e-3);
    expect(inShop.scale).toBeCloseTo(atHome.scale, 5);
    expect(Math.hypot(wrapper.position.x, wrapper.position.z)).toBeLessThan(0.5);
  });
});
