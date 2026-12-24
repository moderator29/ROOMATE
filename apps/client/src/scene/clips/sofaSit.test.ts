/**
 * Every raccoon on the sofa cut for him: his back on the cushion, his knees
 * past the front edge, his shins outside it. The founder's picture of
 * 22 December, held as numbers off the shipped models and the drawn sofa.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { Line3, Matrix4, Vector3 } from 'three';
import { CHARACTERS, GLASSHOUSE, REST } from '@roomate/content';
import { restFrameFor, type RestFrame } from '@roomate/sim';
import { seatGeometry, type SeatGeometry } from '../props/seatGeometry.testkit.ts';
import { loadBody, type LoadedBody } from './posedBody.testkit.ts';
import { backReach } from './seatMeasure.testkit.ts';

/**
 * Air behind him that still reads as resting on it: at his hips, at his waist
 * and at the top of the backrest, metres; and how far into it he may press.
 * Upholstery gives this much where he does (`REST.seat.dent`).
 */
const AT = [
  { where: 'hips', overM: 0.066, airM: 0.08 },
  { where: 'waist', overM: 0.106, airM: 0.046 },
  { where: 'the top of the back', overM: 0.146, airM: 0.04 },
] as const;
/** Legs too short to sit right back with their feet down: they come forward on it by this much. */
const PERCH_M = 0.05;
const PERCHED = ['shopkeeper', 'cook', 'server', 'caretaker'];
const PRESSED_M = 0.07;
const STEP_M = 0.005;
/** A wrist off the thigh bone it rests on: the thigh and the paw, and a short arm on a round belly. */
const PAW_M = 0.21;

const CAST = CHARACTERS.flatMap((c) => (c.model === null ? [] : [{ id: c.id, model: c.model }]));

