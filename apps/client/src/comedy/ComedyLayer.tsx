/**
 * Comedy on screen, mounted once over the world (`docs/design/COMEDY.md`
 * §4): the catch cam, the choice sheet, the chips and Clip it. A bit's
 * lines go through the HUD's own speech layer, which reads this layer's
 * store, so a joke and an ordinary line land in the same bubbles.
 *
 * While the camera is on a face and while the choice is open, the HUD dims
 * where it stands. A tap on a resting key nudges the sheet (`restingKeys.ts`).
 *
 * Dev builds only: `?comedy=<bit id>` plays that Wave 1 bit through the
 * real engine a moment after the flat opens (`harness.ts`); `&pace=3` plays
 * it three times slower for review shots.
 */

import { useEffect } from 'react';
import { CatchCam } from './CatchCam.tsx';
import { ChoiceSheet } from './ChoiceSheet.tsx';
import { ClipIt } from './ClipIt.tsx';
import { ConsequenceChips } from './ConsequenceChips.tsx';
import { NeverSmooth } from '../motto/NeverSmooth.tsx';
import { followComedy } from './feed.ts';
import { useRestingKeys } from './restingKeys.ts';
import { stopComedy } from './stage.ts';
import { useCardOwed } from './cardOwed.ts';
import { useWalking } from '../input/walking.ts';
import { useComedyView } from './useComedyView.ts';

/** How long after the flat opens the harness stages its bit. */
const HARNESS_DELAY_MS = 2500;

/** Longer than anybody walks without letting go: it goes when he does. */
const ASKING_MS = 600_000;

export function ComedyLayer(): React.JSX.Element {
  useStandDown();
  useRestingKeys();
  useAskedAgain();
  useHarness();
  useEffect(() => {
    /* A harness run owns the stage: the flat's own bits wait until it is gone. */
    const unfollow = harnessBit() === null ? followComedy() : () => undefined;
    return () => {
      unfollow();
      stopComedy();
    };
  }, []);
  return (
    <>
      <CatchCam />
      <ConsequenceChips />
      <ChoiceSheet />
      <ClipIt />
      <NeverSmooth />
    </>
  );
}

/**
 * A question waiting until he stops walking: whoever asks it keeps their line over
 * their head, so he knows he is wanted and by whom.
 */
function useAskedAgain(): void {
  const asker = useComedyView((s) => s.choice?.asker ?? null);
  const walking = useWalking((s) => s.walking);
  useEffect(() => {
    if (asker === null || !walking) return;
    const { say, unsay } = useComedyView.getState();
    const id = say(asker.who, asker.line, asker.tone, ASKING_MS);
    return () => {
      unsay(id);
    };
  }, [asker, walking]);
}

/** Dims the HUD in place while a bit has the room (`hud.module.css`). */
function useStandDown(): void {
  const staged = useComedyView((s) => s.catchCam !== null);
  const owed = useCardOwed();
  useEffect(() => {
    if (!staged && !owed) return;
    const root = document.documentElement;
    root.dataset.comedyStaged = '';
    return () => {
      delete root.dataset.comedyStaged;
    };
  }, [staged, owed]);
}

/** The bit `?comedy=` asks for, in a dev build; null otherwise. */
function harnessBit(): string | null {
  if (!import.meta.env.DEV) return null;
  return new URLSearchParams(window.location.search).get('comedy');
}

function useHarness(): void {
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const bitId = harnessBit();
    const pace = Math.min(5, Math.max(1, Number(query.get('pace') ?? '1') || 1));
    if (bitId === null) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void import('./harness.ts').then(({ stageHarnessBit }) => {
        if (!cancelled) stageHarnessBit(bitId, pace);
      });
    }, HARNESS_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);
}
