/**
 * Puts the everyday things in a raccoon's paws, and his paws on the things.
 *
 * Run by the rig each frame after the clip has posed him
 * (`CharacterRig.tsx`). From the clip's cues (`HANDHELD_CUES`) it works out,
 * for each thing: where it stands when no paw has it (a spot his own arm
 * reaches, measured off his shoulder), and where it is in the paw when one
 * does (`HANDHELD_PROPS[...].grip`, the paw's own frame). Then, so nothing
 * jumps:
 *
 * - before a paw takes a thing and as it puts one down, the arm is solved
 *   onto it (two bones, `gripPaws`) and the paw turned to the grip, eased in
 *   over `REACH.settleSeconds`: at the frame the thing changes owner, paw
 *   and thing are in the same place at the same turn;
 * - a thing kept level (a full bottle, a mug) has the paw turned so it
 *   stands upright in the world whatever the wrist was keyed to, eased off
 *   while it is tipped to his mouth (the tip itself is the clip's, fitted
 *   to his own mouth as the clip is built).
 *
 * Everything is worked in the world, bone to bone, so it does not care how
 * a rig's joints are oriented, and a thing is sized by the body's own
 * scale. It draws nothing itself: each thing is a `PropView` somebody else
 * built (`shapes.ts`, or an empty group in a test).
 */

import { Group, MathUtils, Matrix4, Quaternion, Vector3, type Object3D } from 'three';
import {
  ARM,
  HANDHELD_CUES,
  DROP,
  GULP,
  HANDHELD_PROPS,
  PAW,
  PAW_JOINTS,
  POUR,
  REACH,
  WET_LIP,
  bitesBy,
  eased,
  mirrored,
  type ClipCues,
  type EverydayClip,
  type FaceRig,
  type HandheldCue,
  type HandheldPropId,
  type HandheldSound,
  type InPaw,
  type Paw,
} from '@roomate/content';
import { gripPaws, type Arm } from '../pawGrip.ts';
import {
  bindTurn,
  easiest,
  lipsOf,
  pawRound,
  reachTo,
  restOfArm,
  type Approach,
  type ArmRest,
  type Lips,
  type RoundHold,
} from './armReach.ts';
import { palmOf } from './palm.ts';
import { EASY, closePaw, fitPaw, pawBones, type PawBones, type PawClose } from './pawFit.ts';

/** What a thing looks like right now, beyond where it is. */
export interface PropState {
  /** A drink's level, 0 to 1. */
  readonly level: number;
  /** Bites gone. */
  readonly bites: number;
  /** A cap off, a tube squeezed. */
  readonly open: boolean;
  /** 0 raw, 1 cooked, 2 burnt. */
  readonly cooked: number;
  readonly smoke: number;
  readonly foam: number;
  /** How hard he is blowing across it, 0 to 1. */
  readonly blow: number;
  /** Seconds since the last splash began; infinite before the first. */
  readonly splash: number;
  /** Seconds into the clip. */
  readonly seconds: number;
  /** The way he faces, in the world: what he blows goes that way. */
  readonly ahead: Vector3;
}

/** One thing as something drawn: a root to place, and a way to tell it its state. */
export interface PropView {
  readonly root: Object3D;
  /** The drop it leaves on his lip (`WET_LIP`): a shape at its own origin. */
  readonly drip?: Object3D;
  set(state: PropState): void;
}

export type PropBuilder = (prop: HandheldPropId) => PropView;

interface Side {
  readonly arm: Arm;
  /** +1 for the right paw's own frame, -1 for the mirror. */
  readonly sign: 1 | -1;
  /** His fingers and thumb, when this paw has them (`pawJoints.ts`). */
  readonly paw: PawBones | null;
}

/** A paw with nothing done to it: as it was modelled. */
const OPEN: PawClose = { knuckle: 0, finger: 0, fold: 0, swing: 0 };

/** How fast an empty paw goes back to as it was modelled once a clip is over. */
const LOOSEN_PER_FRAME = 0.1;

const UP = new Vector3(0, 1, 0);
const shoulder = new Vector3();
const elbow = new Vector3();
const wrist = new Vector3();
const shoulderAt = new Vector3();
const elbowAt = new Vector3();
const reachDir = new Vector3();
const fore = new Vector3();
const fingers = new Vector3();
const want = new Vector3();
const offset = new Vector3();
const yaw = new Quaternion();
const handWorld = new Quaternion();
const handWant = new Quaternion();
const parentWorld = new Quaternion();
const turn = new Quaternion();
const axisNow = new Vector3();
const restAt = new Vector3();
const restTurn = new Quaternion();
const bodyTurn = new Quaternion();
const scaleRead = new Vector3();
const pointAt = new Vector3();
const baseAt = new Vector3();
const bodyBack = new Quaternion();
const pawWas = new Matrix4();
const headWas = new Matrix4();
const headMove = new Matrix4();
const lipsTurn = new Quaternion();

