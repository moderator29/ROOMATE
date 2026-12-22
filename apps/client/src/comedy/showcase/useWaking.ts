/**
 * Whether the flat is about to open on the breakfast and has not yet: true
 * from the first render to the moment the desk opens it. The room is drawn
 * for the scene from the start, so no player and no roommate is built behind
 * the door only to be taken down again.
 */

import { useState } from 'react';
import { useNetStore } from '../../net/store.ts';
import { useComedy } from '../../state/comedy.ts';
import { breakfastWaits } from '../../state/firstMorning.ts';
import { readFlatSave } from '../../state/flatSave.ts';

function unanswered(): boolean {
  const breakfast = (useComedy.getState().soloFlat ?? readFlatSave()?.comedy)?.breakfast;
  return breakfastWaits() || breakfast === 'owed' || breakfast === 'asked';
}

export function useWaking(): boolean {
  const [expected] = useState(unanswered);
  /* The desk keeps its first tick as it opens the scene, or decides there is none. */
  const begun = useComedy((s) => s.soloFlat !== null);
  const alone = useNetStore((s) => s.status !== 'connected');
  const [opened, setOpened] = useState(false);
  if (expected && begun && !opened) setOpened(true);
  return expected && !opened && alone;
}
