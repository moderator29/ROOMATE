/**
 * Falling rain, for sleet (`SLEET` in content): streaks, one line segment
 * per drop, in a box that travels with the camera, the snowfall's own
 * trick (`Snowfall.tsx`). Every drop's place is worked out in the vertex
 * shader from where it started, the time and the camera, so the CPU
 * uploads nothing after the first frame and the whole fall is one draw
 * call.
 *
 * A streak is the drop's path over `streakS` seconds: the eye's blur of a
 * drop falling at seven metres a second. Its two ends share a seed, so the
 * tail is worked out from the wrapped head and a streak never tears across
 * the box.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import { SLEET } from '@roomate/content';
import { flakeHash } from './flakeHash.ts';
import { HOLE_GLSL, countFor, type FallRegion } from './fallRegion.ts';

const VERTEX = `
${HOLE_GLSL}
uniform float uTime;
uniform vec3 uCentre;
uniform vec3 uBox;
uniform vec2 uDrift;
attribute vec4 aDrop;
attribute float aEnd;
varying float vFade;
varying float vEnd;
void main() {
  float fall = mix( ${SLEET.fallMin.toFixed(3)}, ${SLEET.fallMax.toFixed(3)}, aDrop.x );
  vec3 velocity = vec3( uDrift.x, -fall, uDrift.y );
  vec3 p = position + velocity * uTime;
  vec3 low = uCentre - uBox * 0.5;
  p = low + mod( p - low, uBox );
  /* The tail trails up the drop's own path, from the wrapped head. */
  p -= velocity * ${SLEET.streakS.toFixed(4)} * ( 0.7 + aDrop.y * 0.6 ) * aEnd;
  vec4 view = viewMatrix * vec4( p, 1.0 );
  gl_Position = projectionMatrix * view;
  float depth = -view.z;
  vec3 edge = abs( p - uCentre ) / ( uBox * 0.5 );
  vFade = 1.0 - smoothstep( 0.7, 1.0, max( edge.x, edge.z ) );
  vFade *= smoothstep( ${SLEET.dropNearM[0].toFixed(2)}, ${SLEET.dropNearM[1].toFixed(2)}, depth );
  /* Far drops thin into the air rather than piling up as a grey sheet. */
  vFade *= 1.0 - smoothstep( 9.0, 15.0, depth ) * 0.6;
  vFade *= 0.55 + aDrop.z * 0.45;
  vFade *= outsideHole( p );
  vEnd = aEnd;
}
`;

const FRAGMENT = `
uniform float uOpacity;
varying float vFade;
varying float vEnd;
void main() {
  /* Bright at the head, gone at the tail: a drop, not a stick. */
  float along = 1.0 - vEnd;
  gl_FragColor = vec4( vec3( 0.78, 0.84, 0.92 ) * uOpacity * vFade * along, 1.0 );
}
`;

export function Rainfall({
  region,
}: {
  /** A fixed box to fall in; left out, the box round the camera. */
  readonly region?: FallRegion;
}): React.JSX.Element {
  const { geometry, material } = useMemo(() => {
    const box = region?.size ?? [SLEET.boxM, SLEET.boxHighM, SLEET.boxM];
    const count =
      region === undefined
        ? SLEET.drops
        : countFor(region, SLEET.drops, SLEET.boxM, SLEET.boxHighM);
    const positions = new Float32Array(count * 2 * 3);
    const drops = new Float32Array(count * 2 * 4);
    const ends = new Float32Array(count * 2);
    for (let i = 0; i < count; i += 1) {
      const x = (flakeHash(i, 31) - 0.5) * box[0];
      const y = flakeHash(i, 32) * box[1];
      const z = (flakeHash(i, 33) - 0.5) * box[2];
      for (let end = 0; end < 2; end += 1) {
        const v = i * 2 + end;
        positions.set([x, y, z], v * 3);
        for (let k = 0; k < 4; k += 1) drops[v * 4 + k] = flakeHash(i, 40 + k);
        ends[v] = end;
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(positions, 3));
    geo.setAttribute('aDrop', new BufferAttribute(drops, 4));
    geo.setAttribute('aEnd', new BufferAttribute(ends, 1));
    const mat = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uCentre: { value: new Vector3(...(region?.centre ?? [0, 0, 0])) },
        uBox: { value: new Vector3(box[0], box[1], box[2]) },
        uHole: { value: new Vector4(...(region?.hole ?? [0, 0, 0, 0])) },
        uDrift: { value: new Vector2(SLEET.drift[0], SLEET.drift[1]) },
        uOpacity: { value: SLEET.dropOpacity },
      },
    });
    return { geometry: geo, material: mat };
  }, [region]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ camera }, delta) => {
    const u = material.uniforms;
    if (u.uTime !== undefined) u.uTime.value += Math.min(delta, 0.1);
    const centre: unknown = u.uCentre?.value;
    if (region === undefined && centre instanceof Vector3) {
      centre.copy(camera.position);
      centre.y = camera.position.y + SLEET.boxHighM * 0.15;
    }
  });

  return (
    <lineSegments geometry={geometry} material={material} frustumCulled={false} renderOrder={10} />
  );
}
