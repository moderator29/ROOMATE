import type { ReactNode } from 'react';
import { TriangleAlert } from 'lucide-react';
import { NEEDS, SHELL_COPY } from '@roomate/content';
import { cx } from './cx.ts';
import { vars } from './style.ts';
import styles from './NeedBar.module.css';

export type NeedTone = 'health' | 'hunger' | 'sanity' | 'energy';

/** The colour each need is drawn in, full bar or folded chip. */
export const NEED_COLOUR: Readonly<Record<NeedTone, string>> = {
  health: 'var(--c-coral)',
  hunger: 'var(--c-gold)',
  sanity: 'var(--c-sky-bar)',
  energy: 'var(--c-jade)',
};

/**
 * How bad a need is. The two edges are the simulation's own: `complainBelow`
 * is where the raccoon starts complaining and `criticalBelow` is where the
 * need begins costing the player sanity every hour. A bar that is about to
 * cost something has to look different before it does, so the bar reads
 * those numbers rather than inventing its own.
 */
export type NeedLevel = 'ok' | 'low' | 'empty';

export const NEED_LOW = NEEDS.complainBelow / 100;
export const NEED_CRITICAL = NEEDS.criticalBelow / 100;

export function needLevel(value: number): NeedLevel {
  if (value <= NEED_CRITICAL) return 'empty';
  if (value <= NEED_LOW) return 'low';
  return 'ok';
}

const LEVEL_WORD: Record<NeedLevel, string> = {
  ok: '',
  low: SHELL_COPY['need.low'],
  empty: SHELL_COPY['need.empty'],
};

export interface NeedBarProps {
  readonly label: string;
  /** 0 to 1. */
  readonly value: number;
  readonly tone: NeedTone;
  readonly icon: ReactNode;
  readonly testId?: string;
}

/**
 * One labelled need: dark track, bright fill, and three states the player
 * can tell apart without hearing the sound or seeing the pulse. Low turns
 * the fill amber and puts a warning mark beside the word; empty turns it
 * red, breathes slowly, and says so to a screen reader. The mark is there
 * because colour alone fails high contrast and fails colour blindness, and
 * the word is there because the pulse is gone under reduced motion.
 */
export function NeedBar({ label, value, tone, icon, testId }: NeedBarProps): React.JSX.Element {
  const clamped = Math.min(1, Math.max(0, value));
  const percent = Math.round(clamped * 100);
  const level = needLevel(clamped);
  const word = LEVEL_WORD[level];

  return (
    <div
      className={cx(
        styles.need,
        level === 'low' && styles.low,
        level === 'empty' && styles.critical,
      )}
      data-level={level}
      style={vars({ '--need-colour': NEED_COLOUR[tone] })}
      data-testid={testId}
    >
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.label}>{label}</span>
      {/*
       * The warning mark is a sibling of the word rather than part of it,
       * because on a phone held sideways the word is hidden and the mark is
       * the only signal left that does not depend on colour or on motion.
       */}
      {level === 'ok' ? null : (
        <TriangleAlert className={styles.warnMark} size={12} strokeWidth={3} aria-hidden />
      )}
      <div
        className={styles.track}
        role="progressbar"
        aria-label={word === '' ? label : `${label}, ${word}`}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
