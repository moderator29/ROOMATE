/**
 * What downtown draws behind and over the street: the sky and the grade.
 *
 * Where the post stack runs, the render foundation's physical sky
 * (`docs/design/RENDER-FOUNDATION.md`) is the sky, with the far ground
 * under its horizon; elsewhere, and until it is made, the panorama is. The
 * downtown grade goes on the post stack either way.
 */

import { useMemo, type ComponentProps } from 'react';
import { PostStack } from '../../render/PostStack.tsx';
import { FarGround } from '../../render/foundation/FarGround.tsx';
import { useGradeLut, useLook, usePhysicalSky } from '../../render/foundation/hooks.ts';
import { CitySky } from './CitySky.tsx';
import { winterGrade } from '../winter/winterLook.ts';
import { WinterSky } from '../winter/WinterSky.tsx';

interface CityPostProps {
  readonly settings: ComponentProps<typeof PostStack>['settings'];
  readonly hour: number;
  readonly night: number;
  /** Winter: the hour's grade turned cold (`WINTER.grade`). */
  readonly winter?: boolean;
}

export function CityPost({
  settings,
  hour,
  night,
  winter = false,
}: CityPostProps): React.JSX.Element {
  const look = useLook('downtown', hour);
  const grade = useMemo(
    () => (winter ? winterGrade(look.grade) : look.grade),
    [winter, look.grade],
  );
  const lut = useGradeLut(grade);
  /* Winter paints its own sky (`WinterSky`): the physical one is a summer blue. */
  const sky = usePhysicalSky(hour, look.band, settings.post && !winter);
  return (
    <>
      {sky !== undefined ? (
        <FarGround />
      ) : winter ? (
        <WinterSky hour={hour} />
      ) : (
        <CitySky hour={hour} night={night} />
      )}
      {settings.post ? <PostStack settings={settings} lut={lut} sky={sky} /> : null}
    </>
  );
}
