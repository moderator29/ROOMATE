/**
 * The event prompt.
 *
 * The founder's rule is that every random event offers a choice, a
 * consequence and a possible reward, so an event is never a toast: it asks
 * on the same card a scene does, and what came of it is shown on that card
 * before the day goes on.
 */

import { formatPercent, t } from '@roomate/content';
import { ArrowRight, Dices, X } from '../ui/icons/index.ts';
import { tap } from '../ui/index.ts';
import { Button, IconButton } from '../kit/index.ts';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import { MoveAnswer, MoveCard } from '../comedy/MoveCard.tsx';
import styles from '../comedy/choice.module.css';

export interface EventSheetProps {
  readonly game: GameApi;
}

export function EventSheet({ game }: EventSheetProps): React.JSX.Element | null {
  const event = useGameStore((s) => s.pendingEvent);
  const outcome = useGameStore((s) => s.eventOutcome);

  if (event) {
    return (
      <MoveCard
        key={event.defId}
        title={event.title}
        label={event.title}
        aside={
          <IconButton
            icon={X}
            label={t('kit.sheet.close')}
            onClick={game.dismissEvent}
            feedback="close"
          />
        }
        testId="event-sheet"
      >
        <p className={styles.line}>{event.line}</p>
        <ul className={styles.answers}>
          {event.choices.map(({ id, label, chance }, index) => {
            const odds = chance === undefined ? undefined : formatPercent(chance * 100);
            return (
              <MoveAnswer
                key={id}
                icon={odds === undefined ? ArrowRight : Dices}
                label={label}
                spoken={
                  odds === undefined
                    ? undefined
                    : `${label}. ${t('hud.event.chance', { chance: odds })}`
                }
                end={odds}
                index={index}
                onPick={() => {
                  tap();
                  game.chooseEventOption(id);
                }}
                testId={`event-answer-${id}`}
              />
            );
          })}
        </ul>
      </MoveCard>
    );
  }

  if (outcome !== null) {
    return (
      <MoveCard
        title={t('hud.event.heading')}
        label={t('hud.event.heading')}
        testId="event-outcome"
      >
        <p className={styles.line}>{outcome}</p>
        <Button
          variant="primary"
          size="l"
          onClick={game.dismissEvent}
          block
          testId="event-outcome-ok"
        >
          {t('hud.event.dismiss')}
        </Button>
      </MoveCard>
    );
  }

  return null;
}