/** A grip as a place and a turn three can use. */
interface Hold {
  readonly at: Vector3;
  readonly turn: Quaternion;
  readonly turnInverse: Quaternion;
}

/** What a bottle at his lips is asked for: the end he drinks from, and how far over. */
interface Pour {
  readonly end: Vector3;
  readonly tip: number;
  readonly share: number;
  readonly size: number;
}

function holdOf(grip: InPaw): Hold {
  const up = new Vector3(...grip.up);
  const front = new Vector3(...grip.front);
  const q = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(new Vector3().crossVectors(up, front), up, front),
  );
  return { at: new Vector3(...grip.at), turn: q, turnInverse: q.clone().invert() };
}

/** 0 to 1 and back: up over `rise` before `at`, down over `fall` after it. */
function peak(seconds: number, at: number, rise: number, fall: number): number {
  if (seconds <= at) return MathUtils.smoothstep(seconds, at - rise, at);
  return 1 - MathUtils.smoothstep(seconds, at, at + fall);
}

/** 1 inside any of the spans, eased over `edge` at each end, else 0. */
function within(
  spans: readonly (readonly [number, number])[] | undefined,
  seconds: number,
  edge: number,
): number {
  let most = 0;
  for (const [from, to] of spans ?? []) {
    const rise = MathUtils.smoothstep(seconds, from - edge, from);
    const fall = 1 - MathUtils.smoothstep(seconds, to, to + edge);
    most = Math.max(most, Math.min(rise, fall));
  }
  return most;
}

/** How much a thing is at his lips, 0 to 1, eased in and out. */
function lipsNow(cues: ClipCues, cue: HandheldCue, seconds: number): number {
  return within(atLips(cues, cue), seconds, REACH.toLipsSeconds);
}

/** The spells a thing is at his lips, first second and last. */
function atLips(cues: ClipCues, cue: HandheldCue): (readonly [number, number])[] {
  const lips = [...(cues.lips ?? []), ...(cues.bites ?? [])].map(
    (at) => [at - REACH.lipsSeconds, at + REACH.lipsSeconds] as const,
  );
  return [...lips, ...(cue.tipped ?? [])];
}

/** How far into tipping it up he is, 0 to 1: all of it inside the spell it is at his lips. */
function pouringNow(cues: ClipCues, cue: HandheldCue, seconds: number): number {
  return Math.max(
    0,
    ...atLips(cues, cue).map(([from, to]) =>
      MathUtils.smoothstep(Math.min(seconds - from, to - seconds), 0, POUR.seconds),
    ),
  );
}

/** How far through a swallow he is, 0 to 1: one for each time the level falls. */
export function gulpNow(clip: string, seconds: number): number {
  const track = HANDHELD_CUES[clip as EverydayClip]?.level ?? [];
  let most = 0;
  track.forEach((key, i) => {
    const before = track[i - 1];
    if (before === undefined || key.value >= before.value) return;
    const through = (seconds - before.at) / Math.max(1e-6, key.at - before.at);
    if (through > 0 && through < 1) most = Math.max(most, Math.sin(through * Math.PI));
  });
  return most;
}

/** The same for whatever a clip has him eat or drink: 0 for a clip with nothing in it. */
export function sippingNow(clip: string, seconds: number): number {
  const cues: ClipCues | undefined = HANDHELD_CUES[clip as EverydayClip];
  if (cues === undefined) return 0;
  return Math.max(
    0,
    ...cues.props
      .filter((cue) => HANDHELD_PROPS[cue.prop].mouth !== undefined)
      .map((cue) => lipsNow(cues, cue, seconds)),
  );
}

/** Whether a clip has something in his paws: it says where he looks, second by second. */
export function hasHandheld(clip: string): boolean {
  return HANDHELD_CUES[clip as EverydayClip] !== undefined;
}

/** Sets a bone's turn in the world. */
function setWorldTurn(bone: Object3D, world: Quaternion): void {
  if (bone.parent) {
    bone.parent.getWorldQuaternion(parentWorld);
    bone.quaternion.copy(parentWorld.invert().multiply(world));
  } else bone.quaternion.copy(world);
  bone.updateMatrixWorld(true);
}

interface Placed {
  readonly view: PropView;
  seen: boolean;
  /** Where it was when it slipped out of his paw (`HandheldCue.dropped`), until the clip starts again. */
  fell: { readonly at: Vector3; readonly turn: Quaternion } | null;
}

