/**
 * The game's own confrontation card over a take, on the take's clock: up
 * when the landlord is in, the answer the thumb taps, the game's own
 * outcome for it, and gone when Done is tapped. The card is the game's
 * component with the game's words; nothing here writes a line of its own.
 */

import { useMemo } from 'react';
import { EVICTION_NOTICE, formatCoinsFull, type TakeConfrontation } from '@roomate/content';
import type { ChoiceOffer } from '@roomate/sim';
import { Confrontation } from '../screens/confrontation/Confrontation.tsx';
import { useFilmFrame } from '../film1/clock.ts';

function nothing(): void {
  /* The thumb on the glass is the film's; the card only shows the press. */
}

export function TakeConfrontationCard({
  card,
  rentInJarMinor,
}: {
  readonly card: TakeConfrontation;
  /** What the jar holds, so "pay" is offered as the game would offer it. */
  readonly rentInJarMinor: number;
}): React.JSX.Element | null {
  const t = useFilmFrame() / 30;
  const offers = useMemo<readonly ChoiceOffer[]>(
    () =>
      EVICTION_NOTICE.choices.map((choice, i) => {
        const short = card.owedMinor - rentInJarMinor;
        const pays = choice.requires === 'can-settle-arrears';
        return {
          choice,
          index: i + 1,
          enabled: !pays || short <= 0,
          hint: pays ? formatCoinsFull(short > 0 ? short : card.owedMinor) : '',
        };
      }),
    [card.owedMinor, rentInJarMinor],
  );
  if (t < card.from || t >= card.doneAt) return null;
  const chosen = EVICTION_NOTICE.choices.find((choice) => choice.id === card.answer);
  const outcome =
    t < card.answerAt + 0.25 || chosen === undefined
      ? null
      : (chosen.failure?.outcome ?? chosen.outcome);
  return (
    <Confrontation
      def={EVICTION_NOTICE}
      offers={offers}
      owedMinor={card.owedMinor}
      outcome={outcome}
      refusal={null}
      onChoose={nothing}
      onDismiss={nothing}
    />
  );
}
