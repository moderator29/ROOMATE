/**
 * Paws led by something live: a player's thumb chopping, stirring, feeding
 * a carrot along a board. No clip runs; whoever runs the action says, each
 * frame, where the working point of the thing goes and how it is turned
 * (`Motion.led`), and this puts the paw, the wrist, the fingers and the
 * thing there on this body.
 *
 * Run by the rig after everything else has posed him, in place of the
 * clip's own things (`driver.ts`).
 */

import { Group, MathUtils, Matrix4, Quaternion, Vector3, type Object3D } from 'three';
import { LED, PAW, STEADY, mirrored, type HeldThing, type InPaw, type Paw } from '@roomate/content';
import type { Arm } from '../pawGrip.ts';
import { reachTo, restOfArm, type ArmRest } from './armReach.ts';
import { palmOf } from './palm.ts';
import {
  EASY,
  closePaw,
  fingertips,
  fitPaw,
  pawBones,
  type PawBones,
  type PawClose,
} from './pawFit.ts';
import { Evenly } from './evenly.ts';
import { reachIn, setWorldTurn } from './reachIn.ts';

/** What one paw is asked to do this frame. */
export interface LedPaw {
  /** What it holds, or null for an empty paw laid flat with its fingertips tucked, keeping something still. */
  readonly thing: HeldThing | null;
  /**
   * In the world, metres: where the thing's working point goes
   * (`HeldThing.work`), or for an empty paw where its fingertips rest.
   */
  readonly at: Vector3;
  /**
   * The thing's turn in the world: its +y from the handle to the working
   * end, its +z the side that goes down. For an empty paw: +y the way the
   * fingers point along the surface, +z down onto it.
   */
  readonly turn: Quaternion;
  /** The thing as drawn, standing at its own origin. Left out, nobody sees it. */
  readonly shape?: Object3D;
  /**
   * Still reaching for it: the paw goes to where it would hold the thing at
   * `at` and `turn`, open, and the thing is not his yet. Whoever owns it
   * draws it there; the frame this goes false, it is in his paw at the
   * same place.
   */
  readonly reaching?: boolean;
}

export type Led = Readonly<Partial<Record<Paw, LedPaw | null>>>;

/** How it went, for whoever leads: how far short his arm fell, metres. */
export interface LedReport {
  readonly short: number;
  /** His wrist's bend, and the turn of the paw about the forearm that arm and wrist share, degrees. */
  readonly wristDegrees: number;
  readonly twist: number;
}

interface Hold {
  readonly at: Vector3;
  readonly turnInverse: Quaternion;
  readonly turn: Quaternion;
}

interface Side {
  readonly arm: Arm;
  readonly sign: 1 | -1;
  readonly paw: PawBones | null;
  weight: number;
  closed: number;
  last: LedPaw | null;
  report: LedReport | null;
  /** The turn of what he holds this frame, and how far round it his paw has settled. */
  readonly way: Quaternion;
  /** Where his wrist has to be for it, and how his hand is turned there. */
  readonly wrist: Vector3;
  readonly hand: Quaternion;
  spun: number | null;
}

const PAWS: readonly Paw[] = ['right', 'left'];
const STEADY_CLOSE: PawClose = {
  knuckle: STEADY.knuckle * MathUtils.DEG2RAD,
  finger: STEADY.finger * MathUtils.DEG2RAD,
  fold: 0,
  swing: 0,
};

function turnOf({ up, front }: InPaw): Quaternion {
  const [y, z] = [new Vector3(...up), new Vector3(...front)];
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(new Vector3().crossVectors(y, z), y, z),
  );
}

const body = new Quaternion();
const wrist = new Vector3();
const handTurn = new Quaternion();
const offset = new Vector3();
const scale = new Vector3();
const slope = new Quaternion();
const tilt = new Quaternion();
const pivot = new Vector3();
const across = new Vector3();
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const NOWHERE = [0, 0, 0] as const;

export class LedPaws {
  /** What he holds hangs here, in the world. */
  readonly holder = new Group();
  private readonly sides: Readonly<Record<Paw, Side>> | null;
  private readonly rests = new Map<Paw, ArmRest | null>();
  private readonly holds = new Map<string, Hold>();
  private readonly closes = new Map<string, PawClose>();
  private palm: number | null = null;
  /** How far he leans to his work now, radians. */
  private leaning = 0;
  private readonly even = new Evenly();

  /** `spine` is the joint just over his hips, which he leans from; without one he stands straight. */
  constructor(
    arms: readonly Arm[],
    private readonly spine: Object3D | null = null,
  ) {
    this.holder.name = 'led';
    const [left, right] = arms;
    const side = (arm: Arm, sign: 1 | -1): Side => ({
      arm,
      sign,
      paw: pawBones(arm.hand, sign),
      weight: 0,
      closed: 0,
      last: null,
      report: null,
      way: new Quaternion(),
      wrist: new Vector3(),
      hand: new Quaternion(),
      spun: null,
    });
    this.sides =
      left === undefined || right === undefined
        ? null
        : { right: side(right, 1), left: side(left, -1) };
  }

