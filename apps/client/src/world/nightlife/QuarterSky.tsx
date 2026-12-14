/**
 * The sky over the quarter: a gradient dome, at night with a city glow on
 * the horizon and a thin scatter of stars. One sphere and one set of
 * points; no texture.
 */

import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  Float32BufferAttribute,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { unitHash } from './layout.ts';
import type { QuarterMood } from './mood.ts';

const SKY_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uGlow;
uniform float uNight;
varying vec3 vDir;
void main() {
  float h = clamp(vDir.y, 0.0, 1.0);
  vec3 colour = mix(uHorizon, uTop, pow(h, 0.55));
  colour += uGlow * uNight * exp(-h * 9.0) * 0.6;
  gl_FragColor = vec4(colour, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function QuarterSky({ mood }: { readonly mood: QuarterMood }): React.JSX.Element {
  const dome = useMemo(() => new SphereGeometry(900, 32, 16), []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        side: BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: mood.skyTop.clone() },
          uHorizon: { value: mood.skyHorizon.clone() },
          uGlow: { value: mood.skyHorizon.clone().multiplyScalar(1.6) },
          uNight: { value: mood.night },
        },
      }),
    [mood],
  );
  const stars = useMemo(() => {
    const positions: number[] = [];
    for (let i = 0; i < 420; i += 1) {
      const a = unitHash(i) * Math.PI * 2;
      const y = 0.25 + unitHash(i + 0.37) * 0.75;
      const r = Math.sqrt(1 - y * y);
      positions.push(Math.cos(a) * r * 850, y * 850, Math.sin(a) * r * 850);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    return geometry;
  }, []);
  const starMaterial = useMemo(
    () =>
      new PointsMaterial({
        color: '#cfd8ff',
        size: 1.6,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.7,
        blending: AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    [],
  );
  useEffect(
    () => () => {
      material.dispose();
      starMaterial.dispose();
    },
    [material, starMaterial],
  );
  return (
    <group>
      <mesh geometry={dome} material={material} renderOrder={-1} />
      {mood.night > 0.5 && <points geometry={stars} material={starMaterial} />}
    </group>
  );
}
