/**
 * The story, as one pill in the top-left column.
 *
 * Three states and only one at a time, which is the whole point of a story
 * being a line and not a board:
 *
 * - **Offered**: the next mission, its chapter, and the one gold key. The
 *   only thing on this pill a thumb is invited to press.
 * - **In hand**: the objective in front of the player, and how far along
 *   it is when it counts. Tapping it shows the mission's card, which is
 *   where the decision put off and "leave it for now" live.
 * - **Waiting on the hour**: the next mission, and when the street wakes.
 *
 * Every word on it comes from the simulation's state and content's copy;
 * it never ticks or counts anything itself. When the written story is
 * finished it is gone — never a "coming soon".
 */

import { BookOpen, Moon, Play } from 'lucide-react';
import { CHAPTERS, clockLabel, getCharacter, storyLine } from '@roomate/content';
import {
  currentObjective,
  missionById,
  nextMission,
  objectiveProgress,
  pendingDecision,
  talkTarget,
  waitingOnHour,
  type StoryState,
} from '@roomate/sim';
import type { ObjectiveDef } from '@roomate/content';
import { cx, feedback } from '../../ui/index.ts';
import { useGameStore } from '../../game/store.ts';
import { useProfile } from '../../state/profile.ts';
import { useStorySave } from '../../state/storySave.ts';
import { useStoryRunner } from './runner.ts';
import styles from './missions.module.css';

export interface StoryCardProps {
  /** Open the mission's own card. */
  readonly onOpen: () => void;
}

function objectiveWords(
  objective: ObjectiveDef,
  player: ReturnType<typeof useProfile.getState>['characterId'],
): string {
  if (objective.kind !== 'talk') return objective.label;
  const who = talkTarget(objective, player);
  return objective.label.replace('{name}', who === null ? '' : getCharacter(who).name);
}

/** The hour the story's next mission is waiting for, as the clock reads. */
function opensAt(state: StoryState, hour: number): string | null {
  const waiting = waitingOnHour(state, CHAPTERS, hour);
  const from = waiting?.trigger.hours?.[0];
  return from === undefined ? null : clockLabel(from * 60);
}

export function StoryCard({ onOpen }: StoryCardProps): React.JSX.Element | null {
  const story = useStorySave((s) => s.story);
  const player = useProfile((s) => s.characterId);
  const hour = useGameStore((s) => Math.floor(s.clock.minuteOfDay / 60) % 24);
  const begin = useStoryRunner((s) => s.begin);
  const resume = useStoryRunner((s) => s.resume);
  const busy = useStoryRunner((s) => s.queue.length > 0);

  const active = story.active === null ? null : missionById(CHAPTERS, story.active.id);

  if (active !== undefined && active !== null) {
    const objective = currentObjective(story, CHAPTERS);
    const progress = objectiveProgress(story, CHAPTERS);
    const words = objective === null ? active.title : objectiveWords(objective, player);
    const asking = pendingDecision(story, CHAPTERS) !== null || story.active?.opened === false;
    return (
      <button
        type="button"
        className={cx(styles.card, asking && styles.cardAsking)}
        onClick={() => {
          feedback('tap');
          if (asking) resume();
          else onOpen();
        }}
        disabled={busy}
        aria-label={storyLine('aria', { title: active.title, objective: words })}
        data-testid="story-card"
        data-mission={active.id}
        data-step={String(story.active?.step ?? 0)}
      >
        <span className={styles.ring} aria-hidden="true">
          <BookOpen size={16} strokeWidth={2.6} />
        </span>
        <span className={styles.words}>
          <span className={styles.kicker}>{active.title}</span>
          <span className={styles.objective}>{words}</span>
        </span>
        {progress !== null && progress.total > 1 ? (
          <span className={styles.count}>
            {storyLine('progress', { done: progress.done, total: progress.total })}
          </span>
        ) : null}
      </button>
    );
  }

  const offered = nextMission(story, CHAPTERS, hour);
  if (offered !== null) {
    return (
      <button
        type="button"
        className={cx(styles.card, styles.cardOffer)}
        onClick={() => {
          feedback('confirm');
          begin();
        }}
        disabled={busy}
        aria-label={`${storyLine('play')}: ${offered.title}`}
        data-testid="story-offer"
        data-mission={offered.id}
      >
        {/* The one gold key on the pill: the ring itself is the Play. */}
        <span className={cx(styles.ring, styles.ringPlay)} aria-hidden="true">
          <Play size={15} strokeWidth={3} fill="currentColor" />
        </span>
        <span className={styles.words}>
          <span className={styles.kicker}>
            {storyLine('chapter', { number: offered.chapter })}
          </span>
          <span className={styles.objective}>{offered.title}</span>
        </span>
      </button>
    );
  }

  const at = opensAt(story, hour);
  const waiting = waitingOnHour(story, CHAPTERS, hour);
  if (waiting === null || at === null) return null;
  return (
    <div className={cx(styles.card, styles.cardWaiting)} data-testid="story-waiting" role="status">
      <span className={styles.ring} aria-hidden="true">
        <Moon size={16} strokeWidth={2.6} />
      </span>
      <span className={styles.words}>
        <span className={styles.kicker}>{waiting.title}</span>
        <span className={styles.objective}>{storyLine('waitHours', { time: at })}</span>
      </span>
    </div>
  );
}
