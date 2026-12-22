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

import { Fragment, useEffect, useState } from 'react';
import { Footprints, Hand, UserRound, type IconComponent } from '../ui/icons/index.ts';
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
import { DoingCard } from './DoingCard.tsx';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import styles from './hud.module.css';

export interface ActionPromptProps {
  readonly game: GameApi;
}

interface MainKeyProps {
  readonly icon: IconComponent;
  readonly word: string;
  /** What it acts on, for the ear: the eye has the thing itself in front of it. */
  readonly about?: string | undefined;
  readonly spoken?: string;
  readonly testId: string;
  /** The thing is across the room: he walks there first. */
  readonly walking?: boolean;
  readonly onPress: () => void;
}

/**
 * The one gold key. It stays where it is while what it offers changes: the
 * mark and the word hand over inside it, so walking through a room never
 * makes the key itself come and go.
 */
function MainKey({
  icon: Icon,
  word,
  about,
  spoken,
  testId,
  walking = false,
  onPress,
}: MainKeyProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={styles.actionButton}
      data-testid={testId}
      data-walking={walking ? 'true' : undefined}
      aria-label={spoken}
      onClick={onPress}
    >
      <span key={`${testId}-${word}`} className={styles.offer}>
        <Icon size={28} aria-hidden />
        <span className={styles.offerWord}>
          {word}
          {about === undefined ? null : <span className={styles.actionSub}>{about}</span>}
        </span>
      </span>
    </button>
  );
}

export function ActionPrompt({ game }: ActionPromptProps): React.JSX.Element | null {
  const nearby = useGameStore((s) => s.nearby);
  const within = useGameStore((s) => s.within);
  const greetable = useGameStore((s) => s.greetable);
  const action = useGameStore((s) => s.action);
  const approach = useGameStore((s) => s.approach);
  const [sheetOpen, setSheetOpen] = useState(false);
  /* Nothing left to choose, or already doing it: the list is done with, and
     must not be found open the next time there is something to do. */
  const spent = action !== null || approach !== null || nearby.length + within.length === 0;
  useEffect(() => {
    if (spent) setSheetOpen(false);
  }, [spent]);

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

  /*
   * The hello pill, which only ever offers a roommate the player has not
   * met: `greetablesInRange` drops anybody already greeted. The chips
   * beside the pair carry the hello after that, with the rest of the
   * approaches, so the two overlap for one roommate at most and only until
   * the opening quest's hello has been said.
   */
  const stranger = greetable[0];
  /*
   * One offer at a time. A stranger standing in front of you outranks the
   * post on the mat: two gold pills side by side was two primaries on a
   * 390 pixel screen, and the bar is one slim row of keys.
   */
  /* Not over a list he is choosing from: a passer-by never takes it away. */
  if (stranger !== undefined && !sheetOpen) {
    return (
      <>
        <MainKey
          icon={UserRound}
          word={t('hud.greet')}
          spoken={t('hud.greet.to', { name: getCharacter(stranger).name })}
          testId="greet-button"
          onPress={() => {
            tap();
            game.greet(stranger);
          }}
        />
      </>
    );
  }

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
  if (!target) return null;
  const first = target.interactions[0];
  if (!first) return null;
  const name = objectLabel(target.kind);
  /*
   * The second line of the button, when there is one to add. `Slippers On`
   * over `your slippers` read as a single sentence that had been cut in
   * half; a tag that already names the thing does not need it said twice.
   * The sheet's title below still wants the full name.
   */
  const sub = objectSubtitle(first.tag, target.kind);

  const verbsOf = (group: { readonly item: (typeof around)[number] }): string =>
    group.item.interactions.map((def) => def.id).join();

  /** Everything on offer, in reach first, each with its verbs. */
  const groups = around
    .map((item) => ({
      item,
      name: objectLabel(item.kind),
      far: !nearby.some((near) => near.objectId === item.objectId),
    }))
    .filter((group) => group.item.interactions.length > 0)
    /* Two pairs of slippers offering the same thing are one line: the nearer. */
    .filter(
      (group, index, all) =>
        all.findIndex((other) => other.name === group.name && verbsOf(other) === verbsOf(group)) ===
        index,
    );
  const total = groups.reduce((sum, group) => sum + group.item.interactions.length, 0);
  /** Where the walk-over half of the list starts, so it can be headed. */
  const firstFar = groups.findIndex((group) => group.far);

  const run = (objectId: string, verb: InteractionVerb): void => {
    tap();
    game.interact(objectId, verb);
  };

  return (
    <>
      {/* Footprints rather than a hand when the thing is across the room:
          the key is an offer to walk there, and tapping it does both. */}
      <MainKey
        icon={walking ? Footprints : Hand}
        word={first.tag}
        about={walking ? (name ?? ACTION_COPY.goToKicker) : sub}
        testId="action-button"
        walking={walking}
        onPress={() => {
          if (total > 1) {
            setSheetOpen(true);
            return;
          }
          run(target.objectId, first.verb);
        }}
      />

      <Sheet
        open={sheetOpen}
        title={groups.length > 1 ? ACTION_COPY.aroundYou : (name ?? VERB_LABEL[first.verb])}
        onClose={() => {
          setSheetOpen(false);
        }}
        testId="verb-sheet"
        half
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
                className={cx(styles.choice, styles.verb)}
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
                <span>
                  <strong>{def.tag}</strong>
                  <br />
                  {/* Flavour, and it has to read as flavour: an ordinary
                      line here sat at the same weight as the name above it
                      and told the player what to do. */}
                  <span className={styles.choiceFlavour}>{def.label}</span>
                </span>
              </button>
            ))}
          </Fragment>
        ))}
      </Sheet>
    </>
  );
}
