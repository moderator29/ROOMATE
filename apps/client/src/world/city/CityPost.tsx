/**
 * What downtown draws behind and over the street: the sky and the grade.
 *
 * Where the post stack runs, the render foundation's physical sky
 * (`docs/design/RENDER-FOUNDATION.md`) is the sky, with the far ground
 * under its horizon; elsewhere, and until it is made, the panorama is. The
 * downtown grade goes on the post stack either way.
 */

import type { ComponentProps } from 'react';
import { PostStack } from '../../render/PostStack.tsx';
import { FarGround } from '../../render/foundation/FarGround.tsx';
import { useGradeLut, useLook, usePhysicalSky } from '../../render/foundation/hooks.ts';
import { CitySky } from './CitySky.tsx';

interface CityPostProps {
  readonly settings: ComponentProps<typeof PostStack>['settings'];
  readonly hour: number;
  readonly night: number;
}

export function CityPost({ settings, hour, night }: CityPostProps): React.JSX.Element {
  const look = useLook('downtown', hour);
  const lut = useGradeLut(look.grade);
  const sky = usePhysicalSky(hour, look.band, settings.post);
  return (
    <>
      {sky === undefined ? <CitySky hour={hour} night={night} /> : <FarGround />}
      {settings.post ? <PostStack settings={settings} lut={lut} sky={sky} /> : null}
    </>
  );
}
