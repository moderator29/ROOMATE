/**
 * The reaction layer: how what just happened landed, drawn over the heads of
 * whoever it happened to.
 *
 * This is the single strongest lesson in the founder's experience references
 * — nine of the fifteen frames carry the state of a conversation above the
 * head — and it is the half of it we did not have. A roommate's line already
 * hangs over him in a bubble; the room around him did nothing about it, so
 * the flat read as one raccoon talking at a diorama.
 *
 * What it draws, and the rule for each:
 *
 * - **The player's own mark.** Raised by the emote button, or by the flat
 *   when a chore of his finishes. This used to be drawn as an `ActionTag` by
 *   `game/WorldTagLayer.tsx` — in the same chrome, with the same gold pill
 *   and the same label, as a tag saying "the sink is in reach". A feeling and
 *   an affordance looked identical. It is a reaction, so it is drawn as one.
 * - **The watchers' marks.** Every raccoon within earshot of a spoken line
 *   answers it. `reactions.ts` holds who and with what, and nothing in it is
 *   invented: the line was really said and the distance is really the
 *   distance.
 *
 * Where it sits: over heads, in the world, which is where the references put
 * it and where `CLAUDE.md` §3 allows it — the middle of the screen stays the
 * game, and this layer never takes a touch.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { EMOTE_COPY, CHARACTERS, PERSON_HEIGHT_M, t } from '@roomate/content';
import { ReactionMark } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { useCameraLevel } from '../scene/cameraView.ts';
import { clearAnchor, setAnchor } from '../game/anchors.ts';
import { useGameStore } from '../game/store.ts';
import {
  isLeaving,
  liveReactions,
  reactionsTo,
  type Reaction,
  type Standing,
} from './reactions.ts';
import styles from './reactions.module.css';

/**
 * How far above a raccoon's feet his reaction floats, in metres.
 *
 * Measured on the screen rather than guessed: the camera looks down steeply
 * enough that a metre of height is a long way up a 390 pixel screen, and the
 * first number tried — 2.42, picked to clear the bubble at 2.15 — put the
 * mark level with the top bar, two hundred pixels above the head it belonged
 * to. The projector hangs an anchored element entirely *above* its point, so
 * this is where the stem's last dot lands, not where the plate does: a touch
 * over the ears, with the plate floating clear above them.
 */
const MARK_HEIGHT = PERSON_HEIGHT_M + 0.01;

/** The actor id the flat gives the player's own marks. */
const LOCAL = 'local';

/** How long the player's own mark lives. The flat clears `emote` on the same beat. */
const OWN_MS = 2_200;

/**
 * How often the layer looks at the clock.
 *
 * Reactions come and go on their own, so something has to notice. Seven
 * times a second is far below the frame rate and far above the eye: a mark
 * fades out within a tenth of a second of when it should, and the room is
 * not re-rendered on every frame to achieve it.
 */
const TICK_MS = 140;

export interface ReactionLayerProps {
  /** The local raccoon's live position, written every frame by the scene. */
  readonly focusRef: { readonly current: readonly [number, number, number] };
}