  /** Whether either paw is led, or still on its way back. */
  get busy(): boolean {
    return (
      this.leaning > 0.001 ||
      (this.sides !== null && PAWS.some((paw) => (this.sides?.[paw].weight ?? 0) > 0.001))
    );
  }

  report(paw: Paw): LedReport | null {
    return this.sides?.[paw].report ?? null;
  }

  /** One frame. `base` is the group whose origin is the floor under him, in the group turned the way he faces. */
  update(led: Led | null, delta: number, base: Object3D): void {
    const { sides } = this;
    if (sides === null || (led === null && !this.busy)) return;
    const { even } = this;
    even.begin(base);
    (base.parent ?? base).getWorldQuaternion(body);
    const size = base.getWorldScale(scale).y;
    const metres = sides.right.arm.hand.getWorldScale(scale).x / Math.max(1e-6, size);
    this.palm ??= palmOf(base, sides.right.arm.hand, metres);
    for (const paw of PAWS) {
      const side = sides[paw];
      const now = led?.[paw] ?? null;
      side.last?.shape?.removeFromParent();
      side.weight = MathUtils.damp(side.weight, now === null ? 0 : 1, LED.ease, delta);
      side.closed = MathUtils.damp(
        side.closed,
        now === null || now.reaching === true ? 0 : 1,
        LED.ease * 1.5,
        delta,
      );
      if (now === null && side.weight < 0.01) side.weight = 0;
      side.last = now ?? side.last;
      if (side.last === null || side.weight === 0) {
        side.report = null;
        side.last = null;
        side.spun = null;
        continue;
      }
      this.aim(base, paw, side, side.last, size, metres);
    }
    this.lean(delta, led === null);
    for (const paw of PAWS) {
      const side = sides[paw];
      if (side.last === null) continue;
      this.lead(base, paw, side, side.last, (led?.[paw] ?? null) !== null, size, metres);
    }
    even.end();
  }

  /** Leans him from the hips as far as his arms need to get to their work, and no further. */
  private lean(delta: number, over: boolean): void {
    const { spine, sides } = this;
    if (spine === null || sides === null) return;
    const step = MathUtils.DEG2RAD / 2;
    let most = 0;
    spine.getWorldPosition(pivot);
    across.copy(X).applyQuaternion(body);
    for (const paw of PAWS) {
      const { last, arm, wrist: to } = sides[paw];
      if (last === null || over) continue;
      const [a, b, c] = [arm.upper, arm.fore, arm.hand].map((bone) =>
        bone.getWorldPosition(new Vector3()),
      ) as [Vector3, Vector3, Vector3];
      const reach = (a.distanceTo(b) + b.distanceTo(c)) * LED.stretch;
      a.sub(pivot);
      let best = 0;
      let nearest = Number.POSITIVE_INFINITY;
      for (let angle = 0; angle <= LED.leanMost * MathUtils.DEG2RAD; angle += step) {
        const far = b.copy(a).applyAxisAngle(across, angle).add(pivot).distanceTo(to);
        if (far >= nearest) continue;
        nearest = far;
        best = angle;
        if (far <= reach) break;
      }
      most = Math.max(most, best);
    }
    this.leaning = MathUtils.damp(this.leaning, most, LED.leanEase, delta);
    if (this.leaning < 0.001) return;
    spine.getWorldQuaternion(slope);
    setWorldTurn(spine, slope.premultiply(tilt.setFromAxisAngle(across, this.leaning)));
  }

  /** Works out where his wrist goes for what this paw is asked: into `side.wrist` and `side.hand`. */
  private aim(
    base: Object3D,
    paw: Paw,
    side: Side,
    { thing, at, turn }: LedPaw,
    size: number,
    metres: number,
  ): void {
    const rest = this.restFor(base, paw, side);
    if (rest === null) return;
    const close = this.closeFor(base, paw, side, thing, metres);
    const hold = this.holdFor(base, paw, side, thing, close, metres);
    const way = side.way.copy(turn);
    if (thing === null) way.multiply(slope.setFromAxisAngle(X, STEADY.slope * MathUtils.DEG2RAD));
    if (thing?.rise !== undefined)
      way.multiply(slope.setFromAxisAngle(X, thing.rise * MathUtils.DEG2RAD));
    if (thing?.anySide === true) this.spin(side, rest, thing, at, hold, size);
    this.wristFor(way, at, thing, hold, size);
    side.wrist.copy(wrist);
    side.hand.copy(handTurn);
  }

