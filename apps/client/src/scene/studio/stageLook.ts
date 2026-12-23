/**
 * How he looks at something: eyes first, then the head, then the shoulders,
 * and his feet stay where they are.
 *
 * The turn runs on a spring, so it leads in, goes a touch past and settles,
 * and the head dips as it swings, the way a head does. It is laid over
 * whatever clip has posed him, a share to each joint from the spine up.
 */

import { Quaternion, Vector3, type Object3D } from 'three';
import { STAGE_HOME } from '@roomate/content';
import { findBone } from './idlePose.ts';

const { look } = STAGE_HOME;
const UP = new Vector3(0, 1, 0);
const ACROSS = new Vector3(1, 0, 0);

interface Joint {
  readonly bone: Object3D;
  readonly share: number;
  readonly nods: boolean;
}

export class StageLook {
  private readonly joints: readonly Joint[];
  private yaw = 0;
  private speed = 0;
  private readonly turn = new Quaternion();
  private readonly nod = new Quaternion();
  private readonly parent = new Quaternion();
  private readonly side = new Vector3();

  constructor(root: Object3D) {
    const joints: Joint[] = [];
    const add = (name: string, share: number, nods = false): void => {
      const bone = findBone(root, `mixamorig:${name}`);
      if (bone !== undefined) joints.push({ bone, share, nods });
    };
    add('Spine', look.spine / 2);
    add('Spine2', look.spine / 2);
    add('Neck', look.neck);
    add('Head', look.head, true);
    this.joints = joints;
  }

  /** Where he has got to, in radians: what the eyes lead by. */
  at(): number {
    return this.yaw;
  }

  /** One frame. `to` is the turn he wants from straight ahead, in radians. */
  apply(to: number, delta: number): void {
    const step = Math.min(delta, 0.05);
    const want = Math.min(look.most, Math.max(-look.most, to));
    this.speed += ((want - this.yaw) * look.stiffness - this.speed * look.damping) * step;
    this.yaw += this.speed * step;
    if (Math.abs(this.yaw) < 0.0005 && Math.abs(this.speed) < 0.0005) return;
    const dip = Math.min(1, Math.abs(this.speed) / 4) * look.dip;
    for (const { bone, share, nods } of this.joints) {
      const over = bone.parent;
      if (over === null) continue;
      over.getWorldQuaternion(this.parent);
      this.turn.setFromAxisAngle(UP, this.yaw * share);
      if (nods && dip > 0) {
        this.side.copy(ACROSS).applyAxisAngle(UP, this.yaw);
        this.turn.premultiply(this.nod.setFromAxisAngle(this.side, dip));
      }
      /* The turn is about the room's upright, so it is carried into the joint's own space. */
      bone.quaternion.premultiply(this.parent).premultiply(this.turn);
      bone.quaternion.premultiply(this.parent.invert());
    }
  }
}
