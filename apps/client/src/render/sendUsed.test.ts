import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { expect, it } from 'vitest';
import { drawFront } from './sendUsed.ts';

function mesh(): InstancedMesh {
  const made = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 500);
  for (let i = 0; i < 40; i += 1) {
    made.setMatrixAt(i, new Matrix4());
    made.setColorAt(i, new Color('white'));
  }
  return made;
}

it('sends the ones drawn, and not the room behind them', () => {
  const crowd = mesh();
  drawFront(crowd, 40);
  drawFront(crowd, 38);
  expect(crowd.count).toBe(38);
  expect(crowd.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 38 * 16 }]);
  expect(crowd.instanceColor?.updateRanges).toEqual([{ start: 0, count: 38 * 3 }]);
  expect(crowd.instanceMatrix.version).toBe(2);
});

it('sends nothing when nobody is drawn', () => {
  const crowd = mesh();
  drawFront(crowd, 0);
  expect(crowd.count).toBe(0);
  expect(crowd.instanceMatrix.version).toBe(0);
});
