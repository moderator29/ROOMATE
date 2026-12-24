/** The front of the car opens for the seat, and nothing under the window line goes with it. */

import { BoxGeometry, Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';
import { DRIVER_EYE } from '@roomate/content';
import { cutOpen } from './seatView.ts';

const at = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeTranslation(x, y, z);

describe('the car seen from the seat', () => {
  const box = new BoxGeometry(0.1, 0.1, 0.1);
  const all = 36;

  it('does without the roof over him, and keeps the dash, the doors and the seats behind', () => {
    const { above, behind } = DRIVER_EYE.open;
    expect(cutOpen(box, at(0, above + 0.2, behind + 0.3))?.kept).toBe(0);
    expect(cutOpen(box, at(0.38, above - 0.1, 0.7))).toBeNull();
    expect(cutOpen(box, at(0, above + 0.2, behind - 0.3))).toBeNull();
  });

  it('keeps the door mirrors, and gives every triangle back outside', () => {
    expect(cutOpen(box, at(1, DRIVER_EYE.open.above + 0.1, 0.6))?.kept ?? all).toBe(all);
    const half = cutOpen(box, at(0, DRIVER_EYE.open.above, 0.3));
    expect(half?.kept).toBeLessThan(all);
    expect(half?.geometry.getIndex()?.count).toBe(all);
  });
});
