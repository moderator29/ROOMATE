/**
 * The mission in hand, opened from its pill: whose it is, why, every step
 * with the ones behind him ticked, what it pays, and the one thing to do
 * next. When the next thing is a place, the gold key shows him the way.
 *
 * Leaving is honest about what it does: the mission goes back to its own
 * start and waits there, and nothing it already cost comes back.
 */

import { CHAPTERS, storyLine } from '@roomate/content';
import { currentObjective, missionById } from '@roomate/sim';
import { Price } from '../../kit/index.ts';
import { Button, RaccoonMark, Sheet, cx, vars } from '../../ui/index.ts';
import { Check } from '../../ui/icons/index.ts';
import { useHudSlot } from '../../hud/hudSlots.ts';
import { useProfile } from '../../state/profile.ts';
import { useStorySave } from '../../state/storySave.ts';
import { useToasts } from '../../state/toasts.ts';
import { objectiveWords } from './objectiveWords.ts';
import { useStoryRunner } from './runner.ts';
import { hideWay, showWay } from './way.ts';
import styles from './missions.module.css';

export interface StorySheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function StorySheet({ open, onClose }: StorySheetProps): React.JSX.Element | null {
  const story = useStorySave((s) => s.story);
  const player = useProfile((s) => s.characterId);
  const abandon = useStoryRunner((s) => s.abandon);
  /* The corner's small map is there exactly while a way is set. */
  const shown = useHudSlot('map') !== null;
  const mission = story.active === null ? undefined : missionById(CHAPTERS, story.active.id);
  const step = story.active?.step ?? 0;
  const objective = currentObjective(story, CHAPTERS);

  return (
    <Sheet
      open={open && mission !== undefined}
      title={mission?.title ?? storyLine('kicker')}
      onClose={onClose}
      testId="story-sheet"
    >
      {mission === undefined ? null : (
        <div className={styles.sheet}>
          <div className={styles.sheetWhy}>
            <span className={styles.sheetCast}>
              {mission.cast.map((who) => (
                <RaccoonMark key={who} characterId={who} size={48} />
              ))}
            </span>
            <span>
              <span className={styles.sheetKicker}>
                {storyLine('chapter', { number: mission.chapter })}
              </span>
              <span className={styles.sheetContext}>{mission.context}</span>
            </span>
          </div>
          <ol className={styles.steps}>
            {mission.objectives.map((one, i) => (
              <li
                key={one.id}
                className={cx(
                  styles.step,
                  i < step && styles.stepDone,
                  i === step && styles.stepNow,
                )}
                style={vars({ '--i': String(i + 1) })}
                aria-current={i === step ? 'step' : undefined}
              >
                <span className={styles.stepMark} aria-hidden="true">
                  {i < step ? <Check size={16} strokeWidth={3} /> : i + 1}
                </span>
                {objectiveWords(one, player)}
              </li>
            ))}
          </ol>
          {mission.rewardMinor > 0 ? (
            <p className={styles.sheetPays}>
              {storyLine('pays')}
              <Price amountMinor={mission.rewardMinor} />
            </p>
          ) : null}
          {objective?.kind === 'arrive' ? (
            <Button
              variant={shown ? 'secondary' : 'gold'}
              size="l"
              block
              onClick={() => {
                onClose();
                if (shown) hideWay();
                else showWay(objective.place);
              }}
              testId="story-way"
            >
              {storyLine(shown ? 'hideWay' : 'showWay')}
            </Button>
          ) : null}
          {mission.abandonable ? (
            <Button
              variant="ghost"
              block
              onClick={() => {
                if (abandon()) {
                  if (shown) hideWay();
                  useToasts
                    .getState()
                    .push(storyLine(mission.quiet === true ? 'letGo' : 'abandoned'));
                  onClose();
                }
              }}
              testId="story-abandon"
            >
              {storyLine('abandon')}
            </Button>
          ) : null}
        </div>
      )}
    </Sheet>
  );
}
