/**
 * "Show me the way", under the story's line when a new step sends him
 * somewhere. While it stands it is the one gold key: the action key goes
 * quiet (`data-errand` on the page). It goes when he takes it, when he is on
 * his way, or after a while by itself; the mission's own card keeps it.
 */

import { useEffect, useState } from 'react';
import { CHAPTERS, storyLine } from '@roomate/content';
import { currentObjective } from '@roomate/sim';
import { Button } from '../../ui/index.ts';
import { useHudSlot } from '../../hud/hudSlots.ts';
import { useStorySave } from '../../state/storySave.ts';
import { showWay } from './way.ts';
import styles from './missions.module.css';

/** How long it stands unanswered. */
const STANDS_MS = 20_000;

/** The steps already pointed at on this visit. */
const pointed = new Set<string>();

export function StoryWay(): React.JSX.Element | null {
  const story = useStorySave((s) => s.story);
  const guided = useHudSlot('map') !== null;
  const objective = currentObjective(story, CHAPTERS);
  const step =
    objective?.kind === 'arrive' && story.active !== null
      ? `${story.active.id}:${objective.id}`
      : null;
  const [gone, setGone] = useState<string | null>(null);
  const standing = step !== null && gone !== step && !pointed.has(step) && !guided;

  useEffect(() => {
    if (!standing) return;
    const root = document.documentElement;
    root.dataset['errand'] = '';
    const timer = window.setTimeout(() => {
      pointed.add(step);
      setGone(step);
    }, STANDS_MS);
    return () => {
      delete root.dataset['errand'];
      window.clearTimeout(timer);
    };
  }, [standing, step]);

  if (!standing || objective?.kind !== 'arrive') return null;
  return (
    <div className={styles.way}>
      <Button
        variant="gold"
        onClick={() => {
          pointed.add(step);
          setGone(step);
          showWay(objective.place);
        }}
        testId="errand-way"
      >
        {storyLine('showWay')}
      </Button>
    </div>
  );
}
