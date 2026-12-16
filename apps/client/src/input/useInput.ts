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
import { cameraView } from '../scene/cameraView.ts';
import type { MoveInput } from '@roomate/sim';
import { isTyping } from './typing.ts';

/*
 * The screen is not the world.
 *
 * The camera sits on a compass bearing — `CAMERA.yaw`, 45 degrees, in the
 * flat; out of doors whichever quarter of the street is open — and the
 * simulation reads x and z as world axes with no idea a camera exists,
 * which is correct: `packages/sim` must stay pure. So a stick vector handed
 * straight through would be the camera's bearing out. The rotation belongs
 * here, on the client, where the camera is known. The sim still receives a
 * world-space intent.
 *
 * Screen up is away from the camera. At 45 degrees the camera is to the
 * south-east, so away from it is north-west: a rotation by minus the yaw.
 */
function toWorld(x: number, z: number, yawDegrees: number): { x: number; z: number } {
  const yaw = (yawDegrees * Math.PI) / 180;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return { x: x * cos + z * sin, z: -x * sin + z * cos };
}

/**
 * How far the held direction has to swing on screen, in radians, before the
 * walk is re-read against where the camera is now.
 */
const REAIM_RADIANS = Math.PI / 5;

/**
 * The camera bearing a held direction is read against.
 *
 * Out of doors the camera turns to the open quarter of the street, and it
 * turns while the raccoon is walking. A stick read against the camera's
 * bearing every frame then walked a direction that turned with the camera,
 * which turned the raccoon, which turned the camera: held straight down
 * the screen, he spun on the spot. So the bearing is taken when a direction
 * is first held and kept until it is let go, or until the player points
 * somewhere clearly new — the way every third-person game holds a stick.
 */
class HeldBasis {
  private yaw: number | null = null;
  private angle = 0;

  worldOf(x: number, z: number, run: boolean): MoveInput {
    if (x === 0 && z === 0) {
      this.yaw = null;
      return { x: 0, z: 0, run: false };
    }
    const angle = Math.atan2(x, z);
    const swing = Math.abs(((angle - this.angle + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
    if (this.yaw === null || swing > REAIM_RADIANS) {
      this.yaw = cameraView.yaw;
      this.angle = angle;
    }
    const world = toWorld(x, z, this.yaw);
    return { x: world.x, z: world.z, run };
  }
}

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
  /* Screen space, as the thumb pushed it; turned into the world on read. */
  const stick = useRef<MoveInput>({ x: 0, z: 0, run: false });
  const basis = useRef(new HeldBasis());

  useEffect(() => {
    const down = (e: KeyboardEvent): void => {
      // A name or a chat line keeps its letters: W, A, S and D are words there.
      if (isTyping(e.target)) return;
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
    const held = stick.current;
    if (held.x !== 0 || held.z !== 0) return basis.current.worldOf(held.x, held.z, held.run);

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
    if (length === 0) return basis.current.worldOf(0, 0, false);
    // Diagonals must not be faster than the cardinals.
    return basis.current.worldOf(x / length, z / length, shift.current);
  }, []);

  return { read, setStick };
}
