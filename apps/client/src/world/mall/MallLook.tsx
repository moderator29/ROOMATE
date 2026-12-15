/**
 * The mall on the shared render foundation: the `mall` district's sky lights
 * and is reflected by every polished surface, a light haze gives the long
 * atrium its depth, and the post stack runs with ambient occlusion (on the
 * tiers that carry it) and the mall's grade, leant warm after dark
 * (`mallGrade`). The mall keeps its own sun through the skylight
 * (`MallLight.tsx`), so the foundation's is left off.
 */

import { useMemo } from 'react';
import { mallGrade } from '@roomate/content';
import { PostStack } from '../../render/PostStack.tsx';
import { RenderFoundation } from '../../render/foundation/RenderFoundation.tsx';
import { useGradeLut, useLook } from '../../render/foundation/hooks.ts';
import { useGraphicsTier } from '../../render/graphicsTier.ts';

interface MallLookProps {
  readonly hour: number;
  /** What the light must cover: the player, or the camera's target. */
  readonly focusRef: { readonly current: readonly [number, number, number] };
}

export function MallLook({ hour, focusRef }: MallLookProps): React.JSX.Element {
  const look = useLook('mall', hour);
  const grade = useMemo(() => mallGrade(look.grade, hour), [look, hour]);
  const lut = useGradeLut(grade);
  const { settings } = useGraphicsTier();
  return (
    <>
      <RenderFoundation district="mall" hour={hour} focusRef={focusRef} parts={{ sun: false }} />
      {settings.post ? <PostStack settings={settings} lut={lut} /> : null}
    </>
  );
}
