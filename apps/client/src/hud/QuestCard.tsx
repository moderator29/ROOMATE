/**
 * The Current Quest card, bottom left on the board, wired to the simulation.
 *
 * The card itself is the shared one in `apps/client/src/ui`; this is the
 * piece that knows which quest is open and how far along it is.
 */

import { QuestCard as QuestCardView, useIsWide } from '../ui/index.ts';
import { useGameStore } from '../game/store.ts';

export function QuestCard(): React.JSX.Element | null {
  const quest = useGameStore((s) => s.quest);
  const progress = useGameStore((s) => s.questProgress);
  // The bar is the first thing to go on a phone: the card is furniture
  // around the flat, and the flat is the game.
  const wide = useIsWide();
  if (!quest) return null;

  return (
    <QuestCardView
      name={quest.title}
      condition={quest.condition}
      {...(wide ? { progress } : {})}
      testId="quest-card"
    />
  );
}
