/**
 * The movement keys as a state machine, with no browser in it.
 *
 * A key is down from a fresh press until its release, or until anything
 * that can swallow the release: the window losing focus, a sheet opening, a
 * chord with the command, control or alt key (the system keeps the release
 * of the other key for itself), a context menu.
 *
 * A card over the game is not one of those: its release still reaches the
 * page. `setAside` rests the keys under it and `takeUp` gives back the ones
 * that never came up.
 */

import type { StickVector } from './stick.ts';
import { STICK_REST } from './stick.ts';

const KEY_VECTORS: Readonly<Record<string, readonly [number, number]>> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

const CHORD_KEYS: ReadonlySet<string> = new Set(['Meta', 'Control', 'Alt', 'OS']);

export interface KeyPress {
  readonly code: string;
  readonly key: string;
  readonly repeat?: boolean;
  readonly metaKey?: boolean;
  readonly ctrlKey?: boolean;
  readonly altKey?: boolean;
}

export class KeyMachine {
  private readonly down = new Set<string>();
  /** Still down under a card, which rested them. */
  private readonly waiting = new Set<string>();
  private shift = false;

  /** True when the press is a movement key this took, so the page must not scroll for it. */
  press(event: KeyPress, typing: boolean): boolean {
    if (
      CHORD_KEYS.has(event.key) ||
      event.metaKey === true ||
      event.ctrlKey === true ||
      event.altKey === true
    ) {
      /* A chord is not a walk, and its releases cannot be trusted. */
      this.clear();
      return false;
    }
    if (typing) return false;
    if (event.key === 'Shift') {
      this.shift = true;
      return false;
    }
    if (!(event.code in KEY_VECTORS)) return false;
    /*
     * Only a fresh press puts a key down. The system's own repeat of a held
     * key would otherwise put it straight back after a focus change had
     * cleared it, or under a card, and he would walk off with nobody having
     * pressed anything new.
     */
    if (event.repeat !== true) this.down.add(event.code);
    return true;
  }

  release(event: Pick<KeyPress, 'code' | 'key'>): void {
    if (CHORD_KEYS.has(event.key)) {
      this.clear();
      return;
    }
    this.down.delete(event.code);
    this.waiting.delete(event.code);
    if (event.key === 'Shift') this.shift = false;
  }

  clear(): void {
    this.down.clear();
    this.waiting.clear();
    this.shift = false;
  }

  /** To rest under a card, remembering what is held. Shift is only a pace, and stays. */
  setAside(): void {
    for (const code of this.down) this.waiting.add(code);
    this.down.clear();
  }

  /** The card is gone: the keys that never came up walk again. True if there are any. */
  takeUp(): boolean {
    for (const code of this.waiting) this.down.add(code);
    this.waiting.clear();
    return this.held;
  }

  /** Whether any movement key is down, two that cancel out included. */
  get held(): boolean {
    return this.down.size > 0;
  }

  get vector(): StickVector {
    let x = 0;
    let z = 0;
    for (const code of this.down) {
      const v = KEY_VECTORS[code];
      if (v !== undefined) {
        x += v[0];
        z += v[1];
      }
    }
    const length = Math.hypot(x, z);
    if (length === 0) return STICK_REST;
    /* Diagonals must not be faster than the cardinals. */
    return { x: x / length, z: z / length, run: this.shift };
  }
}