export class HandheldDriver {
  /** Everything it draws hangs here, in the world: add it to the scene. */
  readonly holder = new Group();
  private readonly sides: Readonly<Record<Paw, Side>> | null;
  private readonly views = new Map<HandheldPropId, Placed>();
  /** The reach spots, by paw, in the world: for anybody who wants to stand something under them. */
  readonly spots: Readonly<Record<Paw, Vector3>> = { right: new Vector3(), left: new Vector3() };
  /**
   * The same in his own frame, read once as a clip begins: a bottle on the
   * worktop does not slide about as he leans over it.
   */
  private readonly latched: Readonly<Record<Paw, Vector3>> = {
    right: new Vector3(),
    left: new Vector3(),
  };
  private readonly ahead = new Vector3();
  /** Where his paws meet in front of his middle, in the world, and in his own frame. */
  readonly centre = new Vector3();
  private readonly latchedCentre = new Vector3();
  /**
   * Whether there is a surface in front of him for things to stand on. With
   * none (the flat's worktops are built for taller people than raccoons,
   * and his paw does not reach them), a thing no paw has is not drawn: it
   * comes out of the fridge in his paw at the end of the reach, and goes
   * back the same way. Whoever builds a surface at his own height says so
   * on the holder (`userData.surface`), as the everyday bench does.
   */
  private get surface(): boolean {
    return this.holder.userData['surface'] === true;
  }
  /** Sounds due since the last frame. */
  readonly due: HandheldSound[] = [];
  private last: { clip: string; seconds: number } = { clip: '', seconds: 0 };

  constructor(
    arms: readonly Arm[],
    private readonly build: PropBuilder,
    /** Where his mouth is drawn: without it nothing is brought nearer than the clip brings it. */
    private readonly face: FaceRig | null = null,
  ) {
    this.holder.name = 'handheld';
    const [left, right] = arms;
    this.sides =
      left === undefined || right === undefined
        ? null
        : {
            right: { arm: right, sign: 1, paw: pawBones(right.hand, 1) },
            left: { arm: left, sign: -1, paw: pawBones(left.hand, -1) },
          };
  }

  /** This body's palm (`palmOf`), read at the first clip, and the grips worked out for it. */
  private palm: number | null = null;
  private readonly holds = new Map<string, Hold>();

  private holdFor(prop: HandheldPropId, paw: Paw): Hold {
    const key = `${prop}|${paw}`;
    const known = this.holds.get(key);
    if (known !== undefined) return known;
    const grip = HANDHELD_PROPS[prop].grip;
    const made = holdOf(paw === 'right' ? grip : mirrored(grip));
    /* Every grip is measured out from the palm's skin: move it by how this palm differs. */
    made.at.x += (paw === 'right' ? -1 : 1) * ((this.palm ?? PAW.palmM) - PAW.palmM);
    this.holds.set(key, made);
    return made;
  }

  /** How this body's paw closes on each thing (`pawFit.ts`), worked out the first time it does. */
  private readonly closes = new Map<string, PawClose>();
  /** How far from as-modelled his paws are, 0 to 1: they ease back when a clip is over. */
  private loose = 0;

  private closeOn(prop: HandheldPropId, paw: Paw, base: Object3D, metres: number): PawClose {
    const key = `${prop}|${paw}`;
    const known = this.closes.get(key);
    if (known !== undefined) return known;
    const side = this.sides?.[paw];
    const made =
      side === undefined || side.paw === null
        ? OPEN
        : fitPaw(
            base,
            side.arm.hand,
            side.paw,
            HANDHELD_PROPS[prop].solid,
            this.holdFor(prop, paw),
            metres,
          );
    this.closes.set(key, made);
    return made;
  }

  /** Closes each paw on what the cues say it holds, and leaves an empty one at its ease. */
  private close(cues: ClipCues, seconds: number, base: Object3D, metres: number): void {
    for (const paw of ['right', 'left'] as const) {
      const bones = this.sides?.[paw].paw;
      if (bones === undefined || bones === null) continue;
      let share = 0;
      let on: PawClose = EASY;
      for (const cue of cues.props) {
        if (cue.paw !== paw) continue;
        const take = cue.take ?? Number.NEGATIVE_INFINITY;
        const till = Math.min(cue.dropped ?? Infinity, cue.release ?? Infinity);
        const near = Math.max(
          Math.min(
            MathUtils.smoothstep(seconds, take - PAW_JOINTS.closeSeconds, take),
            1 - MathUtils.smoothstep(seconds, till, till + PAW_JOINTS.closeSeconds),
          ),
          within(cue.steadied, seconds, PAW_JOINTS.closeSeconds),
        );
        if (near <= share) continue;
        share = near;
        on = this.closeOn(cue.prop, paw, base, metres);
      }
      closePaw(bones, EASY, on, share);
    }
    this.loose = 1;
  }

  private view(prop: HandheldPropId): Placed {
    const known = this.views.get(prop);
    if (known !== undefined) return known;
    const made: Placed = { view: this.build(prop), seen: false, fell: null };
    made.view.root.name = prop;
    made.view.root.visible = false;
    this.holder.add(made.view.root);
    if (made.view.drip !== undefined) {
      made.view.drip.visible = false;
      this.holder.add(made.view.drip);
    }
    this.views.set(prop, made);
    return made;
  }

