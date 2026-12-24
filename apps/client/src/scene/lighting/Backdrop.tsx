/**
 * The sky behind the building, and the city in it.
 *
 * Every screenshot before this had a dead flat band behind the flat, which
 * read as a photograph of a model rather than a place. The in-game board and
 * the isometric references all put a soft vertical wash behind the box, dark
 * at the top, warm at the horizon, with the corners a little deeper so the
 * eye stays on the room, and a city standing on the horizon line.
 *
 * All of it is one clip-space quad: the gradient, the vignette, two rows of
 * roof silhouettes and their lit windows. No texture, no extra draw call,
 * and the same hour that moves the sun warms the sky and turns the windows
 * on. The city matches the shell's `NightCity` behind the title screen, so
 * the flat stands in the world the rest of the game is set in.
 */

import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, ShaderMaterial, Vector3 } from 'three';
import { BACKDROP, INDOOR_BACKDROP, PROPS, SKYLINE } from '@roomate/content';
import { SCREEN_QUAD_VERTEX, glsl as n } from './screenQuad.ts';
import { DRAWN } from '../drawOrder.ts';
import type { SkyState } from './timeOfDay.ts';

const FRAGMENT = /* glsl */ `
  uniform vec3 uHigh;
  uniform vec3 uHorizonColour;
  uniform vec3 uLow;
  uniform vec3 uWindow;
  uniform float uHorizon;
  uniform float uVignette;
  uniform float uSoftness;
  uniform float uAspect;
  uniform float uPan;
  uniform float uNight;
  /** 1 outdoors, 0 when the camera is looking into a room. */
  uniform float uSkyline;
  varying vec2 vScreen;

  float roomateHash(float seed) {
    return fract(sin(seed * 127.1) * 43758.5453);
  }

  /**
   * One row of blocks. The roofline comes back as the height of the block
   * at this column, and the return value is the block's own number, or zero
   * in the gap between two blocks.
   */
  float roomateRow(float column, float base, float spread, out float roofline, out float across) {
    float slot = floor(column);
    float inSlot = fract(column);
    float width = 0.58 + roomateHash(slot + 31.0) * 0.34;
    float margin = (1.0 - width) * 0.5;
    roofline = base + roomateHash(slot) * spread;
    across = (inSlot - margin) / width;
    return (inSlot > margin && inSlot < 1.0 - margin) ? slot + 1.0 : 0.0;
  }

  /** Lit windows in a block, on a grid that never quite repeats. */
  float roomateWindows(float slot, vec2 cell, float litChance) {
    vec2 grid = vec2(cell.x * 4.0, cell.y * 9.0);
    vec2 index = floor(grid);
    vec2 within = fract(grid);
    float lit = roomateHash(slot * 7.3 + index.x * 1.7 + index.y * 5.1);
    float pane = step(0.3, within.x) * step(within.x, 0.64) *
                 step(0.24, within.y) * step(within.y, 0.58);
    return pane * step(1.0 - litChance, lit);
  }

  void main() {
    float above = (vScreen.y - uHorizon) / max(1.0 - uHorizon, 0.001);
    float below = vScreen.y / max(uHorizon, 0.001);
    vec3 colour = vScreen.y > uHorizon
      ? mix(uHorizonColour, uHigh, smoothstep(0.0, 1.0, above))
      : mix(uLow, uHorizonColour, smoothstep(0.0, 1.0, below));

    // The city stands on a line a little below the gradient's horizon, so
    // the roofs are against sky and the feet are lost behind the flat.
    float up = vScreen.y - (uHorizon - ${n(SKYLINE.drop)});
    float screenX = vScreen.x * uAspect;

    // Far row first, then the near one over it.
    for (int row = 0; row < 2; row += 1) {
      bool isNear = row == 1;
      float slotWidth = isNear ? ${n(SKYLINE.near.slot)} : ${n(SKYLINE.far.slot)};
      float base = isNear ? ${n(SKYLINE.near.base)} : ${n(SKYLINE.far.base)};
      float spread = isNear ? ${n(SKYLINE.near.spread)} : ${n(SKYLINE.far.spread)};
      float shade = isNear ? ${n(SKYLINE.near.shade)} : ${n(SKYLINE.far.shade)};
      float drift = uPan * (isNear ? ${n(SKYLINE.near.parallax)} : ${n(SKYLINE.far.parallax)});
      float litChance = isNear ? ${n(SKYLINE.near.litChance)} : ${n(SKYLINE.far.litChance)};
      float seed = isNear ? 0.0 : 57.3;

      float roofline;
      float across;
      float slot = roomateRow((screenX + drift) / slotWidth + seed, base, spread, roofline, across);
      // Indoors there is no city to be seen over the top of a wall: you are
      // in the middle of a building. The rows are skipped rather than the
      // loop, because a loop bound has to stay constant to compile.
      if (uSkyline > 0.5 && slot > 0.0 && up < roofline) {
        // The city runs on down past the bottom of the frame and dissolves
        // into haze as it goes, so it reads as distance rather than as a
        // wall of blocks standing beside the flat.
        float haze = smoothstep(0.0, 1.0, clamp(vScreen.y / max(uHorizon, 0.001), 0.0, 1.0));
        colour = mix(colour, colour * shade, haze);
        vec2 cell = vec2(across, clamp(up, 0.0, roofline) / max(roofline, 0.001));
        float lit = roomateWindows(slot, cell, litChance) * uNight * 0.85 * haze;
        colour = mix(colour, uWindow, lit);
      }
    }

    // Barely a vignette: enough to settle the corners, never a filter.
    vec2 offset = vScreen - 0.5;
    float radius = length(vec2(offset.x * 1.08, offset.y));
    colour *= 1.0 - uVignette * smoothstep(uSoftness * 0.5, 0.8, radius);

    gl_FragColor = vec4(colour, 1.0);
  }
`;

