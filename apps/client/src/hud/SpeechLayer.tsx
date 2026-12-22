/**
 * The bubble queue.
 *
 * A line appears, holds, and fades. The queue is the flat's voice: a need
 * crossing a threshold, an event resolving, a chore finishing, a greeting
 * and a refused interaction all end up here, which is what stops the flat
 * reading as a silent diorama.
 *
 * A line is drawn in the container that belongs to it — said, thought,
 * shouted or murmured — which is the speech-container sheet's whole point:
 * a motive and a row should not arrive in the same shape.
 *
 * Two places a line can land. Your own raccoon talks over the middle of the
 * screen, clear of both thumbs, because the camera is already looking at
 * him. A roommate talks over his own head: his bubble is world-anchored the
 * same way his nameplate is, with the tail pointing down at him, so in a
 * room with three raccoons in it you can tell who said what. If two of them
 * speak at once the projector steps the second bubble up rather than letting
 * them land on each other.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CHARACTERS, SPEECH_TIMING, type CharacterId } from '@roomate/content';
import { SpeechBubble } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { clearAnchor, setAnchor } from '../game/anchors.ts';
import { MARGIN, applyAnchorFit, fitAnchor, type AnchorInset } from '../overlay/anchorFit.ts';
import { safeSides } from '../overlay/safeArea.ts';
import { rightControlRail } from '../overlay/controlRail.ts';
import { readPlacement } from '../overlay/placements.ts';
import { dropUnderTop, topBands } from '../overlay/topBands.ts';
import { useGameStore, type Bubble } from '../game/store.ts';
import { useComedyView } from '../comedy/useComedyView.ts';
import { isSelf } from '../comedy/names.ts';
import { useBubbleVoices } from '../comedy/sound/useBubbleVoices.ts';
import styles from './hud.module.css';

/** How long before the end of a bubble's life the fade starts. */
const FADE_MS = 400;

/** How far above a raccoon's feet his bubble floats, in metres. */
const BUBBLE_HEIGHT = 2.15;

/** The actor id the simulation gives the player's own lines. */
const LOCAL = 'local';

/**
 * How often the layer checks whether a speaker is still in shot.
 *
 * Not every frame: this one does change React state, and a bubble moving
 * between the room and the middle of the screen several times a second
 * would be worse than either place.
 */
const FIT_MS = 180;

/** A line on screen: the flat's own, or a comedy bit's with its own hold. */
type Line = Bubble & { readonly holdMs?: number };