  /** Where this paw reaches to: the wrist's place, from its own shoulder and arm. */
  private reach(side: Side, body: Quaternion, out: Vector3): Vector3 {
    side.arm.upper.getWorldPosition(shoulder);
    side.arm.fore.getWorldPosition(elbow);
    side.arm.hand.getWorldPosition(wrist);
    const length = shoulder.distanceTo(elbow) + elbow.distanceTo(wrist);
    const [x, y, z] = REACH.direction;
    reachDir
      .set(x * side.sign, y, z)
      .normalize()
      .applyQuaternion(body);
    return out.copy(shoulder).addScaledVector(reachDir, length * REACH.share);
  }

  /**
   * A thing's place standing at a paw's spot, upright, turned about its own
   * upright so the paw that holds it lies along the forearm reaching for it.
   */
  private restAtSpot(
    side: Side,
    hold: Hold,
    spot: Vector3,
    size: number,
    at: Vector3,
    quaternion: Quaternion,
    palmThere = false,
  ): void {
    /* The forearm at full reach lies along the reach itself: the same every frame. */
    const [rx, ry, rz] = REACH.direction;
    fore.set(rx * side.sign, ry, rz);
    /* The fingers' line in the thing's own frame: the paw's y, carried back through the grip. */
    fingers.set(0, 1, 0).applyQuaternion(hold.turnInverse);
    const facing = Math.atan2(fore.x, fore.z) - Math.atan2(fingers.x, fingers.z);
    quaternion.setFromAxisAngle(UP, facing).premultiply(bodyTurn);
    /* The paw's turn that holds it so, and from the wrist out to the thing's own origin. */
    handWant.copy(quaternion).multiply(hold.turnInverse);
    at.copy(spot).add(offset.copy(hold.at).multiplyScalar(size).applyQuaternion(handWant));
    /* Between his paws it is the thing that goes to the spot, not the wrist: the part of it the palm is on. */
    if (palmThere) {
      at.sub(
        offset
          .set(-(this.palm ?? PAW.palmM) * side.sign, PAW.alongM, PAW.acrossM)
          .multiplyScalar(size)
          .applyQuaternion(handWant),
      );
    }
  }

  /** Solves a paw onto a place and a turn, `weight` of the way. */
  private put(side: Side, place: Vector3, turnWorld: Quaternion, weight: number): void {
    if (weight <= 0.001) return;
    gripPaws([side.arm], [place], weight);
    side.arm.hand.getWorldQuaternion(handWorld);
    handWorld.slerp(turnWorld, weight);
    setWorldTurn(side.arm.hand, handWorld);
  }

  /** A paw's turn changed so the thing it holds stands upright, `weight` of the way. */
  private levelled(paw: Quaternion, hold: Hold, weight: number): Quaternion {
    if (weight <= 0.001) return paw;
    axisNow.copy(UP).applyQuaternion(hold.turn).applyQuaternion(paw);
    turn.setFromUnitVectors(axisNow, UP);
    return paw.slerp(handWant.copy(turn).multiply(paw), weight);
  }

  /** His head's joint, found the first time it is asked for. */
  private head: Object3D | null | undefined = undefined;
  /** Where the clip alone had his head and his paws this frame, in his own frame. */
  private readonly posed = {
    head: new Matrix4(),
    right: new Matrix4(),
    left: new Matrix4(),
    known: false,
  };

  /**
   * Call with the clip posed and nothing else on him yet. Whatever turns
   * his head after that (a look round, a breath, a feeling) would leave a
   * bottle at his ear: the clip put it to his lips where the clip had them.
   * Knowing where that was, `update` takes the paw along with the head.
   */
  remember(clip: string, base: Object3D): void {
    this.posed.known = false;
    if (this.sides === null || HANDHELD_CUES[clip as EverydayClip] === undefined) return;
    const { right, left } = this.sides;
    if (this.head === undefined) {
      let top: Object3D = right.arm.upper;
      while (top.parent !== null && top !== base) top = top.parent;
      let found: Object3D | null = null;
      top.traverse((child) => {
        if (found === null && /^mixamorig:?Head$/.test(child.name)) found = child;
      });
      this.head = found;
    }
    if (this.head === null) return;
    base.updateWorldMatrix(true, true);
    const back = new Matrix4().copy(base.matrixWorld).invert();
    this.posed.head.multiplyMatrices(back, this.head.matrixWorld);
    this.posed.right.multiplyMatrices(back, right.arm.hand.matrixWorld);
    this.posed.left.multiplyMatrices(back, left.arm.hand.matrixWorld);
    this.posed.known = true;
  }

