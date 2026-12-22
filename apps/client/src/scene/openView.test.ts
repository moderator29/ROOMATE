/**
 * An arrival read before his raccoon's first frame. The camera and his
 * raccoon each run once a frame, in whichever order they mounted, and he may
 * mount late: whatever the order, the view opens behind the way he faces in
 * this place and not in the last one.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { openViewAt, playerFacing } from './cameraView.ts';
import { arrivalTurn } from './camera/arrival.ts';
import { bearingBehind, putDown } from './camera/arriveBehind.ts';

const DEG = Math.PI / 180;
const turn = (a: number, b: number): number =>
  Math.abs(((((b - a + 180) % 360) + 360) % 360) - 180);
interface Start {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}
const WEST: Start = { x: -21.3, z: 18, facing: 270 * DEG };
const SOUTH_EAST: Start = { x: 40, z: -26, facing: 45 * DEG };

/** The two of them, frame by frame: what each writes and reads is what the rig and `LocalPlayer` do. */
function stage() {
  const focus: [number, number, number] = [0, 0.6, 0];
  let last: { x: number; z: number } | null = null;
  let bearing = Number.NaN;
  let him: Start | null = null;
  return {
    opens: (start: Start) => {
      him = null;
      last = null;
      openViewAt(start, focus);
    },
    mounts: (start: Start) => {
      him = start;
    },
    camera: () => {
      if (putDown(last, focus[0], focus[2])) bearing = bearingBehind(playerFacing.radians);
      last = { x: focus[0], z: focus[2] };
      return bearing;
    },
    raccoon: () => {
      if (him === null) return;
      playerFacing.radians = him.facing;
      focus[0] = him.x;
      focus[2] = him.z;
    },
  };
}

beforeEach(() => {
  playerFacing.radians = 0;
});

describe('opening a view on him', () => {
  it.each([
    ['the camera mounted first', ['camera', 'raccoon']],
    ['his raccoon mounted first', ['raccoon', 'camera']],
  ] as const)(
    'is behind him from the first frame with %s, in one place and the next',
    (_, order) => {
      const it = stage();
      for (const start of [WEST, SOUTH_EAST, WEST]) {
        it.opens(start);
        it.mounts(start);
        for (let frame = 0; frame < 3; frame += 1) {
          for (const who of order) it[who]();
          expect(turn(it.camera(), start.facing / DEG + 180)).toBeLessThan(1e-9);
        }
      }
    },
  );

  it('is behind him while he is still loading, and is not turned when he comes', () => {
    const it = stage();
    it.opens(SOUTH_EAST);
    it.mounts(SOUTH_EAST);
    it.raccoon();
    it.camera();
    it.opens(WEST);
    for (let frame = 0; frame < 30; frame += 1) expect(turn(it.camera(), 90)).toBeLessThan(1e-9);
    it.mounts(WEST);
    it.raccoon();
    expect(turn(it.camera(), 90)).toBeLessThan(1e-9);
  });

  it('gives a room its first look at his face, by the way he faces in it', () => {
    openViewAt(WEST, [0, 0, 0]);
    openViewAt({ x: 3.6, z: 2, facing: 135 * DEG }, [0, 0, 0]);
    /* The house bearing is 45: the turn is for 135, and not for the west he left. */
    expect(arrivalTurn(playerFacing.radians / DEG, 45, 70)).toBeCloseTo(
      arrivalTurn(135, 45, 70),
      9,
    );
    expect(arrivalTurn(135, 45, 70)).not.toBeCloseTo(arrivalTurn(270, 45, 70), 3);
  });
});
