/**
 * A rain day on a street outside winter (`RAIN_STREET`): the streaks the
 * sleet uses fall on their own, the puddles ring with drops and stand a
 * little wider, and the lamps shine longer in the wet. One draw call for
 * the rain; the rest are terms in the road shader the street already draws.
 */

import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { RAIN_STREET } from '@roomate/content';
import { STREET_WET } from '../detailMap.ts';
import { roadUniforms } from '../road/roadMaterials.ts';
import { Rainfall } from './Rainfall.tsx';

export function RainStreet(): React.JSX.Element {
  useEffect(() => {
    const wet = STREET_WET.value;
    const roadWet = roadUniforms.uWetness.value;
    roadUniforms.uRoadRipple.value = RAIN_STREET.ripple;
    roadUniforms.uRoadPuddleExtra.value = RAIN_STREET.puddleExtra;
    roadUniforms.uRoadGlint.value = RAIN_STREET.glint;
    return () => {
      roadUniforms.uRoadRipple.value = 0;
      roadUniforms.uRoadPuddleExtra.value = 0;
      roadUniforms.uRoadGlint.value = 1;
      roadUniforms.uWetness.value = roadWet;
      STREET_WET.value = wet;
    };
  }, []);

  useFrame((_, delta) => {
    /* The street writes its own wet with the hour; the rain holds it up. */
    if (STREET_WET.value < RAIN_STREET.wet) STREET_WET.value = RAIN_STREET.wet;
    if (roadUniforms.uWetness.value < RAIN_STREET.wet) {
      roadUniforms.uWetness.value = RAIN_STREET.wet;
    }
    roadUniforms.uRoadTime.value += Math.min(delta, 0.1);
  });

  return <Rainfall />;
}