  private lead(
    base: Object3D,
    paw: Paw,
    side: Side,
    { thing, shape, reaching }: LedPaw,
    his: boolean,
    size: number,
    metres: number,
  ): void {
    const rest = this.restFor(base, paw, side);
    if (rest === null) return;
    const close = this.closeFor(base, paw, side, thing, metres);
    const hold = this.holdFor(base, paw, side, thing, close, metres);
    const pose = reachIn(side.arm, rest, body, side.wrist, side.hand, side.weight);
    side.report = {
      short: pose.short / size,
      wristDegrees: pose.wristDegrees,
      twist: pose.foreTwist + pose.wristTwist,
    };
    if (side.paw !== null) closePaw(side.paw, EASY, close, side.closed);
    if (shape === undefined || thing === null || reaching === true || !his) return;
    /* Where his paw really is: what he holds is never out of it, however far he is asked to reach. */
    const { hand } = side.arm;
    hand.getWorldPosition(wrist);
    hand.getWorldQuaternion(handTurn);
    shape.position.copy(
      offset.copy(hold.at).multiplyScalar(size).applyQuaternion(handTurn).add(wrist),
    );
    shape.quaternion.copy(handTurn).multiply(hold.turn);
    this.even.out(shape.position);
    shape.scale.setScalar(size);
    this.holder.add(shape);
  }

  /** Into `wrist` and `handTurn`: the paw that has the thing turned `way` with its working point at `at`. */
  private wristFor(
    way: Quaternion,
    at: Vector3,
    thing: HeldThing | null,
    hold: Hold,
    size: number,
  ): void {
    handTurn.copy(way).multiply(hold.turnInverse);
    /* From the working point back to the thing's origin, and from there to the wrist. */
    offset
      .set(...(thing?.work ?? NOWHERE))
      .multiplyScalar(size)
      .applyQuaternion(way);
    /* The thing is stiff however he is stretched, so its origin is found out in the world. */
    this.even.into(wrist.copy(at).sub(offset));
    wrist.sub(offset.copy(hold.at).multiplyScalar(size).applyQuaternion(handTurn));
  }

  /**
   * Turns a thing that is the same all round to the side his wrist is
   * straightest on. All the way round the first time, then only a step
   * either way of where it was, so it never jumps in his paw.
   */
  private spin(
    side: Side,
    rest: ArmRest,
    thing: HeldThing,
    at: Vector3,
    hold: Hold,
    size: number,
  ): void {
    const { upper, fore, hand } = side.arm;
    const [a, b, c] = [upper, fore, hand].map((bone) => bone.getWorldPosition(new Vector3())) as [
      Vector3,
      Vector3,
      Vector3,
    ];
    const lengths = [a.distanceTo(b), b.distanceTo(c)] as const;
    const back = body.clone().invert();
    const none = new Vector3();
    const given = side.way.clone();
    const step = LED.spinDegrees * MathUtils.DEG2RAD;
    const from = side.spun;
    const tries =
      from === null
        ? Array.from({ length: Math.round((2 * Math.PI) / step) }, (_, i) => i * step)
        : [from, from - step / 4, from + step / 4];
    let least = Number.POSITIVE_INFINITY;
    for (const spun of tries) {
      side.way.copy(given).multiply(slope.setFromAxisAngle(Y, spun));
      this.wristFor(side.way, at, thing, hold, size);
      const pose = reachTo(
        rest,
        none,
        wrist.sub(a).applyQuaternion(back),
        handTurn.premultiply(back),
        lengths,
      );
      const cost = pose.wristDegrees + Math.abs(pose.foreTwist + pose.wristTwist) * LED.twistCost;
      if (cost >= least) continue;
      least = cost;
      side.spun = spun;
    }
    side.way.copy(given).multiply(slope.setFromAxisAngle(Y, side.spun ?? 0));
  }

  private restFor(base: Object3D, paw: Paw, side: Side): ArmRest | null {
    let known = this.rests.get(paw);
    if (known === undefined) {
      known = restOfArm(base, side.arm, side.sign);
      this.rests.set(paw, known);
    }
    return known;
  }

  private closeFor(
    base: Object3D,
    paw: Paw,
    side: Side,
    thing: HeldThing | null,
    metres: number,
  ): PawClose {
    if (thing === null || side.paw === null) return STEADY_CLOSE;
    const key = `${thing.id}|${paw}`;
    let known = this.closes.get(key);
    if (known === undefined) {
      const hold = this.holdFor(base, paw, side, thing, EASY, metres);
      known = fitPaw(base, side.arm.hand, side.paw, thing.solid, hold, metres);
      this.closes.set(key, known);
    }
    return known;
  }

  private holdFor(
    base: Object3D,
    paw: Paw,
    side: Side,
    thing: HeldThing | null,
    close: PawClose,
    metres: number,
  ): Hold {
    const key = `${thing?.id ?? 'steady'}|${paw}`;
    const known = this.holds.get(key);
    if (known !== undefined) return known;
    /* Empty, he rests on his fingertips: palm down (his -x), fingers ahead. */
    const flat: InPaw = { at: [0, 0, 0], up: [0, 1, 0], front: [-1, 0, 0] };
    const right = thing?.grip ?? flat;
    const grip = side.sign === 1 ? right : mirrored(right);
    const at = new Vector3(...grip.at);
    if (thing !== null) at.x -= side.sign * ((this.palm ?? PAW.palmM) - PAW.palmM);
    else if (side.paw !== null) at.copy(fingertips(base, side.arm.hand, side.paw, close, metres));
    const turn = turnOf(grip);
    const made: Hold = { at, turn, turnInverse: turn.clone().invert() };
    this.holds.set(key, made);
    return made;
  }
}
