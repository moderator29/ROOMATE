/**
 * The pose the clip wrote, kept apart from what is drawn over it.
 *
 * The stance, the gestures and the life layer all turn bones relative to the
 * pose the mixer has just written: a slerp towards an offset, a premultiplied
 * turn. That holds only if the mixer writes every bone every frame, and it
 * does not: three's mixer skips a bone whose mixed value has not changed
 * since its last write. On any such frame — a held clock, a clip with a
 * constant track, a frame with no time in it — the bone still carried last
 * frame's drawn-over turn, and the next turn went on top of it. Walking
 * toward the camera, the head and chest added up a turn a frame until he
 * was looking over his own shoulder: the spin of 9 December.
 *
 * So the drawn-over pose is remembered, and where the mixer did not write,
 * the bone is put back to the clip's pose before anything is drawn on it.
 */

import { Quaternion, type Object3D } from 'three';

export class ClipPose {
  private readonly bones: Object3D[] = [];
  private readonly clip: Quaternion[] = [];
  private readonly drawn: Quaternion[] = [];

  constructor(root: Object3D) {
    root.traverse((child) => {
      if (!('isBone' in child) || child.isBone !== true) return;
      this.bones.push(child);
      this.clip.push(child.quaternion.clone());
      /* Matches nothing, so the first frame is always taken as the clip's. */
      this.drawn.push(new Quaternion(Number.NaN, Number.NaN, Number.NaN, Number.NaN));
    });
  }

  /** Call after the mixer, before anything turns a bone. */
  take(): void {
    for (let i = 0; i < this.bones.length; i += 1) {
      const bone = this.bones[i];
      const clip = this.clip[i];
      const drawn = this.drawn[i];
      if (bone === undefined || clip === undefined || drawn === undefined) continue;
      if (bone.quaternion.equals(drawn)) bone.quaternion.copy(clip);
      else clip.copy(bone.quaternion);
    }
  }

  /** Call once everything has been drawn over the clip this frame. */
  keep(): void {
    for (let i = 0; i < this.bones.length; i += 1) {
      const bone = this.bones[i];
      const drawn = this.drawn[i];
      if (bone !== undefined && drawn !== undefined) drawn.copy(bone.quaternion);
    }
  }
}
