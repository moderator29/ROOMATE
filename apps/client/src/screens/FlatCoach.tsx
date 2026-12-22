import { useEffect, useState } from 'react';
import { TOUR, t } from '@roomate/content';
import { CoachMark, type CoachAnchor } from '../ui/index.ts';
import { useProfile } from '../state/profile.ts';
import { useTourCard } from '../state/tourCard.ts';
import {
  FLAT_STEPS,
  FLAT_STEP_COUNT,
  flatStepNumber,
  type WelcomeStepId,
} from '../state/welcomeSteps.ts';
import { useToasts } from '../state/toasts.ts';

/** Which control each in-flat step points at. */
const ANCHORS: Readonly<Record<WelcomeStepId, CoachAnchor>> = {
  hello: 'centre',
  account: 'centre',
  character: 'centre',
  world: 'centre',
  household: 'centre',
  move: 'joystick',
  interact: 'actions',
  needs: 'needs',
  quest: 'quest',
  interface: 'pause',
  freeplay: 'centre',
};

/** Pressing the thing a card points at is doing what it asks. */
const CONTROLS: Readonly<Partial<Record<WelcomeStepId, string>>> = {
  needs: 'hud-status-toggle',
  quest: 'quest-card',
  interface: 'pause-button',
};

/** The card that is up, and for a moment the one that has just gone, on its way out. */
function useLeaving(card: WelcomeStepId | null): WelcomeStepId | null {
  const [shown, setShown] = useState(card);
  useEffect(() => {
    if (card !== null) {
      setShown(card);
      return;
    }
    const gone = window.setTimeout(() => {
      setShown(null);
    }, TOUR.leaveMs);
    return () => {
      window.clearTimeout(gone);
    };
  }, [card]);
  return card ?? shown;
}

export interface FlatCoachProps {
  /** The pause menu hides the tour: one thing on screen at a time. */
  readonly paused: boolean;
}

/**
 * The six steps of the welcome journey that are taught in the flat.
 *
 * Movement and interaction clear themselves by being done, which is the whole
 * point: the player learns the stick by walking, not by reading about it. The
 * game says when they have, and which card is up at all (`game/tour.ts`). The
 * rest is one card at a time, beside the thing it describes.
 */
export function FlatCoach({ paused }: FlatCoachProps): React.JSX.Element | null {
  const card = useTourCard((s) => s.card);
  const shown = useLeaving(card);
  const step = FLAT_STEPS.find(({ id }) => id === shown) ?? null;
  const complete = useProfile((s) => s.completeWelcomeStep);
  const skipWelcome = useProfile((s) => s.skipWelcome);
  const push = useToasts((s) => s.push);

  useEffect(() => {
    const control = card === null ? undefined : CONTROLS[card];
    if (card === null || control === undefined) return;
    const press = (event: MouseEvent): void => {
      const on = event.target instanceof Element ? event.target : null;
      if (on?.closest(`[data-testid="${control}"]`)) complete(card);
    };
    document.addEventListener('click', press, true);
    return () => {
      document.removeEventListener('click', press, true);
    };
  }, [card, complete]);

  if (step === null || paused) return null;

  const onAction =
    step.action === null
      ? undefined
      : (): void => {
          complete(step.id);
          if (step.id === 'freeplay') push(t('welcome.done.toast'), 'success');
        };

  return (
    <CoachMark
      title={t(step.title)}
      line={t(step.line)}
      anchor={ANCHORS[step.id]}
      {...(step.action === null ? {} : { actionLabel: t(step.action) })}
      {...(onAction === undefined ? {} : { onAction })}
      skipLabel={t('welcome.skip')}
      onSkip={() => {
        skipWelcome();
        push(t('welcome.skip.toast'));
      }}
      stepNumber={flatStepNumber(step.id)}
      stepCount={FLAT_STEP_COUNT}
      progressLabel={t('welcome.progress')}
      testId="flat-coach"
      leaving={card === null}
    />
  );
}
