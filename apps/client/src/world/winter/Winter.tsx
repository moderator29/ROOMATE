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
import { touchUp } from '../../render/lastTouches.ts';
import { STREET_SNOW, STREET_WET } from '../detailMap.ts';
import { roadUniforms } from '../road/roadMaterials.ts';
import { SNOW_COVER, SNOW_SKY, SNOW_VIEW_INVERSE, coverScene } from './snowCover.ts';
import { Snowfall } from './Snowfall.tsx';
import { Rainfall } from './Rainfall.tsx';
import { coldFog } from './winterLook.ts';

/** How often the scene is walked for materials that loaded since, seconds. */
const RECOVER_S = 1.5;

const COLD = new Color(WINTER.fog);

export function Winter({
  falling = true,
  sleet = false,
  clear = false,
  cold = 1,
}: {
  readonly falling?: boolean;
  /** Rain falling with the snow, and the street soaked. */
  readonly sleet?: boolean;
  /** A bright day: nothing falls, the snow lies, the air is clean. */
  readonly clear?: boolean;
  /** How much of the winter's blue the air takes, 0 to 1: less while the sun is low (`coldOfAir`). */
  readonly cold?: number;
}): React.JSX.Element | null {
  const wetTo = sleet ? SLEET.wet : clear ? WINTER.wetClear : WINTER.wet;
  const scene = useThree((state) => state.scene);
  const since = useRef(RECOVER_S);

  /* Under snow before it is ever drawn; the walk below is for what nobody built first. */
  useEffect(() => touchUp(scene, coverScene), [scene]);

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

  /*
   * The hour's fog, as the foundation last set it, before the cold went on,
   * and what the cold last wrote over it: when the foundation writes a new
   * hour's fog, the written values no longer match and it is taken afresh,
   * so the air darkens with the clock instead of keeping the first frame's.
   */
  const own = useRef<{ fog: FogExp2; colour: Color; density: number } | null>(null);
  const wrote = useRef({ colour: new Color(), density: -1 });

  useFrame(({ camera, scene: drawn }, delta) => {
    const fog = drawn.fog;
    if (fog instanceof FogExp2) {
      const moved =
        !fog.color.equals(wrote.current.colour) || fog.density !== wrote.current.density;
      if (own.current?.fog !== fog || moved) {
        own.current = { fog, colour: fog.color.clone(), density: fog.density };
      }
      coldFog(own.current.colour, COLD, WINTER.fogMix * cold, fog.color);
      fog.density = own.current.density * (clear ? 1 : WINTER.fogDensityScale);
      wrote.current.colour.copy(fog.color);
      wrote.current.density = fog.density;
    }
    SNOW_VIEW_INVERSE.value.copy(camera.matrixWorld);
    SNOW_SKY.value = drawn.environmentIntensity;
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

  if (!falling || clear) return null;
  return sleet ? (
    <>
      <Snowfall amount={SLEET.flakeShare} fallScale={SLEET.flakeFallScale} />
      <Rainfall />
    </>
  ) : (
    <Snowfall />
  );
}
