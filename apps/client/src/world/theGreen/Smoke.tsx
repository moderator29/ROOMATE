/**
 * Smoke from the cafe's chimney and steam off its cups, the coals and the
 * ducks' bath: soft puffs that rise, lean with the wind, swell and thin
 * out. All of them are one set of points, moved in the vertex shader, so
 * the whole park's vapour is one draw call and nothing is uploaded a frame.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  NormalBlending,
  ShaderMaterial,
} from 'three';
import { hash2 } from '../districts/noise.ts';

export interface Plume {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly puffs: number;
  /** Seconds one puff lasts, metres it climbs, metres across as it goes. */
  readonly life: number;
  readonly rise: number;
  readonly size: number;
  /** 0 to 1. */
  readonly thick: number;
}

const VERTEX = /* glsl */ `
  attribute vec4 aPuff;
  attribute vec2 aLook;
  uniform float uTime;
  uniform float uPixels;
  varying float vFade;
  void main() {
    float t = fract(uTime / aPuff.y + aPuff.x);
    vec3 p = position;
    float curl = sin(t * 7.0 + aPuff.x * 40.0) * 0.16 + sin(t * 3.0 + aPuff.x * 17.0) * 0.2;
    p.y += aPuff.z * (1.0 - pow(max(1.0 - t, 0.0), 1.5));
    p.x += aPuff.z * (0.42 * t * t + curl * t * 0.5);
    p.z += aPuff.z * (0.24 * t * t - curl * t * 0.4);
    float size = aLook.x * (0.35 + 0.9 * t);
    vFade = aLook.y * smoothstep(0.0, 0.12, t) * pow(max(1.0 - t, 0.0), 1.4);
    vec4 at = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * at;
    gl_PointSize = min(uPixels * size / max(0.5, -at.z), 260.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColour;
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = (1.0 - smoothstep(0.1, 1.0, d)) * vFade;
    if (a < 0.004) discard;
    gl_FragColor = vec4(uColour, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface SmokeProps {
  readonly plumes: readonly Plume[];
  readonly night: number;
}

export function Smoke({ plumes, night }: SmokeProps): React.JSX.Element {
  const made = useMemo(() => {
    const positions: number[] = [];
    const puffs: number[] = [];
    const looks: number[] = [];
    plumes.forEach((plume, n) => {
      for (let i = 0; i < plume.puffs; i++) {
        positions.push(plume.x, plume.y, plume.z);
        puffs.push(
          i / plume.puffs + hash2(n, 3.1),
          plume.life * (0.9 + hash2(i, n) * 0.2),
          plume.rise,
          0,
        );
        looks.push(plume.size * (0.8 + hash2(n, i) * 0.5), plume.thick);
      }
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aPuff', new Float32BufferAttribute(puffs, 4));
    geometry.setAttribute('aLook', new Float32BufferAttribute(looks, 2));
    const material = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: { uTime: { value: 0 }, uPixels: { value: 800 }, uColour: { value: new Color() } },
    });
    return { geometry, material };
  }, [plumes]);
  useEffect(
    () => () => {
      made.geometry.dispose();
      made.material.dispose();
    },
    [made],
  );
  useFrame(({ clock, size, viewport, camera }) => {
    const u = made.material.uniforms;
    if (u['uTime'] !== undefined) u['uTime'].value = clock.elapsedTime;
    const lens = 'fov' in camera ? camera.fov : 50;
    if (u['uPixels'] !== undefined)
      u['uPixels'].value = (size.height * viewport.dpr) / (2 * Math.tan((lens * Math.PI) / 360));
    (u['uColour']?.value as Color).set('#eef2f6').multiplyScalar(0.95 - night * 0.72);
  });
  return (
    <points
      geometry={made.geometry}
      material={made.material}
      frustumCulled={false}
      renderOrder={4}
    />
  );
}
