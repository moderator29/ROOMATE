import { describe, expect, it } from 'vitest';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { clipUnder, createBedClip, placeBedClip, releaseBedClip } from './bedClip.ts';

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
    /* Two planes: the cut under the cover's edge, and the one behind his back for his tail. */
    expect(own.clippingPlanes).toHaveLength(2);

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

  it('cuts his tail behind his back and nothing of his head, whichever side his back is on', () => {
    for (const side of [1, -1]) {
      const bed = createBedClip();
      /* Behind his hips by 11 cm, behind his head by 24: the line between slants. */
      placeBedClip(bed, new Group(), 0, {
        side,
        x: 0.11 * side,
        z: 0.5,
        headX: 0.24 * side,
        headZ: -0.5,
      });
      const drawn = (x: number, z: number): boolean =>
        bed.back.distanceToPoint(new Vector3(x * side, 0.3, z)) > 0;
      /* His front, his hips' own back, the back of his head: drawn. */
      expect(drawn(-0.2, 0.5)).toBe(true);
      expect(drawn(0.08, 0.5)).toBe(true);
      expect(drawn(0.2, -0.5)).toBe(true);
      /* A tail standing off behind his hips and behind his shoulders: not. */
      expect(drawn(0.25, 0.5)).toBe(false);
      expect(drawn(0.3, 0)).toBe(false);
    }
  });
});
