/**
 * One raccoon's part in the hall, frame by frame: where he is, how fast his
 * legs go, how he leans into it and how he settles.
 *
 * His legs follow the ground he really covers: the run clip is played at the
 * speed at which his own measured stride keeps his feet still on the floor.
 */

import type { AnimationAction } from 'three';
import { STAGE_HOME, type CharacterId, type StageAct } from '@roomate/content';
import { HallWalk } from './hallWalk.ts';
import type { HallPart } from './hallCast.ts';

const { run, runCycle, leave } = STAGE_HOME;

/** Seconds a piece of business takes to come up over his standing, and to go. */
const ACT_IN = 0.16;
const ACT_OUT = 0.24;
/** His arms are the boxes' while he carries them: this far over whatever else moves them. */
const ARMS_FIRM = 24;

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
  private act: { readonly what: StageAct; since: number } | null = null;
  /** Moving out: walking to his boxes, down to them, up with them, and away. */
  private out: 'no' | 'to' | 'lift' | 'away' | 'gone' = 'no';
  private lifting = 0;

  constructor(id: CharacterId, standing: boolean) {
    this.walk = standing ? new HallWalk([0, 0]) : new HallWalk(run.from, -Math.PI / 2, true);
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

  /** One bit of business, where he stands. */
  perform(what: StageAct): void {
    if (this.since !== null && this.out === 'no') this.act = { what, since: 0 };
  }

  /** What he is up to, or null. */
  doing(): StageAct | null {
    return this.act?.what ?? null;
  }

  /** How much of the business is seen, 0 to 1. */
  acting(): number {
    if (this.act === null) return 0;
    const { since, what } = this.act;
    return ease(clamp01(Math.min(since / ACT_IN, (what.seconds - since) / ACT_OUT)));
  }

  /** He gets his boxes and goes. */
  moveOut(): void {
    if (this.out !== 'no') return;
    this.out = 'to';
    this.act = null;
    this.since = null;
    this.walk.go(leave.toBoxes, true, leave.facing);
  }

  /** Out at the door with everything he owns. */
  left(): boolean {
    return this.out === 'gone';
  }

  /** How far the boxes are up in his arms, 0 to 1. */
  carrying(): number {
    return ease(clamp01((this.lifting - leave.reach) / leave.lift));
  }

  /** How far down he is for them, 0 to 1: down as he reaches, up as they come. */
  crouching(): number {
    if (this.out !== 'lift') return 0;
    return this.lifting < leave.reach ? ease(this.lifting / leave.reach) : 1 - this.carrying();
  }

  private movingOut(delta: number): void {
    if (this.out === 'to' && this.walk.arrived()) {
      const off = this.walk.heading - leave.facing;
      if (Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.25) this.out = 'lift';
    }
    if (this.out === 'lift') {
      this.lifting += delta;
      if (this.lifting > leave.reach + leave.lift) {
        this.out = 'away';
        this.walk.go(leave.outBy, false);
      }
    }
    if (this.out === 'away' && this.walk.z < STAGE_HOME.wall.z && this.walk.x > leave.outAt) {
      this.out = 'gone';
    }
  }

  step(delta: number): void {
    if (this.act !== null) {
      this.act.since += delta;
      if (this.act.since > this.act.what.seconds) this.act = null;
    }
    this.movingOut(delta);
    this.walk.step(delta);
    const { speed } = this.walk;
    const time = Math.max(delta, 1e-4);
    const pull = Math.max(-1, Math.min(1, (speed - this.lastSpeed) / time / run.push));
    this.lastSpeed = speed;
    const want = run.lean * (speed / run.speed) * 0.7 + run.lean * pull * 0.6;
    this.swing += ((want - this.lean) * 260 - this.swing * 22) * Math.min(time, 1 / 30);
    this.lean += this.swing * Math.min(time, 1 / 30);
    if (this.part === 'here' && this.out === 'no' && this.walk.arrived())
      this.since = (this.since ?? 0) + delta;
  }

  /** How much of him is running, 0 to 1; the rest is standing. */
  running(): number {
    return ease(clamp01(this.walk.speed / 2.2));
  }

  /** Sets his legs to the ground he covers, his business over his standing, his arms to his boxes. */
  drive(
    standing: AnimationAction | null,
    legs: AnimationAction | null,
    business: AnimationAction | null,
    arms: AnimationAction | null,
  ): void {
    const running = this.running();
    const acting = this.acting() * (1 - running);
    standing?.setEffectiveWeight((1 - running) * (1 - acting));
    legs?.setEffectiveWeight(running);
    legs?.setEffectiveTimeScale(Math.max(0.5, this.walk.speed / this.natural));
    business?.setEffectiveWeight(acting);
    arms?.setEffectiveWeight(this.carrying() * ARMS_FIRM);
  }

  /** The give in his knees as he stops, 0 to 1 and back. */
  settling(): number {
    if (this.since === null) return 0;
    return Math.sin(Math.PI * clamp01(this.since / run.settle.seconds));
  }
}
