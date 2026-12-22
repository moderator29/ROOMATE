import { describe, expect, it } from 'vitest';
import { Group, type Object3D } from 'three';
import { FirstPlaced } from './firstPlaced.ts';
import { loadFile } from './clips/posedBody.testkit.ts';

/** Somebody standing in a place where nothing has been drawn yet. */
async function standing(model: string): Promise<{ wrapper: Group; hips: Object3D }> {
  const { scene } = await loadFile(model);
  const wrapper = new Group();
  wrapper.add(scene);
  const place = new Group();
  place.position.set(5.2, 0, 8.3);
  place.add(wrapper);
  const hips = scene.getObjectByName('mixamorigHips');
  if (hips === undefined) throw new Error('no hips');
  return { wrapper, hips };
}

const off = (wrapper: Group): number => Math.hypot(wrapper.position.x, wrapper.position.z);

describe('putting a raccoon where he stands', () => {
  it('is right first time behind the loading card, for the player and for anybody else', async () => {
    for (const model of ['/assets/raccoon/techbro.glb', '/assets/city/townsfolk-stout.glb']) {
      const { wrapper } = await standing(model);
      const first = new FirstPlaced();
      const frames = [1, 2, 3].map(() => first.update(wrapper));
      expect(frames, model).toEqual([false, false, true]);
      expect(off(wrapper), model).toBeLessThan(0.5);
    }
  });

  it('shows him in the end whatever is measured, and puts him right as soon as it can', async () => {
    const { wrapper, hips } = await standing('/assets/raccoon/techbro.glb');
    const first = new FirstPlaced();
    const was = hips.position.x;
    /* A pose that is metres from where he stands. */
    hips.position.x = was + 400;
    for (let frame = 0; frame < 90; frame += 1) first.update(wrapper);
    expect(first.placed).toBe(false);
    first.update(wrapper);
    expect(first.placed).toBe(true);
    const wrong = off(wrapper);
    hips.position.x = was;
    for (let frame = 0; frame < 30; frame += 1) first.update(wrapper);
    expect(wrong).toBeGreaterThan(2);
    expect(off(wrapper)).toBeLessThan(0.5);
    /* And then he is left alone. */
    expect([...Array(60).keys()].some(() => first.update(wrapper))).toBe(false);
  });
});
