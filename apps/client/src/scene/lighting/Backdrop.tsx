/**
 * The sky behind the building.
 *
 * Every screenshot before this had a dead flat band behind the flat, which
 * read as a photograph of a model rather than a place. The in-game board and
 * the isometric references all put a soft vertical wash behind the box, dark
 * at the top, warm at the horizon, with the corners a little deeper so the
 * eye stays on the room. That is two triangles and no texture.
 *
 * The hour drives it, from the same keys as the sun, so the sky goes warm at
 * six and deep blue at nine without anything else being told the time.
 */

import { useEffect, useMemo } from 'react';
import { Color, ShaderMaterial } from 'three';
import { BACKDROP } from '@roomate/content';
import type { SkyState } from './timeOfDay.ts';

const VERTEX = /* glsl */ `
  varying vec2 vScreen;
  void main() {
    vScreen = uv;
    // A quad in clip space: the backdrop ignores the camera entirely.
    gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uHigh;
  uniform vec3 uHorizonColour;
  uniform vec3 uLow;
  uniform float uHorizon;
  uniform float uVignette;
  uniform float uSoftness;
  varying vec2 vScreen;

  void main() {
    float above = (vScreen.y - uHorizon) / max(1.0 - uHorizon, 0.001);
    float below = vScreen.y / max(uHorizon, 0.001);
    vec3 colour = vScreen.y > uHorizon
      ? mix(uHorizonColour, uHigh, smoothstep(0.0, 1.0, above))
      : mix(uLow, uHorizonColour, smoothstep(0.0, 1.0, below));

    // Barely a vignette: enough to settle the corners, never a filter.
    vec2 offset = vScreen - 0.5;
    float radius = length(vec2(offset.x * 1.08, offset.y));
    colour *= 1.0 - uVignette * smoothstep(uSoftness * 0.5, 0.8, radius);

    gl_FragColor = vec4(colour, 1.0);
  }
`;

export interface BackdropProps {
  readonly sky: SkyState;
}

export function Backdrop({ sky }: BackdropProps): React.JSX.Element {
  const { material, uniforms } = useMemo(() => {
    const values = {
      uHigh: { value: new Color() },
      uHorizonColour: { value: new Color() },
      uLow: { value: new Color() },
      uHorizon: { value: BACKDROP.horizon },
      uVignette: { value: BACKDROP.vignette },
      uSoftness: { value: BACKDROP.vignetteSoftness },
    };
    return {
      uniforms: values,
      material: new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: values,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    };
  }, []);

  useEffect(() => {
    uniforms.uHigh.value.copy(sky.backdropHigh);
    uniforms.uHorizonColour.value.copy(sky.backdrop);
    uniforms.uLow.value.copy(sky.backdropLow);
  }, [uniforms, sky]);

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh material={material} renderOrder={-1} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}
