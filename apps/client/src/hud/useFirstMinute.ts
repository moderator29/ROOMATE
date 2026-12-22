/**
 * Writes the HUD parts a new player does not have yet on the page, as
 * `data-to-come="act self …"`, and takes the mark away once the HUD is whole.
 * Parts marked `data-due` wait unseen until their name is gone from it
 * (`hud.module.css`). Seconds count from the moment the room can be seen.
 */

import { useLayoutEffect, useState, useEffect } from 'react';
import { useWorldLoad } from '../perf/worldLoad.ts';
import { useFlatCoachStep } from '../state/welcome.ts';
import { partsToCome } from './firstMinute.ts';

const TICK_MS = 1000;

export function useFirstMinute(): void {
  const step = useFlatCoachStep()?.id ?? null;
  const seen = useWorldLoad((s) => s.stage === 'ready' && !s.curtainUp);
  const [seconds, setSeconds] = useState(0);
  const toCome = partsToCome(step, seconds).join(' ');
  const waiting = toCome !== '' && seen;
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
    if (toCome === '') return;
    root.dataset['toCome'] = toCome;
    return () => {
      delete root.dataset['toCome'];
    };
  }, [toCome]);
}
