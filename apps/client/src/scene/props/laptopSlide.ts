/**
 * Where each laptop is on its way to whoever sat down to it, and back.
 *
 * The sim says where one stands before him (`laptopStand`). The body in the
 * seat holds it there frame by frame (`holdLaptop`), and the piece itself
 * (`SlidingLaptop.tsx`) goes there and home again; his paws ask where it is
 * now (`laptopNow`), so they come along with it.
 */

import { LAPTOP } from '@roomate/content';
import type { LaptopStand } from '@roomate/sim';

export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Where a laptop is, and the way its screen faces, in radians. */
export interface LaptopPose {
  x: number;
  z: number;
  facing: number;
}

interface Slide {
  readonly stand: LaptopStand;
  /** Frames since somebody in the seat last held it. */
  unheld: number;
}

/** A body that is not worked out every frame still has it: so many frames without a word. */
const LETS_GO = 12;

const slides = new Map<string, Slide>();
const poses = new Map<string, LaptopPose>();

/** Somebody sits before it, this frame. */
export function holdLaptop(stand: LaptopStand): void {
  const slide = slides.get(stand.id);
  if (slide?.stand === stand) slide.unheld = 0;
  else slides.set(stand.id, { stand, unheld: 0 });
}

/** Where it is now: before him already, where nothing moves it. */
export function laptopNow(stand: LaptopStand): Readonly<LaptopPose> {
  return poses.get(stand.id) ?? stand;
}

const eased = (share: number): number => share * share * (3 - 2 * share);

/** Along from one place to another by way of a third, `share` of the length of it. */
function along(from: Spot, by: Spot | null, to: Spot, share: number, out: LaptopPose): void {
  const corner = by ?? to;
  const first = Math.hypot(corner.x - from.x, corner.z - from.z);
  const whole = first + Math.hypot(to.x - corner.x, to.z - corner.z);
  const gone = share * whole;
  const [a, b, part] =
    gone <= first || whole === first
      ? [from, corner, first === 0 ? 1 : gone / first]
      : [corner, to, (gone - first) / (whole - first)];
  out.x = a.x + (b.x - a.x) * part;
  out.z = a.z + (b.z - a.z) * part;
}

/** One laptop that can be moved, from the place it has when nobody uses it. */
export class LaptopSlide {
  readonly pose: LaptopPose;
  #share = 0;

  constructor(
    readonly id: string,
    readonly home: Readonly<LaptopPose>,
  ) {
    this.pose = { ...home };
    poses.set(id, this.pose);
  }

  /** One frame. Whether it moved. */
  step(seconds: number): boolean {
    const slide = slides.get(this.id);
    if (slide === undefined) return false;
    slide.unheld += 1;
    const held = slide.unheld <= LETS_GO;
    const by = seconds / LAPTOP.slideSeconds;
    const before = this.#share;
    this.#share = Math.min(1, Math.max(0, before + (held ? by : -by)));
    const { stand } = slide;
    if (!held && this.#share === 0) slides.delete(this.id);
    if (this.#share === before) return false;
    const share = eased(this.#share);
    along(this.home, stand.by, stand, share, this.pose);
    const turn = stand.facing - this.home.facing;
    this.pose.facing = this.home.facing + Math.atan2(Math.sin(turn), Math.cos(turn)) * share;
    return true;
  }

  /** The piece is gone from the room. */
  remove(): void {
    if (poses.get(this.id) === this.pose) poses.delete(this.id);
  }
}
