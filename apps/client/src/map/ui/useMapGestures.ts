/**
 * Hands on the map: one finger drags and throws, two pinch and lean, a double
 * tap comes closer, two fingers tapped together go back out; a mouse drags
 * and its wheel zooms; the keyboard does all of it.
 *
 * A press that moves less than a few pixels is a tap and reaches the pin
 * underneath. One that moves more is a drag, and the click after it is
 * swallowed, so panning never opens a place by accident.
 */

import { useEffect } from 'react';
import { oursToMove } from '../../input/oursToMove.ts';
import type { ScreenPoint } from '../draw/projection.ts';
import type { MapEngine } from './mapEngine.ts';

const TAP_SLOP_PX = 7;
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 28;
const TAP_MS = 260;
/** Speed is read over this much of the end of a drag, so a pause before letting go is a stop. */
const SPEED_MS = 90;
const NUDGE_PX = 120;

interface Sample {
  readonly at: number;
  readonly x: number;
  readonly y: number;
}

/**
 * Pixels a millisecond over the last moments of a drag. A slow phone sends
 * its moves far apart, so the last two always count, as long as the finger
 * was still moving when it let go.
 */
export function speedOf(samples: readonly Sample[], now: number): { vx: number; vy: number } {
  const last = samples[samples.length - 1];
  if (last === undefined || now - last.at > SPEED_MS) return { vx: 0, vy: 0 };
  const first = samples.find((sample) => now - sample.at <= SPEED_MS);
  const from = first === last ? samples[samples.length - 2] : first;
  if (from === undefined || last.at - from.at < 8) return { vx: 0, vy: 0 };
  const ms = last.at - from.at;
  return { vx: (last.x - from.x) / ms, vy: (last.y - from.y) / ms };
}

export function useMapGestures(
  target: React.RefObject<HTMLElement | null>,
  engineOf: React.RefObject<MapEngine | null>,
  /** One quick tap on the city itself, not on a pin or a name. */
  onTap: React.RefObject<(at: ScreenPoint) => void>,
): void {
  useEffect(() => {
    const element = target.current;
    if (element === null) return undefined;
    const pointers = new Map<number, ScreenPoint>();
    let samples: Sample[] = [];
    let travelled = 0;
    let pair: { gap: number; middle: ScreenPoint } | null = null;
    let began = 0;
    let most = 0;
    let lastTap: Sample | null = null;

    const local = (event: PointerEvent | WheelEvent): ScreenPoint => {
      const box = element.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const pairNow = (): { gap: number; middle: ScreenPoint } | null => {
      const [a, b] = [...pointers.values()];
      if (a === undefined || b === undefined) return null;
      return {
        gap: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      };
    };

    const down = (event: PointerEvent): void => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      if (event.target instanceof Element && event.target.closest('[data-map-ui]') !== null) return;
      if (pointers.size === 0) {
        travelled = 0;
        most = 0;
        samples = [];
        began = event.timeStamp;
      }
      pointers.set(event.pointerId, local(event));
      most = Math.max(most, pointers.size);
      pair = pairNow();
      engineOf.current?.grab();
    };

    const move = (event: PointerEvent): void => {
      const before = pointers.get(event.pointerId);
      const engine = engineOf.current;
      if (before === undefined || engine === null) return;
      const now = local(event);
      pointers.set(event.pointerId, now);
      const dx = now.x - before.x;
      const dy = now.y - before.y;
      travelled += Math.hypot(dx, dy);
      if (travelled <= TAP_SLOP_PX) return;
      if (!element.hasPointerCapture(event.pointerId)) element.setPointerCapture(event.pointerId);
      if (pointers.size === 1) {
        samples.push({ at: event.timeStamp, ...now });
        if (samples.length > 24) samples.shift();
        engine.drag(dx, dy);
        return;
      }
      const next = pairNow();
      if (pair === null || next === null) return;
      const across = next.middle.x - pair.middle.x;
      const along = next.middle.y - pair.middle.y;
      const factor = next.gap / pair.gap;
      /* Both fingers sliding up or down and hardly spreading is a lean, not a pan. */
      const leaning = Math.abs(along) > Math.abs(across) * 1.6 && Math.abs(factor - 1) < 0.012;
      if (leaning) engine.pinch(1, next.middle, -along * 0.0042);
      else {
        engine.drag(across, along);
        engine.pinch(factor, next.middle);
      }
      pair = next;
    };

    const up = (event: PointerEvent): void => {
      if (!pointers.delete(event.pointerId)) return;
      if (element.hasPointerCapture(event.pointerId))
        element.releasePointerCapture(event.pointerId);
      pair = pairNow();
      if (pointers.size > 0) {
        samples = [];
        return;
      }
      const engine = engineOf.current;
      if (engine === null) return;
      const { vx, vy } = speedOf(samples, event.timeStamp);
      engine.release(vx, vy);
      if (travelled > TAP_SLOP_PX || event.timeStamp - began > TAP_MS) return;
      if (most >= 2) {
        engine.step(1 / 2.2);
        return;
      }
      const at = { at: event.timeStamp, ...local(event) };
      const again =
        lastTap !== null &&
        at.at - lastTap.at < DOUBLE_TAP_MS &&
        Math.hypot(at.x - lastTap.x, at.y - lastTap.y) < DOUBLE_TAP_PX;
      lastTap = again ? null : at;
      if (again) engine.step(2.2, at);
      else if (event.target instanceof Element && event.target.closest('button') === null)
        onTap.current(at);
    };

    const click = (event: MouseEvent): void => {
      if (travelled <= TAP_SLOP_PX) return;
      event.stopPropagation();
      event.preventDefault();
      travelled = 0;
    };

    const wheel = (event: WheelEvent): void => {
      if (event.target instanceof Element && event.target.closest('[data-map-ui]') !== null) return;
      event.preventDefault();
      const engine = engineOf.current;
      if (engine === null) return;
      /* A trackpad pinch arrives as a wheel with ctrl held, in much smaller steps. */
      engine.step(Math.exp(-event.deltaY * (event.ctrlKey ? 0.012 : 0.0022)), local(event));
    };

    const key = (event: KeyboardEvent): void => {
      const engine = engineOf.current;
      if (engine === null || event.target !== element) return;
      const does: Readonly<Record<string, () => void>> = {
        ArrowLeft: () => {
          engine.nudge(NUDGE_PX, 0);
        },
        ArrowRight: () => {
          engine.nudge(-NUDGE_PX, 0);
        },
        ArrowUp: () => {
          engine.nudge(0, NUDGE_PX);
        },
        ArrowDown: () => {
          engine.nudge(0, -NUDGE_PX);
        },
        '+': () => {
          engine.step(1.6);
        },
        '=': () => {
          engine.step(1.6);
        },
        '-': () => {
          engine.step(1 / 1.6);
        },
        '[': () => {
          engine.leanBy(-0.14);
        },
        ']': () => {
          engine.leanBy(0.14);
        },
      };
      const action = does[event.key];
      if (action === undefined) return;
      event.preventDefault();
      action();
    };

    const letGo = oursToMove(element);
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('click', click, true);
    element.addEventListener('wheel', wheel, { passive: false });
    element.addEventListener('keydown', key);
    return () => {
      letGo();
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('click', click, true);
      element.removeEventListener('wheel', wheel);
      element.removeEventListener('keydown', key);
    };
  }, [target, engineOf, onTap]);
}
