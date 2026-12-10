/**
 * The lens is never inside a wall. CLAUDE.md §13 and `docs/FEEL.md` §7.
 *
 * `clearDistance` is tested a point at a time next door. This sweeps the
 * whole indoor camera: every position on the ladder, every camera view a
 * player can pick in Settings, both ends of the interaction push-in, at the
 * four playing sizes, with the raccoon on his feet and sitting on something.
 * It repeats the rig's own arithmetic — `framingAt`, the view's offsets, then
 * `clampDistance` — and asks the only question that matters, which is how
 * high off the floor the lens ended up.
 *
 * Why a height is the whole answer indoors: the flat's walls and props are
 * all shorter than `CAMERA_FEEL.clearHeight`, so "clear of everything" is the
 * half-space above that line. A half-space is convex, which is what makes the
 * rig's `camera.position.lerp` safe too — a camera easing from one clear
 * point to another cannot dip through a wall on the way.
 */

import { describe, expect, it } from 'vitest';
import { CAMERA_FEEL, CAMERA_LADDER, CAMERA_VIEWS } from '@roomate/content';
import type { CameraViewId } from '@roomate/content';
import { DEG, clampDistance } from './cameraFraming.ts';
import { framingAt } from './cameraLadder.ts';

/** The four playing sizes of CLAUDE.md §3, landscape first. */
const SIZES = [
  { name: 'phone landscape 844x390', width: 844, height: 390 },
  { name: 'small phone 780x360', width: 780, height: 360 },
  { name: 'tablet landscape 1180x820', width: 1180, height: 820 },
  { name: 'desktop 1440x900', width: 1440, height: 900 },
] as const;

/** On his feet, and sitting on the arm of the sofa. */
const FOCUS_HEIGHTS = [0, 0.6] as const;

/** Exactly what `CameraRig` does indoors, reduced to the lens height. */
function lensHeight(
  position: number,
  viewId: CameraViewId,
  push: number,
  focusY: number,
  width: number,
  height: number,
): number {
  const view = CAMERA_VIEWS[viewId];
  const framing = framingAt(position, width / height);
  const pitch = Math.min(Math.max(framing.pitch + view.pitchOffset, 4), 88);
  const framed = clampDistance(
    framing.distance * push * view.distanceScale,
    pitch,
    focusY,
    height,
  );
  return focusY + Math.sin(pitch * DEG) * framed;
}

describe('the indoor camera', () => {
  it('stays above everything in the flat, everywhere a player can put it', () => {
    const views = Object.keys(CAMERA_VIEWS) as CameraViewId[];
    const top = CAMERA_LADDER.length - 1;
    for (const { name, width, height } of SIZES) {
      for (const viewId of views) {
        for (const push of [1, CAMERA_FEEL.interactionPush]) {
          for (const focusY of FOCUS_HEIGHTS) {
            for (let position = 0; position <= top + 0.5; position += 0.05) {
              const lens = lensHeight(position, viewId, push, focusY, width, height);
              expect(
                lens,
                `${name} / ${viewId} / push ${push} / focus ${focusY} / ladder ${position.toFixed(2)}`,
              ).toBeGreaterThanOrEqual(CAMERA_FEEL.clearHeight - 1e-9);
            }
          }
        }
      }
    }
  });

  it('still clears the walls when a player pinches past the bottom of the ladder', () => {
    // The detail range has no stop, so the position can go below zero.
    for (const { name, width, height } of SIZES) {
      const lens = lensHeight(-2, 'closeIn', CAMERA_FEEL.interactionPush, 0, width, height);
      expect(lens, name).toBeGreaterThanOrEqual(CAMERA_FEEL.clearHeight - 1e-9);
    }
  });
});
