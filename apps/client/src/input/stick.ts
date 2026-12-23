/**
 * The thumb stick as a state machine, with no browser in it.
 *
 * One pointer holds the stick at a time. It is at rest unless that pointer
 * is down, and every way a hold can end comes back through `release` or
 * `reset`: a lift, a cancel, lost capture, the window losing focus, a sheet
 * opening, the stick leaving the screen. Nothing else writes the vector.
 *
 * A card over the game is not an ending: `setAside` puts the stick to rest
 * and remembers the thumb, and `takeUp` gives it back if it never lifted.
 *
 * A stick that follows is centred where the thumb landed, so a press is
 * never a push. When the thumb goes past the rim the centre is towed along
 * behind it, exactly one travel away: turning back is felt from the first
 * pixel instead of after the whole way home. A tremble at the rim tows nothing. A fixed stick is told its
 * centre at the press and never moves it.
 */

import { MOVEMENT, STICK, STICK_SHAPES } from '@roomate/content';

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
 *
 * `running` is whether he runs already: a run starts at one tilt and ends at
 * a lower one, so a thumb held on the edge does not flick between the two.
 */
export function shapePush(
  rawX: number,
  rawZ: number,
  shape: StickShape = STICK_SHAPES.even,
  running = false,
): StickVector {
  const length = Math.hypot(rawX, rawZ);
  if (!Number.isFinite(length) || length <= shape.deadZone) return STICK_REST;
  const span = Math.max(shape.fullAt - shape.deadZone, 1e-6);
  const tilt = Math.min((length - shape.deadZone) / span, 1) ** shape.curve;
  return {
    x: (rawX / length) * tilt,
    z: (rawZ / length) * tilt,
    run: tilt > (running ? STICK.runKeepTilt : MOVEMENT.runTilt),
  };
}

export type PointerKind = 'touch' | 'mouse' | 'pen';

export interface Spot {
  readonly x: number;
  readonly y: number;
}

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
  /** A fixed stick's own centre. Left out, the stick is centred on the thumb. */
  readonly centre?: Spot | undefined;
  /** Pixels from the thumb to the nearest edge of the glass, for a stick centred on it. */
  readonly room?: number | undefined;
}

export interface StickTuning {
  /** Travel for full tilt, in pixels. */
  readonly radius?: number | undefined;
  readonly shape?: StickShape | undefined;
}

export class StickMachine {
  private holder: { id: number; kind: PointerKind; x: number; y: number } | null = null;
  /** Still on the glass under a card, which rested the stick. */
  private waiting: { id: number; kind: PointerKind; x: number; y: number } | null = null;
  private fixed = false;
  private middle: Spot = { x: 0, y: 0 };
  private travel: number;
  /** While the centre comes along: how far past the rim the thumb is still. Null while it stands. */
  private slack: number | null = null;
  private current: StickVector = STICK_REST;
  private readonly radius: number;
  private readonly shape: StickShape;

  constructor({ radius = STICK.radiusPx, shape = STICK_SHAPES.even }: StickTuning = {}) {
    this.radius = radius;
    this.shape = shape;
    this.travel = radius;
  }

  get held(): boolean {
    return this.holder !== null;
  }

  /** The kind of pointer holding it, or waiting under a card to. Null at rest. */
  get heldBy(): PointerKind | null {
    return (this.holder ?? this.waiting)?.kind ?? null;
  }

  get vector(): StickVector {
    return this.current;
  }

  /** Where the stick's centre is on the glass now. Means nothing at rest. */
  get centre(): Spot {
    return this.middle;
  }

  /** How far the thumb is from the stick's centre, in pixels. */
  get outPx(): number {
    if (this.holder === null) return 0;
    return Math.hypot(this.holder.x - this.middle.x, this.holder.y - this.middle.y);
  }

  /** Where the knob is drawn, in pixels from the pad's centre. */
  get knob(): Spot {
    if (this.holder === null) return { x: 0, y: 0 };
    const x = this.holder.x - this.middle.x;
    const y = this.holder.y - this.middle.y;
    const length = Math.hypot(x, y);
    if (length <= this.travel) return { x, y };
    return { x: (x / length) * this.travel, y: (y / length) * this.travel };
  }

