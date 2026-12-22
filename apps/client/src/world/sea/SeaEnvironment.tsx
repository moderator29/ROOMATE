/**
 * Reflections for everything that is not water: the coastal sky baked into
 * a small prefiltered environment map, so a tram's glass, a wet kerb and a
 * lamp post pick up the same gold horizon the sea does.
 *
 * Baked from the shared sky function (no clouds, which a blurred map would
 * lose anyway) only when the hour moves by a tenth, on a 64 px cube: one
 * short PMREM pass, no download.
 */

import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import {
  BackSide,
  type BufferGeometry,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { SEA_SKY_DOME } from '@roomate/content';
import { seaSkyAt } from './seaSkyState.ts';
import { SKY_FUNCTIONS_GLSL, SKY_UNIFORMS_GLSL, applySky, f, makeSkyUniforms } from './skyGlsl.ts';

const DEG = Math.PI / 180;

const VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  ${SKY_UNIFORMS_GLSL}
  varying vec3 vDir;
  ${SKY_FUNCTIONS_GLSL}
  void main() {
    vec3 dir = normalize(vDir);
    vec3 colour = dir.y >= 0.0 ? roomateSkyBase(dir) : mix(uHorizon, uHorizon * 0.35, min(-dir.y * 3.0, 1.0));
    float disc = smoothstep(${f(Math.cos(SEA_SKY_DOME.sunDiscDegrees * 2.5 * DEG))}, 1.0, dot(dir, uSunDir));
    colour += uSunColour * disc * 4.0 * uSunUp;
    gl_FragColor = vec4(colour, 1.0);
  }
`;

export interface SeaEnvironmentProps {
  readonly hours: number;
  /** How strongly the map lights standard materials. */
  readonly intensity?: number;
  /** Rain over the coast, 0 to 1 (`CITY_SKY_VEIL`). */
  readonly wet?: number;
}

export function SeaEnvironment({ hours, intensity = 0.6, wet = 0 }: SeaEnvironmentProps): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const step = Math.round(hours * 10) / 10;

  const bake = useMemo(() => {
    const uniforms = makeSkyUniforms();
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms,
      side: BackSide,
    });
    const skyScene = new Scene();
    skyScene.add(new Mesh(new SphereGeometry(10, 32, 16), material));
    return { uniforms, material, skyScene, pmrem: new PMREMGenerator(gl) };
  }, [gl]);

  useEffect(() => {
    applySky(bake.uniforms, seaSkyAt(step, wet));
    const target = bake.pmrem.fromScene(bake.skyScene, 0, 0.1, 50, { size: 64 });
    const previous = scene.environment;
    const previousIntensity = scene.environmentIntensity;
    scene.environment = target.texture;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = previous;
      scene.environmentIntensity = previousIntensity;
      target.dispose();
    };
  }, [bake, step, scene, intensity, wet]);

  useEffect(
    () => () => {
      bake.pmrem.dispose();
      bake.material.dispose();
      bake.skyScene.traverse((o) => {
        if (o instanceof Mesh) (o.geometry as BufferGeometry).dispose();
      });
    },
    [bake],
  );

  return null;
}
