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
import { Footprints, Hand, UserRound, X } from 'lucide-react';
import {
  ACTION_COPY,
  VERB_LABEL,
  getCharacter,
  objectLabel,
  objectSubtitle,
  type InteractionVerb,
  t,
} from '@roomate/content';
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

/**
 * The card over the right thumb while the flat is doing something.
 *
 * It names the action and nothing else. It used to show the catalogue's
 * flavour line — "Carry six mugs in two hands. Expert." — which read as an
 * instruction telling the player what to do, next to a quest card that was
 * also giving them a job. And it counted out a percentage, so two unrelated
 * percentages sat on screen at once and neither said which was which.
 *
 * So: a kicker that says which of the two this is, the action's own name,
 * what it is being done to, a ring with no number on it, and the way out
 * named in words.
 */
function DoingCard({
  kicker,
  name,
  about,
  progress,
  onStop,
  stopLabel,
  testId,
  walking,
  mark,
}: {
  readonly kicker: string;
  readonly name: string;
  readonly about: string | null;
  readonly progress: number | null;
  readonly onStop: () => void;
  readonly stopLabel: string;
  readonly testId: string;
  readonly walking?: boolean;
  /** The mark shown in place of a ring: footprints for a walk, a hand for a beat. */
  readonly mark?: 'walk' | 'beat';
}): React.JSX.Element {
  return (
    <div className={cx(styles.card, styles.running)} data-testid={testId}>
      {progress === null ? (
        <span className={styles.walkMark} aria-hidden>
          {mark === 'beat' ? <Hand size={22} /> : <Footprints size={22} />}
        </span>
      ) : (
        <ProgressRing value={progress} label={name} showValue={false} />
      )}
      <span className={styles.doingText}>
        <span className={styles.doingKicker}>{kicker}</span>
        <span className={styles.doingName}>{name}</span>
        {about === null ? null : <span className={styles.runningLabel}>{about}</span>}
      </span>
      <button
        type="button"
        className={styles.stopButton}
        onClick={() => {
          tap();
          onStop();
        }}
        data-testid={walking === true ? 'approach-cancel' : 'action-cancel'}
      >
        <X size={18} aria-hidden />
        <span>{stopLabel}</span>
      </button>
    </div>
  );
}

export function ActionPrompt({ game }: ActionPromptProps): React.JSX.Element | null {
  const nearby = useGameStore((s) => s.nearby);
  const within = useGameStore((s) => s.within);
  const greetable = useGameStore((s) => s.greetable);
  const action = useGameStore((s) => s.action);
  const approach = useGameStore((s) => s.approach);
  const [sheetOpen, setSheetOpen] = useState(false);

  if (action) {
    return (
      <DoingCard
        kicker={ACTION_COPY.doingKicker}
        name={action.tag}
        about={action.objectName}
        /*
         * A ring is for a wait. Opening a door or taking something off a
         * shelf is one beat and is over before a ring could draw its
         * second frame; a ring on it reads as the game buffering, which is
         * what the founder circled. The card still says what is happening.
         */
        progress={action.showRing ? action.progress : null}
        mark="beat"
        onStop={game.cancelAction}
        stopLabel={t('hud.action.stop')}
        testId="action-running"
      />
    );
  }

  if (approach) {
    return (
      <DoingCard
        kicker={ACTION_COPY.goingKicker}
        name={approach.phase === 'turning' ? ACTION_COPY.turningTo : ACTION_COPY.walkingTo}
        about={approach.objectName ?? approach.tag}
        progress={null}
        onStop={game.cancelApproach}
        stopLabel={t('hud.action.stop')}
        testId="action-approaching"
        walking
      />
    );
  }

  const stranger = greetable[0];
  const hello = stranger === undefined ? null : greetButton(stranger, game);

  /*
   * What he can act on, then what he would have to walk to.
   *
   * Standing anywhere but on top of something used to offer nothing but
   * that something: the fridge four metres off was silent, and the game
   * never said to go to it. Both lists are shown, in reach first, and
   * tapping one of the far ones walks him there and does it when he
   * arrives — one tap, not a tap followed by a refusal.
   */
  const walking = nearby.length === 0;
  const around = [...nearby, ...within];

  const target = around[0];
  if (!target) return hello;
  const first = target.interactions[0];
  if (!first) return hello;
  const name = objectLabel(target.kind);
  /*
   * The second line of the button, when there is one to add. `Slippers On`
   * over `your slippers` read as a single sentence that had been cut in
   * half; a tag that already names the thing does not need it said twice.
   * The sheet's title below still wants the full name.
   */
  const sub = objectSubtitle(first.tag, target.kind);

  /** Everything on offer, in reach first, each with its verbs. */
  const groups = around
    .map((item) => ({
      item,
      name: objectLabel(item.kind),
      far: !nearby.some((near) => near.objectId === item.objectId),
    }))
    .filter((group) => group.item.interactions.length > 0);
  const total = groups.reduce((sum, group) => sum + group.item.interactions.length, 0);
  /** Where the walk-over half of the list starts, so it can be headed. */
  const firstFar = groups.findIndex((group) => group.far);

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
        data-walking={walking ? 'true' : undefined}
        onClick={() => {
          if (total > 1) {
            setSheetOpen(true);
            return;
          }
          run(target.objectId, first.verb);
        }}
      >
        {/* Footprints rather than a hand when the thing is across the room:
            the button is an offer to walk there, and tapping it does both. */}
        {walking ? <Footprints size={20} aria-hidden /> : <Hand size={20} aria-hidden />}
        <span>
          {first.tag}
          {walking ? (
            <span className={styles.actionSub}>{name ?? ACTION_COPY.goToKicker}</span>
          ) : sub === undefined ? null : (
            <span className={styles.actionSub}>{sub}</span>
          )}
        </span>
      </button>

      <Sheet
        open={sheetOpen}
        title={groups.length > 1 ? ACTION_COPY.aroundYou : (name ?? VERB_LABEL[first.verb])}
        onClose={() => {
          setSheetOpen(false);
        }}
        testId="verb-sheet"
      >
        {/* With more than one object the group headings already say what
            you are choosing between, so the intro line is just clutter. */}
        <p className={styles.sheetLine}>
          {firstFar >= 0 ? ACTION_COPY.goToHint : ACTION_COPY.optionalSheet}
        </p>
        {groups.map((group, groupIndex) => (
          <Fragment key={group.item.objectId}>
            {groupIndex === firstFar && firstFar > 0 ? (
              <h3 className={styles.sheetGroup}>{ACTION_COPY.aFewStepsAway}</h3>
            ) : null}
            {groups.length > 1 && group.name !== undefined ? (
              <h3 className={styles.sheetGroup}>{group.name}</h3>
            ) : null}
            {group.item.interactions.map((def, index) => (
              <button
                key={`${group.item.objectId}-${def.id}`}
                type="button"
                className={styles.choice}
                data-testid={group.far ? 'choice-far' : 'choice-near'}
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
                  {/* Flavour, and it has to read as flavour: an ordinary
                      line here sat at the same weight as the name above it
                      and told the player what to do. */}
                  <em className={styles.choiceFlavour}>{def.label}</em>
                </span>
              </button>
            ))}
          </Fragment>
        ))}
      </Sheet>
    </>
  );
}
