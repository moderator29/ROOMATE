/**
 * Reading the welcome journey: which step is live, and where Play should go.
 *
 * The progress itself lives in the profile store, so it survives a reload and
 * a returning player never sees the tour twice.
 */

import { readFlatSave } from './flatSave.ts';
import { useProfile } from './profile.ts';
import { nextWelcomeStep, nextFlatStep, type WelcomeStep } from './welcomeSteps.ts';
import type { Route } from './router.ts';

/** The live step, or null when the player is through or has skipped. */
export function useWelcomeStep(): WelcomeStep | null {
  const welcome = useProfile((s) => s.welcome);
  if (welcome.skipped) return null;
  return nextWelcomeStep(welcome.done);
}

/** True once there is nothing left to teach. */
export function useWelcomeFinished(): boolean {
  return useWelcomeStep() === null;
}

/**
 * The step the flat should be teaching, or null.
 *
 * Only the steps that happen in the flat, and never blocked by a card the
 * player has not read: Play goes straight into the flat now, so the tour's
 * own cards may well be untouched for ever, and the first time somebody
 * walks through a door they should still be told that that is the game.
 */
export function useFlatCoachStep(): WelcomeStep | null {
  const welcome = useProfile((s) => s.welcome);
  if (welcome.skipped) return null;
  return nextFlatStep(welcome.done);
}

/**
 * Where Play goes: into the flat, past one question for somebody new.
 *
 * It used to go to a slideshow of eleven cards, then an account prompt, then
 * a four-step creator, and the raccoon could not take a step until all of it
 * was behind the player. Agency arrived last. The tour is still there and is
 * still worth reading — it is offered from pause — and the creator is on the
 * title screen and in the Den. Neither of them stands in the doorway. Who he
 * is does, once: one tap, and he moves in as that raccoon. Nobody who has made
 * or picked one already (here, or with his account) is asked, and nobody who
 * has a day saved in the flat.
 */
export function useStartRoute(): Route {
  const made = useProfile((s) => s.created);
  return made || readFlatSave() !== null ? 'play' : 'choose';
}
