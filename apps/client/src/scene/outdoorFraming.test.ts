/**
 * Where the horizon and the raccoon land out of doors, at every playing
 * size, measured by putting them through a real camera rather than by the
 * arithmetic that chose the lens.
 */

import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { CAMERA_STREET, CAMERA_SUBJECT } from '@roomate/content';
import { cameraOffset, streetLens, type OutdoorLens } from './cameraFraming.ts';

const SIZES = [
  [390, 844],
  [360, 740],
  [844, 390],
  [820, 1180],
  [1180, 820],
  [1440, 900],
] as const;

/** Shares of the screen: the horizon and his feet down from the top, his height, and how far off the middle he stands. */
function land(lens: OutdoorLens, aspect: number) {
  const camera = new PerspectiveCamera(lens.fov, aspect, 0.1, 5000);
  const aim = new Vector3(lens.sideShift, CAMERA_STREET.watched + lens.aimLift, 0);
  camera.position.copy(aim).add(cameraOffset(lens.distance, lens.pitch, 0));
  camera.lookAt(aim);
  camera.updateMatrixWorld();
  const down = (point: Vector3): number => 0.5 - point.project(camera).y / 2;
  const feet = down(new Vector3(0, 0, 0));
  const ears = down(new Vector3(0, CAMERA_SUBJECT.height, 0));
  const chest = new Vector3(0, CAMERA_SUBJECT.height / 2, 0).project(camera);
  return {
    horizon: down(new Vector3(0, camera.position.y, -4000)),
    feet,
    share: feet - ears,
    aside: Math.abs(chest.x) / 2,
    up: camera.position.y,
  };
}

/** What is asked of the picture, by the ruling of 22 December, a step smaller since that evening. */
function rightly(seen: ReturnType<typeof land>): boolean {
  return (
    seen.horizon >= 0.35 &&
    seen.horizon <= 0.4 &&
    seen.share >= 0.165 &&
    seen.share <= 0.195 &&
    seen.feet >= 0.62 &&
    seen.feet <= 0.7 &&
    seen.aside >= 0.02 &&
    seen.aside <= 0.12
  );
}

describe('the picture out of doors', () => {
  it.each(SIZES)('lands the horizon and the raccoon where it should at %d x %d', (w, h) => {
    for (const square of [0, 0.5, 1]) {
      const seen = land(streetLens(w / h, square), w / h);
      expect(rightly(seen), JSON.stringify(seen)).toBe(true);
      /* A person's height and a half, not a drone. */
      expect(seen.up).toBeGreaterThan(1.5);
      expect(seen.up).toBeLessThan(2.4);
    }
  });

  it('is exactly the picture the data asks for', () => {
    for (const [square, frame] of [
      [0, CAMERA_STREET.frame.street],
      [1, CAMERA_STREET.frame.square],
    ] as const) {
      const seen = land(streetLens(390 / 844, square), 390 / 844);
      expect(seen.horizon).toBeCloseTo(frame.horizon, 3);
      expect(seen.feet).toBeCloseTo(frame.feet, 6);
      expect(seen.share).toBeCloseTo(frame.subject, 6);
      expect(seen.aside).toBeCloseTo(frame.aside, 2);
    }
  });

  it('refuses the framing it replaces, held upright and sideways', () => {
    /* `CAMERA_STREET` as it was until 22 December. */
    const upright = { fov: 70, pitch: 11, distance: 5, aimLift: 0.65, sideShift: 0 };
    const wide = { fov: 55, pitch: 13, distance: 4.6, aimLift: 0.45, sideShift: 0 };
    expect(rightly(land(upright, 390 / 844))).toBe(false);
    expect(rightly(land(wide, 844 / 390))).toBe(false);
  });
});