  /** Takes a paw to where the clip had it from his head, wherever his head is now, `weight` of the way. */
  private withHead(
    base: Object3D,
    paw: Paw,
    side: Side,
    hold: Hold,
    upright: number,
    pour: Pour | null,
    weight: number,
  ): void {
    if (weight <= 0.001 || !this.posed.known || this.head === undefined || this.head === null)
      return;
    /* The paw as the clip and the levelling alone would have it, then carried by what his head has done. */
    pawWas.multiplyMatrices(base.matrixWorld, this.posed[paw]);
    pawWas.decompose(want, handWant, scaleRead);
    lipsTurn.copy(this.levelled(handWant.clone(), hold, upright));
    headWas.multiplyMatrices(base.matrixWorld, this.posed.head);
    headMove.multiplyMatrices(this.head.matrixWorld, headWas.invert());
    want.applyMatrix4(headMove);
    lipsTurn.premultiply(yaw.setFromRotationMatrix(headMove));
    if (pour !== null) this.pouring(base, paw, side, hold, pour);
    this.reachIn(base, side, paw, want.clone(), lipsTurn, weight);
  }

  /** Each arm as it was modelled, his mouth, and how each round thing comes to it: read once. */
  private readonly rests = new Map<Paw, ArmRest | null>();
  private readonly approaches = new Map<string, Approach>();
  private lips: Lips | null | undefined = undefined;

  private restFor(base: Object3D, paw: Paw, side: Side): ArmRest | null {
    const known = this.rests.get(paw);
    if (known !== undefined) return known;
    const made = restOfArm(base, side.arm, side.sign);
    this.rests.set(paw, made);
    return made;
  }

  /**
   * Into `want` and `lipsTurn`: the wrist that holds a bottle with its neck
   * in his mouth, tipped until what is left in it is at that end, or as far
   * as his arm goes.
   */
  private pouring(base: Object3D, paw: Paw, side: Side, hold: Hold, pour: Pour): void {
    const rest = this.restFor(base, paw, side);
    const { head, face } = this;
    if (rest === null || face === null || head === undefined || head === null) return;
    const { upper, fore: lower, hand } = side.arm;
    upper.getWorldPosition(shoulderAt);
    lower.getWorldPosition(elbowAt);
    hand.getWorldPosition(wrist);
    const arm = shoulderAt.distanceTo(elbowAt) + elbowAt.distanceTo(wrist);
    const [upperU, foreU] = rest.lengths;
    const unit = arm / (upperU + foreU);
    this.lips ??= lipsOf(base, head, face, unit / pour.size);
    if (this.lips === null) return;
    const end = pour.end.clone().applyQuaternion(hold.turn).add(hold.at).multiplyScalar(pour.size);
    const round: RoundHold = {
      fromEnd: end.negate(),
      axis: new Vector3(0, 1, 0).applyQuaternion(hold.turn),
      across: new Vector3(0, 0, 1).applyQuaternion(hold.turn),
    };
    let approach = this.approaches.get(paw);
    if (approach === undefined) {
      approach = easiest(
        rest,
        rest.shoulder.clone().multiplyScalar(unit),
        this.lips.onModel.clone().multiplyScalar(unit),
        this.lips.headFromMouth.map((point) => point.clone().multiplyScalar(unit)),
        round,
        [upperU * unit, foreU * unit],
      );
      this.approaches.set(paw, approach);
    }
    const mouth = head.localToWorld(this.lips.inHead.clone());
    /* Turned with his face, and only as far as it is turned: not with its nod. */
    head.getWorldQuaternion(handWorld);
    fore.set(0, 0, 1).applyQuaternion(this.headRest(base, head).invert().premultiply(handWorld));
    const facing = new Quaternion().setFromAxisAngle(UP, Math.atan2(fore.x, fore.z));
    const least = MathUtils.degToRad(POUR.least);
    const place = (tip: number): number => {
      lipsTurn
        .copy(pawRound(round, side.sign, approach.round, tip, approach.spin))
        .premultiply(facing);
      want.copy(round.fromEnd).applyQuaternion(lipsTurn).add(mouth);
      return want.distanceTo(shoulderAt);
    };
    const wanted = MathUtils.lerp(least, Math.max(least, pour.tip), pour.share);
    if (place(wanted) <= arm * ARM.stretch) return;
    let can = 0;
    let cannot = wanted;
    for (let step = 0; step < 7; step += 1) {
      const half = (can + cannot) / 2;
      if (place(half) <= arm * ARM.stretch) can = half;
      else cannot = half;
    }
    place(can);
  }

  /** His head's turn as modelled, facing +z. */
  private headTurn: Quaternion | null = null;
  private headRest(base: Object3D, head: Object3D): Quaternion {
    this.headTurn ??= bindTurn(base, head);
    return this.headTurn.clone();
  }

