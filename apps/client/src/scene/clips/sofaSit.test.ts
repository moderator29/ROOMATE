/**
 * Every raccoon on the sofa cut for him: his back on the cushion, his knees
 * past the front edge, his shins outside it. The founder's picture of
 * 22 December, held as numbers off the shipped models and the drawn sofa.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { CHARACTERS, GLASSHOUSE } from '@roomate/content';
import { restFrameFor, type RestFrame } from '@roomate/sim';
import { seatGeometry, type SeatGeometry } from '../props/seatGeometry.testkit.ts';
import { loadBody, type LoadedBody, type PosedBody } from './posedBody.testkit.ts';

/** Air between his back and the cushion that still reads as leaning on it. */
const TOUCHING_M = 0.055;
/** Fur and upholstery both give. */
const PRESSED_M = 0.07;
const STEP_M = 0.01;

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

  /** Between his back and the backrest: the least air, and the furthest he is into it. */
  function backOn(body: PosedBody): { air: number; into: number } {
    let air = 1;
    let into = 0;
    for (const p of body.points) {
      const behind = p.z - body.hip.z;
      if (Math.abs(p.x - body.hip.x) > 0.09 || behind < 0.05 || p.y < 0.36 || p.y > 0.54) continue;
      into = Math.max(into, topAt(p.x, p.z) - p.y);
      for (let d = 0; d < air && d < 0.3; d += STEP_M) if (topAt(p.x, p.z + d) >= p.y) air = d;
    }
    return { air, into };
  }

  it('puts every back on the cushion, not through it', () => {
    const wrong: string[] = [];
    for (const [id, loaded] of cast) {
      const { air, into } = backOn(loaded.sit(frame));
      if (air > TOUCHING_M || into > PRESSED_M)
        wrong.push(`${id}: ${air.toFixed(3)} off it, ${into.toFixed(3)} into it`);
    }
    expect(wrong).toEqual([]);
  });

  it('would leave a hand of air behind most of them if they sat up straight', () => {
    const straight = { ...frame, backTop: undefined };
    const off = [...cast.values()].filter((body) => backOn(body.sit(straight)).air > TOUCHING_M);
    expect(off.length).toBeGreaterThan(CAST.length / 2);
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
        if (past < 0.03) wrong.push(`${id} ${bone}: ${past.toFixed(3)} past the edge`);
      }
    }
    expect(wrong).toEqual([]);
  });
});
