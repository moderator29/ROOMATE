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
import { STICK } from '@roomate/content';
import type { MoveInput } from '@roomate/sim';
import { isTyping } from './typing.ts';
import { HeldThumb } from './heldThumb.ts';
import { KeyMachine } from './keys.ts';
import { connectedPads, PadMachine } from './gamepad.ts';
import { STICK_REST, type StickVector } from './stick.ts';
import { inputSuspended, installInputLifecycle, onFreed, onRest } from './lifecycle.ts';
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
 *
 * A turn the player makes with his own hand is the exception: he is
 * looking at the screen as he drags it, and "up" has to stay up the screen.
 * The held bearing follows his drag degree for degree, and follows nothing
 * the camera does by itself.
 *
 * A thumb on the glass trembles and is late, and has rules of its own
 * (`heldThumb.ts`); a key and a gamepad's stick are read here.
 */
export class HeldBasis {
  private yaw: number | null = null;
  private angle = 0;
  private turn = 0;
  readonly #thumb = new HeldThumb();

  constructor(
    private readonly cameraYaw: () => number = () => cameraView.yaw,
    private readonly handTurn: () => number = () => playerTurn.degrees,
  ) {}

  /** `seconds` is the time since the last reading; only a thumb is listened to over time, and by how far out it is. */
  worldOf(
    x: number,
    z: number,
    run: boolean,
    device: InputDevice = 'stick',
    seconds = 1 / 60,
    outPx: number = STICK.radiusPx,
  ): MoveInput {
    if (x === 0 && z === 0) {
      this.yaw = null;
      this.#thumb.release();
      return { x: 0, z: 0, run: false };
    }
    if (device === 'stick') {
      this.yaw = null;
      const basis = this.#thumb.basisFor(x, z, this.cameraYaw(), this.handTurn(), seconds, outPx);
      return { ...toWorld(x, z, basis), run };
    }
    this.#thumb.release();
    const angle = Math.atan2(x, z);
    const swing = Math.abs(((angle - this.angle + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
    const turn = this.handTurn();
    if (this.yaw === null || swing > REAIM_RADIANS) {
      this.yaw = this.cameraYaw();
      this.angle = angle;
    } else {
      this.yaw += turn - this.turn;
    }
    this.turn = turn;
    const world = toWorld(x, z, this.yaw);
    return { x: world.x, z: world.z, run };
  }
}

export interface InputSource {
  /** Reads the current intent. Called once a frame, `seconds` after the last; never triggers a render. */
  readonly read: (seconds?: number) => MoveInput;
  /** The joystick calls this; tilt beyond MOVEMENT.runTilt is a run. */
  readonly setStick: (x: number, z: number, run: boolean, outPx?: number) => void;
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
  /** How far out on the glass that thumb is, in pixels. */
  const outPx = useRef<number | undefined>(undefined);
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

  const setStick = useCallback((x: number, z: number, run: boolean, px?: number): void => {
    outPx.current = px;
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
      return basis.current.worldOf(vector.x, vector.z, vector.run, device, seconds, outPx.current);
    },
    [keys, pad],
  );

  return { read, setStick };
}
