import { Color, Matrix4, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Riders } from './riders.ts';

const at = (x: number): Matrix4 => new Matrix4().makeTranslation(x, 0, 0);
const colour = new Color('#ffffff');

function placesOf(riders: Riders): number[] {
  const matrix = new Matrix4();
  return Array.from({ length: riders.heads.count }, (_, i) => {
    riders.heads.getMatrixAt(i, matrix);
    return new Vector3().setFromMatrixPosition(matrix).x;
  });
}

function some(): Riders {
  const riders = new Riders(4, new MeshBasicMaterial(), new MeshBasicMaterial());
  riders.seat(1, 0, at(10), colour, colour);
  riders.board(1, 1);
  riders.seat(3, 0, at(30), colour, new Color('#ff0000'));
  riders.seat(3, 1, at(31), colour, colour);
  riders.board(3, 2);
  riders.pack();
  return riders;
}

describe('riders in the traffic', () => {
  it('draws the riders there are, and no empty seats', () => {
    const riders = some();
    expect(placesOf(riders)).toEqual([10, 30, 31]);
    expect(riders.torsos.count).toBe(3);
    const top = new Color();
    riders.torsos.getColorAt(1, top);
    expect(top.getHex()).toBe(0xff0000);
  });

  it('closes up when a vehicle empties, and draws nobody when all have', () => {
    const riders = some();
    riders.board(1, 0);
    riders.pack();
    expect(placesOf(riders)).toEqual([30, 31]);
    riders.board(3, 0);
    riders.pack();
    expect(riders.heads.count).toBe(0);
  });
});
