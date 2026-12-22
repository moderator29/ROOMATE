import { describe, expect, it } from 'vitest';
import { Vector3, type Quaternion } from 'three';
import { ACTION_SECONDS, BED_BEATS, REST, SEAT_BODY_DEFAULT, seatBody } from '@roomate/content';
import type { RestFrame } from '@roomate/sim';
import {
  bedBody,
  bedMoment,
  bedPlan,
  bedShift,
  coverEdge,
  coverNow,
  createBedMoment,
  onDrawnPillow,
  type BedBones,
  type BedPlan,
} from './bedStage.ts';

/* Bed A in flat 3B: 1.2 m across, pillow at z 6.88, running towards +Z, top at 0.56. */
const bed: RestFrame = {
  origin: { x: 1.2, y: 0.56 + REST.lieLift, z: 6.88 + REST.lieLength },
  head: { x: 1.2, z: 6.88 },
  facing: 0,
  pose: 'lie',
  across: 1.2,
};
const standing = { x: 2.25, z: 7.5, facing: (270 * Math.PI) / 180 };
const height = 1.478;
const body = bedBody(SEAT_BODY_DEFAULT, 1, 1, 0.09);

/** A stick figure in his own frame (x left, y up, z ahead): stood, or curled on a mattress. */
function figure(lying: number): Record<'hips' | 'chest' | 'head' | 'knee' | 'ankle', Vector3> {
  const legs = 1 - lying;
  return {
    hips: new Vector3(0, 0.4, 0),
    chest: new Vector3(0, 0.75, 0.02),
    head: new Vector3(0, 1.1, 0.05),
    knee: new Vector3(0.1, 0.4 - 0.2 * legs, 0.2 * lying),
    ankle: new Vector3(0.1, 0.4 - 0.31 * legs - 0.1 * lying, 0.1 * lying),
  };
}

/** Where the solved body is `k` of the way in: the same two steps the rig takes each frame. */
function bodyAt(plan: BedPlan, k: number): { bones: BedBones; lying: number } {
  const moment = bedMoment(plan, standing, k, createBedMoment());
  const local = figure(moment.legsUp);
  const origin = new Vector3(standing.x, 0, standing.z);
  const place = (turn: Quaternion): BedBones => {
    const at = (p: Vector3): Vector3 => p.clone().applyQuaternion(turn).add(origin);
    return {
      hips: at(local.hips),
      chest: at(local.chest),
      head: at(local.head),
      knees: [at(local.knee)],
      ankles: [at(local.ankle)],
    };
  };
  origin.add(bedShift(plan, moment, place(moment.turn), body, 0, new Vector3()));
  return { bones: place(moment.turn), lying: moment.lying };
}

