/**
 * His size at rest, wherever he stops. The aim used to trail him by up to
 * the whole slack in any direction; along the line to the lens that is his
 * size, and he read 22 to 23 percent where the ruling is 20.
 */

import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CAMERA_FEEL, CAMERA_SUBJECT } from '@roomate/content';
import { armForShare, followTo } from './cameraFraming.ts';

/** Walk him from the aim to a stop `metres` away on a bearing, and let the camera come to rest. */
function stopAt(bearingDegrees: number, metres: number): Vector3 {
  const look = new Vector3();
  const bearing = (bearingDegrees * Math.PI) / 180;
  const him = new Vector3();
  for (let frame = 0; frame < 400; frame += 1) {
    const gone = Math.min(metres, frame * 0.037);
    him.set(Math.sin(bearing) * gone, 0, Math.cos(bearing) * gone);
    /* The lens stands to the south, +Z of him. */
    followTo(look, him, 0, 1, CAMERA_FEEL.deadzone, CAMERA_FEEL.deadzoneDepth, 0.12);
  }
  return him.sub(look);
}

describe('the follow at rest', () => {
  it('leaves him the size he was asked to be, whichever way he walked', () => {
    const { roomInView, closer } = CAMERA_SUBJECT.presets;
    for (const share of [roomInView, closer]) {
      const arm = armForShare(share, 18, 70);
      for (let bearing = 0; bearing < 360; bearing += 30) {
        for (const metres of [0.3, 0.8, 2, 4]) {
          const off = stopAt(bearing, metres);
          /* Nearer the lens by `off.z` along the floor. */
          const drawn = (share * arm) / (arm - off.z * Math.cos((18 * Math.PI) / 180));
          expect(
            Math.abs(drawn - share),
            `${String(bearing)} degrees, ${String(metres)} m`,
          ).toBeLessThan(0.005);
        }
      }
    }
  });

  it('still holds the room still for a step across it', () => {
    const look = new Vector3();
    followTo(
      look,
      new Vector3(0.3, 0, 0),
      0,
      1,
      CAMERA_FEEL.deadzone,
      CAMERA_FEEL.deadzoneDepth,
      1,
    );
    expect(look.length()).toBe(0);
  });
});
