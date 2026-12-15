/**
 * The winter look on a street: snow falling, snow lying, slush and wet on
 * the road (`WINTER` in `@roomate/content`). Mounted by the street scene
 * when the season is winter; unmounted, the street is as it always was.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, FogExp2 } from 'three';
import { WINTER } from '@roomate/content';
import { STREET_SNOW, STREET_WET } from '../detailMap.ts';
import { roadUniforms } from '../road/roadMaterials.ts';
import { SNOW_COVER, SNOW_VIEW_INVERSE, coverScene } from './snowCover.ts';
import { Snowfall } from './Snowfall.tsx';

/** How often the scene is walked for materials that loaded since, seconds. */
const RECOVER_S = 1.5;

const COLD = new Color(WINTER.fog);

export function Winter({ falling = true }: { readonly falling?: boolean }): React.JSX.Element {
  const scene = useThree((state) => state.scene);
  const since = useRef(RECOVER_S);

  useEffect(() => {
    SNOW_COVER.value = WINTER.cover;
    STREET_SNOW.value = 1;
    const wet = STREET_WET.value;
    const roadWet = roadUniforms.uWetness.value;
    STREET_WET.value = Math.max(wet, WINTER.wet);
    return () => {
      SNOW_COVER.value = 0;
      STREET_SNOW.value = 0;
      roadUniforms.uRoadSnow.value = 0;
      roadUniforms.uWetness.value = roadWet;
      STREET_WET.value = wet;
    };
  }, []);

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
    if (STREET_WET.value < WINTER.wet) STREET_WET.value = WINTER.wet;
    roadUniforms.uRoadSnow.value = 1;
    if (roadUniforms.uWetness.value < WINTER.wet) roadUniforms.uWetness.value = WINTER.wet;
    since.current += delta;
    if (since.current >= RECOVER_S) {
      since.current = 0;
      coverScene(scene);
    }
  });

  return <>{falling ? <Snowfall /> : null}</>;
}
