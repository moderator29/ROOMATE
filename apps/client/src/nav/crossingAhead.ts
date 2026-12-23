/** The crossing he is coming up to, and what the light there says this moment. */

import { GUIDE_CROSSING } from '@roomate/content';
import { crossingSays, type CrossingSays, type GuideStep } from '@roomate/sim';
import { guideNow, useGuide } from './guideStore.ts';
import { signalNow } from './signalClock.ts';

/** He is still at the kerb until he is this far past it. */
const PAST_KERB_M = 0.4;

export interface CrossingAhead {
  readonly step: GuideStep;
  readonly says: CrossingSays;
  /** Metres to the kerb; a little under nothing while he stands at it. */
  readonly inM: number;
}

export function crossingAhead(): CrossingAhead | null {
  const { steps } = useGuide.getState();
  const along = guideNow.following?.along;
  if (along === undefined) return null;
  const step = steps.find(
    (candidate) =>
      candidate.say === 'cross' &&
      candidate.along > along - PAST_KERB_M &&
      candidate.along <= along + GUIDE_CROSSING.sayWithinM,
  );
  if (step === undefined) return null;
  return { step, says: crossingSays(step.junction, signalNow()), inM: step.along - along };
}