  /** The paw brought to his face, `weight` of the way, by an arm with its elbow out and its turn shared. */
  private reachIn(
    base: Object3D,
    side: Side,
    paw: Paw,
    place: Vector3,
    turnWorld: Quaternion,
    weight: number,
  ): void {
    const rest = this.restFor(base, paw, side);
    if (rest === null) {
      this.put(side, place, turnWorld, weight);
      return;
    }
    const { upper, fore: lower, hand } = side.arm;
    upper.getWorldPosition(shoulderAt);
    lower.getWorldPosition(elbowAt);
    hand.getWorldPosition(wrist);
    const lengths = [shoulderAt.distanceTo(elbowAt), elbowAt.distanceTo(wrist)] as const;
    const back = bodyTurn.clone().invert();
    const pose = reachTo(
      rest,
      new Vector3(),
      place.clone().sub(shoulderAt).applyQuaternion(back),
      turnWorld.clone().premultiply(back),
      lengths,
    );
    for (const [bone, turned] of [
      [upper, pose.upper],
      [lower, pose.fore],
    ] as const) {
      bone.getWorldQuaternion(handWorld);
      setWorldTurn(bone, handWorld.slerp(turned.premultiply(bodyTurn), weight));
    }
    hand.getWorldQuaternion(handWorld);
    setWorldTurn(hand, handWorld.slerp(turnWorld, weight));
  }

  /**
   * One frame. `base` is the group whose origin is the floor under him; the
   * group it hangs in is turned the way he faces, as every authored clip is
   * keyed to face its +z.
   */
  update(clip: string, seconds: number, base: Object3D): void {
    this.due.length = 0;
    for (const placed of this.views.values()) {
      placed.seen = false;
      if (placed.view.drip !== undefined) placed.view.drip.visible = false;
    }
    const cues: ClipCues | undefined = HANDHELD_CUES[clip as EverydayClip];
    if (cues !== undefined && this.sides !== null) {
      base.updateWorldMatrix(true, true);
      const size = base.getWorldScale(scaleRead).y;
      const palmHand = this.sides.right.arm.hand;
      const metres = palmHand.getWorldScale(scaleRead).x / Math.max(1e-6, size);
      this.palm ??= palmOf(base, palmHand, metres);
      this.close(cues, seconds, base, metres);
      this.swallow(base, clip, seconds);
      (base.parent ?? base).getWorldQuaternion(bodyTurn);
      this.sounds(cues, clip, seconds);
      const state: PropState = {
        level: eased(cues.level, seconds, 1),
        bites: bitesBy(cues, seconds),
        open: cues.open !== undefined && seconds >= cues.open[0] && seconds < cues.open[1],
        cooked: eased(cues.cooked, seconds, 0),
        smoke: eased(cues.smoke, seconds, 0),
        foam: eased(cues.foam, seconds, 0),
        blow: within(cues.blow, seconds, 0.18),
        splash: Math.min(
          ...(cues.splash ?? []).filter((at) => seconds >= at).map((at) => seconds - at),
          Number.POSITIVE_INFINITY,
        ),
        seconds,
        ahead: this.ahead.set(0, 0, 1).applyQuaternion(bodyTurn),
      };
      base.getWorldPosition(baseAt);
      const began = this.last.clip !== clip || seconds < this.last.seconds;
      if (began) for (const placed of this.views.values()) placed.fell = null;
      for (const paw of ['right', 'left'] as const) {
        if (began) {
          this.reach(this.sides[paw], bodyTurn, want);
          this.latched[paw]
            .copy(want)
            .sub(baseAt)
            .applyQuaternion(bodyBack.copy(bodyTurn).invert());
        }
        this.spots[paw].copy(this.latched[paw]).applyQuaternion(bodyTurn).add(baseAt);
      }
      if (began) {
        const { upper, fore: lower, hand } = this.sides.right.arm;
        upper.getWorldPosition(shoulder);
        lower.getWorldPosition(elbow);
        hand.getWorldPosition(wrist);
        const arm = shoulder.distanceTo(elbow) + elbow.distanceTo(wrist);
        this.sides.left.arm.upper.getWorldPosition(want);
        const [cx, cy, cz] = REACH.centre;
        this.latchedCentre
          .copy(shoulder)
          .add(want)
          .multiplyScalar(0.5)
          .sub(baseAt)
          .applyQuaternion(bodyBack.copy(bodyTurn).invert())
          .add(offset.set(cx, cy, cz).multiplyScalar(arm));
      }
      this.centre.copy(this.latchedCentre).applyQuaternion(bodyTurn).add(baseAt);
      for (const cue of cues.props) this.place(base, cue, cues, seconds, size, state);
    } else if (this.loose > 0 && this.sides !== null) {
      this.loose = Math.max(0, this.loose - LOOSEN_PER_FRAME);
      for (const { paw } of [this.sides.right, this.sides.left])
        if (paw !== null) closePaw(paw, OPEN, EASY, this.loose);
    }
    this.last = { clip, seconds };
    for (const placed of this.views.values()) placed.view.root.visible = placed.seen;
  }

