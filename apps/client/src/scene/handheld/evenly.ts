/**
 * His build stretches him: wider than he is tall, or slimmer
 * (`CharacterBuild`, up to a sixth). An arm in that is not stiff: it grows
 * and shrinks as it turns, and a paw solved as if it were stiff lands two
 * or three centimetres off. So while paws are placed he is stood in his own
 * even shape, as tall as he is, and what is asked of them is carried into
 * it and the answer carried back out.
 */

import { Quaternion, Vector3, type Object3D } from 'three';

const LEVEL = 1e-4;

export class Evenly {
  private group: Object3D | null = null;
  private readonly stretch = new Vector3();
  private readonly middle = new Vector3();
  private readonly turn = new Quaternion();
  private readonly back = new Quaternion();
  private readonly size = new Vector3();

  /** Stands him in his even shape. `base` is inside the group his build stretches. */
  begin(base: Object3D): void {
    this.group = null;
    for (let up: Object3D | null = base; up !== null; up = up.parent) {
      const { x, y, z } = up.scale;
      if (Math.abs(x - y) < LEVEL && Math.abs(z - y) < LEVEL) continue;
      this.group = up;
      break;
    }
    const { group } = this;
    if (group === null) {
      base.updateWorldMatrix(true, true);
      return;
    }
    this.stretch.copy(group.scale);
    this.size.set(group.scale.x / group.scale.y, 1, group.scale.z / group.scale.y);
    group.scale.setScalar(group.scale.y);
    group.updateWorldMatrix(true, true);
    group.getWorldPosition(this.middle);
    group.getWorldQuaternion(this.turn);
    this.back.copy(this.turn).invert();
  }

  /** A place in the world, carried into his even shape. */
  into(point: Vector3): Vector3 {
    if (this.group === null) return point;
    return point
      .sub(this.middle)
      .applyQuaternion(this.back)
      .divide(this.size)
      .applyQuaternion(this.turn)
      .add(this.middle);
  }

  /** And back to where it is on him as he is drawn. */
  out(point: Vector3): Vector3 {
    if (this.group === null) return point;
    return point
      .sub(this.middle)
      .applyQuaternion(this.back)
      .multiply(this.size)
      .applyQuaternion(this.turn)
      .add(this.middle);
  }

  /** Gives him his build back. `out` still answers until the next `begin`. */
  end(): void {
    if (this.group === null) return;
    this.group.scale.copy(this.stretch);
    this.group.updateWorldMatrix(false, true);
  }
}