describe('getting into bed', () => {
  const plan = bedPlan(bed, standing, height);

  it('starts where he stopped, on his feet on the floor', () => {
    const { bones } = bodyAt(plan, 0);
    expect(bones.hips.x).toBeCloseTo(standing.x, 5);
    expect(bones.hips.z).toBeCloseTo(standing.z, 5);
    expect((bones.ankles[0]?.y ?? 0) - body.ankle).toBeCloseTo(0, 5);
  });

  it('backs up to the side he came from without going through the bed', () => {
    const { bones } = bodyAt(plan, BED_BEATS.backed);
    expect(bones.hips.x).toBeGreaterThan(bed.head.x + plan.half);
    /* His hips are dropped a little so a planted leg can reach: the rig bends the legs to the floor. */
    expect((bones.ankles[0]?.y ?? 0) - body.ankle).toBeCloseTo(-REST.bed.stepDipM, 5);
  });

  it('sits on the edge with his backside on the mattress, not over it', () => {
    const { bones } = bodyAt(plan, BED_BEATS.up);
    /* On the very edge, so his legs hang over the side of it. */
    expect(Math.abs(bones.hips.x - (bed.head.x + plan.half))).toBeLessThan(0.08);
    expect(bones.hips.y - body.seat).toBeCloseTo(plan.mattressY - REST.bed.sinkM, 5);
  });

  it('ends on his side with his head on the pillow and nothing in the mattress', () => {
    const { bones } = bodyAt(plan, 1);
    expect(bones.head.x).toBeCloseTo(bed.head.x + REST.bed.faceShiftM * plan.side, 5);
    expect(bones.head.z).toBeCloseTo(bed.head.z, 5);
    const top = plan.mattressY - REST.bed.sinkM;
    expect(bones.hips.y - body.hipSide).toBeGreaterThanOrEqual(top - 1e-6);
    expect(bones.chest.y - body.chestSide).toBeGreaterThanOrEqual(top - 1e-6);
    expect(bones.head.y - body.headSide).toBeGreaterThanOrEqual(top + plan.pillowM - 1e-6);
    /* Something of him is on the bed: he is not held over it. */
    const lowest = Math.min(
      bones.hips.y - body.hipSide - top,
      bones.chest.y - body.chestSide - top,
      bones.head.y - body.headSide - top - plan.pillowM,
    );
    expect(lowest).toBeCloseTo(0, 5);
    /* Along the bed, his feet towards its foot, inside its width. */
    expect(bones.hips.z).toBeGreaterThan(bones.head.z);
    expect(Math.abs(bones.hips.x - bed.head.x)).toBeLessThan(plan.half);
  });

  it('faces the side he got in from, whichever side that is', () => {
    const other = { ...standing, x: 0.15, facing: Math.PI / 2 };
    const left = bedPlan(bed, standing, height);
    const right = bedPlan(bed, other, height);
    expect(left.side).toBe(-right.side);
    const front = (p: BedPlan): Vector3 =>
      new Vector3(0, 0, 1).applyQuaternion(bedMoment(p, standing, 1, createBedMoment()).turn);
    expect(front(left).x).toBeGreaterThan(0.8);
    expect(front(right).x).toBeLessThan(-0.8);
    /* And up a little, never down into the pillow. */
    expect(front(left).y).toBeGreaterThan(0.2);
    expect(front(right).y).toBeGreaterThan(0.2);
  });

  it('turns the duvet back before he gets in and brings it to his chest after', () => {
    const back = 0.2;
    const hips = 0.7;
    expect(coverEdge(0, 0, back, hips)).toBe(1);
    expect(coverEdge(BED_BEATS.crouched, 0, back, hips)).toBeCloseTo(back, 6);
    expect(coverEdge(BED_BEATS.over, 0, back, hips)).toBeCloseTo(back, 6);
    expect(coverEdge(1, REST.bed.pull.reachShare, back, hips)).toBeCloseTo(hips, 6);
    expect(coverEdge(1, 1, back, hips)).toBe(1);
    /* A slept-in bed starts from where its cover was left, not from made. */
    expect(coverEdge(0, 0, back, hips, 0.4)).toBeCloseTo(0.4, 6);
    /* And it only ever moves one way at a time on the way in. */
    let last = coverEdge(BED_BEATS.over, 0, back, hips);
    for (let i = 1; i <= 50; i++) {
      const next = coverEdge(1, i / 50, back, hips);
      expect(next).toBeGreaterThanOrEqual(last);
      last = next;
    }
  });

  it('never jumps between two frames, in or out', () => {
    let last = bodyAt(plan, 0).bones;
    const frames = Math.round(ACTION_SECONDS.sleep.leave * 30);
    for (let i = 1; i <= frames; i++) {
      const next = bodyAt(plan, i / frames).bones;
      for (const part of ['hips', 'head'] as const) {
        const a = next[part];
        const b = last[part];
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.09);
      }
      last = next;
    }
  });

  it('draws no cover and cuts nothing of him where there is no bedding: a sofa', () => {
    for (let i = 0; i <= 100; i++) {
      for (const leaving of [false, true]) {
        const now = coverNow(false, i / 100, leaving, true, true);
        expect(now.on).toBe(false);
        expect(now.under).toBe(false);
      }
    }
  });

  it('on a bed, covers him once he is down and not before his model is there', () => {
    expect(coverNow(true, 1, false, true, true)).toEqual({ on: true, under: true });
    expect(coverNow(true, 1, false, true, false)).toEqual({ on: false, under: false });
    expect(coverNow(true, BED_BEATS.sat, false, true, true)).toEqual({ on: true, under: false });
    /* Getting up, the cover stays where he left it, and he is drawn whole again. */
    expect(coverNow(true, 0.05, true, true, true)).toEqual({ on: true, under: false });
  });

  it.each([
    ['the slimmest', 'nurse'],
    ['the widest', 'boss'],
  ] as const)('asleep, %s lies ON the mattress: his hips are not held up by a foot', (_who, id) => {
    const made = bedBody(seatBody(id), 1, 1, 0.09);
    const moment = bedMoment(plan, standing, 1, createBedMoment());
    const top = plan.mattressY - REST.bed.sinkM;
    /* Lying somewhere over the bed, one ankle 20 cm lower than his hip would rest. */
    const hips = new Vector3(plan.pillow.x, top + 0.5, plan.pillow.z + 0.5);
    const bones: BedBones = {
      hips,
      chest: new Vector3(hips.x, hips.y + 0.02, hips.z - 0.25),
      head: new Vector3(hips.x, hips.y + 0.12, hips.z - 0.45),
      knees: [new Vector3(hips.x, hips.y - 0.1, hips.z + 0.2)],
      ankles: [new Vector3(hips.x, hips.y - made.hipSide - 0.2, hips.z + 0.4)],
    };
    const moved = bedShift(plan, moment, bones, made, 0, new Vector3());
    const over = hips.y + moved.y - top;
    /* His hip joint rests his own half-width over the mattress, to within a centimetre and a bit (his chest may hold him up by that much). */
    expect(over).toBeGreaterThan(made.hipSide - 0.01);
    expect(over).toBeLessThan(made.hipSide + 0.012);
    /* And that is a band a sleeper is in: 5 to 16 cm, not the 27 he was propped at. */
    expect(over).toBeGreaterThan(0.05);
    expect(over).toBeLessThan(0.16);
  });

  it('puts his head on the pillow as it is drawn, not where the footprint says', () => {
    /* The drawn pillow's middle is 12 cm further down the bed than the frame's pillow point. */
    const moved = onDrawnPillow(bed, 0.12);
    const down = 0.12 + REST.bed.cheekDownM;
    /* Bed A runs towards +z: head and feet both move that far down it, and nothing sideways. */
    expect(moved.head.z - bed.head.z).toBeCloseTo(down, 6);
    expect(moved.origin.z - bed.origin.z).toBeCloseTo(down, 6);
    expect(moved.head.x).toBeCloseTo(bed.head.x, 6);
    expect(moved.origin.y).toBe(bed.origin.y);
    /* No pillow drawn near it: the frame is left exactly as it came. */
    expect(onDrawnPillow(bed, null)).toBe(bed);
  });
});
