/** Which of many things standing about is in the picture, asked once a frame for each: the rest are not drawn. */

import { Frustum, Matrix4, Sphere, type Camera } from 'three';

/** A quick turn's worth, metres for every metre away: what comes in at the side is there before it does. */
const AHEAD = 0.12;

export class InTheLens {
  private readonly view = new Frustum();
  private readonly through = new Matrix4();
  private readonly round = new Sphere();
  private eye: Camera | null = null;

  /** Where the lens is now. */
  look(camera: Camera): void {
    camera.updateMatrixWorld();
    this.eye = camera;
    this.view.setFromProjectionMatrix(
      this.through.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
  }

  /** Whether something this many metres round shows, or is about to. */
  sees(x: number, y: number, z: number, radius: number): boolean {
    if (this.eye === null) return true;
    const { center } = this.round;
    center.set(x, y, z);
    this.round.radius = radius + center.distanceTo(this.eye.position) * AHEAD;
    return this.view.intersectsSphere(this.round);
  }
}