  /** His head dips on each swallow, before the bottle is put to his mouth, so the bottle goes with it. */
  private swallow(base: Object3D, clip: string, seconds: number): void {
    const { head } = this;
    const gulp = gulpNow(clip, seconds);
    if (gulp <= 0 || head === undefined || head === null) return;
    head.getWorldQuaternion(handWorld);
    fore.set(1, 0, 0).applyQuaternion(this.headRest(base, head).invert().premultiply(handWorld));
    const nod = MathUtils.degToRad(GULP.nodDegrees * gulp);
    setWorldTurn(head, handWorld.premultiply(yaw.setFromAxisAngle(fore, nod)));
  }

  /** The drop on his lip after a drink: it gathers, runs down his chin, and falls. */
  private wetLip(base: Object3D, drip: Object3D, since: number, size: number): void {
    const { head, lips } = this;
    const { gathers, runs, falls } = WET_LIP;
    drip.visible = since > 0 && since < gathers + runs + falls;
    if (!drip.visible || head === undefined || head === null || !lips) {
      drip.visible = false;
      return;
    }
    const run = MathUtils.smoothstep(since, gathers, gathers + runs);
    const fall = Math.max(0, since - gathers - runs);
    head.getWorldQuaternion(handWorld).multiply(this.headRest(base, head).invert());
    offset
      .set(0, -WET_LIP.downM - run * WET_LIP.runM, -WET_LIP.backM - run * WET_LIP.backM)
      .multiplyScalar(size)
      .applyQuaternion(handWorld);
    drip.position.copy(lips.inHead);
    head.localToWorld(drip.position).add(offset);
    drip.position.y -= 0.5 * DROP.gravity * fall * fall * size;
    /* Round as it gathers, drawn out as it runs. */
    const full = MathUtils.smoothstep(since, 0, gathers) * size;
    drip.scale.set(full, full * (1 + 0.6 * run), full);
  }

  private sounds(cues: ClipCues, clip: string, seconds: number): void {
    const from = this.last.clip === clip && this.last.seconds <= seconds ? this.last.seconds : -1;
    for (const cue of cues.sounds ?? []) {
      if (cue.at > from && cue.at <= seconds) this.due.push(cue.sound);
    }
  }

  private spotFor(cue: HandheldCue, where: 'right' | 'left' | 'centre', out: Vector3): Vector3 {
    if (where === 'centre') out.copy(this.centre);
    else out.copy(this.spots[where]);
    const shift = cue.spotShift;
    if (shift !== undefined) out.add(offset.set(...shift).applyQuaternion(bodyTurn));
    return out;
  }

