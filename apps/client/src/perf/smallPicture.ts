/**
 * Draws the scene into a picture a few pixels across, behind the door.
 *
 * What a shader's first use costs is the driver's work and not the pixels:
 * a batch drawn full size, with bloom and grading after it, waited mostly
 * for a picture nobody saw. The buffer is of the kind the real picture is
 * drawn into, with as many samples, for a driver finishes a shader for one
 * kind of buffer at a time.
 */

import {
  type Camera,
  HalfFloatType,
  type Object3D,
  Vector4,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

const PIXELS = 8;

export interface SmallPicture {
  readonly draw: (scene: Object3D, camera: Camera) => void;
  readonly end: () => void;
}

/** `samples` as the post stack asks for them; null where the scene is drawn straight to the screen. */
export function smallPicture(gl: WebGLRenderer, samples: number | null): SmallPicture {
  const target =
    samples === null
      ? null
      : new WebGLRenderTarget(PIXELS, PIXELS, {
          type: HalfFloatType,
          samples: Math.min(samples, gl.capabilities.maxSamples),
        });
  const window = new Vector4();
  let shadowsDrawn = false;
  return {
    draw: (scene, camera) => {
      const before = gl.getRenderTarget();
      const shadows = gl.shadowMap.autoUpdate;
      /* Nothing casts anew between two batches: once is enough. */
      if (shadowsDrawn) gl.shadowMap.autoUpdate = false;
      if (target === null) {
        gl.getViewport(window);
        gl.setViewport(0, 0, PIXELS, PIXELS);
      }
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      gl.setRenderTarget(before);
      if (target === null) gl.setViewport(window);
      gl.shadowMap.autoUpdate = shadows;
      shadowsDrawn = true;
    },
    end: () => target?.dispose(),
  };
}
