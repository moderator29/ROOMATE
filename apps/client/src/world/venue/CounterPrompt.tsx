/**
 * The pill that appears when a raccoon walks up to a counter.
 *
 * Same column as the ways out, because standing at a stall is the same kind
 * of thing as standing at a door: something the thumb does without moving.
 * A shut venue still gets a pill — quiet rather than gold — and it carries
 * the hour it opens, so a player who crossed the district to a closed shop
 * is told why rather than left guessing.
 */

import { ShoppingBasket, Clock } from '../../ui/icons/index.ts';
import { clockLabel, type VenueDef } from '@roomate/content';
import { isOpenAt } from '@roomate/world';
import type { SimClock } from '@roomate/sim';
import { PromptPill } from './PromptPill.tsx';

export interface CounterPromptProps {
  readonly venue: VenueDef | null;
  readonly clock: SimClock;
  readonly onOpen: (venue: VenueDef) => void;
}

export function CounterPrompt({
  venue,
  clock,
  onOpen,
}: CounterPromptProps): React.JSX.Element | null {
  if (venue === null) return null;
  const open = isOpenAt(venue, clock.minuteOfDay);

  return (
    <PromptPill
      icon={
        open ? (
          <ShoppingBasket size={20} strokeWidth={2.6} aria-hidden />
        ) : (
          <Clock size={20} strokeWidth={2.6} aria-hidden />
        )
      }
      label={venue.name}
      note={open ? venue.keeper.name : `Opens at ${clockLabel(venue.hours.opens)}`}
      shut={!open}
      testId="counter-prompt"
      data={{ 'data-venue': venue.id, 'data-open': open ? 'yes' : 'no' }}
      onPress={() => {
        onOpen(venue);
      }}
    />
  );
}
