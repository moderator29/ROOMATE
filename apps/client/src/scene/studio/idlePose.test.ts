/**
 * The stabiliser that stops a raccoon turning on the spot.
 *
 * The generated rigs carry a baked turn in the hips: left alone, a clip
 * walks the body round until the raccoon has his back to you. `applyPose`
 * cancels it by pulling the spine towards the pose the file was authored
 * in, and that correction is the only thing standing between the player and
 * a raccoon who rotates for ever.
 *
 * On 8 December the founder photographed exactly that, sitting at the
 * dining chair: two frames two minutes apart with the raccoon at completely
 * different angles. The cause was that the stabiliser and the standing
 * stance shared one strength, and an action clip — `sit` among them — faded
 * that strength to zero. Dropping the stance for an action is right. Letting
 * the body spin is not, and these tests hold the two apart.
 */

import { describe, expect, it } from 'vitest';
import { Euler, Object3D, Quaternion } from 'three';
import { applyPose, type Stance } from './idlePose.ts';

/** A spine bone turned away from its authored rest, as a clip would leave it. */
function turnedBone(radians: number): { bone: Object3D; rest: Quaternion } {
  const bone = new Object3D();
  const rest = new Quaternion();
  bone.quaternion.setFromEuler(new Euler(0, radians, 0));
  return { bone, rest };
}

/** How far this bone is from where the file authored it, in radians. */
function offBy(bone: Object3D, rest: Quaternion): number {
  return bone.quaternion.angleTo(rest);
}

function stanceOf(bones: readonly { bone: Object3D; rest: Quaternion }[]): Stance {
  return { bones: [], spine: bones };
}

describe('the spine stabiliser', () => {
  it('pulls a turned spine back towards the pose the file was authored in', () => {
    const turned = turnedBone(1.2);
    applyPose(stanceOf([turned]), 1, 1);
    expect(offBy(turned.bone, turned.rest)).toBeLessThan(1.2);
  });

  it('STILL HOLDS HIM WHEN AN ACTION CLIP IS PLAYING AND THE STANCE IS OFF', () => {
    /*
     * The founder's bug, as a test. Sitting down, the standing stance is
     * correctly faded to zero so it does not fight the `sit` clip. If the
     * stabiliser goes with it, nothing cancels the hips' baked turn and the
     * seated raccoon rotates without ever stopping.
     */
    const seated = turnedBone(1.2);
    applyPose(stanceOf([seated]), 0, 1);
    expect(offBy(seated.bone, seated.rest)).toBeLessThan(1.2);
  });

  it('does not let a turn accumulate frame after frame', () => {
    /*
     * The visible symptom was not one wrong angle, it was a raccoon who
     * never settled. A clip that re-applies its turn every frame must be
     * answered every frame, so thirty frames of it must not drift further
     * than one.
     */
    const bone = new Object3D();
    const rest = new Quaternion();
    let worst = 0;
    for (let frame = 0; frame < 30; frame += 1) {
      // The clip writes its baked turn again, as the mixer does each frame.
      bone.quaternion.setFromEuler(new Euler(0, 1.2, 0));
      applyPose({ bones: [], spine: [{ bone, rest }] }, 0, 1);
      worst = Math.max(worst, offBy(bone, rest));
    }
    expect(worst).toBeLessThan(1.2);
  });

  it('lets go of the spine as he walks, so a gait clip is not fought', () => {
    /* Walking, the stabiliser fades out: a walk clip turns the body for a
       reason and a stabiliser that argued with it would read as a limp. */
    const walking = turnedBone(1.2);
    applyPose(stanceOf([walking]), 0, 0);
    expect(offBy(walking.bone, walking.rest)).toBeCloseTo(1.2, 6);
  });
});
