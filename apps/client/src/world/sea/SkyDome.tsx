/**
 * The coastal sky: one inverted sphere round the camera, one draw call.
 *
 * Matching `frames/video1-07.jpg`: a pale blue-violet zenith over a warm
 * gold horizon, a low sun disc with a halo that reads as bloom (there is no
 * post pass in the game, so the glow is drawn here and the tone mapper rolls
 * the disc off), and thin streaked cirrus lit warm on the sun's side. At
 * night the same sphere draws stars and the moon.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, Color, type Mesh, ShaderMaterial } from 'three';
import { SEA_SKY_DOME, SEA_TIERS, type DeviceTier } from '@roomate/content';
import { seaSkyAt } from './seaSkyState.ts';
import {
  NOISE_GLSL,
  SKY_FUNCTIONS_GLSL,
  SKY_UNIFORMS_GLSL,
  applySky,
  f,
  makeSkyUniforms,
  type DomeSky,
} from './skyGlsl.ts';

const DEG = Math.PI / 180;

const DRAWN_LAST = 50;

const VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * world;
    // Pin the dome to the far plane so it never cuts through the scene.
    gl_Position.z = gl_Position.w * 0.99999;
  }
`;

function fragment(octaves: number): string {
  return /* glsl */ `
  ${SKY_UNIFORMS_GLSL}
  uniform vec3 uCloudLit;
  uniform vec3 uCloudShade;
  uniform float uCloudCover;
  uniform float uTime;
  uniform float uSunDisc;
  uniform float uMoonDisc;
  uniform float uMoonUp;
  varying vec3 vDir;
  ${NOISE_GLSL}
  ${SKY_FUNCTIONS_GLSL}

  float roomateCloudFbm(vec2 p) {
    float sum = 0.0;
    float amp = 0.55;
    for (int i = 0; i < ${octaves}; i += 1) {
      sum += roomateNoise(p) * amp;
      p = p * 2.07 + vec2(13.1, 7.7);
      amp *= 0.5;
    }
    return sum;
  }

  void main() {
    vec3 dir = normalize(vDir);
    vec3 colour = roomateSkyBase(dir);
    float h = dir.y;

    // Cirrus on a plane over the camera, stretched into streaks across the sky.
    if (h > 0.0) {
      vec2 plane = dir.xz / (h + 0.12) * ${f(SEA_SKY_DOME.cloudScale)};
      vec2 streak = vec2(plane.x + plane.y * 0.35, plane.y * ${f(SEA_SKY_DOME.cloudStretch)});
      streak.x += uTime * ${f(SEA_SKY_DOME.cloudDrift)};
      float body = roomateCloudFbm(streak);
      float wisps = roomateCloudFbm(streak * 3.1 + 4.0);
      float density = smoothstep(1.0 - uCloudCover, 1.0 - uCloudCover + 0.42, body * 0.8 + wisps * 0.3);
      density *= smoothstep(0.0, 0.16, h);
      float toSun = max(dot(dir, uSunDir), 0.0);
      vec3 cloud = mix(uCloudShade, uCloudLit, smoothstep(0.2, 0.9, wisps));
      // The silver edge on the sun's side.
      cloud += uSunColour * pow(toSun, 7.0) * 0.9 * uSunUp;
      colour = mix(colour, cloud, density * 0.82);
    }

    // The sun disc, soft at the rim, behind thin cloud.
    float cosSun = dot(dir, uSunDir);
    float disc = smoothstep(uSunDisc * 0.9985, uSunDisc, cosSun);
    colour += uSunColour * disc * ${f(SEA_SKY_DOME.sunDiscBrightness)} * smoothstep(-0.02, 0.01, uSunDir.y);

    // Night: stars above the haze, and the moon.
    if (uNight > 0.01) {
      vec2 grid = vec2(atan(dir.z, dir.x), asin(clamp(dir.y, -1.0, 1.0))) * ${f(SEA_SKY_DOME.starDensity / 6.2832)};
      vec2 cell = floor(grid);
      /* A point of light at a jittered spot in its cell, not the whole cell lit. */
      vec2 spot = vec2(roomateHash2(cell + 7.0), roomateHash2(cell + 11.0)) * 0.6 + 0.2;
      float point = 1.0 - smoothstep(0.03, 0.09, length(fract(grid) - spot));
      float star = step(1.0 - ${f(SEA_SKY_DOME.starShare)}, roomateHash2(cell)) * point;
      float twinkle = 0.6 + 0.4 * sin(uTime * 2.0 + roomateHash2(cell + 3.0) * 40.0);
      colour += vec3(0.9, 0.93, 1.0) * star * twinkle * uNight * smoothstep(0.05, 0.3, h) * 0.9;
      float moon = smoothstep(uMoonDisc * 0.9993, uMoonDisc, dot(dir, uMoonDir));
      colour += vec3(0.95, 0.96, 1.0) * moon * 2.4 * uMoonUp;
    }

    gl_FragColor = vec4(colour, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
}

export interface SkyDomeProps {
  /** The sim clock's hour, 0 to 24. */
  readonly hours: number;
  readonly tier?: DeviceTier;
  /** Rain over the coast, 0 to 1: the cloud closes and the sky greys (`CITY_SKY_VEIL`). */
  readonly wet?: number;
}

/** The coast's sky, and every place under it. */
export function SkyDome({ hours, tier = 'mid', wet = 0 }: SkyDomeProps): React.JSX.Element {
  const sky = useMemo(() => seaSkyAt(hours, wet), [hours, wet]);
  return <Dome sky={sky} tier={tier} />;
}

/** The dome itself, under any sky. */
export function Dome({
  sky,
  tier = 'mid',
}: {
  readonly sky: DomeSky;
  readonly tier?: DeviceTier;
}): React.JSX.Element {
  const octaves = SEA_TIERS[tier].cloudOctaves;
  const { material, uniforms } = useMemo(() => {
    const values = {
      ...makeSkyUniforms(),
      uCloudLit: { value: new Color() },
      uCloudShade: { value: new Color() },
      uCloudCover: { value: 0.4 },
      uTime: { value: 0 },
      uSunDisc: { value: Math.cos(SEA_SKY_DOME.sunDiscDegrees * DEG) },
      uMoonDisc: { value: Math.cos(SEA_SKY_DOME.moonDiscDegrees * DEG) },
      uMoonUp: { value: 0 },
    };
    return {
      uniforms: values,
      material: new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: fragment(octaves),
        uniforms: values,
        side: BackSide,
        depthWrite: false,
        fog: false,
      }),
    };
  }, [octaves]);

  useEffect(() => {
    applySky(uniforms, sky);
    uniforms.uCloudLit.value.copy(sky.cloudLit);
    uniforms.uCloudShade.value.copy(sky.cloudShade);
    uniforms.uCloudCover.value = sky.cloudCover;
    uniforms.uMoonUp.value = sky.moonUp;
  }, [uniforms, sky]);

  useEffect(() => () => material.dispose(), [material]);
  const dome = useRef<Mesh>(null);

  /* The dome rides with the camera, so the sky never has an edge to reach. */
  useFrame(({ clock, camera }) => {
    uniforms.uTime.value = clock.elapsedTime;
    dome.current?.position.copy(camera.position);
  });

  return (
    /* After everything solid: only the sky that shows is worked out, clouds and all. */
    <mesh ref={dome} material={material} renderOrder={DRAWN_LAST} frustumCulled={false}>
      <sphereGeometry args={[SEA_SKY_DOME.radius, 48, 24]} />
    </mesh>
  );
}
