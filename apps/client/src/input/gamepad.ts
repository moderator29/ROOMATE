/**
 * A gamepad as a state machine, with no browser in it.
 *
 * The browser hands over a snapshot of axes and buttons each frame. Three
 * things make a pad move a raccoon nobody is steering, and each is closed
 * here:
 *
 * - A worn stick rests off centre. Inside the dead zone it is at rest.
 * - A pad that is not the standard layout puts triggers on the stick axes,
 *   resting at -1. Only the standard layout is read.
 * - A pad that connects, or comes back from a sheet or another window,
 *   with a stick already over is not a push anybody just made. A pad drives
 *   only after it has been seen at rest ("armed"), and disarms on every reset.
 *
 * A pad that disconnects is simply not there on the next frame: rest.
 */

import { GAMEPAD } from '@roomate/content';
import { shapePush, STICK_REST, type StickVector } from './stick.ts';

/** The part of the browser's `Gamepad` this reads. */
export interface PadSnapshot {
  readonly connected: boolean;
  readonly mapping: string;
  readonly axes: readonly number[];
  readonly buttons: readonly { readonly value: number }[];
}

export interface PadRead {
  readonly move: StickVector;
  /** The right stick, shaped: x turns the camera, y tilts it. Each -1 to 1. */
  readonly look: { readonly x: number; readonly y: number };
  /** Right trigger minus left trigger: positive zooms in. -1 to 1. */
  readonly zoom: number;
}

export const PAD_REST: PadRead = { move: STICK_REST, look: { x: 0, y: 0 }, zoom: 0 };

/** Standard layout: left stick 0 and 1, right stick 2 and 3, triggers 6 and 7. */
const LEFT_TRIGGER = 6;
const RIGHT_TRIGGER = 7;

function trigger(pad: PadSnapshot, index: number): number {
  const value = pad.buttons[index]?.value ?? 0;
  return value > GAMEPAD.triggerDeadZone ? value : 0;
}

function atRest(pad: PadSnapshot): boolean {
  const left = Math.hypot(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
  const right = Math.hypot(pad.axes[2] ?? 0, pad.axes[3] ?? 0);
  return (
    left <= GAMEPAD.deadZone &&
    right <= GAMEPAD.deadZone &&
    trigger(pad, LEFT_TRIGGER) === 0 &&
    trigger(pad, RIGHT_TRIGGER) === 0
  );
}

export class PadMachine {
  private armed = false;

  /** One frame's read of the first usable pad, or of none. */
  read(pads: readonly (PadSnapshot | null)[]): PadRead {
    const pad = pads.find(
      (candidate): candidate is PadSnapshot =>
        candidate !== null && candidate.connected && candidate.mapping === 'standard',
    );
    if (pad === undefined) {
      this.armed = false;
      return PAD_REST;
    }
    if (!this.armed) {
      this.armed = atRest(pad);
      return PAD_REST;
    }
    const look = shapePush(pad.axes[2] ?? 0, pad.axes[3] ?? 0, GAMEPAD);
    return {
      move: shapePush(pad.axes[0] ?? 0, pad.axes[1] ?? 0, GAMEPAD),
      look: { x: look.x, y: look.z },
      zoom: trigger(pad, RIGHT_TRIGGER) - trigger(pad, LEFT_TRIGGER),
    };
  }

  /** Whatever is held now was held before; it has to come back to rest to count. */
  reset(): void {
    this.armed = false;
  }
}

/** The pads the browser has, or none where it has no such thing. */
export function connectedPads(): readonly (PadSnapshot | null)[] {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return [];
  return navigator.getGamepads();
}
