/**
 * The render foundation, indoors (`docs/design/RENDER-FOUNDATION.md`).
 *
 * The interior keeps its own sun (`SunRig`, through the windows) and has no
 * fog; from the foundation it takes the approved HDRI as `scene.environment`,
 * so the oak, stone, plaster and fabric are lit by a real sky, and the
 * interior grade at the hour through the post stack, where the tier has one.
 */

import { useMemo } from 'react';
import { eveningShare, type HomeLight } from '@roomate/content';
import { RenderFoundation } from '../render/foundation/RenderFoundation.tsx';
import { useGradeLut, useLook } from '../render/foundation/hooks.ts';
import { mixGrade } from '../render/foundation/look.ts';
import { useGraphicsTier } from '../render/graphicsTier.ts';
import { PostStack } from '../render/PostStack.tsx';

interface InteriorRenderProps {
  readonly hour: number;
  readonly focus: readonly [number, number, number];
  /** A home with lamps of its own, and the evening they make. */
  readonly light?: HomeLight | undefined;
}

export function InteriorRender({ hour, focus, light }: InteriorRenderProps): React.JSX.Element {
  const { settings } = useGraphicsTier();
  const street = useLook('interior', hour).grade;
  const own = light?.eveningGrade;
  const grade = useMemo(
    () => (own === undefined ? street : mixGrade(street, own, eveningShare(hour))),
    [street, own, hour],
  );
  const lut = useGradeLut(grade);
  const focusRef = useMemo(() => ({ current: focus }), [focus]);
  return (
    <>
      <RenderFoundation
        district="interior"
        hour={hour}
        focusRef={focusRef}
        parts={{ sun: false, fog: false }}
      />
      {settings.post ? <PostStack settings={settings} lut={lut} /> : null}
    </>
  );
}
