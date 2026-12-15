/**
 * Downtown's post stack, graded by the render foundation's look for the
 * hour (`docs/design/RENDER-FOUNDATION.md`): the LUT is a hook, so it lives
 * in this small component inside the canvas.
 */

import { PostStack } from '../../render/PostStack.tsx';
import type { ComponentProps } from 'react';
import { useGradeLut, useLook } from '../../render/foundation/hooks.ts';

export function CityPost({
  settings,
  hour,
}: {
  readonly settings: ComponentProps<typeof PostStack>['settings'];
  readonly hour: number;
}): React.JSX.Element {
  const lut = useGradeLut(useLook('downtown', hour).grade);
  return <PostStack settings={settings} lut={lut} />;
}
