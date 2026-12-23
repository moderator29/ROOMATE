/**
 * The photograph downtown's glass mirrors, taken in steps.
 *
 * In one go it is six views of the whole city, a sky sent to the card and a
 * filter over all of it: a stop, when the hour turns in the middle of a walk.
 * So each step is small enough for a frame of its own.
 */

import {
  CubeCamera,
  FrontSide,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  WebGLCubeRenderTarget,
  type Camera,
  type Scene,
  type Texture,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';
import { prefilterCube } from '../../render/foundation/prefilter.ts';

/** Pixels on a side of the cube: enough for towers, cheap on a phone. */
const SIDE = 256;
/** Where the cube camera stands: the middle of the district, above the traffic. */
const AT = { x: 0, y: 30, z: 0 } as const;
const FAR_M = 4_000;
/** The sky hangs inside what the camera sees, behind everything. */
const SKY_M = 3_000;

export interface CityPhotograph {
  /** Does the next piece. The finished picture comes back from the last one. */
  readonly step: () => WebGLRenderTarget | null;
  readonly dispose: () => void;
}

/**
 * The sky as a shape in the scene, looked at from inside. As the scene's
 * backdrop it would be turned into a cube first, by a shader that is let go
 * at once and built again for the next sky. Turned over in z, so that it
 * stands the way a backdrop does.
 */
function skyShape(sky: Texture): Mesh<SphereGeometry, MeshBasicMaterial> {
  const shape = new Mesh(
    new SphereGeometry(SKY_M, 48, 24).scale(1, 1, -1),
    new MeshBasicMaterial({
      map: sky,
      side: FrontSide,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  shape.position.set(AT.x, AT.y, AT.z);
  shape.frustumCulled = false;
  shape.renderOrder = -Infinity;
  shape.updateMatrixWorld();
  return shape;
}

/** One shape a canvas, kept: its shader is built once, behind the door. */
const skies = new WeakMap<WebGLRenderer, Mesh<SphereGeometry, MeshBasicMaterial>>();

export function photographCity(gl: WebGLRenderer, scene: Scene, sky: Texture): CityPhotograph {
  const cube = new WebGLCubeRenderTarget(SIDE, { type: HalfFloatType });
  const camera = new CubeCamera(1, FAR_M, cube);
  camera.position.set(AT.x, AT.y, AT.z);
  camera.coordinateSystem = gl.coordinateSystem;
  camera.updateCoordinateSystem();
  camera.updateMatrixWorld();
  const behind = skies.get(gl) ?? skyShape(sky);
  skies.set(gl, behind);

  const view = (face: number) => (): null => {
    const eye = camera.children[face] as Camera;
    const { background } = scene;
    const target = gl.getRenderTarget();
    const shadows = gl.shadowMap.autoUpdate;
    /* Taken under the panorama whatever the street shows behind: under the
       physical sky the scene has no backdrop of its own, and glass that
       mirrors a black sky reads as a hole. */
    behind.material.map = sky;
    scene.background = null;
    scene.add(behind);
    /* The shadows of the first view do for the others. */
    gl.shadowMap.autoUpdate = shadows && face === 0;
    gl.setRenderTarget(cube, face);
    gl.clear();
    gl.render(scene, eye);
    gl.setRenderTarget(target);
    gl.shadowMap.autoUpdate = shadows;
    scene.remove(behind);
    scene.background = background;
    return null;
  };

  const steps: (() => WebGLRenderTarget | null)[] = [
    () => {
      gl.initTexture(sky);
      return null;
    },
    ...camera.children.map((_, face) => view(face)),
    () => prefilterCube(gl, cube.texture),
  ];

  return {
    step: () => steps.shift()?.() ?? null,
    dispose: () => cube.dispose(),
  };
}
