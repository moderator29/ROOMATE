/**
 * The action button, bottom right, and the verb sheet behind it.
 *
 * The button names the nearest thing in reach and its first verb. A tap
 * does that. A hold opens the sheet of everything around you: every object
 * within reach, each with all of its verbs, nearest first. Three dots on
 * the key say there is more than the one thing.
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

import { Fragment, useEffect, useRef, useState } from 'react';
import { Footprints, type IconComponent } from '../ui/icons/index.ts';
import {
  ACTION_COPY,
  VERB_LABEL,
  getCharacter,
  objectHeading,
  objectLabel,
  objectSubtitle,
  type CharacterId,
  type InteractionVerb,
  t,
} from '@roomate/content';
import { Sheet, haptic, tap, usePresence } from '../ui/index.ts';
import { Portrait } from '../kit/index.ts';
import { DoingCard } from './DoingCard.tsx';
import { useInShot } from './useInShot.ts';
import { markFor } from './verbIcon.ts';
import { useGameStore } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import row from '../ui/panelRow.module.css';
import styles from './hud.module.css';

export interface ActionPromptProps {
  readonly game: GameApi;
}

/** Must match `--motion-exit`, which the key's way out runs on. */
const EXIT_MS = 180;

/** How long the thumb rests on the key before it means "show me everything". */
const HOLD_MS = 420;

/** What the gold key offers now. */
interface Offer {
  /** The thing itself: its mark, or the roommate's own face. */
  readonly mark: IconComponent | CharacterId;
  readonly word: string;
  /** What it acts on, for the ear: the eye has the thing itself in front of it. */
  readonly about?: string | undefined;
  readonly spoken?: string;
  readonly testId: string;
  /** The thing is across the room: he walks there first. */
  readonly walking?: boolean;
  /** There is more to do here than the one thing on the key. */
  readonly more?: boolean;
  readonly onPress: () => void;
  /** Held: everything there is to do. A hello has nothing behind it. */
  readonly onHold?: () => void;
}

/**
 * The one gold key. It stays where it is while what it offers changes: the
 * mark and the word hand over inside it, so walking through a room never
 * makes the key itself come and go. With nothing left to offer it shrinks
 * away as a picture of its last offer, which nothing can press.
 */
