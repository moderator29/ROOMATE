/**
 * One movement intent, however the player expressed it.
 *
 * Touch is the main input (CLAUDE.md section 3), so the joystick feeds this
 * directly; the keyboard is added on top for desktop. Nothing here depends on
 * hover. The vector is camera-relative: the raccoon walks the way the stick
 * points on screen, which is the only thing that feels right with a fixed
 * three-quarter camera.
 */

import { useCallback, useEffect, useRef } from 'react';
import type { MoveInput } from '@roomate/sim';

const KEY_VECTORS: Record<string, readonly [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export interface InputSource {
  /** Reads the current intent. Called once a frame, never triggers a render. */
  readonly read: () => MoveInput;
  /** The joystick calls this; tilt beyond MOVEMENT.runTilt is a run. */
  readonly setStick: (x: number, z: number, run: boolean) => void;
}

export function useInput(): InputSource {
  const keys = useRef(new Set<string>());
  const shift = useRef(false);
  const stick = useRef<MoveInput>({ x: 0, z: 0, run: false });

  useEffect(() => {
    const down = (e: KeyboardEvent): void => {
      if (e.code in KEY_VECTORS) {
        keys.current.add(e.code);
        // Arrow keys scroll the page otherwise, and the game screen never
        // scrolls.
        e.preventDefault();
      }
      if (e.key === 'Shift') shift.current = true;
    };
    const up = (e: KeyboardEvent): void => {
      keys.current.delete(e.code);
      if (e.key === 'Shift') shift.current = false;
    };
    // A tab switch never leaves a key stuck down.
    const clear = (): void => {
      keys.current.clear();
      shift.current = false;
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
    };
  }, []);

  const setStick = useCallback((x: number, z: number, run: boolean): void => {
    stick.current = { x, z, run };
  }, []);

  const read = useCallback((): MoveInput => {
    // The stick wins while it is held: a player with a thumb down is not also
    // on the keyboard.
    if (stick.current.x !== 0 || stick.current.z !== 0) return stick.current;

    let x = 0;
    let z = 0;
    for (const code of keys.current) {
      const v = KEY_VECTORS[code];
      if (v) {
        x += v[0];
        z += v[1];
      }
    }
    const length = Math.hypot(x, z);
    if (length === 0) return { x: 0, z: 0, run: false };
    // Diagonals must not be faster than the cardinals.
    return { x: x / length, z: z / length, run: shift.current };
  }, []);

  return { read, setStick };
}