export interface BackdropProps {
  readonly sky: SkyState;
  /** 0 by day, 1 at night: how brightly the city's windows burn. */
  readonly night: number;
  /**
   * True when the camera is looking into a room rather than at the world.
   * Indoors the sky and the skyline are replaced by a soft neutral falloff:
   * a flat on the third floor has a building above it, not weather.
   */
  readonly indoors?: boolean;
}

const right = new Vector3();

/** The surround behind a cutaway room, darkened a little as night comes on. */
const indoorStop = (hex: string, night: number): Color =>
  new Color(hex).multiplyScalar(1 - INDOOR_BACKDROP.nightDepth * night);

export function Backdrop({ sky, night, indoors = false }: BackdropProps): React.JSX.Element {
  const size = useThree((state) => state.size);

  const { material, uniforms } = useMemo(() => {
    const values = {
      uHigh: { value: new Color() },
      uHorizonColour: { value: new Color() },
      uLow: { value: new Color() },
      uWindow: { value: new Color(PROPS.gold) },
      uHorizon: { value: BACKDROP.horizon },
      uVignette: { value: BACKDROP.vignette },
      uSoftness: { value: BACKDROP.vignetteSoftness },
      uAspect: { value: 1 },
      uPan: { value: 0 },
      uNight: { value: 0 },
      uSkyline: { value: 1 },
    };
    return {
      uniforms: values,
      material: new ShaderMaterial({
        vertexShader: SCREEN_QUAD_VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: values,
        depthWrite: false,
        toneMapped: false,
      }),
    };
  }, []);

  useEffect(() => {
    if (indoors) {
      uniforms.uHigh.value.copy(indoorStop(INDOOR_BACKDROP.high, night));
      uniforms.uHorizonColour.value.copy(indoorStop(INDOOR_BACKDROP.horizon, night));
      uniforms.uLow.value.copy(indoorStop(INDOOR_BACKDROP.low, night));
    } else {
      uniforms.uHigh.value.copy(sky.backdropHigh);
      uniforms.uHorizonColour.value.copy(sky.backdrop);
      uniforms.uLow.value.copy(sky.backdropLow);
    }
    uniforms.uNight.value = night;
    uniforms.uSkyline.value = indoors ? 0 : 1;
  }, [uniforms, sky, night, indoors]);

  useEffect(() => {
    uniforms.uAspect.value = size.height > 0 ? size.width / size.height : 1;
  }, [uniforms, size]);

  // Parallax: how far the camera has travelled across its own view. The city
  // slides a few pixels against the flat, which is all it takes to sit behind
  // it rather than on it.
  useFrame(({ camera }) => {
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    uniforms.uPan.value = -camera.position.dot(right);
  });

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh material={material} renderOrder={DRAWN.backdrop} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}
