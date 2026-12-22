/** Your Journey, on the same sheet as every other panel over the flat. */

import { j } from '@roomate/content';
import { Sheet } from '../../ui/index.ts';
import { useProfile } from '../../state/profile.ts';
import { JourneyCard } from './JourneyCard.tsx';
import { useJourney } from './useJourney.ts';

export interface JourneySheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function JourneySheet({ open, onClose }: JourneySheetProps): React.JSX.Element | null {
  const characterId = useProfile((s) => s.characterId);
  const name = useProfile((s) => s.name);
  const view = useJourney();
  if (!view) return null;

  return (
    <Sheet open={open} title={j('journey.title')} onClose={onClose} testId="journey-sheet">
      <JourneyCard
        summary={view.summary}
        characterId={characterId}
        name={name}
        rent={view.rent}
        testId="journey-card"
      />
    </Sheet>
  );
}
