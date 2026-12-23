/**
 * Sitting down, staged from the seat and pinned by the hips.
 *
 * `seat-in` (`packages/content/src/clips/sit.ts`) is the body's own acting.
 * This file says where that body is while it does it: `seatPlan` reads the
 * seat (its anchor, its front edge, where his own hips go on it) and where
 * he came from; `seatMoment` gives, for how far in he is, which way he is
 * turned, where his hip bone is held and how much of him the seat carries.
 * The rig puts the drawn hip bone there, so whatever his build he comes down
 * on the cushion and not through it, and his planted feet stay put.
 *
 * Pure numbers in and out; the rig (`CharacterRig.tsx`) applies them.
 */

import { REST, SIT_BEATS } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';
import type { Point, Spot } from './bedStage.ts';

/** The seat as one sitter uses it. Metres in the room; heights over the room's floor. */
export interface SeatPlan {
  readonly facing: number;
  /** Where his hips are stood with his back to it, and sat. */
  readonly stand: Spot;
  readonly sit: Spot;
  /** His hip bone's height once he is on it. */
  readonly hipY: number;
  /** How far the cushion gives as he lands, metres. */
  readonly giveM: number;
  /** Upholstery's top, which gives under him and has room for a paw; null on anything firm. */
  readonly softY: number | null;
  /** Where his back meets the backrest, or null where there is none. */
  readonly backAt: Point | null;
}

/**
 * `forward`: how far ahead of the seat's anchor his own hips go
 * (`seatForward`). `from`: where he comes from. At a table there is no floor
 * in front of the seat, so he stands beside it, on the side he came by, and
 * goes in sideways.
 */
export function seatPlan(frame: RestFrame, forward: number, from?: Spot): SeatPlan {
  const ahead = { x: Math.sin(frame.facing), z: Math.cos(frame.facing) };
  const lip = typeof frame.front === 'number' ? frame.front : REST.seat.frontM;
  const out = Math.max(forward, lip + REST.seat.sitDown.standOffM);
  const { sitDown } = REST.seat;
  const aside = { x: ahead.z, z: -ahead.x };
  const by =
    from === undefined
      ? 1
      : Math.sign((from.x - frame.head.x) * aside.x + (from.z - frame.head.z) * aside.z) || 1;
  const beside = by * REST.seat.table.besideM;
  const top = frame.origin.y + REST.sitSink;
  const { dent } = REST.seat;
  const behind =
    frame.back === undefined
      ? null
      : frame.back + (dent.backUpM - REST.seat.backReadAtM) * (frame.backSlope ?? 0);
  return {
    facing: frame.facing,
    stand:
      frame.table === undefined
        ? { x: frame.head.x + ahead.x * out, z: frame.head.z + ahead.z * out }
        : { x: frame.head.x + aside.x * beside, z: frame.head.z + aside.z * beside },
    sit: { x: frame.head.x + ahead.x * forward, z: frame.head.z + ahead.z * forward },
    hipY: frame.origin.y + REST.sitSink + (frame.hipOver ?? REST.sitHipOverSeatM),
    giveM: frame.hipOver === undefined ? sitDown.giveHardM : sitDown.giveSoftM,
    softY: frame.hipOver === undefined ? null : top,
    backAt:
      behind === null
        ? null
        : {
            x: frame.head.x - ahead.x * behind,
            y: top + dent.backUpM,
            z: frame.head.z - ahead.z * behind,
          },
  };
}

/** One frame of sitting down: written into, so no frame allocates. */
export interface SeatMoment {
  /** Radians, the way he faces. */
  facing: number;
  /** Where his hip bone is held, on the floor plan. */
  x: number;
  z: number;
  /** 0 stood at his own height, 1 at the seat's. */
  drop: number;
  /** Metres his hips are under where `drop` has them: a step's dip, the cushion's give. */
  under: number;
  /** How far his legs have the shape of a sitter's. */
  bent: number;
  /** How much his feet are still planted on the floor where he put them. */
  planted: number;
  /** His share of the lean back, a little over 1 before it settles. */
  lean: number;
  /** How far his paws are laid in his lap. */
  lap: number;
  /** How much of his weight is on the seat. */
  load: number;
}

export function createSeatMoment(): SeatMoment {
  return {
    facing: 0,
    x: 0,
    z: 0,
    drop: 0,
    under: 0,
    bent: 0,
    planted: 1,
    lean: 0,
    lap: 0,
    load: 0,
  };
}

const share = (from: number, to: number, value: number): number =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));
const smooth = (from: number, to: number, value: number): number => {
  const t = share(from, to, value);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Where he is `k` of the way into the seat. Played with `k` falling it is getting up. */
export function seatMoment(
  plan: SeatPlan,
  from: Spot & { readonly facing: number },
  k: number,
  moment: SeatMoment,
): SeatMoment {
  const B = SIT_BEATS;
  const { sitDown } = REST.seat;
  /* Round and in place before the last foot comes down, so both are put down under him. */
  const round = smooth(0, B.round, k);
  const turn = Math.atan2(Math.sin(plan.facing - from.facing), Math.cos(plan.facing - from.facing));
  moment.facing = from.facing + turn * round;
  /* His hips go back as he bends, before they go down. */
  const back = sitDown.crouchShare.back * smooth(B.turned, B.crouched, k);
  const falling = share(B.crouched, B.down, k);
  /* Down leads back: his feet stay on the floor only while his legs can reach them. */
  const seated = mix(back, 1, falling * falling * (3 - 2 * falling) * (0.5 + 0.5 * falling));
  moment.x = mix(mix(from.x, plan.stand.x, round), plan.sit.x, seated);
  moment.z = mix(mix(from.z, plan.stand.z, round), plan.sit.z, seated);
  /* Bent slowly, then let go: the last of it is a drop, not a glide. */
  const bend = sitDown.crouchShare.down * smooth(B.turned, B.crouched, k);
  moment.drop = mix(bend, 1, falling * (0.45 + 0.55 * falling));
  /* The cushion gives and pushes back once, less. */
  const spring = share(B.down, B.over, k);
  const give = Math.sin(spring * Math.PI * 2) * (1 - spring) * (1 - spring) * sitDown.springGain;
  /* And a step's dip on the way round, gone by the time he is bent. */
  const dip = sitDown.stepDipM * smooth(0, 0.04, k) * (1 - smooth(B.turned, B.crouched, k));
  moment.under = plan.giveM * give + dip;
  moment.bent = smooth(B.crouched, B.down, k);
  moment.planted = 1 - smooth(B.down, B.over, k);
  const leaning = smooth(B.down + 0.05, B.over, k);
  moment.lean = leaning * (1 + sitDown.overLean * (1 - smooth(B.over, B.done, k)));
  moment.load = smooth(B.down - 0.03, B.down + 0.05, k);
  moment.lap = smooth(B.sunk, B.done, k);
  return moment;
}