export function SpeechLayer(): React.JSX.Element | null {
  const flat = useGameStore((s) => s.bubbles);
  /* A bit's lines land in the same bubbles as the flat's, with their own hold. */
  const joke = useComedyView((s) => s.bubbles);
  const bubbles: readonly Line[] = useMemo(() => [...flat, ...joke], [flat, joke]);
  /* The speaker's mouth moves to his line. No voice: the words are read. */
  useBubbleVoices(bubbles);
  const [leaving, setLeaving] = useState<readonly number[]>([]);

  useEffect(() => {
    const timers = bubbles.map((bubble) =>
      window.setTimeout(
        () => {
          setLeaving((current) => [...current, bubble.id]);
        },
        bubble.holdMs === undefined
          ? Math.max(0, SPEECH_TIMING.holdSeconds * 1000 - FADE_MS)
          : Math.max(0, bubble.bornAt + bubble.holdMs - FADE_MS - performance.now()),
      ),
    );
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [bubbles]);

  /*
   * A line nobody can read is not a line. If the raccoon who said it has
   * walked out of shot — behind the camera, through a door, off the side of
   * a 360px screen — his bubble is hidden where he is and the same words
   * appear in the middle of the screen instead, with his name on them. The
   * anchor stays mounted and invisible so it can keep being measured;
   * without that the bubble would flap between the two places.
   */
  const [adrift, setAdrift] = useState<readonly number[]>([]);
  const anchors = useRef(new Map<number, HTMLDivElement>());

  /*
   * Two clocks on purpose. Where a bubble sits is written every frame, like
   * the nameplates, so it never trails the speaker across the screen edge.
   * Whether it has given up and moved to the middle changes React state, and
   * that is sampled a few times a second instead: a bubble flicking between
   * the two places several times a second would be worse than either.
   */
  const adriftNow = useRef<readonly number[]>([]);

  useEffect(() => {
    let frame = 0;
    const tick = (): void => {
      frame = requestAnimationFrame(tick);
      const width = window.innerWidth;
      const height = window.innerHeight;
      /*
       * A bubble stops at the controls, not at the glass. The right edge is
       * the pause button's, measured off the button; the left edge is the
       * screen's own margin, because nothing a raccoon can stand behind is
       * parked up there — the quest card is a reading surface, and the
       * stick is far below a bubble at head height.
       */
      /* An open choice sheet is the right edge while it is up. */
      const sheet = document.querySelector('[data-testid="comedy-choice"]');
      /* Held upright the sheet is along the bottom and takes no edge. */
      const sheetLeft = sheet?.getBoundingClientRect().left ?? width;
      const sheetRight = sheet === null || sheetLeft < width / 2 ? 0 : width - sheetLeft + MARGIN;
      /* The notch, when the phone is turned so it is on the left: the box stays clear of it. */
      const safe = safeSides();
      const inset: AnchorInset = {
        left: safe.left + MARGIN,
        right: Math.max(rightControlRail(), sheetRight, safe.right + MARGIN),
      };
      const out: number[] = [];
      const bands = anchors.current.size === 0 ? [] : topBands();
      for (const [id, element] of anchors.current) {
        const seen = fitAnchor(element, width, height, inset);
        if (!seen) {
          /*
           * Hidden by the projector with no point at all: the speaker is
           * behind the camera or out of the room. His line still has to be
           * read, so it goes to the middle with his name on it.
           */
          if (element.style.visibility === 'hidden') out.push(id);
          continue;
        }
        const fit = applyAnchorFit(element, seen.x, seen.y, width, height, inset);
        if (fit.off) out.push(id);
        else dropUnderTop(element, bands);
      }
      adriftNow.current = out;
    };
    frame = requestAnimationFrame(tick);

    const timer = window.setInterval(() => {
      const out = adriftNow.current;
      setAdrift((current) =>
        current.length === out.length && current.every((id) => out.includes(id)) ? current : out,
      );
    }, FIT_MS);

    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, []);

  const anchor = useCallback(
    (bubble: Bubble) => (element: HTMLDivElement | null) => {
      const key = `say-${String(bubble.id)}`;
      if (!element) {
        anchors.current.delete(bubble.id);
        clearAnchor(key);
        return;
      }
      anchors.current.set(bubble.id, element);
      setAnchor(key, element, () => {
        const agent = useGameStore.getState().agents.find((a) => a.id === bubble.actorId);
        return [agent?.x ?? 0, BUBBLE_HEIGHT, agent?.z ?? 0];
      });
    },
    [],
  );

  if (bubbles.length === 0) return null;

  const mine = bubbles.filter((bubble) => bubble.actorId === LOCAL || isSelf(bubble.actorId));
  const theirs = bubbles.filter((bubble) => !mine.includes(bubble));
  const stacked = [...mine, ...theirs.filter((bubble) => adrift.includes(bubble.id))];

  return (
    <>
      {stacked.length === 0 ? null : (
        <div className={styles.selfBubbles} data-testid="speech-layer">
          {stacked.map((bubble) => (
            <span
              key={bubble.id}
              className={cx(styles.bubbleSlot, leaving.includes(bubble.id) && styles.bubbleOut)}
            >
              <SpeechBubble
                text={bubble.text}
                tail={mine.includes(bubble) ? 'none' : sideOf(bubble.actorId)}
                tone={bubble.tone}
                {...speakerOf(bubble.actorId)}
              />
            </span>
          ))}
        </div>
      )}

      {theirs.length === 0 ? null : (
        <div className={styles.sayLayer} data-testid="speech-world">
          {theirs.map((bubble) => (
            <div
              key={bubble.id}
              className={cx(
                styles.worldAnchor,
                styles.sayAnchor,
                leaving.includes(bubble.id) && styles.bubbleOut,
              )}
              ref={anchor(bubble)}
              data-testid={`say-${bubble.actorId}`}
              /* Already read out from the stack copy when it is adrift. */
              aria-hidden={adrift.includes(bubble.id)}
            >
              <SpeechBubble
                text={bubble.text}
                tail="centre"
                tone={bubble.tone}
                {...speakerOf(bubble.actorId)}
              />
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/** Which way an out-of-shot speaker is, so the tail still leans towards him. */
function sideOf(actorId: string): 'left' | 'right' | 'none' {
  const at = readPlacement(`plate-${actorId}`);
  if (at === null) return 'none';
  return at.x < window.innerWidth / 2 ? 'left' : 'right';
}

/**
 * The roommate's own name, so a bubble is attributable even mid-crowd.
 *
 * Returned as props to spread rather than as a value, because the kit's
 * `speaker` is optional and `exactOptionalPropertyTypes` will not take an
 * explicit undefined for it.
 */
function speakerOf(actorId: string): { speaker?: string; colour?: string } {
  const roommate = useGameStore.getState().roommates.find((r) => r.id === (actorId as CharacterId));
  if (roommate === undefined) return {};
  const colour = CHARACTERS.find((one) => one.id === roommate.id)?.accentColour;
  return { speaker: roommate.name, ...(colour === undefined ? {} : { colour }) };
}
