/**
 * The thumb stick as a state machine, with no browser in it.
 *
 * One pointer holds the stick at a time. It is at rest unless that pointer
 * is down, and every way a hold can end comes back through `release` or
 * `reset`: a lift, a cancel, lost capture, the window losing focus, a sheet
 * opening, the stick leaving the screen. Nothing else writes the vector.
 *
 * The centre is where the thumb landed, always. The pad is drawn where it
 * fits (`padCentre`), which near an edge is not the same place; when the
 * two were the same, landing near an edge was a full push away from it.
 */

import { MOVEMENT, STICK } from '@roomate/content';

export interface StickVector {
  /** Screen space: x to the right, z down the screen, length 0 to 1. */
  readonly x: number;
  readonly z: number;
  readonly run: boolean;
}

export const STICK_REST: StickVector = { x: 0, z: 0, run: false };

/** What a dead zone, a full-tilt point and a response curve are read from. */
export interface StickShape {
  readonly deadZone: number;
  readonly fullAt: number;
  readonly curve: number;
}

/**
 * A raw offset, as a share of full travel on each axis, shaped into a push.
 *
 * The dead zone is a circle, not a square per axis, so a diagonal is not
 * harder to start than a cardinal, and the travel left outside it is
 * rescaled to the whole range: the first step out of it is a crawl, not a
 * jump to the dead zone's own share.
 */
export function shapePush(rawX: number, rawZ: number, shape: StickShape = STICK): StickVector {
  const length = Math.hypot(rawX, rawZ);
  if (!Number.isFinite(length) || length <= shape.deadZone) return STICK_REST;
  const span = Math.max(shape.fullAt - shape.deadZone, 1e-6);
  const tilt = Math.min((length - shape.deadZone) / span, 1) ** shape.curve;
  return { x: (rawX / length) * tilt, z: (rawZ / length) * tilt, run: tilt > MOVEMENT.runTilt };
}

export type PointerKind = 'touch' | 'mouse' | 'pen';

export interface StickPress {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly kind: PointerKind;
  /**
   * True for the first pointer of its kind on the screen. A primary press
   * while the stick thinks it is held means the old hold's end was never
   * delivered, so the new thumb takes the stick rather than being refused.
   */
  readonly primary: boolean;
}

export class StickMachine {
  private holder: { id: number; kind: PointerKind; x: number; y: number } | null = null;
  private offset = { x: 0, y: 0 };
  private current: StickVector = STICK_REST;

  constructor(private readonly radius: number = STICK.radiusPx) {}

  get held(): boolean {
    return this.holder !== null;
  }

  /** The kind of pointer holding it, or null at rest. */
  get heldBy(): PointerKind | null {
    return this.holder?.kind ?? null;
  }

  get vector(): StickVector {
    return this.current;
  }

  /** Where the knob is drawn, in pixels from the pad's centre. */
  get knob(): { readonly x: number; readonly y: number } {
    const length = Math.hypot(this.offset.x, this.offset.y);
    if (length <= this.radius) return this.offset;
    return { x: (this.offset.x / length) * this.radius, y: (this.offset.y / length) * this.radius };
  }

  /** A pointer landing in the zone. False when another live pointer has the stick. */
  press(press: StickPress): boolean {
    if (this.holder !== null && !(press.primary && press.kind === this.holder.kind)) return false;
    this.holder = { id: press.id, kind: press.kind, x: press.x, y: press.y };
    this.offset = { x: 0, y: 0 };
    this.current = STICK_REST;
    return true;
  }

  /** The holding pointer moving. Any other pointer is ignored. */
  move(id: number, x: number, y: number): boolean {
    const holder = this.holder;
    if (holder === null || holder.id !== id) return false;
    this.offset = { x: x - holder.x, y: y - holder.y };
    this.current = shapePush(this.offset.x / this.radius, this.offset.y / this.radius);
    return true;
  }

  /** The holding pointer ending, however it ended. True if that put the stick down. */
  release(id: number): boolean {
    if (this.holder === null || this.holder.id !== id) return false;
    return this.reset();
  }

  /** Back to rest, whoever was holding. True if it was held. */
  reset(): boolean {
    const was = this.holder !== null;
    this.holder = null;
    this.offset = { x: 0, y: 0 };
    this.current = STICK_REST;
    return was;
  }
}

/** Where the pad is drawn for a thumb landing at `at`, kept wholly inside a zone `size` across. */
export function padCentre(at: number, size: number, pad: number): number {
  const half = pad / 2;
  if (size <= pad) return size / 2;
  return Math.min(Math.max(at, half), size - half);
}
