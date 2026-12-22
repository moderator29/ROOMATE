import { describe, expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { clipUnder, createBedClip, releaseBedClip } from './bedClip.ts';

describe('the cut under the cover', () => {
  it('leaves nothing cut once he is up, a far level that arrived in bed included', () => {
    const body = new Group();
    const own = new MeshStandardMaterial();
    own.userData['ownedByRig'] = true;
    const near = new Mesh(new BoxGeometry(), own);
    body.add(near);
    const bed = createBedClip();
    clipUnder(body, bed);
    expect(own.clippingPlanes).toHaveLength(1);

    /* The far level lands while he is asleep, wearing a copy of the cut material. */
    const copied = own.clone();
    const far = new Mesh(new BoxGeometry(), copied);
    body.add(far);
    expect(copied.clippingPlanes).toHaveLength(1);
    clipUnder(body, bed);

    releaseBedClip(bed);
    expect(near.material).toBe(own);
    expect(far.material).toBe(copied);
    expect(own.clippingPlanes).toHaveLength(0);
    expect(copied.clippingPlanes).toHaveLength(0);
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