  /** A pointer landing in the zone. False when another live pointer has the stick. */
  press(press: StickPress): boolean {
    if (this.holder !== null && !(press.primary && press.kind === this.holder.kind)) return false;
    this.holder = { id: press.id, kind: press.kind, x: press.x, y: press.y };
    this.waiting = null;
    this.fixed = press.centre !== undefined;
    this.middle = press.centre ?? { x: press.x, y: press.y };
    this.travel =
      this.fixed || press.room === undefined
        ? this.radius
        : Math.min(this.radius, Math.max(press.room, STICK.edgeRadiusPx));
    this.current = STICK_REST;
    this.slack = null;
    this.read();
    return true;
  }

  /** The holding pointer moving. Any other pointer is ignored. */
  move(id: number, x: number, y: number): boolean {
    if (this.waiting?.id === id) {
      this.waiting.x = x;
      this.waiting.y = y;
    }
    const holder = this.holder;
    if (holder === null || holder.id !== id) return false;
    holder.x = x;
    holder.y = y;
    this.read();
    return true;
  }

  /** The holding pointer ending, however it ended. True if that put the stick down. */
  release(id: number): boolean {
    if (this.waiting?.id === id) this.waiting = null;
    if (this.holder === null || this.holder.id !== id) return false;
    return this.reset();
  }

  /** Back to rest, whoever was holding. True if it was held. */
  reset(): boolean {
    const was = this.holder !== null;
    this.holder = null;
    this.waiting = null;
    this.current = STICK_REST;
    return was;
  }

  /** To rest under a card, with the thumb still down. True if it was held. */
  setAside(): boolean {
    const under = this.holder ?? this.waiting;
    const was = this.reset();
    this.waiting = under;
    return was;
  }

  /** The card is gone: the thumb that never lifted pushes again, from the same centre. */
  takeUp(): boolean {
    if (this.waiting === null) return false;
    this.holder = this.waiting;
    this.waiting = null;
    this.read();
    return true;
  }

  private read(): void {
    const holder = this.holder;
    if (holder === null) return;
    if (!this.fixed) this.tow(holder);
    const { travel, shape } = this;
    this.current = shapePush(
      (holder.x - this.middle.x) / travel,
      (holder.y - this.middle.y) / travel,
      { ...shape, deadZone: Math.max(shape.deadZone, STICK.deadPx / travel) },
      this.current.run,
    );
  }

  /**
   * Past the rim the centre comes along, one travel behind the thumb: once the
   * thumb is clearly on its way out, and until it eases back. What it had gone
   * past the rim by then is taken up as it goes on, so the pad never jumps.
   */
  private tow(thumb: Spot): void {
    const x = thumb.x - this.middle.x;
    const y = thumb.y - this.middle.y;
    const length = Math.hypot(x, y);
    const past = length - this.travel;
    if (this.slack === null && past > STICK.towPastPx) this.slack = STICK.towPastPx;
    if (this.slack === null) return;
    const went = past - this.slack;
    if (went < -STICK.towEndsPx) {
      this.slack = null;
      return;
    }
    if (went <= 0) return;
    this.slack = Math.max(0, this.slack - went);
    const share = (past - this.slack) / length;
    this.middle = { x: this.middle.x + x * share, y: this.middle.y + y * share };
  }
}

/** A box on the glass, as `getBoundingClientRect` gives it. */
export interface Edges {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** Whether a press at `x`, `y` is on one of these boxes or within `clear` pixels of it. */
export function nearAny(x: number, y: number, boxes: readonly Edges[], clear: number): boolean {
  return boxes.some((box) => {
    if (box.right <= box.left || box.bottom <= box.top) return false;
    const dx = Math.max(box.left - x, 0, x - box.right);
    const dy = Math.max(box.top - y, 0, y - box.bottom);
    return Math.hypot(dx, dy) <= clear;
  });
}
