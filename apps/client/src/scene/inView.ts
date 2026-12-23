import { Box3, type Camera, Frustum, Matrix4, type Object3D, Sphere } from 'three';

/** The picture and this much more to each side: he is turning, or about to. */
const WIDER = 1.5;

const picture = new Frustum();
const matrix = new Matrix4();
const box = new Box3();

const ball = new Sphere();

/** What the camera can see, or will in a moment. */
export function widePicture(camera: Camera): Frustum {
  matrix.copy(camera.projectionMatrix);
  for (const row of [0, 1]) {
    for (const column of [0, 1, 2, 3]) {
      const at = column * 4 + row;
      matrix.elements[at] = (matrix.elements[at] ?? 0) / WIDER;
    }
  }
  return picture.setFromProjectionMatrix(matrix.multiply(camera.matrixWorldInverse));
}

/** Whether any of `root` is in the camera's picture or near its edge, walls or no walls. */
export function inView(root: Object3D, camera: Camera): boolean {
  root.updateWorldMatrix(true, false);
  return widePicture(camera).intersectsBox(box.setFromObject(root));
}

/** The same of a ball of space: something not drawn yet, or somebody still to come. */
export function spotInView(
  at: { readonly x: number; readonly y: number; readonly z: number },
  reach: number,
  camera: Camera,
): boolean {
  ball.center.set(at.x, at.y, at.z);
  ball.radius = reach;
  return widePicture(camera).intersectsSphere(ball);
}
