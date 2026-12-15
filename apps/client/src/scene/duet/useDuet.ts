/**
 * React face of `DuetStage`: `useDuet(leadMotion, otherMotion, kind, onDone)`.
 * Pass a kind to start a duet between the two where they stand; pass null
 * to stop one. `onDone` runs once when a duet plays to its end.
 */

import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import type { DuetKind } from '@roomate/content';
import type { Motion } from '../CharacterRig.tsx';
import { DuetStage } from './duetStage.ts';

export function useDuet(
  lead: RefObject<Motion>,
  other: RefObject<Motion>,
  kind: DuetKind | null,
  onDone?: () => void,
): void {
  const stage = useMemo(() => new DuetStage(), []);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (kind === null) {
      if (stage.playing !== null) stage.stop(lead.current, other.current);
      return;
    }
    stage.start(kind, lead.current, other.current);
  }, [kind, stage, lead, other]);
  /* Ahead of the rigs (priority -1), so they draw this frame's marks, clips and faces. */
  useFrame((_, delta) => {
    if (stage.update(delta, lead.current, other.current)) done.current?.();
  }, -1);
}
