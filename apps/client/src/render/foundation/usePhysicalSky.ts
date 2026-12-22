/**
 * The physical sky as a hook. In a file of its own, with the sky itself
 * behind a dynamic import: the atmosphere and cloud code is large, only the
 * open air uses it, and every interior imports the other hooks.
 */

import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import type { Effect } from 'postprocessing';
import { PHYSICAL_SKY, type SkyBand } from '@roomate/content';
import { onPhone, useGraphicsTier } from '../graphicsTier.ts';
import { loadChunk } from '../../platform/loadChunk.ts';
import { skyAt } from '../../scene/lighting/timeOfDay.ts';
import { HOUR_STEP } from './hooks.ts';
import type { PhysicalSky } from './physicalSky.ts';

/**
 * The physical sky's effects for `PostStack`'s `sky`, aimed at the game's
 * sun for this hour. Built once per renderer and camera; the hour only
 * re-aims it. Clouds come only on the high tier and never on a phone.
 * Nothing when `enabled` is false, or until the sky's tables are built,
 * so a scene keeps its HDRI backdrop in the meantime.
 */
export function usePhysicalSky(
  hour: number,
  band: SkyBand,
  enabled: boolean,
): readonly Effect[] | undefined {
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const { tier } = useGraphicsTier();
  const clouds = tier === 'high' && !onPhone();
  /* Made in an effect, not a memo: the effect's cleanup is what frees it,
     and a memo's value would outlive a cleanup that strict mode runs. */
  const [sky, setSky] = useState<PhysicalSky | null>(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let made: PhysicalSky | null = null;
    let live = true;
    void loadChunk(() => import('./physicalSky.ts'))
      .then(async ({ makePhysicalSky }) => {
        if (!live) return;
        made = makePhysicalSky(gl, camera, { clouds });
        await made.ready;
        /* Handed over only once its tables are built: until then the scene
           keeps its own backdrop instead of a black sky (CITY, 15 December). */
        if (live) setSky(made);
      })
      /* Without its code the panorama stays: plainer, not broken. */
      .catch(() => undefined);
    return () => {
      live = false;
      setSky(null);
      made?.dispose();
    };
  }, [gl, camera, clouds, enabled]);
  const step = Math.round(hour / HOUR_STEP) * HOUR_STEP;
  useEffect(() => {
    if (sky === null) return;
    const toSun = skyAt(step, [0, 0]).sunPosition;
    sky.aim([toSun[0], toSun[1], toSun[2]]);
    sky.cover(PHYSICAL_SKY.cloudCoverage[band]);
  }, [sky, step, band]);
  return sky === null ? undefined : sky.effects;
}
