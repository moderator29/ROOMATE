import { describe, expect, it } from 'vitest';
import { Bone, Group, Quaternion, Vector3 } from 'three';
import { ClipPose } from './clipPose.ts';

const TURN = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.2);

function rig(): { root: Group; head: Bone } {
  const root = new Group();
  const head = new Bone();
  root.add(head);
  return { root, head };
}

describe('the clip pose under what is drawn over it', () => {
  it('does not let a turn add up while the mixer writes nothing', () => {
    const { root, head } = rig();
    const pose = new ClipPose(root);
    for (let frame = 0; frame < 30; frame += 1) {
      /* No mixer write this frame: the bone still holds last frame's drawing. */
      pose.take();
      head.quaternion.premultiply(TURN);
      pose.keep();
    }
    expect(head.quaternion.angleTo(new Quaternion())).toBeCloseTo(0.2, 5);
  });

  it('takes a fresh pose the mixer wrote as the new clip pose', () => {
    const { root, head } = rig();
    const pose = new ClipPose(root);
    pose.take();
    head.quaternion.premultiply(TURN);
    pose.keep();
    const written = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.5);
    head.quaternion.copy(written);
    pose.take();
    expect(head.quaternion.angleTo(written)).toBeCloseTo(0, 6);
  });
});
