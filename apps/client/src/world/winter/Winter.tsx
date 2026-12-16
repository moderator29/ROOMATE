/**
 * The winter look on a street: snow falling, snow lying, slush and wet on
 * the road (`WINTER` in `@roomate/content`). Mounted by the street scene
 * when the season is winter; unmounted, the street is as it always was.
 *
 * On a sleet day (`SLEET`) rain falls through the snow: streaks and fewer,
 * faster, wetter flakes; the street is soaked, the puddles stand wider and
 * ring with drops, and the lamps shine longer in the wet.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, FogExp2 } from 'three';
import { SLEET, WINTER } from '@roomate/content';
import { STREET_SNOW, STREET_WET } from '../detailMap.ts';
import { roadUniforms } from '../road/roadMaterials.ts';
import { SNOW_COVER, SNOW_VIEW_INVERSE, coverScene } from './snowCover.ts';
import { Snowfall } from './Snowfall.tsx';
import { Rainfall } from './Rainfall.tsx';

/** How often the scene is walked for materials that loaded since, seconds. */
const RECOVER_S = 1.5;

const COLD = new Color(WINTER.fog);

export function Winter({
  falling = true,
  sleet = false,
}: {
  readonly falling?: boolean;
  /** Rain falling with the snow, and the street soaked. */
  readonly sleet?: boolean;
}): React.JSX.Element | null {
  const wetTo = sleet ? SLEET.wet : WINTER.wet;
  const scene = useThree((state) => state.scene);
  const since = useRef(RECOVER_S);

  useEffect(() => {
    SNOW_COVER.value = WINTER.cover;
    STREET_SNOW.value = 1;
    const wet = STREET_WET.value;
    const roadWet = roadUniforms.uWetness.value;
    STREET_WET.value = Math.max(wet, wetTo);
    roadUniforms.uRoadRipple.value = sleet ? SLEET.ripple : 0;
    roadUniforms.uRoadPuddleExtra.value = sleet ? SLEET.puddleExtra : 0;
    roadUniforms.uRoadGlint.value = sleet ? SLEET.glint : 1;
    return () => {
      roadUniforms.uRoadRipple.value = 0;
      roadUniforms.uRoadPuddleExtra.value = 0;
      roadUniforms.uRoadGlint.value = 1;
      SNOW_COVER.value = 0;
      STREET_SNOW.value = 0;
      roadUniforms.uRoadSnow.value = 0;
      roadUniforms.uWetness.value = roadWet;
      STREET_WET.value = wet;
    };
  }, [sleet, wetTo]);

  /* The hour's fog, as the foundation last set it, before the cold went on. */
  const own = useRef<{ fog: FogExp2; colour: Color; density: number } | null>(null);

  useFrame(({ camera, scene: drawn }, delta) => {
    const fog = drawn.fog;
    if (fog instanceof FogExp2) {
      if (own.current?.fog !== fog) {
        own.current = { fog, colour: fog.color.clone(), density: fog.density };
      }
      fog.color.copy(own.current.colour).lerp(COLD, WINTER.fogMix);
      fog.density = own.current.density * WINTER.fogDensityScale;
    }
    SNOW_VIEW_INVERSE.value.copy(camera.matrixWorld);
    /* The street keeps writing its own wet with the hour; winter holds it up. */
    if (STREET_WET.value < wetTo) STREET_WET.value = wetTo;
    roadUniforms.uRoadSnow.value = 1;
    if (roadUniforms.uWetness.value < wetTo) roadUniforms.uWetness.value = wetTo;
    roadUniforms.uRoadTime.value += Math.min(delta, 0.1);
    since.current += delta;
    if (since.current >= RECOVER_S) {
      since.current = 0;
      coverScene(scene);
    }
  });

  if (!falling) return null;
  return sleet ? (
    <>
      <Snowfall amount={SLEET.flakeShare} fallScale={SLEET.flakeFallScale} />
      <Rainfall />
    </>
  ) : (
    <Snowfall />
  );
}
