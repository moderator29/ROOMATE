/**
 * The player's thumbs, played from a reel's script (`ReelScript`).
 *
 * They press the real controls: a pointer down on the stick's zone and moved
 * to a tilt, a click on a button found by its test id, letters typed into a
 * field the way a keyboard would. What the controls then do is the game's
 * own code. Every step is a function of the reel clock, and the capture
 * script always plays a reel from its start, so the same frame always shows
 * the same thing.
 */

import type { ReelScript } from '@roomate/content';

/** Where a thumb is on the glass, for the touch marks drawn over the game. */
export interface ThumbMark {
  readonly x: number;
  readonly y: number;
  /** 0 when it lands, rising to 1 as the ring spreads. */
  readonly ring: number;
  readonly down: boolean;
}

/** The stick's tilt the player wants this moment, x right and y down. */
export type Tilt = readonly [number, number];

const POINTER_ID = 7;
/** Where the left thumb lands in the stick's zone, from its bottom-left corner, px. */
const STICK_HOME = { x: 92, y: 88 };
/** How far the thumb pushes from where it landed, px: past the knob's travel. */
const STICK_REACH = 44;
/** A tap shows its thumb this long before it lands, and its ring this long after. */
const TAP_LEAD = 0.22;
const TAP_RING = 0.5;

function testId(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function centreOf(element: HTMLElement): { x: number; y: number } {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function pointer(type: string, target: Element, x: number, y: number): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      pointerId: POINTER_ID,
      pointerType: 'touch',
      isPrimary: true,
      clientX: x,
      clientY: y,
      bubbles: true,
      cancelable: true,
    }),
  );
}

/** Puts letters in a React field the way typing does: the native setter, then input. */
function typeInto(field: HTMLInputElement | HTMLTextAreaElement, text: string): void {
  const proto =
    field instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  /* The prototype's setter, with the field as `this`: React's own tracker is bypassed. */
  Reflect.set(proto, 'value', text, field);
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

/**
 * A synthetic pointer has no capture to take. The stick asks for it on every
 * press; in the film the press is ours, so a refusal is not an error.
 */
export function forgivePointerCapture(): () => void {
  const original = Object.getOwnPropertyDescriptor(Element.prototype, 'setPointerCapture');
  if (original === undefined) return () => undefined;
  Object.defineProperty(Element.prototype, 'setPointerCapture', {
    ...original,
    value(this: Element, id: number): void {
      try {
        Reflect.apply(original.value as (id: number) => void, this, [id]);
      } catch {
        /* No live pointer behind a scripted press: nothing to capture. */
      }
    },
  });
  return () => {
    Object.defineProperty(Element.prototype, 'setPointerCapture', original);
  };
}

export interface Thumbs {
  /** Plays everything due by `time`; returns the marks to draw. */
  readonly step: (time: number, tilt: Tilt | null) => readonly ThumbMark[];
}

export function thumbsFor(script: ReelScript): Thumbs {
  const tapped = new Set<number>();
  let stickOrigin: { x: number; y: number } | null = null;
  const lastTap: { x: number; y: number; at: number } = { x: 0, y: 0, at: -10 };
  let lastTime = 0;

  const stickZone = (): HTMLElement | null => testId('joystick');

  const releaseStick = (): void => {
    const zone = stickZone();
    if (zone !== null && stickOrigin !== null) {
      pointer('pointerup', zone, stickOrigin.x, stickOrigin.y);
    }
    stickOrigin = null;
  };

  return {
    step(time, tilt) {
      const marks: ThumbMark[] = [];
      /* The clock set back (the capture's reset): the script starts again. */
      if (time < lastTime - 0.25) {
        tapped.clear();
        lastTap.at = -10;
      }
      lastTime = time;

      /* The left thumb, on the stick. */
      const holding = script.stick.some((hold) => time >= hold.from && time < hold.to);
      const zone = stickZone();
      if (holding && tilt !== null && zone !== null) {
        if (stickOrigin === null) {
          const box = zone.getBoundingClientRect();
          stickOrigin = { x: box.left + STICK_HOME.x, y: box.bottom - STICK_HOME.y };
          pointer('pointerdown', zone, stickOrigin.x, stickOrigin.y);
        }
        const x = stickOrigin.x + tilt[0] * STICK_REACH;
        const y = stickOrigin.y + tilt[1] * STICK_REACH;
        pointer('pointermove', zone, x, y);
        marks.push({ x, y, ring: 1, down: true });
      } else if (stickOrigin !== null) {
        releaseStick();
      }

      /* The right thumb, on the buttons: one press a frame, as a thumb can. */
      let pressed = false;
      script.taps.forEach((tap, index) => {
        const element = testId(tap.target);
        if (time >= tap.t - TAP_LEAD && time < tap.t && element !== null) {
          const at = centreOf(element);
          marks.push({ ...at, ring: 0, down: false });
        }
        /* A control still on its way in is pressed the frame it arrives. */
        if (time >= tap.t && !tapped.has(index) && !pressed && element !== null) {
          pressed = true;
          tapped.add(index);
          const at = centreOf(element);
          lastTap.x = at.x;
          lastTap.y = at.y;
          lastTap.at = time;
          element.click();
        }
      });
      if (time >= lastTap.at && time - lastTap.at < TAP_RING) {
        marks.push({
          x: lastTap.x,
          y: lastTap.y,
          ring: (time - lastTap.at) / TAP_RING,
          down: true,
        });
      }

      /* Typing: the letters so far, and the thumb over the field. */
      for (const typing of script.typing) {
        if (time < typing.t) continue;
        const field = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
          `[data-testid="${typing.target}"]`,
        );
        if (field === null) continue;
        const k = Math.min(1, (time - typing.t) / (typing.to - typing.t));
        const shown = typing.text.slice(0, Math.round(k * typing.text.length));
        if (time <= typing.to + 0.2 && field.value !== shown) typeInto(field, shown);
        if (time < typing.to) {
          const box = field.getBoundingClientRect();
          /* A thumb hopping over the keys: across the field, letter by letter. */
          const hop = (Math.round(k * typing.text.length) * 37) % 100;
          marks.push({
            x: box.left + box.width * (0.15 + 0.7 * (hop / 100)),
            y: box.top + box.height / 2,
            ring: (time * 6) % 1,
            down: true,
          });
        }
      }
      return marks;
    },
  };
}
