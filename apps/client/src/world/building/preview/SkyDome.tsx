/**
 * The harness sky: a gradient dome that rides with the camera, the hour's
 * horizon colour at the bottom and a blue that deepens towards the zenith as
 * the sun goes, so a dusk shot is warm along the roofline and deep blue above
 * rather than one flat colour.
 *
 * Harness only. The game's sky is Lane 2's.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, Color, type Mesh } from 'three';

const ZENITH_DAY = new Color('#5b8cc4');
const ZENITH_DUSK = new Color('#22356e');
const ZENITH_NIGHT = new Color('#080d22');
/** The glow along the roofline either side of sunset and sunrise. */
const AFTERGLOW = new Color('#f0a070');
/** Hours of sunset and sunrise, and how long either side the glow lasts. */
const SUNSET = 19.4;
const SUNRISE = 6.4;
const GLOW_HOURS = 1.3;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

const VERTEX = /* glsl */ `
  varying float vUp;
  void main() {
    vUp = normalize(position).y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 horizon;
  uniform vec3 zenith;
  varying float vUp;
  void main() {
    float t = smoothstep(0.0, 0.75, vUp);
    gl_FragColor = vec4(mix(horizon, zenith, t), 1.0);
  }
`;

/**
 * The dome's two colours. `dark` runs 0 at noon to 1 once the sun is down;
 * the hour places the afterglow. The fog takes the horizon colour, so the
 * far city fades into the sky rather than into a band of its own.
 */
export function skyColours(
  behind: Color,
  dark: number,
  hour: number,
): { readonly horizon: Color; readonly zenith: Color } {
  const h = ((hour % 24) + 24) % 24;
  const glow = clamp01(1 - Math.min(Math.abs(h - SUNSET), Math.abs(h - SUNRISE)) / GLOW_HOURS);
  const deep = clamp01(Math.max(h - (SUNSET + 0.9), SUNRISE - 0.9 - h) / 1.2);
  const zenith = ZENITH_DAY.clone().lerp(ZENITH_DUSK, clamp01(dark * 1.2));
  zenith.lerp(ZENITH_NIGHT, deep);
  return { horizon: behind.clone().lerp(AFTERGLOW, glow * 0.75), zenith };
}

/**
 * `dark` runs 0 at noon to 1 once the sun is down. The hour places the
 * afterglow: warm along the horizon near sunset and sunrise, gone by full night.
 */
export function SkyDome({
  horizon,
  dark,
  hour,
}: {
  horizon: Color;
  dark: number;
  hour: number;
}): React.JSX.Element {
  const mesh = useRef<Mesh>(null);
  const uniforms = useMemo(() => {
    const colours = skyColours(horizon, dark, hour);
    return { horizon: { value: colours.horizon }, zenith: { value: colours.zenith } };
  }, [horizon, dark, hour]);
  useFrame(({ camera }) => mesh.current?.position.copy(camera.position));
  return (
    <mesh ref={mesh} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[4000, 32, 16]} />
      <shaderMaterial
        key={`${uniforms.horizon.value.getHexString()}-${uniforms.zenith.value.getHexString()}`}
        uniforms={uniforms}
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        side={BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}
