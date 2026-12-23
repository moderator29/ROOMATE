import { Box3, type Camera, Frustum, Matrix4, type Object3D } from 'three';

/** The picture and this much more to each side: he is turning, or about to. */
const WIDER = 1.5;

const picture = new Frustum();
const matrix = new Matrix4();
const box = new Box3();

/** Whether any of `root` is in the camera's picture or near its edge, walls or no walls. */
export function inView(root: Object3D, camera: Camera): boolean {
  matrix.copy(camera.projectionMatrix);
  for (const row of [0, 1]) {
    for (const column of [0, 1, 2, 3]) {
      const at = column * 4 + row;
      matrix.elements[at] = (matrix.elements[at] ?? 0) / WIDER;
    }
  }
  picture.setFromProjectionMatrix(matrix.multiply(camera.matrixWorldInverse));
  root.updateWorldMatrix(true, false);
  return picture.intersectsBox(box.setFromObject(root));
}
