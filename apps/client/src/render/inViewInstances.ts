/**
 * An instanced mesh that draws only the copies the camera can see.
 *
 * An instanced mesh is all or nothing: with one flag in the frame, every flag
 * on the street went through the card, and so did the ones scaled to nothing
 * because their slot is empty. Down Market Row that was eighteen thousand
 * triangles of pigeons, drivers, number plates and banners behind the lens.
 *
 * The full mesh stays where its owner writes to it and never enters the
 * scene; `mesh` is the one to mount, with the copies in view moved up to its
 * front. Same geometry, same material, same draw call. For things that cast
 * no shadow: the sun would need the copies the camera cannot see.
 */

import {
  type Camera,
  BufferGeometry,
  Frustum,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Sphere,
  Vector3,
} from 'three';
import { localFrustum } from '../world/life/localFrustum.ts';

/** Room round the frame for a camera that turns before the next look: metres, and a share of the distance. */
const EDGE = { metres: 0.6, share: 0.12 } as const;

const frustum = new Frustum();
const scratch = new Matrix4();
const eye = new Vector3();
const reach = new Sphere();

type Packed = readonly [from: InstancedBufferAttribute, into: InstancedBufferAttribute];

function emptyLike(from: InstancedBufferAttribute): InstancedBufferAttribute {
  return new InstancedBufferAttribute(
    new Float32Array(from.array.length),
    from.itemSize,
    from.normalized,
    from.meshPerAttribute,
  );
}

export class InViewInstances {
  readonly mesh: InstancedMesh;
  private readonly packed: Packed[] = [];
  /** Which copies are drawn, in order, and what they were written from. */
  private readonly drawn: Uint32Array;
  private readonly versions: number[] = [];
  private readonly bounds: Sphere;

  constructor(private readonly all: InstancedMesh) {
    const source = all.geometry;
    const geometry = new BufferGeometry();
    geometry.setIndex(source.index);
    for (const [name, attribute] of Object.entries(source.attributes)) {
      if (attribute instanceof InstancedBufferAttribute) {
        const own = emptyLike(attribute);
        this.packed.push([attribute, own]);
        geometry.setAttribute(name, own);
      } else geometry.setAttribute(name, attribute);
    }
    const most = all.instanceMatrix.count;
    this.mesh = new InstancedMesh(geometry, all.material, most);
    this.packed.push([all.instanceMatrix, this.mesh.instanceMatrix]);
    if (all.instanceColor !== null) {
      this.mesh.instanceColor = emptyLike(all.instanceColor);
      this.packed.push([all.instanceColor, this.mesh.instanceColor]);
    }
    this.mesh.count = 0;
    this.mesh.name = all.name;
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = all.receiveShadow;
    this.mesh.renderOrder = all.renderOrder;
    this.mesh.userData = all.userData;
    this.drawn = new Uint32Array(most);
    source.computeBoundingSphere();
    this.bounds = source.boundingSphere?.clone() ?? new Sphere(new Vector3(), 1);
  }

  /** Once a frame, after its owner has written: move what the camera sees to the front. */
  look(camera: Camera): void {
    localFrustum(camera, this.mesh, frustum, scratch);
    eye.setFromMatrixPosition(camera.matrixWorld);
    eye.applyMatrix4(scratch.copy(this.mesh.matrixWorld).invert());
    let count = 0;
    let same = true;
    for (let i = 0; i < this.all.count; i += 1) {
      this.all.getMatrixAt(i, scratch);
      const scale = scratch.getMaxScaleOnAxis();
      if (scale === 0) continue;
      reach.center.copy(this.bounds.center).applyMatrix4(scratch);
      reach.radius =
        this.bounds.radius * scale + EDGE.metres + EDGE.share * reach.center.distanceTo(eye);
      if (!frustum.intersectsSphere(reach)) continue;
      if (this.drawn[count] !== i) {
        this.drawn[count] = i;
        same = false;
      }
      count += 1;
    }
    same = same && count === this.mesh.count;
    this.mesh.count = count;
    this.mesh.visible = count > 0;
    this.packed.forEach(([from, into], k) => {
      if (same && this.versions[k] === from.version) return;
      this.versions[k] = from.version;
      const size = into.itemSize;
      for (let n = 0; n < count; n += 1) {
        const at = (this.drawn[n] ?? 0) * size;
        for (let c = 0; c < size; c += 1) into.array[n * size + c] = from.array[at + c] ?? 0;
      }
      into.clearUpdateRanges();
      into.addUpdateRange(0, count * size);
      into.needsUpdate = true;
    });
  }

  /** The mounted copy's own buffers. The geometry and material stay the owner's to dispose. */
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}
