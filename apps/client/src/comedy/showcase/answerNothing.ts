/** The question went by: the card goes, and whoever asked writes that down. */

import { useComedy } from '../../state/comedy.ts';
import { useComedyView } from '../useComedyView.ts';
import { useShowcase } from './useShowcase.ts';

export function answerNothing(): void {
  const { run } = useShowcase.getState();
  if (run === null) return;
  useComedyView.getState().set({ choice: null, answerIn: null });
  useComedy.getState().letGo(run.runId);
  useShowcase.getState().land(run.runId, { choice: null, landed: true }, []);
}
