/**
 * Your move (`docs/design/COMEDY.md` §3.2, §4): the best moment in a story.
 *
 * Up to four answers, each a whole sentence with its tone (honest, funny,
 * sneaky, generous...) as the mark beside it. Any more wait behind one last
 * key. Pick one and the card leaves at once, so the scene plays on.
 */

import { useState } from 'react';
import { t, type ChoiceKind } from '@roomate/content';
import {
  Camera,
  ChefHat,
  ChevronDown,
  Drama,
  Ear,
  Footprints,
  HandHeart,
  Signpost,
  Megaphone,
  Users,
  Wind,
  type IconComponent,
} from '../ui/icons/index.ts';
import { tap } from '../ui/index.ts';
import { MoveAnswer, MoveCard } from './MoveCard.tsx';
import { answer } from './stage.ts';
import { useComedyView } from './useComedyView.ts';
import styles from './choice.module.css';

const ICON: Readonly<Record<ChoiceKind, IconComponent>> = {
  'own-it': HandHeart,
  excuse: Drama,
  blame: Signpost,
  run: Footprints,
  amends: ChefHat,
  confront: Megaphone,
  film: Camera,
  snitch: Ear,
  'join-in': Users,
  'let-go': Wind,
};

/** How many answers stand on the card before the rest go behind one key. */
const SHOWN = 4;

export function ChoiceSheet(): React.JSX.Element | null {
  const choice = useComedyView((s) => s.choice);
  const answerIn = useComedyView((s) => s.answerIn);
  /* Which run he has asked for every answer of: a new scene starts folded. */
  const [unfolded, setUnfolded] = useState<string | null>(null);

  if (choice === null) return null;
  const { options, runId, title, patient } = choice;
  const shown = unfolded === runId ? options : options.slice(0, SHOWN);
  const ask = t('comedy.choice.label');
  return (
    <MoveCard
      title={title === '' ? ask : title}
      label={ask}
      aside={
        patient === true ? null : (
          <span className={styles.wait} data-testid="comedy-answer-in">
            {answerIn === null ? ask : t('comedy.choice.wait', { seconds: answerIn })}
          </span>
        )
      }
      testId="comedy-choice"
    >
      <ul className={styles.answers}>
        {shown.map((option, index) => (
          <MoveAnswer
            key={option.kind}
            icon={ICON[option.kind]}
            label={option.label}
            spoken={`${option.label} ${t(`comedy.way.${option.kind}`)}.`}
            index={index % SHOWN}
            onPick={() => {
              answer(option.kind);
            }}
            testId={`comedy-answer-${option.kind}`}
          />
        ))}
        {shown.length === options.length ? null : (
          <MoveAnswer
            icon={ChevronDown}
            label={t('comedy.choice.more')}
            index={SHOWN}
            quiet
            onPick={() => {
              tap();
              setUnfolded(runId);
            }}
            testId="comedy-answer-more"
          />
        )}
      </ul>
    </MoveCard>
  );
}
