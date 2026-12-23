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
 * Everybody talks over his own head, your raccoon too: a bubble is
 * world-anchored the same way a nameplate is, with the tail pointing down,
 * so in a room with three raccoons in it you can tell who said what. Bubbles
 * keep under the bars, off each other and off your raccoon's body
 * (`overlay/bubbleLayout.ts`). A line of yours with no room over your head
 * stands above the keys instead.
 *
 * A roommate who is out of shot, or whose bubble has no room, gets one short
 * line at the edge nearest him: the newest only, never a floating bubble.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CHARACTERS, PERSON_HEIGHT_M, SPEECH_TIMING, type CharacterId } from '@roomate/content';
import { SpeechBubble, vars } from '../ui/index.ts';
import { cx } from '../ui/cx.ts';
import { clearAnchor, setAnchor } from '../game/anchors.ts';
import { MARGIN, applyAnchorFit, fitAnchor, type AnchorInset } from '../overlay/anchorFit.ts';
import { safeSides } from '../overlay/safeArea.ts';
import { rightControlRail } from '../overlay/controlRail.ts';
import { readPlacement } from '../overlay/placements.ts';
import { settleBubbles, type BodyBox } from '../overlay/bubbleLayout.ts';
import { topBands } from '../overlay/topBands.ts';
import { playerBody } from '../scene/cameraView.ts';
import { insideTheCar, useDriverView } from '../scene/camera/driveLens.ts';
import { useGameStore, type Bubble } from '../game/store.ts';
import { useComedyView } from '../comedy/useComedyView.ts';
import { isSelf } from '../comedy/names.ts';
import { useBubbleVoices } from '../comedy/sound/useBubbleVoices.ts';
import styles from './hud.module.css';
import { screenSize, sizeOf } from '../overlay/measured.ts';

/** How long before the end of a bubble's life the fade starts. */
const FADE_MS = 400;

/** How far above a raccoon's feet his bubble floats, in metres. */
const BUBBLE_HEIGHT = PERSON_HEIGHT_M + 0.7;

/** The player's crown and soles, read off the glass so no line is written across him. */
const CROWN = 'say-body-crown';
const SOLES = 'say-body-soles';
/** Over the ears of a grown raccoon, in metres. */
const CROWN_HEIGHT = 0.96 * PERSON_HEIGHT_M;
/** Half his width, tail left out, as a share of his height on the glass. */
const HALF_WIDTH = 0.28;

function markBody(id: string, height: number): (element: HTMLSpanElement | null) => void {
  return (element) => {
    if (element === null) clearAnchor(id);
    else setAnchor(id, element, () => [playerBody.x, height, playerBody.z], { measures: true });
  };
}
const markCrown = markBody(CROWN, CROWN_HEIGHT);
const markSoles = markBody(SOLES, 0);

/** The player on the glass, or null while he is not in shot. */
function bodyBox(): BodyBox | null {
  const crown = readPlacement(CROWN);
  const soles = readPlacement(SOLES);
  if (crown === null || soles === null || crown.hidden || soles.hidden) return null;
  const half = (soles.y - crown.y) * HALF_WIDTH;
  return { left: crown.x - half, right: crown.x + half, top: crown.y, bottom: soles.y };
}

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

/** A bubble on its anchor, and whether the player said it. */
interface SaidHere {
  readonly element: HTMLDivElement;
  readonly bornAt: number;
  readonly own: boolean;
}

/** A bubble whose speaker is in shot, and where its centre stands across the screen. */
interface Shown {
  readonly id: number;
  readonly element: HTMLDivElement;
  readonly bornAt: number;
  readonly centre: number;
}