  private place(
    base: Object3D,
    cue: HandheldCue,
    cues: ClipCues,
    seconds: number,
    size: number,
    state: PropState,
  ): void {
    const sides = this.sides;
    if (sides === null) return;
    const side = sides[cue.paw];
    const hold = this.holdFor(cue.prop, cue.paw);
    const def = HANDHELD_PROPS[cue.prop];
    const placed = this.view(cue.prop);
    const root = placed.view.root;
    const take = cue.take ?? Number.NEGATIVE_INFINITY;
    const release = cue.release ?? Number.POSITIVE_INFINITY;
    const from = cue.from ?? 'right';
    const to = cue.to ?? from;
    const held = seconds >= take && seconds < release;
    /* Where it is when no paw has it, at this end of the clip. */
    const where = seconds < release ? from : to;
    const nearTake = Number.isFinite(take)
      ? peak(seconds, take, REACH.settleSeconds, REACH.leaveSeconds)
      : 0;
    const nearRelease = Number.isFinite(release)
      ? peak(seconds, release, REACH.settleSeconds, REACH.leaveSeconds)
      : 0;
    const steady = within(cue.steadied, seconds, REACH.settleSeconds);
    const onIt = Math.max(
      seconds < (take + release) / 2 ? nearTake : nearRelease,
      held ? 0 : steady,
    );
    const restKnown = where !== 'away' && this.rest(cue, where, cues, side, hold, size);
    if (restKnown && onIt > 0) {
      /* The paw that holds it there: its turn, and its wrist. */
      handWant.copy(restTurn).multiply(hold.turnInverse);
      want.copy(restAt).sub(offset.copy(hold.at).multiplyScalar(size).applyQuaternion(handWant));
      this.put(side, want, handWant.clone(), onIt);
    }
    const present = held ? within(cue.presented, seconds, REACH.settleSeconds) * (1 - onIt) : 0;
    if (present > 0) {
      this.restAtSpot(side, hold, this.centre, size, restAt, restTurn, true);
      handWant.copy(restTurn).multiply(hold.turnInverse);
      want.copy(restAt).sub(offset.copy(hold.at).multiplyScalar(size).applyQuaternion(handWant));
      this.put(side, want, handWant.clone(), present);
    }
    const gone = cue.dropped !== undefined && seconds >= cue.dropped;
    const free = (1 - onIt) * (1 - present);
    const upright =
      held && !gone && def.level === true
        ? (1 - within(cue.tipped, seconds, REACH.tipSeconds)) * free
        : 0;
    if (upright > 0.001) {
      side.arm.hand.getWorldQuaternion(handWorld);
      setWorldTurn(side.arm.hand, this.levelled(handWorld, hold, upright));
    }
    if (held && !gone && def.mouth !== undefined) {
      const there = lipsNow(cues, cue, seconds);
      const tip = POUR.full + (POUR.empty - POUR.full) * (1 - state.level) ** POUR.curve;
      const pour =
        def.pours === true
          ? {
              end: new Vector3(...def.mouth.point),
              tip: MathUtils.degToRad(tip),
              share: pouringNow(cues, cue, seconds),
              size,
            }
          : null;
      this.withHead(base, cue.paw, side, hold, upright, pour, there * free);
      if (placed.view.drip !== undefined) {
        const last = Math.max(...atLips(cues, cue).map(([, to]) => to));
        this.wetLip(base, placed.view.drip, seconds - last - REACH.toLipsSeconds / 2, size);
      }
    }
    if (held) {
      side.arm.hand.getWorldPosition(wrist);
      side.arm.hand.getWorldQuaternion(handWorld);
      root.position
        .copy(wrist)
        .add(offset.copy(hold.at).multiplyScalar(size).applyQuaternion(handWorld));
      root.quaternion.copy(handWorld).multiply(hold.turn);
      if (cue.dropped !== undefined && gone) {
        /* Out of his paw: from where it was then, down, a little ahead, turning over, to the floor. */
        placed.fell ??= { at: root.position.clone(), turn: root.quaternion.clone() };
        /* It lands on its top: its own origin, at its base, ends its thickness over the floor. */
        const floor = baseAt.y + def.size[1] * size;
        const drop = placed.fell.at.y - floor;
        const lands = Math.sqrt(Math.max(0, (2 * drop) / DROP.gravity));
        const falling = Math.min(seconds - cue.dropped, lands);
        root.position
          .copy(placed.fell.at)
          .addScaledVector(this.ahead, DROP.aheadPerSecond * falling * size);
        root.position.y = Math.max(
          floor,
          placed.fell.at.y - 0.5 * DROP.gravity * falling * falling,
        );
        if (falling < lands) {
          fore.set(this.ahead.z, 0, -this.ahead.x);
          root.quaternion
            .setFromAxisAngle(fore, DROP.tumblePerSecond * falling)
            .multiply(placed.fell.turn);
        } else {
          /* Landed: flat on the floor, face down, the way it was heading. */
          root.quaternion
            .setFromAxisAngle(UP, Math.atan2(this.ahead.x, this.ahead.z))
            .multiply(yaw.setFromAxisAngle(fore.set(1, 0, 0), Math.PI));
          root.position.y = floor;
        }
      }
    } else if (restKnown && where !== 'on' && this.surface) {
      root.position.copy(restAt);
      root.quaternion.copy(restTurn);
    } else return;
    /* For whoever builds the surface under it (the bench's worktop). */
    root.userData['standing'] = !held;
    root.scale.setScalar(size);
    root.updateMatrixWorld(true);
    placed.view.set(state);
    placed.seen = true;
  }

  /** Works out a thing's rest place into `restAt` and `restTurn`. False if it has none to be seen at. */
  private rest(
    cue: HandheldCue,
    where: 'right' | 'left' | 'centre' | 'on',
    cues: ClipCues,
    side: Side,
    hold: Hold,
    size: number,
  ): boolean {
    if (where === 'on') {
      /* On the thing listed first, at the end of it that opens: a cap on its bottle. */
      const parent = cues.props[0];
      const view = parent === undefined ? undefined : this.views.get(parent.prop);
      const mouth = parent === undefined ? undefined : HANDHELD_PROPS[parent.prop].mouth;
      if (parent === undefined || view === undefined || mouth === undefined || !view.seen)
        return false;
      const tall = HANDHELD_PROPS[cue.prop].size[1];
      pointAt.set(mouth.point[0], mouth.point[1] - tall, mouth.point[2]).multiplyScalar(size);
      restAt.copy(pointAt).applyQuaternion(view.view.root.quaternion).add(view.view.root.position);
      /*
       * Stood on its parent's own upright, but turned about it to suit the
       * paw that comes for it: a cap is round, and a paw made to take it
       * from the bottle's far side cannot get there.
       */
      this.restAtSpot(side, hold, restAt, size, pointAt, restTurn);
      fore.set(0, 1, 0).applyQuaternion(view.view.root.quaternion);
      restTurn.premultiply(yaw.setFromUnitVectors(UP, fore));
      return true;
    }
    this.spotFor(cue, where, pointAt);
    this.restAtSpot(side, hold, pointAt, size, restAt, restTurn, where === 'centre');
    if (cue.spotTurn !== undefined) {
      restTurn.multiply(yaw.setFromAxisAngle(UP, MathUtils.degToRad(cue.spotTurn)));
    }
    return true;
  }
}
