import {
  type Camera,
  type Object3D,
  type Scene,
  WebGLRenderTarget,
  type WebGLRenderer,
} from 'three';
import { lastTouches } from './lastTouches.ts';

/** Stands in for the post stack's buffer: a shader is built for where it is drawn. */
let offScreen: WebGLRenderTarget | null = null;

/**
 * Build the shaders `root` needs without holding a frame up, and say when
 * they are ready.
 *
 * A material's shader is otherwise built on the frame that first draws it,
 * and that frame waits for the driver to finish. Asked for here it is built
 * on the driver's own time, while `root` stays hidden.
 *
 * @param throughPost Whether the scene is drawn by the post stack. The same
 *   material is a different shader drawn to a buffer and to the screen, and
 *   building the one that is not used would only add to the work.
 */
export async function compileQuietly(
  gl: WebGLRenderer,
  root: Object3D,
  camera: Camera,
  scene: Scene,
  throughPost: boolean,
): Promise<void> {
  lastTouches(scene, root);
  const before = gl.getRenderTarget();
  if (throughPost) {
    offScreen ??= new WebGLRenderTarget(1, 1);
    gl.setRenderTarget(offScreen);
  }
  const ready = gl.compileAsync(root, camera, scene);
  gl.setRenderTarget(before);
  await ready;
}
