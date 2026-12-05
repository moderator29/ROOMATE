import { useEffect, useRef } from 'react';
import { t } from '@roomate/content';
import { CoachMark, type CoachAnchor } from '../ui/index.ts';
import { useGameStore } from '../game/store.ts';
import { useProfile } from '../state/profile.ts';
import { useWelcomeStep } from '../state/welcome.ts';
import {
  welcomeStepNumber,
  WELCOME_STEP_COUNT,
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
  quest: 'centre',
  interface: 'topCentre',
  freeplay: 'centre',
};

export interface FlatCoachProps {
  /** The pause menu hides the tour: one thing on screen at a time. */
  readonly paused: boolean;
}

/**
 * The last six steps of the welcome journey, taught in the flat.
 *
 * Movement and interaction clear themselves by being done, which is the whole
 * point: the player learns the stick by walking through a door, not by reading
 * about it. The rest is one card at a time, beside the thing it describes,
 * and the quest card waits until there is actually a quest to point at.
 */
export function FlatCoach({ paused }: FlatCoachProps): React.JSX.Element | null {
  const step = useWelcomeStep();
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

  const live = step !== null && step.phase === 'flat' ? step : null;

  useEffect(() => {
    if (live?.id !== 'move') return;
    const spawn = spawnRoom.current;
    if (spawn !== null && roomName !== null && roomName !== spawn) complete('move');
  }, [live, roomName, complete]);

  useEffect(() => {
    if (live?.id !== 'interact') return;
    if (action !== null) complete('interact');
  }, [live, action, complete]);

  if (live === null || paused) return null;
  // Nothing to point at yet. The step waits rather than teaching in the dark.
  if (live.id === 'quest' && quest === null) return null;

  const onAction =
    live.action === null
      ? undefined
      : (): void => {
          complete(live.id);
          if (live.id === 'freeplay') push(t('welcome.done.toast'), 'success');
        };

  return (
    <CoachMark
      title={t(live.title)}
      line={t(live.line)}
      anchor={ANCHORS[live.id]}
      {...(live.action === null ? {} : { actionLabel: t(live.action) })}
      {...(onAction === undefined ? {} : { onAction })}
      skipLabel={t('welcome.skip')}
      onSkip={() => {
        skipWelcome();
        push(t('welcome.skip.toast'));
      }}
      stepNumber={welcomeStepNumber(live.id)}
      stepCount={WELCOME_STEP_COUNT}
      progressLabel={t('welcome.progress')}
      testId="flat-coach"
    />
  );
}
