/**
 * The shared render foundation (`docs/design/RENDER-FOUNDATION.md`): one
 * component that gives any scene the sky's light, the air and the sun for
 * its district and hour. The grade goes on `PostStack` through `useLook`
 * and `useGradeLut`, because the post stack is the scene's own.
 *
 *   <Canvas shadows={{ type: PCFShadowMap }}>
 *     <RenderFoundation district="downtown" hour={hour} focusRef={focus} />
 *     ...
 *     <PostStack settings={settings} lut={useGradeLut(useLook('downtown', hour).grade)} />
 *   </Canvas>
 *
 * Each part can be left out where a scene already has its own (`parts`).
 */

import { useMemo } from 'react';
import { Color } from 'three';
import { SKY_FILL, STREET_GLOW, type LookDistrict } from '@roomate/content';
import { useGraphicsTier } from '../graphicsTier.ts';
import { skyAt } from '../../scene/lighting/timeOfDay.ts';
import { outdoorSun, streetGlow, type OutdoorSun } from '../../scene/lighting/outdoorSun.ts';
import { Atmosphere } from './Atmosphere.tsx';
import { HdriEnvironment } from './HdriEnvironment.tsx';
import { SunShadow } from './SunShadow.tsx';
import { useLook } from './hooks.ts';

type Vec3 = readonly [number, number, number];

interface RenderFoundationProps {
  readonly district: LookDistrict;
  /** Hours since midnight, fractions allowed. */
  readonly hour: number;
  /** What the sun's shadow must cover; read every frame. */
  readonly focusRef: { readonly current: Vec3 };
  /** How much cloud is over the sun, 0 to 1; out of doors only. */
  readonly cloud?: number;
  /**
   * How much of its lamps' and windows' light the ground gives back at night
   * (`STREET_GLOW`), 0 to 1: a lit street under snow gives all of it. Left
   * out, the place has no lit street and gives none.
   */
  readonly lampsGivenBack?: number;
  /** Which parts to draw. All on by default; a scene with its own sun turns `sun` off. */
  readonly parts?: {
    readonly sky?: boolean;
    readonly backdrop?: boolean;
    readonly fog?: boolean;
    readonly sun?: boolean;
  };
}

/** Under a roof the sun is the rooms' own, never low enough to put a cut-open wall across the floor. */
function roomSun(hour: number): Pick<OutdoorSun, 'toLight' | 'colour' | 'strength' | 'fill'> {
  const sky = skyAt(hour, [0, 0]);
  return { toLight: sky.sunPosition, colour: sky.sun, strength: sky.sunIntensity, fill: 0 };
}

export function RenderFoundation({
  district,
  hour,
  focusRef,
  cloud = 0,
  lampsGivenBack = 0,
  parts = {},
}: RenderFoundationProps): React.JSX.Element {
  const look = useLook(district, hour);
  const { settings } = useGraphicsTier();
  const roofed = district === 'interior' || district === 'mall';
  const sun = roofed ? roomSun(hour) : outdoorSun(hour, cloud);
  /* The sky's own light from above; from below its return off the ground, and the lamps' off a street. */
  const glow = Number(new URLSearchParams(window.location.search).get('bounce') ?? 1) * lampsGivenBack * streetGlow(hour);
  const fill = useMemo(
    () => ({
      sky: new Color(SKY_FILL.sky).multiplyScalar(sun.fill),
      ground: new Color(SKY_FILL.ground)
        .multiplyScalar(sun.fill)
        .add(new Color(STREET_GLOW.colour).multiplyScalar(glow)),
    }),
    [sun.fill, glow],
  );
  return (
    <>
      {parts.sky === false ? null : (
        <HdriEnvironment
          hdri={look.hdri}
          intensity={look.environment}
          background={parts.backdrop ?? false}
          late={district === 'interior'}
        />
      )}
      {parts.fog === false ? null : <Atmosphere colour={look.fog} density={look.fogDensity} />}
      {roofed || parts.sun === false ? null : (
        <hemisphereLight color={fill.sky} groundColor={fill.ground} intensity={1} />
      )}
      {parts.sun === false ? null : (
        <SunShadow
          focusRef={focusRef}
          toSun={sun.toLight}
          colour={`#${sun.colour.getHexString()}`}
          intensity={sun.strength * 2}
          settings={settings}
        />
      )}
    </>
  );
}
