/**
 * The action button, bottom right, and the verb sheet behind it.
 *
 * The button names the nearest thing in reach and its first verb. Tapping
 * runs that verb when it is genuinely the only thing you could do; the
 * moment there is more than one, it opens a sheet of everything around
 * you — every object within reach, each with all of its verbs, nearest
 * object first.
 *
 * It used to list only the nearest object's verbs, which meant standing in
 * the kitchen offered you the fridge and nothing else, while the cooker,
 * counter, sink, cupboard and kettle were all within arm's reach and had
 * plenty to offer. The reach test already returns all of them; the sheet
 * was throwing the rest away.
 *
 * A roommate in reach gets his own button above it, in jade: saying hello is
 * the opening quest and a person should never be buried under the kettle's
 * verb sheet. It is a button and not a proximity test on purpose — the quest
 * asks the player to say hello, so the player says it.
 *
 * While a timed action runs, the button becomes a progress ring with a
 * cancel.
 */

import { Fragment, useState } from 'react';
import { Hand, UserRound, X } from 'lucide-react';
import { VERB_LABEL, getCharacter, objectLabel, type InteractionVerb } from '@roomate/content';
import { Sheet, tap } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { ProgressRing } from './ProgressRing.tsx';
import { useGameStore } from '../game/store.ts';
import type { CharacterId } from '@roomate/content';
import type { GameApi } from '../game/types.ts';
import styles from './hud.module.css';
import own from './greetPrompt.module.css';

export interface ActionPromptProps {
  readonly game: GameApi;
}

/**
 * The jade-iconed pill that offers a roommate.
 *
 * Its own function so the component above reads as one decision per line.
 * The label is split for the eye — the verb large, the name under it — and
 * joined again for a screen reader, which would otherwise announce two
 * fragments with nothing between them.
 */
function greetButton(id: CharacterId, game: GameApi): React.JSX.Element {
  const { name } = getCharacter(id);
  return (
    <button
      type="button"
      className={cx(styles.actionButton, own.greet)}
      data-testid="greet-button"
      aria-label={`Say hello to ${name}`}
      onClick={() => {
        tap();
        game.greet(id);
      }}
    >
      <UserRound size={20} aria-hidden />
      <span aria-hidden>
        Say Hello
        <span className={own.who}>{name}</span>
      </span>
    </button>
  );
}

export function ActionPrompt({ game }: ActionPromptProps): React.JSX.Element | null {
  const nearby = useGameStore((s) => s.nearby);
  const greetable = useGameStore((s) => s.greetable);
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

  const stranger = greetable[0];
  const hello = stranger === undefined ? null : greetButton(stranger, game);

  const target = nearby[0];
  if (!target) return hello;
  const first = target.interactions[0];
  if (!first) return hello;
  const name = objectLabel(target.kind);

  /** Everything reachable, nearest first, with its verbs. */
  const groups = nearby
    .map((item) => ({ item, name: objectLabel(item.kind) }))
    .filter((group) => group.item.interactions.length > 0);
  const total = groups.reduce((sum, group) => sum + group.item.interactions.length, 0);

  const run = (objectId: string, verb: InteractionVerb): void => {
    tap();
    game.interact(objectId, verb);
  };

  return (
    <>
      {hello}
      <button
        type="button"
        className={styles.actionButton}
        data-testid="action-button"
        onClick={() => {
          if (total > 1) {
            setSheetOpen(true);
            return;
          }
          run(target.objectId, first.verb);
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
        title={groups.length > 1 ? 'Within reach' : (name ?? VERB_LABEL[first.verb])}
        onClose={() => {
          setSheetOpen(false);
        }}
        testId="verb-sheet"
      >
        {/* With more than one object the group headings already say what
            you are choosing between, so the intro line is just clutter. */}
        {groups.length > 1 ? null : (
          <p className={styles.sheetLine}>What are you doing with it?</p>
        )}
        {groups.map((group, groupIndex) => (
          <Fragment key={group.item.objectId}>
            {groups.length > 1 && group.name !== undefined ? (
              <h3 className={styles.sheetGroup}>{group.name}</h3>
            ) : null}
            {group.item.interactions.map((def, index) => (
              <button
                key={`${group.item.objectId}-${def.id}`}
                type="button"
                className={styles.choice}
                /* The stagger reads as one list, not one list per object, so
                   it keeps counting across the groups rather than restarting.
                   Capped so a kitchen full of things does not make the last
                   row arrive half a second late. */
                style={{ animationDelay: `${Math.min(groupIndex * 60 + index * 30, 400)}ms` }}
                onClick={() => {
                  setSheetOpen(false);
                  run(group.item.objectId, def.verb);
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
          </Fragment>
        ))}
      </Sheet>
    </>
  );
}
