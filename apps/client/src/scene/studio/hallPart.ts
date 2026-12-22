/**
 * One raccoon's part in the hall, frame by frame: where he is, how fast his
 * legs go, how he leans into it and how he settles.
 *
 * His legs follow the ground he really covers: the run clip is played at the
 * speed at which his own measured stride keeps his feet still on the floor.
 */

import type { AnimationAction } from 'three';
import { STAGE_HOME, type CharacterId } from '@roomate/content';
import { HallWalk } from './hallWalk.ts';
import type { HallPart } from './hallCast.ts';

const { run, runCycle } = STAGE_HOME;

const ease = (x: number): number => x * x * (3 - 2 * x);
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

export class PartInTheHall {
  readonly walk: HallWalk;
  /** Seconds since he stopped on his mark, or null while he is on his way. */
  since: number | null;
  /** How far into it he leans, in radians: forward as he runs, back as he brakes. */
  lean = 0;
  private part: HallPart | null = null;
  private swing = 0;
  private lastSpeed = 0;
  private readonly natural: number;

  constructor(id: CharacterId, standing: boolean) {
    this.walk = standing ? new HallWalk([0, 0]) : new HallWalk(run.from, Math.PI / 2, true);
    this.lastSpeed = this.walk.speed;
    this.since = standing ? 0 : null;
    this.natural = (runCycle.metres[id] ?? 1.7) / runCycle.seconds;
  }

  /** What he has been told to do. A change of part is a change of path. */
  play(part: HallPart, first: boolean): void {
    if (part === this.part) return;
    this.part = part;
    if (part === 'here' && !first) this.walk.go(run.inBy, true);
    if (part === 'going') {
      /* From the doorway he comes on in before he turns off. */
      const { x, z } = this.walk;
      const outBy =
        z < -1
          ? [[0.8, -0.9] as const, [0.1, 0.1] as const, ...run.outBy]
          : z < -0.4 || x > 0.4
            ? [[0.1, 0.1] as const, ...run.outBy]
            : run.outBy;
      this.walk.go(outBy, false);
      this.since = null;
    }
  }

  step(delta: number): void {
    this.walk.step(delta);
    const { speed } = this.walk;
    const time = Math.max(delta, 1e-4);
    const pull = Math.max(-1, Math.min(1, (speed - this.lastSpeed) / time / run.push));
    this.lastSpeed = speed;
    const want = run.lean * (speed / run.speed) * 0.7 + run.lean * pull * 0.6;
    this.swing += ((want - this.lean) * 260 - this.swing * 22) * Math.min(time, 1 / 30);
    this.lean += this.swing * Math.min(time, 1 / 30);
    if (this.part === 'here' && this.walk.arrived()) this.since = (this.since ?? 0) + delta;
  }

  /** How much of him is running, 0 to 1; the rest is standing. */
  running(): number {
    return ease(clamp01(this.walk.speed / 2.2));
  }

  /** Sets his legs to the ground he covers. */
  drive(standing: AnimationAction | null, legs: AnimationAction | null): void {
    const share = this.running();
    standing?.setEffectiveWeight(1 - share);
    legs?.setEffectiveWeight(share);
    legs?.setEffectiveTimeScale(Math.max(0.5, this.walk.speed / this.natural));
  }

  /** The give in his knees as he stops, 0 to 1 and back. */
  settling(): number {
    if (this.since === null) return 0;
    return Math.sin(Math.PI * clamp01(this.since / run.settle.seconds));
  }
}
