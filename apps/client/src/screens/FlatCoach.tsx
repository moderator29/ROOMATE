import { useEffect, useRef } from 'react';
import { t } from '@roomate/content';
import { CoachMark, type CoachAnchor } from '../ui/index.ts';
import { useGameStore } from '../game/store.ts';
import { useProfile } from '../state/profile.ts';
import { useFlatCoachStep } from '../state/welcome.ts';
import { FLAT_STEP_COUNT, flatStepNumber, type WelcomeStepId } from '../state/welcomeSteps.ts';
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

export interface FlatCoachProps {
  /** The pause menu hides the tour: one thing on screen at a time. */
  readonly paused: boolean;
}

/**
 * The six steps of the welcome journey that are taught in the flat.
 *
 * Movement and interaction clear themselves by being done, which is the whole
 * point: the player learns the stick by walking through a door, not by reading
 * about it. The rest is one card at a time, beside the thing it describes,
 * and the quest card waits until there is actually a quest to point at.
 */
export function FlatCoach({ paused }: FlatCoachProps): React.JSX.Element | null {
  const step = useFlatCoachStep();
  const complete = useProfile((s) => s.completeWelcomeStep);
  const skipWelcome = useProfile((s) => s.skipWelcome);
  const push = useToasts((s) => s.push);

  const roomName = useGameStore((s) => s.roomName);
  const action = useGameStore((s) => s.action);
  const quest = useGameStore((s) => s.quest);

  /** The room the player spawned in, so leaving it counts as having moved. */
  const spawnRoom = useRef<string | null>(null);
  useEffect(() => {
    if (spawnRoom.current === null && roomName !== null) spawnRoom.current = roomName;
  }, [roomName]);

  useEffect(() => {
    if (step?.id !== 'move') return;
    const spawn = spawnRoom.current;
    if (spawn !== null && roomName !== null && roomName !== spawn) complete('move');
  }, [step, roomName, complete]);

  useEffect(() => {
    if (step?.id !== 'interact') return;
    if (action !== null) complete('interact');
  }, [step, action, complete]);

  if (step === null || paused) return null;
  // Nothing to point at yet. The step waits rather than teaching in the dark.
  if (step.id === 'quest' && quest === null) return null;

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
    />
  );
}
