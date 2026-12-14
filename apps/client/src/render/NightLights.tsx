/**
 * Lamp light that lights things, at night.
 *
 * The lamps' pools on the paving are painted (`world/life/Lamps.tsx`): cheap
 * and right from above, but a painted pool cannot catch a wet road's shine,
 * light a raccoon walking under it, or glint off a car. A handful of real
 * point lights ride to the lamps and shopfronts nearest the player, a few
 * times a second, and fade with the dusk. Fixed in number per tier, so the
 * shaders never recompile on a walk.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, type PointLight } from 'three';
import { CITY_LIGHT, LAMPS, type GraphicsTier } from '@roomate/content';
import { lightPools, type DistrictLayout } from '@roomate/world';

/** Seconds between re-picks of the nearest lamps. */
const REPICK_SECONDS = 0.4;
/** How high the light hangs: about a lantern's height. */
const LAMP_Y = 4.2;

interface NightLightsProps {
  readonly layout: DistrictLayout;
  readonly tier: GraphicsTier;
  readonly night: number;
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
}

export function NightLights({
  layout,
  tier,
  night,
  viewerRef,
}: NightLightsProps): React.JSX.Element | null {
  const count = CITY_LIGHT.nightLightsByTier[tier];
  const pools = useMemo(() => lightPools(layout, LAMPS.radiusMetres), [layout]);
  const lights = useRef<(PointLight | null)[]>([]);
  const since = useRef(REPICK_SECONDS);
  const colour = useMemo(() => new Color(LAMPS.warm), []);

  useFrame((_, delta) => {
    since.current += delta;
    if (since.current < REPICK_SECONDS) return;
    since.current = 0;
    const at = viewerRef.current;
    const nearest = [...pools]
      .map((pool) => ({ pool, gap: Math.hypot(pool.x - at.x, pool.z - at.z) }))
      .sort((a, b) => a.gap - b.gap)
      .slice(0, count);
    lights.current.forEach((light, index) => {
      const pick = nearest[index];
      if (light === null) return;
      if (pick === undefined) {
        light.intensity = 0;
        return;
      }
      light.position.set(pick.pool.x, LAMP_Y, pick.pool.z);
      light.intensity = CITY_LIGHT.nightLightIntensity * pick.pool.strength * night;
    });
  });

  if (count === 0) return null;
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <pointLight
          key={index}
          ref={(light) => {
            lights.current[index] = light;
          }}
          color={colour}
          intensity={0}
          distance={CITY_LIGHT.nightLightReach}
          decay={2}
        />
      ))}
    </>
  );
}
