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

import type { LookDistrict } from '@roomate/content';
import { useGraphicsTier } from '../graphicsTier.ts';
import { skyAt } from '../../scene/lighting/timeOfDay.ts';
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
  /** Which parts to draw. All on by default; a scene with its own sun turns `sun` off. */
  readonly parts?: {
    readonly sky?: boolean;
    readonly backdrop?: boolean;
    readonly fog?: boolean;
    readonly sun?: boolean;
  };
}

export function RenderFoundation({
  district,
  hour,
  focusRef,
  parts = {},
}: RenderFoundationProps): React.JSX.Element {
  const look = useLook(district, hour);
  const { settings } = useGraphicsTier();
  const sky = skyAt(hour, [0, 0]);
  const toSun: Vec3 = [sky.sunPosition[0], sky.sunPosition[1], sky.sunPosition[2]];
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
      {parts.sun === false ? null : (
        <SunShadow
          focusRef={focusRef}
          toSun={toSun}
          colour={`#${sky.sun.getHexString()}`}
          intensity={sky.sunIntensity * 2}
          settings={settings}
        />
      )}
    </>
  );
}
