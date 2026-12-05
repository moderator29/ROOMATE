/**
 * Reading the welcome journey: which step is live, and where Play should go.
 *
 * The progress itself lives in the profile store, so it survives a reload and
 * a returning player never sees the tour twice.
 */

import { useProfile } from './profile.ts';
import { nextWelcomeStep, type WelcomeStep } from './welcomeSteps.ts';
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
 * Where a Play button belongs: the tour while it is running, character
 * creation for a player who skipped it before naming a raccoon, else the flat.
 */
export function useStartRoute(): Route {
  const created = useProfile((s) => s.created);
  const step = useWelcomeStep();
  if (step !== null && step.phase === 'shell') return 'welcome';
  if (!created) return 'create';
  return 'play';
}
