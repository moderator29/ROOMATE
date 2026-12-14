/**
 * Something for the glass to reflect until the city has its own sky.
 *
 * Lane 2's render pipeline brings a real HDRI. Until a scene has one, a
 * building's glass and metal would reflect black, which is the single most
 * obvious tell of a cheap city. So when `scene.environment` is empty this
 * lends it a sky: a gradient sphere (zenith, horizon haze, ground) baked
 * through PMREM once and shared, and takes it back when the buildings go.
 */

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import {
  BackSide,
  BufferAttribute,
  Color,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three';

const ZENITH = new Color('#6f93b8');
const HORIZON = new Color('#dfe6ea');
const GROUND = new Color('#5d5a55');

let shared: Texture | null = null;
let users = 0;

function bakeSky(gl: WebGLRenderer): Texture {
  const geometry = new SphereGeometry(10, 32, 16);
  const position = geometry.getAttribute('position');
  const colours = new Float32Array(position.count * 3);
  const colour = new Color();
  for (let i = 0; i < position.count; i += 1) {
    const up = position.getY(i) / 10;
    if (up >= 0) colour.copy(HORIZON).lerp(ZENITH, Math.pow(up, 0.55));
    else colour.copy(HORIZON).lerp(GROUND, Math.min(1, -up * 4));
    colour.toArray(colours, i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  const material = new MeshBasicMaterial({ vertexColors: true, side: BackSide });
  const scene = new Scene();
  scene.add(new Mesh(geometry, material));
  const pmrem = new PMREMGenerator(gl);
  const target = pmrem.fromScene(scene, 0.02);
  pmrem.dispose();
  geometry.dispose();
  material.dispose();
  return target.texture;
}

/** Lends the scene a sky to reflect while it has none of its own. */
export function useKitEnvironment(night: number): void {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    if (scene.environment !== null && scene.environment !== shared) return undefined;
    shared ??= bakeSky(gl);
    users += 1;
    scene.environment = shared;
    return () => {
      users -= 1;
      if (scene.environment === shared) scene.environment = null;
      if (users === 0 && shared !== null) {
        shared.dispose();
        shared = null;
      }
    };
  }, [gl, scene]);

  useEffect(() => {
    if (scene.environment === shared) scene.environmentIntensity = 1 - night * 0.85;
  }, [night, scene]);
}