export function SpeechLayer(): React.JSX.Element | null {
  const flat = useGameStore((s) => s.bubbles);
  /* A bit's lines land in the same bubbles, and while it speaks the flat does not. */
  const joke = useComedyView((s) => s.bubbles);
  const bubbles: readonly Line[] = useMemo(() => {
    const all: readonly Line[] = joke.length > 0 ? joke : flat;
    /* One line each, the last one: what he thought before is not left up beside what he says now. */
    return all.filter((one, i) => !all.slice(i + 1).some((later) => later.actorId === one.actorId));
  }, [flat, joke]);
  /* The speaker's mouth moves to his line. No voice: the words are read. */
  useBubbleVoices(bubbles);
  const [leaving, setLeaving] = useState<readonly number[]>([]);

  useEffect(() => {
    const timers = bubbles.map((bubble) =>
      window.setTimeout(
        () => {
          setLeaving((current) => [...current, bubble.id]);
        },
        /* From when it was said, not from now: this runs again with every new
           line, and a fresh count left the older ones to vanish unfaded. */
        Math.max(
          0,
          bubble.bornAt +
            (bubble.holdMs ?? SPEECH_TIMING.holdSeconds * 1000) -
            FADE_MS -
            performance.now(),
        ),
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
   * appear at the edge of the screen nearest him, with his name on them. The
   * anchor stays mounted and invisible so it can keep being measured;
   * without that the bubble would flap between the two places.
   */
  const [adrift, setAdrift] = useState<readonly number[]>([]);
  const anchors = useRef(new Map<number, SaidHere>());

  /*
   * Two clocks on purpose. Where a bubble sits is written every frame, like
   * the nameplates, so it never trails the speaker across the screen edge.
   * Whether it has given up and moved to the edge changes React state, and
   * that is sampled a few times a second instead: a bubble flicking between
   * the two places several times a second would be worse than either.
   */
  const adriftNow = useRef<readonly number[]>([]);

  useEffect(() => {
    let frame = 0;
    const tick = (): void => {
      frame = requestAnimationFrame(tick);
      const { width, height } = screenSize();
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
      const shown: Shown[] = [];
      for (const [id, { element, bornAt, own }] of anchors.current) {
        /* Behind his own eyes at the wheel there is no head to talk over, only the road. */
        if (own && insideTheCar()) {
          element.style.setProperty('--off', '1');
          out.push(id);
          continue;
        }
        const seen = fitAnchor(element, width, height, inset);
        if (!seen) {
          /*
           * Hidden by the projector with no point at all: the speaker is
           * behind the camera or out of the room. His line still has to be
           * read, so it goes to the edge with his name on it.
           */
          if (element.style.visibility === 'hidden') out.push(id);
          continue;
        }
        const fit = applyAnchorFit(element, seen.x, seen.y, width, height, inset);
        if (fit.off) out.push(id);
        else shown.push({ id, element, bornAt, centre: seen.x + fit.shift });
      }
      out.push(...settle(shown, height));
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
      anchors.current.set(bubble.id, {
        element,
        bornAt: bubble.bornAt,
        own: isPlayer(bubble),
      });
      setAnchor(key, element, () => {
        if (isPlayer(bubble)) return [playerBody.x, BUBBLE_HEIGHT, playerBody.z];
        const agent = useGameStore.getState().agents.find((a) => a.id === bubble.actorId);
        return [agent?.x ?? 0, BUBBLE_HEIGHT, agent?.z ?? 0];
      });
    },
    [],
  );

  const atTheWheel = useDriverView();

  if (bubbles.length === 0) return null;

  /* Everybody talks over his own head, the player too. Only when there is no
     room over his does his line stand on its own above the keys. */
  const lost = bubbles.filter((bubble) => adrift.includes(bubble.id));
  const mine = lost.filter(isPlayer);
  const away = lost.filter((bubble) => !isPlayer(bubble)).at(-1);

  return (
    <>
      {mine.length === 0 ? null : (
        <div
          className={styles.selfBubbles}
          data-wheel={atTheWheel ? '' : undefined}
          data-testid="speech-layer"
        >
          {mine.map((bubble) => (
            <span
              key={bubble.id}
              className={cx(styles.bubbleSlot, leaving.includes(bubble.id) && styles.bubbleOut)}
            >
              <SpeechBubble
                text={bubble.text}
                tail="none"
                tone={bubble.tone}
                {...speakerOf(bubble.actorId)}
              />
            </span>
          ))}
        </div>
      )}

      {away === undefined ? null : (
        <p
          key={away.id}
          className={cx(styles.edgeLine, leaving.includes(away.id) && styles.bubbleOut)}
          data-side={sideOf(away.actorId)}
          data-testid="speech-edge"
          style={vars({ '--accent': speakerOf(away.actorId).colour ?? 'currentColor' })}
        >
          <b>{speakerOf(away.actorId).speaker ?? ''}</b> {away.text}
        </p>
      )}

      <div className={styles.sayLayer} data-testid="speech-world">
        <span className={styles.bodyMark} ref={markCrown} aria-hidden />
        <span className={styles.bodyMark} ref={markSoles} aria-hidden />
        {bubbles.map((bubble) => (
          <div
            key={bubble.id}
            className={cx(
              styles.worldAnchor,
              styles.sayAnchor,
              leaving.includes(bubble.id) && styles.bubbleOut,
            )}
            ref={anchor(bubble)}
            data-testid={`say-${bubble.actorId}`}
            /* Already read out from the edge line when it is adrift. */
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
    </>
  );
}

function isPlayer(bubble: Bubble): boolean {
  return bubble.actorId === LOCAL || isSelf(bubble.actorId);
}

/**
 * Lets the layout owner place the bubbles that are in shot, newest first, and
 * says which had no room.
 */
function settle(shown: readonly Shown[], height: number): readonly number[] {
  if (shown.length === 0) return [];
  const newestFirst = [...shown].sort((a, b) => b.bornAt - a.bornAt);
  /* Measured on the anchor, which no drop moves: a bubble easing into place
     reports a half-way top, and reading that back see-saws. */
  const boxes = newestFirst.map(({ element, centre }) => {
    const half = sizeOf(element).width / 2;
    const { top, height: tall } = element.getBoundingClientRect();
    return { left: centre - half, right: centre + half, top, height: tall };
  });
  const tops = settleBubbles(boxes, topBands(), gameFloor(height), bodyBox());
  const crowded: number[] = [];
  tops.forEach((top, index) => {
    const one = newestFirst[index];
    const box = boxes[index];
    if (one === undefined || box === undefined) return;
    if (top === null) {
      one.element.style.setProperty('--off', '1');
      crowded.push(one.id);
    } else {
      one.element.style.setProperty('--drop', `${(top - box.top).toFixed(0)}px`);
    }
  });
  return crowded;
}

/** Where the game area ends: at an open sheet along the bottom, or the action keys. */
function gameFloor(height: number): number {
  const sheet = document.querySelector('[data-testid="comedy-choice"]')?.getBoundingClientRect();
  if (sheet !== undefined && sheet.left < screenSize().width / 2) return sheet.top;
  const keys = document.querySelector('[data-testid="hud-actions"]')?.getBoundingClientRect();
  return keys === undefined || keys.height === 0 ? height : keys.top;
}

/** Which edge of the screen an out-of-shot speaker is nearest. */
function sideOf(actorId: string): 'left' | 'right' {
  const at = readPlacement(`plate-${actorId}`);
  if (at === null) return 'left';
  return at.x < screenSize().width / 2 ? 'left' : 'right';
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
