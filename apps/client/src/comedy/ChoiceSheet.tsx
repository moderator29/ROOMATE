/**
 * The five-way choice, from the right edge (`docs/design/COMEDY.md` §3.2,
 * §4). It is drawn like the main menu's stack on the identity board: one
 * row per answer, an icon tile, the answer, and under it which of the five
 * ways it is: honest, funny, sneaky, physical, generous, or for the one
 * wronged, the five turned round. Pick one and the sheet leaves at once,
 * so the scene plays on. Nothing sits in the middle of the screen.
 */

import { useEffect, useLayoutEffect, useRef } from 'react';
import { t, type ChoiceKind } from '@roomate/content';
import {
  Camera,
  ChefHat,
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
import { useInputHold } from '../input/useInputHold.ts';
import { prefersReducedMotion, vars } from '../ui/index.ts';
import { motionMs } from '../ui/motion.ts';
import { answer } from './stage.ts';
import { useComedyView } from './useComedyView.ts';
import styles from './comedy.module.css';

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

export function ChoiceSheet(): React.JSX.Element | null {
  const choice = useComedyView((s) => s.choice);
  const sheet = useRef<HTMLElement | null>(null);
  const answerIn = useComedyView((s) => s.answerIn);
  const nudges = useComedyView((s) => s.nudges);
  const open = choice !== null;
  /* The stick rests while an answer is owed, by the one owner of rest. */
  useInputHold(open);

  /* Tells the speech layer how much of the right edge the sheet takes. */
  useLayoutEffect(() => {
    const element = sheet.current;
    if (!open || element === null) return;
    const root = document.documentElement;
    const taken = window.innerWidth - element.getBoundingClientRect().left;
    root.dataset['comedySheet'] = '';
    root.style.setProperty('--comedy-sheet', `${String(Math.round(taken))}px`);
    root.style.setProperty('--comedy-sheet-height', `${String(element.offsetHeight)}px`);
    return () => {
      delete root.dataset['comedySheet'];
      root.style.removeProperty('--comedy-sheet-height');
      root.style.removeProperty('--comedy-sheet');
    };
  }, [open]);

  /* A press on a resting key: the sheet lifts and settles, once. */
  const answered = useRef(nudges);
  useEffect(() => {
    if (nudges === answered.current) return;
    answered.current = nudges;
    if (prefersReducedMotion()) return;
    sheet.current?.animate([{ translate: '0 0' }, { translate: '0 -8px' }, { translate: '0 0' }], {
      duration: motionMs('--motion-enter'),
      easing: 'ease-out',
    });
  }, [nudges]);

  if (choice === null) return null;
  return (
    <section
      ref={sheet}
      className={styles.sheet}
      aria-label={t('comedy.choice.label')}
      data-testid="comedy-choice"
    >
      <header className={styles.sheetHead}>
        <span className={styles.kicker} data-testid="comedy-answer-in">
          {answerIn === null
            ? t('comedy.choice.label')
            : t('comedy.choice.wait', { seconds: answerIn })}
        </span>
        {choice.title === '' ? null : <h2 className={styles.ask}>{choice.title}</h2>}
      </header>
      <ul className={styles.answers}>
        {choice.options.map((option, index) => {
          const Icon = ICON[option.kind];
          return (
            <li key={option.kind} style={vars({ '--i': String(index) })}>
              <button
                type="button"
                className={styles.answer}
                onClick={() => {
                  answer(option.kind);
                }}
                data-testid={`comedy-answer-${option.kind}`}
              >
                <span className={styles.answerIcon} aria-hidden>
                  <Icon size={18} />
                </span>
                <span className={styles.answerText}>
                  <span className={styles.answerLabel}>{option.label}</span>
                  <span className={styles.answerWay}>{t(`comedy.way.${option.kind}`)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
