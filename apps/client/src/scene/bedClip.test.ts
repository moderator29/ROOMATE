import { describe, expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { clipUnder, createBedClip, releaseBedClip } from './bedClip.ts';

describe('the cut under the cover', () => {
  it('leaves nothing cut once he is up, and a material given since stays', () => {
    const body = new Group();
    /* The see-through copy a late model fades in with is what he wears when the cut first lands. */
    const fadingIn = new MeshStandardMaterial({ transparent: true, opacity: 0 });
    const skin = new Mesh(new BoxGeometry(), fadingIn);
    body.add(skin);
    const bed = createBedClip();
    clipUnder(body, bed);

    /* Then the rig gives him his own material, and the cut follows it. */
    const own = new MeshStandardMaterial();
    own.userData['ownedByRig'] = true;
    skin.material = own;
    clipUnder(body, bed);
    expect(own.clippingPlanes).toHaveLength(1);

    releaseBedClip(bed);
    expect(skin.material).toBe(own);
    expect(own.clippingPlanes).toHaveLength(0);
    expect(own.opacity).toBe(1);
  });

  it('gives a shared material back untouched', () => {
    const body = new Group();
    const shared = new MeshStandardMaterial();
    const worn = new Mesh(new BoxGeometry(), shared);
    body.add(worn);
    const bed = createBedClip();
    clipUnder(body, bed);
    expect(worn.material).not.toBe(shared);
    expect(shared.clippingPlanes ?? []).toHaveLength(0);
    releaseBedClip(bed);
    expect(worn.material).toBe(shared);
  });
});