describe('sat on a sofa', () => {
  const cast = new Map<string, LoadedBody>();
  let sofa: SeatGeometry;
  let frame: RestFrame;
  /** The drawn sofa's top at each centimetre, asked for once. */
  const tops = new Map<string, number>();
  const topAt = (x: number, z: number): number => {
    const key = `${x.toFixed(2)} ${z.toFixed(2)}`;
    const known = tops.get(key) ?? sofa.topAt(Number(x.toFixed(2)), Number(z.toFixed(2)), 3) ?? -1;
    tops.set(key, known);
    return known;
  };

  beforeAll(async () => {
    const object = GLASSHOUSE.objects.find(({ id }) => id === 'sofa-long');
    const found = object === undefined ? undefined : restFrameFor(object, 'sit', 0);
    if (object === undefined || found === undefined) throw new Error('no sofa in the glass house');
    frame = found;
    sofa = await seatGeometry(object);
    for (const { id, model } of CAST) cast.set(id, await loadBody(model));
  }, 120_000);

  /** How far behind the seat's anchor the drawn backrest is, at a height over the cushion. */
  const faceAt = (overM: number): number => {
    for (let d = 0.1; d < 0.45; d += STEP_M)
      if (topAt(frame.head.x, frame.head.z + d) >= frame.origin.y + REST.sitSink + overM) return d;
    return 0.45;
  };

  /**
   * The air behind him at a height: less than nought where he presses in.
   * Three slices a finger apart, for fur that is tail to one is his to the next.
   */
  function airAt(loaded: LoadedBody, seat: RestFrame, overM: number, faceM: number): number {
    const body = loaded.sit(seat);
    const y = frame.origin.y + REST.sitSink + overM;
    const far = Math.max(...[-0.015, 0, 0.015].map((d) => backReach(loaded, body, y + d)));
    return faceM - (far - frame.head.z);
  }

  it('has his hips, his waist and his back on the cushion, not through it', () => {
    const wrong: string[] = [];
    for (const { where, overM, airM } of AT) {
      const faceM = faceAt(overM);
      for (const [id, loaded] of cast) {
        const air = airAt(loaded, frame, overM, faceM);
        if (air > airM + (PERCHED.includes(id) ? PERCH_M : 0) || air < -PRESSED_M)
          wrong.push(`${id}: ${air.toFixed(3)} at ${where}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('would leave a hand of air behind most of them if they sat up straight', () => {
    const straight = { ...frame, backTop: undefined };
    const waist = AT[1];
    const off = [...cast.values()].filter(
      (body) => airAt(body, straight, waist.overM, faceAt(waist.overM)) > waist.airM,
    );
    expect(off.length).toBeGreaterThan(CAST.length / 2);
  });

  it('puts one paw on his thigh and the other on the seat, if his arm is long enough', () => {
    const top = frame.origin.y + REST.sitSink;
    const wrong: string[] = [];
    const reached: string[] = [];
    for (const [id, loaded] of cast) {
      const body = loaded.sit(frame);
      const at = (bone: string): Vector3 =>
        new Vector3().setFromMatrixPosition(body.joint(`mixamorig${bone}`) ?? new Matrix4());
      const offThigh = (side: string): number => {
        const paw = at(`${side}Hand`);
        const thigh = new Line3(at(`${side}UpLeg`), at(`${side}Leg`));
        return paw.distanceTo(thigh.closestPointToPoint(paw, true, new Vector3()));
      };
      const paw = at('RightHand');
      if (paw.y - top < 0.07 && Math.abs(paw.x - body.hip.x) > 0.15) reached.push(id);
      else if (offThigh('Right') > PAW_M)
        wrong.push(`${id}: right ${offThigh('Right').toFixed(2)}`);
      if (offThigh('Left') > PAW_M) wrong.push(`${id}: left ${offThigh('Left').toFixed(2)}`);
    }
    expect(wrong).toEqual([]);
    const short: readonly string[] = REST.seat.paws.shortArms;
    expect([...reached].sort()).toEqual(
      CAST.map(({ id }) => id as string)
        .filter((id) => !short.includes(id))
        .sort(),
    );
  });

  it('has both knees past the front edge and both shins in front of it', () => {
    const lip = frame.head.z - (typeof frame.front === 'number' ? frame.front : 0);
    const wrong: string[] = [];
    for (const [id, loaded] of cast) {
      const body = loaded.sit(frame);
      for (const bone of ['LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot']) {
        const matrix = body.joint(`mixamorig${bone}`);
        if (matrix === undefined) continue;
        const past = lip - new Vector3().setFromMatrixPosition(matrix).z;
        /* Knees parted round a belly are at the edge, on upholstery that gives; his shins are over it. */
        if (past < (bone.endsWith('Leg') ? -0.01 : 0.012))
          wrong.push(`${id} ${bone}: ${past.toFixed(3)} past the edge`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it('stands on the floor or hangs over it, and never through it or toes up', () => {
    const wrong: string[] = [];
    const hanging: string[] = [];
    for (const [id, loaded] of cast) {
      const body = loaded.sit(frame);
      const at = (bone: string): Vector3 =>
        new Vector3().setFromMatrixPosition(body.joint(`mixamorig${bone}`) ?? new Matrix4());
      const low = Math.min(...body.points.map(({ y }) => y));
      if (low < -0.015) wrong.push(`${id}: ${low.toFixed(3)} under the floor`);
      if (low > 0.04) hanging.push(id);
      for (const side of ['Left', 'Right']) {
        const drop = at(`${side}Foot`).y - at(`${side}ToeBase`).y;
        if (drop < 0) wrong.push(`${id}: ${side} toes ${(-drop).toFixed(3)} up`);
      }
      if (low > 0.04) {
        const knees = Math.abs(at('LeftLeg').x - at('RightLeg').x);
        if (knees < 0.24) wrong.push(`${id}: knees ${knees.toFixed(2)} apart, behind his belly`);
      }
    }
    expect(wrong).toEqual([]);
    /* Short legs hang over a full-size sofa's edge; the longest still reach the floor. */
    expect(hanging.length).toBeLessThan(CAST.length);
  });
});
