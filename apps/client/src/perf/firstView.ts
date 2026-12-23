/**
 * What is in the picture as a place opens, and what is not.
 *
 * A door used to wait for the shader and the pictures of everything in the
 * place: the far side of an airport, the back of a hall he stands with his
 * back to. It waits for the first view now, and for what is close enough to
 * turn to at once. The rest is built over the frames after it
 * (`restOfPlace.ts`).
 */

import { type Camera, Object3D, Sphere, Vector3, type BufferGeometry, type Material } from 'three';
import { widePicture } from '../scene/inView.ts';

/** This near the lens counts as in view whichever way it points, in metres. */
const NEAR_M = 9;

/** Something drawn with a material: a mesh, points, a line or a sprite. */
export interface Drawable extends Object3D {
  readonly material: Material | Material[];
  readonly geometry?: BufferGeometry;
  /** Instanced and skinned meshes keep one of their own, round all of them. */
  boundingSphere?: Sphere | null;
  computeBoundingSphere?: () => void;
}

export function isDrawable(object: Object3D): object is Drawable {
  return (object as Partial<Drawable>).material !== undefined;
}

const ball = new Sphere();
const lens = new Vector3();

/** The ball round everything it draws, in the world; null when it cannot say. */
function ballOf(object: Drawable): Sphere | null {
  if (object.boundingSphere !== undefined) {
    if (object.boundingSphere === null) object.computeBoundingSphere?.();
    if (object.boundingSphere === null) return null;
    return ball.copy(object.boundingSphere).applyMatrix4(object.matrixWorld);
  }
  const { geometry } = object;
  if (geometry === undefined) return null;
  if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
  if (geometry.boundingSphere === null) return null;
  return ball.copy(geometry.boundingSphere).applyMatrix4(object.matrixWorld);
}

/** Everything under `scene` that is drawn, split into the first view and the rest. */
export function splitView(
  scene: Object3D,
  camera: Camera,
): { readonly first: readonly Drawable[]; readonly rest: readonly Drawable[] } {
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
  const picture = widePicture(camera);
  lens.setFromMatrixPosition(camera.matrixWorld);
  const first: Drawable[] = [];
  const rest: Drawable[] = [];
  const shown = new Set<Object3D>();
  scene.traverseVisible((object) => shown.add(object));
  scene.traverse((object) => {
    if (!isDrawable(object)) return;
    if (!shown.has(object)) {
      rest.push(object);
      return;
    }
    const round = object.frustumCulled ? ballOf(object) : null;
    const seen =
      round === null || picture.intersectsSphere(round) || round.distanceToPoint(lens) < NEAR_M;
    (seen ? first : rest).push(object);
  });
  return { first, rest };
}

/** These and nothing else, to hand to whatever walks a tree: they stay where they are. */
export class Only extends Object3D {
  readonly #these: readonly Object3D[];

  public constructor(these: readonly Object3D[]) {
    super();
    this.#these = these;
  }

  public override traverse(callback: (object: Object3D) => void): void {
    this.#these.forEach(callback);
  }

  /** Asked for the lights among them: the scene's own are counted from the scene. */
  public override traverseVisible(): void {
    /* None of these is a light. */
  }
}
