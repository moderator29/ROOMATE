/**
 * One raccoon crossing the hall on his own feet.
 *
 * Pure: a path in, a place and a heading out, a step at a time. He pushes
 * off, runs, brakes into his mark and turns to face the front, and he can be
 * sent somewhere else from wherever he has got to. Metres and seconds, and
 * nothing here knows about a model or a screen.
 */

import { STAGE_HOME } from '@roomate/content';

const { run } = STAGE_HOME;

export type HallPoint = readonly [x: number, z: number];

/** The longest step taken at once: a slow frame walks the same line as a quick one. */
const STEP = 1 / 120;

export class HallWalk {
  x: number;
  z: number;
  /** Which way he faces, in radians: 0 is towards the lens. */
  heading: number;
  /** Ground covered a second, now. */
  speed = 0;
  private path: HallPoint[] = [];
  private stops = true;
  private faces = 0;
  private spin = 0;

  /** `running` is for one who is already on his way when he is first seen. */
  constructor(at: HallPoint, heading = 0, running = false) {
    [this.x, this.z] = at;
    this.heading = heading;
    if (running) this.speed = run.speed;
  }

  /**
   * Sends him along a path from where he is. `stops` brakes him into its last
   * point, where he turns to face `faces`: the lens, unless told otherwise.
   */
  go(path: readonly HallPoint[], stops: boolean, faces = 0): void {
    this.path = [...path];
    this.stops = stops;
    this.faces = faces;
  }

  /** Standing at the end of his path. */
  arrived(): boolean {
    return this.path.length === 0;
  }

  step(seconds: number): void {
    let left = Math.min(seconds, run.longestFrame);
    while (left > 1e-6) {
      const by = Math.min(left, STEP);
      this.advance(by);
      left -= by;
    }
  }

  private remaining(): number {
    let from: HallPoint = [this.x, this.z];
    let metres = 0;
    for (const to of this.path) {
      metres += Math.hypot(to[0] - from[0], to[1] - from[1]);
      from = to;
    }
    return metres;
  }

  private advance(by: number): void {
    const next = this.path[0];
    let facing = this.faces;
    if (next === undefined) this.speed = 0;
    else {
      const [toX, toZ] = [next[0] - this.x, next[1] - this.z];
      const far = Math.hypot(toX, toZ);
      const want = this.stops
        ? Math.min(run.speed, Math.sqrt(2 * run.brake * this.remaining()))
        : run.speed;
      this.speed += Math.min(run.push * by, Math.max(-run.brake * 1.6 * by, want - this.speed));
      const stride = Math.min(far, this.speed * by);
      if (far > 1e-6) {
        this.x += (toX / far) * stride;
        this.z += (toZ / far) * stride;
        facing = Math.atan2(toX, toZ);
      }
      /* A corner is cut; the mark is stood on. */
      if (far - stride < (this.path.length > 1 ? run.corner : run.close)) this.path.shift();
      /* He squares up over the last of it, so he arrives already facing you. */
      if (this.stops && this.remaining() < run.squareUp) facing = this.faces;
    }
    const round = Math.atan2(Math.sin(facing - this.heading), Math.cos(facing - this.heading));
    this.spin += (round * run.turnStiffness - this.spin * run.turnDamping) * by;
    this.heading += this.spin * by;
  }
}