export function ReactionLayer({ focusRef }: ReactionLayerProps): React.JSX.Element | null {
  const bubbles = useGameStore((s) => s.bubbles);
  const emote = useGameStore((s) => s.emote);
  /* A roommate's own answer to being approached: the mark `TONE_BODY` gave
     the tone they replied in. Raised by something that really happened to
     them, like everything else on this layer. */
  const replied = useGameStore((s) => s.reaction);
  /*
   * Above the room stop the whole flat is in frame and a mark over every
   * head is noise. At the room stop and below — which is where the camera
   * rests, and where the references are about — they are drawn.
   */
  const level = useCameraLevel();
  const far = level !== 'character' && level !== 'room';

  /*
   * Everything held, including rows that have expired: the pruning is done
   * on read rather than on write, so one interval does all of it and a row
   * is never dropped between the frame it was raised in and the frame it is
   * first drawn in.
   */
  const held = useRef<readonly Reaction[]>([]);
  const answered = useRef(new Set<number>());
  const [, setTick] = useState(0);

  /*
   * A line that has just appeared is answered once, by whoever was in the
   * room at that moment. `agents` is read through the store rather than from
   * the render's own copy so this effect does not re-run — and re-answer —
   * every time a roommate takes a step.
   */
  useEffect(() => {
    const now = performance.now();
    let raised = false;
    for (const bubble of bubbles) {
      if (answered.current.has(bubble.id)) continue;
      answered.current.add(bubble.id);
      const cast: readonly Standing[] = useGameStore
        .getState()
        .agents.map((one) => ({ id: one.id, x: one.x, z: one.z }));
      const next = reactionsTo(
        { id: bubble.id, actorId: bubble.actorId, bornAt: bubble.bornAt },
        cast,
        now,
      );
      if (next.length === 0) continue;
      held.current = [...held.current, ...next];
      raised = true;
    }
    /* Ids of lines that are long gone are not kept for ever. */
    if (answered.current.size > 200) {
      answered.current = new Set(bubbles.map((bubble) => bubble.id));
    }
    if (raised) setTick((n) => n + 1);
  }, [bubbles]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = performance.now();
      const before = held.current.length;
      held.current = held.current.filter((one) => one.until > now - 1_000);
      /* A render either way while anything is up: the fade is a class, and
         something has to put it on. */
      if (held.current.length > 0 || before > 0) setTick((n) => n + 1);
    }, TICK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const now = performance.now();

  /** The player's own, straight off the flat's own `emote`. */
  const own: readonly Reaction[] =
    emote === null
      ? []
      : [
          {
            /*
             * One stable key, not one per press. With the moment in the key
             * every re-raise mounted a new element, and a new element starts
             * at the top left corner until the projector's next frame puts it
             * over his head: at 60 frames a second that is invisible, and on
             * a machine rendering in software it is a mark sitting in the
             * corner of the screen under the top bar.
             */
            key: 'own',
            actorId: LOCAL,
            mark: emote.mark,
            until: emote.at + OWN_MS,
          },
        ];

  const theirs: readonly Reaction[] =
    replied === null
      ? []
      : [
          {
            key: `answer-${replied.actorId}`,
            actorId: replied.actorId,
            mark: replied.mark,
            until: replied.at + OWN_MS,
          },
        ];

  const shown = liveReactions([...held.current, ...own, ...theirs], now);

  /*
   * Anchors are registered by key, and a key belongs to one actor for the
   * whole life of its mark, so this map is stable while anything is drawn.
   */
  const anchorFor = useMemo(
    () =>
      (one: Reaction) =>
      (element: HTMLDivElement | null): void => {
        const id = `react-${one.key}`;
        if (!element) {
          clearAnchor(id);
          return;
        }
        setAnchor(id, element, () => {
          if (one.actorId === LOCAL) {
            return [focusRef.current[0], MARK_HEIGHT, focusRef.current[2]];
          }
          const agent = useGameStore.getState().agents.find((a) => a.id === one.actorId);
          return [agent?.x ?? 0, MARK_HEIGHT, agent?.z ?? 0];
        });
      },
    [focusRef],
  );

  if (shown.length === 0) return null;

  return (
    <div className={cx(styles.layer, far && styles.far)} data-testid="reaction-layer">
      {shown.map((one) => (
        <div key={one.key} className={styles.anchor} ref={anchorFor(one)}>
          <ReactionMark
            mark={one.mark}
            label={labelFor(one)}
            leaving={isLeaving(one, now)}
            size={one.actorId === LOCAL ? 'm' : 's'}
            testId={`reaction-${one.actorId}`}
          />
        </div>
      ))}
    </div>
  );
}

/**
 * What a screen reader hears: whose feeling it is, and what it is.
 *
 * Built from two strings that are already in the copy table rather than a
 * sentence typed in here — a reaction over a head is one of the places a
 * player who cannot see the screen loses the most, so it is spelled out.
 */
function labelFor(one: Reaction): string {
  const what = t(EMOTE_COPY[one.mark]);
  if (one.actorId === LOCAL) return what;
  const who = CHARACTERS.find((character) => character.id === one.actorId);
  return who === undefined ? what : `${who.name}: ${what}`;
}
