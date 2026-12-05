/**
 * The event prompt.
 *
 * The founder's rule is that every random event offers a choice, a
 * consequence and a possible reward, so an event is never a toast: it is a
 * sheet with numbered options, and the outcome it produces is shown before
 * it is dismissed.
 */

import { Button } from '../ui/Button.tsx';
import { tap } from '../ui/haptics.ts';
import { Sheet } from './Sheet.tsx';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import styles from './hud.module.css';

export interface EventSheetProps {
  readonly game: GameApi;
}

export function EventSheet({ game }: EventSheetProps): React.JSX.Element | null {
  const event = useGameStore((s) => s.pendingEvent);
  const outcome = useGameStore((s) => s.eventOutcome);

  if (event) {
    return (
      <Sheet
        open
        title={event.title}
        line={event.line}
        onClose={game.dismissEvent}
        testId="event-sheet"
      >
        {event.choices.map((choice, index) => (
          <button
            key={choice.id}
            type="button"
            className={styles.choice}
            style={{ animationDelay: `${index * 40}ms` }}
            onClick={() => {
              tap();
              game.chooseEventOption(choice.id);
            }}
          >
            <span className={styles.choiceNumber}>{index + 1}</span>
            <span>
              {choice.label}
              {choice.chance === undefined ? null : (
                <>
                  <br />
                  <span className={styles.cardLine}>
                    {Math.round(choice.chance * 100)}% it goes your way.
                  </span>
                </>
              )}
            </span>
          </button>
        ))}
      </Sheet>
    );
  }

  if (outcome !== null) {
    return (
      <Sheet open title="And so" line={outcome} onClose={game.dismissEvent} testId="event-outcome">
        <Button onClick={game.dismissEvent} block testId="event-outcome-ok">
          Get on with it
        </Button>
      </Sheet>
    );
  }

  return null;
}
