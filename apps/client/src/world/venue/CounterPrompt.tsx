/**
 * The pill that appears when a raccoon walks up to a counter.
 *
 * Same column as the ways out, because standing at a stall is the same kind
 * of thing as standing at a door: something the thumb does without moving.
 * A shut venue still gets a pill — quiet rather than gold — and it carries
 * the hour it opens, so a player who crossed the district to a closed shop
 * is told why rather than left guessing.
 */

import { ShoppingBasket, Clock } from 'lucide-react';
import { clockLabel, type VenueDef } from '@roomate/content';
import { isOpenAt } from '@roomate/world';
import type { SimClock } from '@roomate/sim';
import { tap } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import styles from './prompt.module.css';

export interface CounterPromptProps {
  readonly venue: VenueDef | null;
  readonly clock: SimClock;
  /** True in the flat, where the action cluster already owns the bottom. */
  readonly raised?: boolean;
  readonly onOpen: (venue: VenueDef) => void;
}

export function CounterPrompt({
  venue,
  clock,
  raised = false,
  onOpen,
}: CounterPromptProps): React.JSX.Element | null {
  if (venue === null) return null;
  const open = isOpenAt(venue, clock.minuteOfDay);

  return (
    <button
      type="button"
      className={cx(styles.prompt, raised && styles.raised, !open && styles.shut)}
      data-testid="counter-prompt"
      data-venue={venue.id}
      data-open={open ? 'yes' : 'no'}
      onClick={() => {
        tap();
        onOpen(venue);
      }}
    >
      <span className={styles.icon}>
        {open ? (
          <ShoppingBasket size={20} strokeWidth={2.6} aria-hidden />
        ) : (
          <Clock size={20} strokeWidth={2.6} aria-hidden />
        )}
      </span>
      <span className={styles.text}>
        <span>{venue.name}</span>
        <span className={styles.note}>
          {open ? venue.keeper.name : `Opens at ${clockLabel(venue.hours.opens)}`}
        </span>
      </span>
    </button>
  );
}
