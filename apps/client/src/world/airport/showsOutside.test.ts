/** What cannot be seen from inside the terminal is not drawn, and what comes into the picture was there before. */
import { describe, expect, it } from 'vitest';
import { PerspectiveCamera } from 'three';
import { showsOutside, type OutsideOf } from './showsOutside.ts';

const DEG = Math.PI / 180;

/** The lens somewhere in the hall, looking this way: 0 is out to the field, 180 to the road. */
function from(x: number, z: number, way: number, aspect = 390 / 844, down = 12): PerspectiveCamera {
  const camera = new PerspectiveCamera(74, aspect, 0.3, 6000);
  camera.position.set(x, 1.9, z);
  camera.rotation.set(-down * DEG, -way * DEG, 0, 'YXZ');
  camera.updateMatrixWorld();
  return camera;
}

const shown = (camera: PerspectiveCamera, wider?: number): Record<OutsideOf, boolean> => {
  const into = { field: false, front: false };
  showsOutside(camera, into, wider);
  return into;
};

describe('what shows through the glass', () => {
  it('is one side of the terminal at a time, down the middle of the hall', () => {
    expect(shown(from(22, 24, 0))).toEqual({ field: true, front: false });
    expect(shown(from(22, 24, 180))).toEqual({ field: false, front: true });
  });

  it('is both through the ends of the hall, and from right at the glass or out of doors', () => {
    expect(shown(from(40, 24, 90))).toEqual({ field: true, front: true });
    for (const [x, z] of [
      [7, 33.6],
      [22, 14.4],
      [7, 40],
      [22, -60],
    ] as const)
      expect(shown(from(x, z, 0))).toEqual({ field: true, front: true });
  });

  it.each([
    ['upright', 390 / 844],
    ['sideways', 844 / 390],
  ])('has a side there before its glass is in the picture, all the way round, %s', (_, aspect) => {
    /* The quickest a thumb may turn the lens, in one frame of a phone at thirty a second (`cap.turns`). */
    const step = 6;
    for (const [x, z] of [
      [7, 31],
      [14, 24],
      [30, 20],
      [40, 30],
      [4, 17],
    ] as const)
      for (let way = 0; way < 360; way += 2) {
        const now = shown(from(x, z, way, aspect));
        for (const turn of [-step, step]) {
          const next = shown(from(x, z, way + turn, aspect), 1);
          for (const side of ['field', 'front'] as const)
            if (next[side]) expect(now[side], `${side} from ${x}, ${z} at ${way}`).toBe(true);
        }
      }
  });
});