function MainKey({ offer }: { readonly offer: Offer | null }): React.JSX.Element | null {
  const { mounted } = usePresence(offer !== null, EXIT_MS);
  const last = useRef(offer);
  useEffect(() => {
    if (offer !== null) last.current = offer;
  }, [offer]);
  const press = useRef({ timer: 0, held: false });
  const letGo = (): void => {
    window.clearTimeout(press.current.timer);
  };
  useEffect(() => letGo, []);
  const shown = offer ?? (mounted ? last.current : null);
  if (shown === null) return null;
  const {
    mark: Mark,
    word,
    about,
    spoken,
    testId,
    walking = false,
    more = false,
    onPress,
    onHold,
  } = shown;
  const leaving = offer === null;
  return (
    <button
      type="button"
      className={styles.actionButton}
      data-testid={leaving ? undefined : testId}
      data-leaving={leaving ? '' : undefined}
      inert={leaving}
      data-walking={walking ? 'true' : undefined}
      aria-label={spoken}
      aria-haspopup={more ? 'dialog' : undefined}
      onPointerDown={() => {
        letGo();
        press.current.held = false;
        if (onHold === undefined) return;
        press.current.timer = window.setTimeout(() => {
          press.current.held = true;
          haptic('open');
          onHold();
        }, HOLD_MS);
      }}
      onPointerUp={letGo}
      onPointerLeave={letGo}
      onPointerCancel={letGo}
      /* A right click, the keyboard's menu key, and a phone that makes its own of a hold. */
      onContextMenu={(event) => {
        event.preventDefault();
        letGo();
        onHold?.();
      }}
      onClick={() => {
        /* The lift at the end of a hold is not a press. */
        if (press.current.held) {
          press.current.held = false;
          return;
        }
        onPress();
      }}
    >
      <span key={`${testId}-${word}`} className={styles.offer}>
        {typeof Mark === 'string' ? (
          <span className={styles.offerFace} aria-hidden>
            <Portrait characterId={Mark} size="m" label="" />
          </span>
        ) : (
          <Mark size={28} aria-hidden />
        )}
        <span className={styles.offerWord}>
          {word}
          {about === undefined ? null : <span className={styles.actionSub}>{about}</span>}
        </span>
        {more ? (
          <span className={styles.offerMore} aria-hidden>
            <i />
            <i />
            <i />
          </span>
        ) : null}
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
  /*
   * The hello, which only ever offers a roommate the player has not met:
   * `greetablesInRange` drops anybody already greeted. The chips beside the
   * pair carry the hello after that, with the rest of the approaches.
   */
  const stranger = greetable[0];
  const strangerInShot = useInShot(stranger);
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
   * One offer at a time. A stranger standing in front of you outranks the
   * post on the mat: two gold pills side by side was two primaries on a
   * 390 pixel screen. One out of shot does not outrank what he is standing
   * at: at the cooker the key says Cook. What the hello stands in front of is still behind it:
   * the key says there is more, and held it opens the list, so nobody at
   * the cooker loses the cooker to a passer-by. Nor does one take away a
   * list he is choosing from.
   */
  const hello = (more: boolean): Offer | null =>
    stranger === undefined || sheetOpen || (!strangerInShot && nearby.length > 0)
      ? null
      : {
          mark: stranger,
          word: t('hud.greet'),
          spoken: t('hud.greet.to', { name: getCharacter(stranger).name }),
          testId: 'greet-button',
          more,
          onPress: () => {
            tap();
            game.greet(stranger);
          },
          ...(more
            ? {
                onHold: () => {
                  setSheetOpen(true);
                },
              }
            : {}),
        };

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
  const first = target?.interactions[0];
  if (target === undefined || first === undefined) return <MainKey offer={hello(false)} />;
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
  /** Some of it is a walk away, which the footprints mark and one line explains. */
  const someFar = groups.some((group) => group.far);

  const run = (objectId: string, verb: InteractionVerb): void => {
    tap();
    game.interact(objectId, verb);
  };

  return (
    <>
      {/* Across the room the key is ink and names the thing: an offer to
          walk there, and tapping it does both. */}
      <MainKey
        offer={
          hello(true) ?? {
            mark: markFor(first.id, first.verb),
            word: first.tag,
            about: walking ? (name ?? ACTION_COPY.goToKicker) : sub,
            testId: 'action-button',
            walking,
            more: total > 1,
            onPress: () => {
              run(target.objectId, first.verb);
            },
            onHold: () => {
              setSheetOpen(true);
            },
          }
        }
      />

      <Sheet
        open={sheetOpen}
        title={
          groups.length > 1
            ? ACTION_COPY.aroundYou
            : (objectHeading(target.kind) ?? VERB_LABEL[first.verb])
        }
        onClose={() => {
          setSheetOpen(false);
        }}
        testId="verb-sheet"
        half
      >
        <div className={styles.verbs}>
          {someFar ? <p className={styles.sheetLine}>{ACTION_COPY.goToHint}</p> : null}
          {groups.map((group, groupIndex) => (
            <Fragment key={group.item.objectId}>
              {groups.length > 1 && group.name !== undefined ? (
                <h3 className={styles.sheetGroup}>{objectHeading(group.item.kind)}</h3>
              ) : null}
              {group.item.interactions.map((def, index) => {
                const Mark = markFor(def.id, def.verb);
                return (
                  <button
                    key={`${group.item.objectId}-${def.id}`}
                    type="button"
                    className={styles.verb}
                    data-testid={group.far ? 'choice-far' : 'choice-near'}
                    /* The stagger reads as one list, not one list per object,
                       so it keeps counting across the groups. Capped so a
                       kitchen full of things is not half a second late. */
                    style={{ animationDelay: `${Math.min(groupIndex * 60 + index * 30, 400)}ms` }}
                    onClick={() => {
                      setSheetOpen(false);
                      run(group.item.objectId, def.verb);
                    }}
                  >
                    <span className={row.mark} aria-hidden>
                      <Mark size={20} />
                    </span>
                    <span className={row.text}>
                      <span className={row.name}>{def.tag}</span>
                      {/* Flavour, and it has to read as flavour, not as an order. */}
                      <span className={row.line}>{def.label}</span>
                    </span>
                    {group.far ? (
                      <span className={row.end} aria-hidden>
                        <Footprints size={18} />
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
      </Sheet>
    </>
  );
}
