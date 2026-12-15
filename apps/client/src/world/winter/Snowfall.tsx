/**
 * Falling snow: one cloud of points in a box that travels with the camera
 * (`docs/research/2026-12-15-city-quality.md` rule 5).
 *
 * Every flake's place is worked out in the vertex shader from where it
 * started, the time and the camera: it falls, sways, drifts with the wind
 * and wraps round the box, so the CPU uploads nothing after the first
 * frame and the whole fall is a single draw call. The flakes are fixed in
 * the world, not to the lens: walk forward and you walk through them.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
  type Points,
} from 'three';
import { WINTER } from '@roomate/content';

/** A stable value in 0..1 per flake and salt, so every device sees the same snow. */
function hash(index: number, salt: number): number {
  let h = Math.imul(index ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 13;
  return (h >>> 0) / 4_294_967_296;
}

const VERTEX = `
uniform float uTime;
uniform vec3 uCentre;
uniform vec3 uBox;
uniform vec2 uDrift;
uniform float uPx;
uniform float uPixelRatio;
attribute vec4 aFlake;
varying float vFade;
varying float vFar;
void main() {
  vec3 start = position;
  float fall = mix( ${WINTER.fallMin.toFixed(3)}, ${WINTER.fallMax.toFixed(3)}, aFlake.x );
  vec3 p = start;
  p.y -= fall * uTime;
  p.xz += uDrift * uTime;
  float phase = aFlake.y * 6.2832;
  p.x += sin( uTime * ${(WINTER.swayHz * 6.2832).toFixed(3)} * ( 0.7 + aFlake.z ) + phase ) * ${WINTER.swayM.toFixed(3)};
  p.z += cos( uTime * ${(WINTER.swayHz * 4.71).toFixed(3)} * ( 0.6 + aFlake.x ) + phase ) * ${WINTER.swayM.toFixed(3)};
  vec3 low = uCentre - uBox * 0.5;
  p = low + mod( p - low, uBox );
  vec4 view = viewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * view;
  float depth = max( 0.4, -view.z );
  gl_PointSize = min( uPx * ( 0.45 + aFlake.w * 0.75 ) / depth, ${WINTER.flakeMaxPx.toFixed(1)} ) * uPixelRatio;
  /* Thin out at the box's edge so the wrap never shows as a wall. */
  vec3 edge = abs( p - uCentre ) / ( uBox * 0.5 );
  vFade = 1.0 - smoothstep( 0.75, 1.0, max( edge.x, edge.z ) );
  /* Flakes near the lens would read as dots on it and cover faces: they thin and fade out instead. */
  vFade *= smoothstep( ${WINTER.flakeNearM[0].toFixed(2)}, ${WINTER.flakeNearM[1].toFixed(2)}, depth );
  /* Near flakes are soft and out of focus, far ones fine and crisp. */
  vFar = smoothstep( 4.0, 18.0, depth );
}
`;

const FRAGMENT = `
uniform float uOpacity;
varying float vFade;
varying float vFar;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot( c, c ) * 4.0;
  /* A gaussian, not a disc: wide and faint near the lens, tight and fine far off. */
  float soft = exp( -d2 * mix( 3.0, 7.0, vFar ) ) * mix( 0.55, 1.0, vFar );
  gl_FragColor = vec4( vec3( 0.93, 0.95, 1.0 ) * soft * uOpacity * vFade, 1.0 );
}
`;

export function Snowfall({ amount = 1 }: { readonly amount?: number }): React.JSX.Element {
  const points = useRef<Points>(null);
  const time = useRef(0);
  const pixelRatio = useThree((state) => state.viewport.dpr);
  const { geometry, material } = useMemo(() => {
    const count = Math.round(WINTER.flakes * amount);
    const positions = new Float32Array(count * 3);
    const flakes = new Float32Array(count * 4);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (hash(i, 1) - 0.5) * WINTER.boxM;
      positions[i * 3 + 1] = hash(i, 2) * WINTER.boxHighM;
      positions[i * 3 + 2] = (hash(i, 3) - 0.5) * WINTER.boxM;
      for (let k = 0; k < 4; k += 1) flakes[i * 4 + k] = hash(i, 10 + k);
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(positions, 3));
    geo.setAttribute('aFlake', new BufferAttribute(flakes, 4));
    const mat = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uCentre: { value: new Vector3() },
        uBox: { value: new Vector3(WINTER.boxM, WINTER.boxHighM, WINTER.boxM) },
        uDrift: { value: new Vector2(WINTER.drift[0], WINTER.drift[1]) },
        uPx: { value: WINTER.flakePx },
        uPixelRatio: { value: 1 },
        uOpacity: { value: WINTER.flakeOpacity },
      },
    });
    return { geometry: geo, material: mat };
  }, [amount]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ camera }, delta) => {
    time.current += Math.min(delta, 0.1);
    const u = material.uniforms;
    if (u.uTime !== undefined) u.uTime.value = time.current;
    if (u.uPixelRatio !== undefined) u.uPixelRatio.value = pixelRatio;
    const centre: unknown = u.uCentre?.value;
    if (centre instanceof Vector3) {
      centre.copy(camera.position);
      centre.y = camera.position.y + WINTER.boxHighM * 0.2;
    }
  });

  return (
    <points
      ref={points}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      renderOrder={10}
    />
  );
}
