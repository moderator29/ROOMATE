/**
 * The confrontation, bound to the flat.
 *
 * Reads the store and calls the seam; it decides nothing. The offers, the
 * amounts and the refusals all arrive already worked out, because what a
 * player can afford is a rule and rules live in `packages/sim`.
 */

import { useEffect } from 'react';
import { playMoment } from '../../audio/index.ts';
import { useGameStore } from '../../game/store.ts';
import type { GameApi } from '../../game/types.ts';
import { Confrontation } from './Confrontation.tsx';

export interface ConfrontationLayerProps {
  readonly game: GameApi;
}

export function ConfrontationLayer({ game }: ConfrontationLayerProps): React.JSX.Element | null {
  const open = useGameStore((s) => s.confrontation);
  const outcome = useGameStore((s) => s.confrontOutcome);
  const refusal = useGameStore((s) => s.confrontRefusal);

  /*
   * The landlord knocks.
   *
   * He is the one caller who arrives at the door rather than being in the
   * flat already, and until now he appeared in silence — a card sliding
   * over a quiet room. The knock is the world, not the card: it plays when
   * the simulation has already decided he is there, and the roommate who
   * catches you at his own shelf gets nothing, because he never left.
   */
  const speaker = open?.def.speaker ?? null;
  useEffect(() => {
    if (speaker === 'landlord') playMoment('door-knocked');
  }, [speaker]);

  if (!open) return null;

  return (
    <Confrontation
      def={open.def}
      offers={open.offers}
      owedMinor={open.owedMinor}
      outcome={outcome}
      refusal={refusal}
      onChoose={game.chooseConfrontation}
      onDismiss={game.dismissConfrontation}
    />
  );
}
