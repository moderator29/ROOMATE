/**
 * One movement intent, however the player expressed it.
 *
 * Touch is the main input (CLAUDE.md section 3), so the thumb stick feeds
 * this directly; a gamepad and the keyboard are read beside it for a desk.
 * Nothing here depends on hover. The vector is camera-relative: the raccoon
 * walks the way the stick points on screen.
 *
 * One device drives at a time, in this order: a thumb on the glass, then a
 * gamepad stick out of its dead zone, then the keys. Each is its own small
 * machine (`stick.ts`, `gamepad.ts`, `keys.ts`) and every one of them is
 * put back to rest from one place (`lifecycle.ts`).
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { cameraView } from '../scene/cameraView.ts';
import type { MoveInput } from '@roomate/sim';
import { isTyping } from './typing.ts';
import { KeyMachine } from './keys.ts';
import { connectedPads, PadMachine } from './gamepad.ts';
import { STICK_REST, type StickVector } from './stick.ts';
import { inputSuspended, installInputLifecycle, onFreed, onRest } from './lifecycle.ts';
import { HeldThumb } from './heldThumb.ts';
import { heldToWalk } from './walking.ts';
import { playerTurn } from './orbitGesture.ts';
import { driveNow, type InputDevice } from './drive.ts';
import { perfStats } from '../perf/stats.ts';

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
export function toWorld(x: number, z: number, yawDegrees: number): { x: number; z: number } {
  const yaw = (yawDegrees * Math.PI) / 180;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return { x: x * cos + z * sin, z: -x * sin + z * cos };
}

/** A held push, read against the picture as it is drawn (`heldThumb.ts`). */
export class HeldBasis {
  readonly #thumb = new HeldThumb();

  constructor(
    private readonly cameraYaw: () => number = () => cameraView.yaw,
    private readonly handTurn: () => number = () => playerTurn.degrees,
  ) {}

  worldOf(
    x: number,
    z: number,
    run: boolean,
    device: InputDevice = 'stick',
    seconds = 1 / 60,
  ): MoveInput {
    if (x === 0 && z === 0) {
      this.#thumb.release();
      return { x: 0, z: 0, run: false };
    }
    const at = device === 'keys' ? 'once' : 'eased';
    const line = this.#thumb.lineOf(x, z, this.cameraYaw(), this.handTurn(), at, seconds);
    return { ...toWorld(0, Math.hypot(x, z), line), run };
  }
}

export interface InputSource {
  /** Reads the current intent. Called once a frame, `seconds` after the last; never triggers a render. */
  readonly read: (seconds?: number) => MoveInput;
  /** The joystick calls this; tilt beyond MOVEMENT.runTilt is a run. */
  readonly setStick: (x: number, z: number, run: boolean) => void;
}

/**
 * The player's intent in screen space, from whichever device is driving,
 * and which one that was. Pure but for the three machines handed in.
 */
export function pickDevice(
  suspended: boolean,
  stick: StickVector,
  pad: StickVector,
  keys: StickVector,
): { readonly vector: StickVector; readonly device: InputDevice } {
  if (suspended) return { vector: STICK_REST, device: 'none' };
  if (stick.x !== 0 || stick.z !== 0) return { vector: stick, device: 'stick' };
  if (pad.x !== 0 || pad.z !== 0) return { vector: pad, device: 'gamepad' };
  if (keys.x !== 0 || keys.z !== 0) return { vector: keys, device: 'keys' };
  return { vector: STICK_REST, device: 'none' };
}

export function useInput(): InputSource {
  const keys = useMemo(() => new KeyMachine(), []);
  const pad = useMemo(() => new PadMachine(), []);
  /* Screen space, as the thumb pushed it; turned into the world on read. */
  const stick = useRef<StickVector>(STICK_REST);
  const basis = useRef(new HeldBasis());

  useEffect(() => {
    const down = (e: KeyboardEvent): void => {
      // A name or a chat line keeps its letters: W, A, S and D are words there.
      // Arrow keys scroll the page otherwise, and the game screen never scrolls.
      if (keys.press(e, isTyping(e.target) || inputSuspended())) e.preventDefault();
      heldToWalk('keys', keys.held);
    };
    const up = (e: KeyboardEvent): void => {
      keys.release(e);
      heldToWalk('keys', keys.held);
    };
    const uninstall = installInputLifecycle(window, document);
    const stopRest = onRest((reason) => {
      /* The joystick lets go of its own hold; this is the value it left here. */
      if (reason !== 'fingers-up') {
        stick.current = STICK_REST;
        perfStats.stickPush = 0;
        if (reason === 'overlay') keys.setAside();
        else keys.clear();
        heldToWalk('keys', false);
        pad.reset();
      }
    });

    /* A key still down when the card goes walks him on, as a thumb does. */
    const stopFreed = onFreed(() => {
      if (keys.takeUp()) heldToWalk('keys', true);
    });

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      heldToWalk('keys', false);
      stopFreed();
      stopRest();
      uninstall();
    };
  }, [keys, pad]);

  const setStick = useCallback((x: number, z: number, run: boolean): void => {
    stick.current = x === 0 && z === 0 ? STICK_REST : { x, z, run };
    perfStats.stickPush = Math.hypot(x, z);
  }, []);

  const read = useCallback(
    (seconds?: number): MoveInput => {
      const suspended = inputSuspended();
      /* A pad is read every frame even when something else drives, so it
       notices its own stick coming back to rest. */
      const padMove = suspended ? STICK_REST : pad.read(connectedPads()).move;
      if (suspended) pad.reset();
      const { vector, device } = pickDevice(suspended, stick.current, padMove, keys.vector);
      driveNow.device = device;
      return basis.current.worldOf(vector.x, vector.z, vector.run, device, seconds);
    },
    [keys, pad],
  );

  return { read, setStick };
}
