/**
 * The event prompt.
 *
 * The founder's rule is that every random event offers a choice, a
 * consequence and a possible reward, so an event is never a toast: it is a
 * sheet with numbered options, and the outcome it produces is shown before
 * it is dismissed.
 */

import { formatPercent, t } from '@roomate/content';
import { Button, Sheet, tap } from '../ui/index.ts';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import styles from './hud.module.css';
import { vars } from '../ui/style.ts';

export interface EventSheetProps {
  readonly game: GameApi;
}

export function EventSheet({ game }: EventSheetProps): React.JSX.Element | null {
  const event = useGameStore((s) => s.pendingEvent);
  const outcome = useGameStore((s) => s.eventOutcome);

  if (event) {
    return (
      <Sheet open title={event.title} onClose={game.dismissEvent} testId="event-sheet">
        <p className={styles.sheetLine}>{event.line}</p>
        {event.choices.map((choice, index) => (
          <button
            key={choice.id}
            type="button"
            className={styles.choice}
            style={vars({ '--i': String(index) })}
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
                    {t('hud.event.chance', {
                      chance: formatPercent(choice.chance * 100),
                    })}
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
      <Sheet open title={t('hud.event.heading')} onClose={game.dismissEvent} testId="event-outcome">
        <p className={styles.sheetLine}>{outcome}</p>
        <Button onClick={game.dismissEvent} block testId="event-outcome-ok">
          {t('hud.event.dismiss')}
        </Button>
      </Sheet>
    );
  }

  return null;
}
