/**
 * Lifts a dialog out of the side sheet it was opened from.
 *
 * A screen now lives in Lane 35's `ScreenSheet`, whose sheet is its own
 * stacking context. The kit's `Modal` renders in place, so inside the sheet
 * its scrim and card were stacked under the frame: a tall confirm (the shop's
 * try-on) ran past the sheet's edge and the frame took its taps. Rendered at
 * the document's root it sits over the sheet and the world, as a dialog
 * should. (`Sheet` already does this itself.)
 */

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLeaving } from '../../ui/leaving.ts';

export function AboveSheet({
  children,
}: {
  readonly children: ReactNode;
}): React.ReactPortal | null {
  /* On the body, so it would outlast the screen it belongs to. */
  const leaving = useLeaving();
  return leaving ? null : createPortal(children, document.body);
}
