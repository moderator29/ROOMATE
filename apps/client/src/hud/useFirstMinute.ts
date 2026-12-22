/**
 * Writes the HUD parts a new player does not have yet on the page, as
 * `data-to-come="act self …"`, and takes the mark away once the HUD is whole.
 * Parts marked `data-due` wait unseen until their name is gone from it
 * (`hud.module.css`). Seconds count from the moment the room can be seen.
 */

import { useLayoutEffect, useState, useEffect } from 'react';
import { useShowcase } from '../comedy/showcase/useShowcase.ts';
import { useRoomInSight } from '../perf/worldLoad.ts';
import { useFlatCoachStep } from '../state/welcome.ts';
import { useStorySave } from '../state/storySave.ts';
import { useResting } from '../ui/leaving.ts';
import { partsToCome } from './firstMinute.ts';

const TICK_MS = 1000;

export function useFirstMinute(): void {
  const step = useFlatCoachStep()?.id ?? null;
  /* His minute starts when he has the stick: a scene that opens the flat is not part of it. */
  const staging = useShowcase((s) => s.run !== null);
  const inSight = useRoomInSight();
  const seen = inSight && !staging;
  /* Sent somewhere already: what it is, and the way out, are his at once. */
  const sent = useStorySave((s) => s.story.active !== null);
  const [seconds, setSeconds] = useState(0);
  const toCome = partsToCome(step, seconds)
    .filter((part) => !(sent && part === 'errand'))
    .join(' ');
  const resting = useResting();
  const waiting = toCome !== '' && seen && !resting;
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setSeconds((s) => s + 1);
    }, TICK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [waiting]);
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (toCome === '' || resting) return;
    root.dataset['toCome'] = toCome;
    return () => {
      delete root.dataset['toCome'];
    };
  }, [toCome, resting]);
}
