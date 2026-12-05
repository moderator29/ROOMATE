/**
 * The action button, bottom right, and the verb sheet behind it.
 *
 * It shows the nearest thing in reach and its first verb. Tapping runs that
 * verb when it is the only one; where an object offers several, it opens a
 * short sheet instead. While a timed action runs, the button becomes a
 * progress ring with a cancel.
 */

import { useState } from 'react';
import { Hand, X } from 'lucide-react';
import { VERB_LABEL, objectLabel, type InteractionVerb } from '@roomate/content';
import { tap } from '../ui/haptics.ts';
import { cx } from '../ui/cx.ts';
import { ProgressRing } from './ProgressRing.tsx';
import { Sheet } from './Sheet.tsx';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import styles from './hud.module.css';

export interface ActionPromptProps {
  readonly game: GameApi;
}

export function ActionPrompt({ game }: ActionPromptProps): React.JSX.Element | null {
  const nearby = useGameStore((s) => s.nearby);
  const action = useGameStore((s) => s.action);
  const [sheetOpen, setSheetOpen] = useState(false);

  if (action) {
    return (
      <div className={cx(styles.card, styles.running)} data-testid="action-running">
        <ProgressRing value={action.progress} label={action.label} />
        <span className={styles.runningLabel}>{action.label}</span>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => {
            tap();
            game.cancelAction();
          }}
          aria-label="Stop"
          data-testid="action-cancel"
        >
          <X size={20} aria-hidden />
        </button>
      </div>
    );
  }

  const target = nearby[0];
  if (!target) return null;
  const first = target.interactions[0];
  if (!first) return null;
  const name = objectLabel(target.kind);

  const run = (verb: InteractionVerb): void => {
    tap();
    game.interact(target.objectId, verb);
  };

  return (
    <>
      <button
        type="button"
        className={styles.actionButton}
        data-testid="action-button"
        onClick={() => {
          if (target.interactions.length > 1) {
            setSheetOpen(true);
            return;
          }
          run(first.verb);
        }}
      >
        <Hand size={20} aria-hidden />
        <span>
          {first.tag}
          {name === undefined ? null : <span className={styles.actionSub}>{name}</span>}
        </span>
      </button>

      <Sheet
        open={sheetOpen}
        title={name ?? VERB_LABEL[first.verb]}
        line="What are you doing with it?"
        onClose={() => {
          setSheetOpen(false);
        }}
        testId="verb-sheet"
      >
        {target.interactions.map((def, index) => (
          <button
            key={def.id}
            type="button"
            className={styles.choice}
            style={{ animationDelay: `${index * 30}ms` }}
            onClick={() => {
              setSheetOpen(false);
              run(def.verb);
            }}
          >
            <span className={styles.choiceNumber}>{index + 1}</span>
            <span>
              <strong>{def.tag}</strong>
              <br />
              {def.label}
            </span>
          </button>
        ))}
      </Sheet>
    </>
  );
}
