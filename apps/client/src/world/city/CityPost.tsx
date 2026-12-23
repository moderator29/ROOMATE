/**
 * What downtown draws behind and over the street: the sky and the grade.
 *
 * One painted sky at every hour and in every weather: the dome the coast and
 * the parks stand under (`sea/SkyDome.tsx`), in the city's own colours, with
 * its sun where the street's light comes from. It is one draw call, made
 * after everything solid. The physical sky that used to be here on a bright
 * day was navy at dawn, and its air pass drew a pale line round every tower.
 */

import { useMemo, type ComponentProps } from 'react';
import type { DeviceTier } from '@roomate/content';
import { PostStack } from '../../render/PostStack.tsx';
import { glowsFrom } from '../../render/glowsFrom.ts';
import { HOUR_STEP, useGradeLut, useLook } from '../../render/foundation/hooks.ts';
import { Dome } from '../sea/SkyDome.tsx';
import { winterGrade } from '../winter/winterLook.ts';
import { citySkyAt } from './citySky.ts';

interface CityPostProps {
  readonly settings: ComponentProps<typeof PostStack>['settings'];
  readonly hour: number;
  readonly tier?: DeviceTier;
  /** Winter: the hour's grade turned cold (`WINTER.grade`). */
  readonly winter?: boolean;
  /** A bright day: the sun and the blue show; otherwise a lid of cloud is over them. */
  readonly clear?: boolean;
}

export function CityPost({
  settings,
  hour,
  tier = 'mid',
  winter = false,
  clear = false,
}: CityPostProps): React.JSX.Element {
  const look = useLook('downtown', hour);
  const grade = useMemo(
    () => (winter ? winterGrade(look.grade) : look.grade),
    [winter, look.grade],
  );
  const lut = useGradeLut(grade);
  const from = glowsFrom(hour, clear ? 0 : 1);
  const step = Math.round(hour / HOUR_STEP) * HOUR_STEP;
  const sky = useMemo(() => citySkyAt(step, clear), [step, clear]);
  return (
    <>
      <Dome sky={sky} tier={tier} />
      {settings.post ? <PostStack settings={settings} lut={lut} glowsFrom={from} /> : null}
    </>
  );
}
