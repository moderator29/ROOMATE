/**
 * The mission in hand, opened from its pill: what it is, why, what is
 * next, and — when the mission allows it — the way to put it down.
 *
 * Leaving is honest about what it does: the mission goes back to its own
 * start and waits there, and nothing it already cost comes back.
 */

import { CHAPTERS, getCharacter, storyLine } from '@roomate/content';
import { currentObjective, missionById, talkTarget } from '@roomate/sim';
import { Button, Sheet } from '../../ui/index.ts';
import { useProfile } from '../../state/profile.ts';
import { useStorySave } from '../../state/storySave.ts';
import { useToasts } from '../../state/toasts.ts';
import { useStoryRunner } from './runner.ts';
import { useHudSlot } from '../../hud/hudSlots.ts';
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
  const objective = currentObjective(story, CHAPTERS);
  const who = objective === null ? null : talkTarget(objective, player);
  const label =
    objective === null
      ? ''
      : objective.label.replace('{name}', who === null ? '' : getCharacter(who).name);

  return (
    <Sheet
      open={open && mission !== undefined}
      title={mission?.title ?? storyLine('kicker')}
      onClose={onClose}
      testId="story-sheet"
    >
      {mission === undefined ? null : (
        <div className={styles.sheet}>
          <p className={styles.sheetKicker}>{storyLine('chapter', { number: mission.chapter })}</p>
          <p className={styles.sheetContext}>{mission.context}</p>
          <p className={styles.sheetKicker}>{storyLine('objective')}</p>
          <p className={styles.sheetObjective}>{label}</p>
          {objective?.kind === 'arrive' ? (
            <Button
              variant={shown ? 'secondary' : 'primary'}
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
              size="m"
              onClick={() => {
                if (abandon()) {
                  useToasts.getState().push(storyLine('abandoned'));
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
