/**
 * What the door of a place does not wait for.
 *
 * Its children are not even asked for until the door has opened, and then
 * one after another (`AFTER_DOOR`). They ease in: whatever draws them reads
 * `CameLate` and says so to its `ModelBoundary`. Outside the game (a film, a
 * still, a harness) nobody is arriving, and all of it is simply there.
 */

import { createContext, useContext, useState, type ReactNode } from 'react';
import { AFTER_DOOR } from '@roomate/content';
import { DressLate, useArriveLate } from './arriveLate.ts';
import { worldPending } from './worldLoad.ts';

/** Whether this was held back until the door had opened. */
export const CameLate = createContext(false);

export function AfterDoor({
  turn,
  children,
}: {
  /** Which in the row this is, from 0; null for what the door does wait for. */
  readonly turn: number | null;
  readonly children: ReactNode;
}): React.JSX.Element | null {
  const arriving = useContext(DressLate);
  /* Asked once: what joins a place already open was never held back from it. */
  const [late] = useState(() => turn !== null && arriving && worldPending());
  const here = useArriveLate(late, AFTER_DOOR.firstSeconds + (turn ?? 0) * AFTER_DOOR.everySeconds);
  return here ? <CameLate value={late}>{children}</CameLate> : null;
}
