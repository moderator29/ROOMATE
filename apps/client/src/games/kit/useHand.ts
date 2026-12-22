/** The thumb on the glass and the keys under a hand, written to the handle as they move. */

import { useEffect, useRef } from 'react';
import { GAME_KIT } from '@roomate/content';
import type { GameHandle } from './handle.ts';
import type { GameControl, GameSpec } from './spec.ts';

interface Touch {
  readonly id: number;
  readonly startX: number;
  readonly startY: number;
  readonly at: number;
  /** Where the finger and the hand were when they last agreed. */
  x: number;
  y: number;
  handX: number;
  handY: number;
  moved: boolean;
}

export type GlassHandlers = Pick<
  React.DOMAttributes<HTMLDivElement>,
  'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel'
>;

const clamp = (value: number): number => Math.max(-1, Math.min(1, value));

/** The glass: drag from anywhere, tap anywhere. `on` while there is something to do. */
export function useGlass<State, Event>(
  handle: { readonly current: GameHandle<State, Event> },
  control: GameControl,
  on: boolean,
): GlassHandlers {
  const touch = useRef<Touch | null>(null);
  useEffect(() => {
    if (!on) touch.current = null;
  }, [on]);
  const drags = control === 'slide' || control === 'stir' || control === 'stir-tap';

  return {
    onPointerDown: (event) => {
      if (!on || control === 'none') return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const { hand } = handle.current;
      if (control === 'tap') hand.taps += 1;
      touch.current = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        at: event.timeStamp,
        x: event.clientX,
        y: event.clientY,
        handX: hand.x,
        handY: hand.y,
        moved: false,
      };
    },
    onPointerMove: (event) => {
      const from = touch.current;
      if (!drags || from === null || from.id !== event.pointerId) return;
      const far = Math.hypot(event.clientX - from.startX, event.clientY - from.startY);
      if (far > GAME_KIT.tap.pixels) from.moved = true;
      if (control === 'stir-tap' && !from.moved) return;
      const { hand } = handle.current;
      const askedX = from.handX + (event.clientX - from.x) / GAME_KIT.thumbReach;
      const askedY = from.handY - (event.clientY - from.y) / GAME_KIT.thumbReach;
      hand.x = clamp(askedX);
      if (control !== 'slide') hand.y = clamp(askedY);
      /* Pushed past the end: the hand's own middle moves along, so coming back answers at once. */
      if (askedX !== hand.x) {
        from.x = event.clientX;
        from.handX = hand.x;
      }
      if (askedY !== hand.y) {
        from.y = event.clientY;
        from.handY = hand.y;
      }
    },
    onPointerUp: (event) => {
      const from = touch.current;
      if (from === null || from.id !== event.pointerId) return;
      touch.current = null;
      const brief = event.timeStamp - from.at <= GAME_KIT.tap.seconds * 1000;
      if (control === 'stir-tap' && brief && !from.moved) handle.current.hand.taps += 1;
    },
    onPointerCancel: () => {
      touch.current = null;
    },
  };
}

const WAYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  a: [-1, 0],
  ArrowRight: [1, 0],
  d: [1, 0],
  ArrowUp: [0, 1],
  w: [0, 1],
  ArrowDown: [0, -1],
  s: [0, -1],
};

/** Arrows or WASD move, Space taps, Enter is the gold button, Escape or P stops the game. */
export function useKeys<State, Event>(
  game: GameSpec<State, Event>,
  handle: { readonly current: GameHandle<State, Event> },
  playing: boolean,
  onPause: () => void,
): void {
  const pause = useRef(onPause);
  pause.current = onPause;
  useEffect(() => {
    const held = new Set<string>();
    const { keys } = handle.current;
    const way = (): void => {
      const was = keys.x !== 0 || keys.y !== 0;
      let x = 0;
      let y = 0;
      for (const key of held) {
        x += WAYS[key]?.[0] ?? 0;
        y += WAYS[key]?.[1] ?? 0;
      }
      keys.x = Math.sign(x);
      keys.y = Math.sign(y);
      /* Let go: stop here, not where the key was heading. */
      if (was && keys.x === 0 && keys.y === 0 && game.keys !== undefined) {
        const { run, hand } = handle.current;
        const rest = game.keys(run.state, keys);
        hand.x = clamp(rest.x);
        hand.y = clamp(rest.y);
      }
    };
    const name = (event: KeyboardEvent): string =>
      event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const down = (event: KeyboardEvent): void => {
      const key = name(event);
      if (key === 'Escape' || key === 'p') {
        event.preventDefault();
        event.stopPropagation();
        pause.current();
        return;
      }
      if (!playing) return;
      const { run, hand } = handle.current;
      if (key === ' ' || key === 'Enter') {
        /* The gold button is a real button: with the focus on it, it presses itself. */
        if (event.repeat || event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        if (key === 'Enter' && (game.act?.(run.state) ?? null) !== null) hand.acts += 1;
        else if (game.control(run.state).endsWith('tap')) hand.taps += 1;
        return;
      }
      if (WAYS[key] === undefined || game.keys === undefined) return;
      event.preventDefault();
      held.add(key);
      way();
    };
    const up = (event: KeyboardEvent): void => {
      held.delete(name(event));
      way();
    };
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up);
      keys.x = 0;
      keys.y = 0;
    };
  }, [game, handle, playing]);
}
