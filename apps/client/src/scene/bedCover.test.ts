/** The cover of every bed lies on its mattress, and never sticks out into the air past it. */

import { describe, expect, it } from 'vitest';
import { BED_NODES, INTERIORS, REST, furnitureModelFor, furnitureModelUrl } from '@roomate/content';
import { restFrameFor } from '@roomate/sim';
import { loadFile } from './clips/posedBody.testkit.ts';
import { seatGeometry } from './props/seatGeometry.testkit.ts';

/** A cover's hem may hang this far past what holds it up, metres, before it reads as a board. */
const HEM_M = 0.05;
/** And what is under its edge is no lower than this under the sheet. */
const DROP_M = 0.16;

const BEDS = Object.entries(INTERIORS).flatMap(([place, { objects }]) =>
  objects
    .filter(({ kind, restAt }) => kind === 'bed' && restAt?.some(({ pose }) => pose === 'lie'))
    .map((object) => ({ name: `${place}/${object.id}`, object })),
);

describe('a cover on a bed', () => {
  it('is cut to the mattress where the bed has no duvet of its own', async () => {
    const wrong: string[] = [];
    let asked = 0;
    for (const { name, object } of BEDS) {
      const model = furnitureModelFor(object);
      const frame = restFrameFor(object, 'lie', 0);
      if (model === undefined || frame?.mattress === undefined) continue;
      const { scene } = await loadFile(furnitureModelUrl(model.asset));
      if (scene.getObjectByName(BED_NODES.duvet) !== undefined) continue;
      asked += 1;
      const drawn = await seatGeometry(object);
      const top = frame.origin.y - REST.lieLift - (object.elevation ?? 0);
      const ahead = { x: Math.sin(frame.facing), z: Math.cos(frame.facing) };
      const side = frame.mattress.across / 2 - HEM_M;
      const foot = frame.mattress.front - HEM_M;
      for (const [out, along, where] of [
        [side, foot * 0.6, 'one side'],
        [-side, foot * 0.6, 'the other side'],
        [0, foot, 'the foot'],
      ] as const) {
        const x = frame.head.x + ahead.x * along + ahead.z * out;
        const z = frame.head.z + ahead.z * along - ahead.x * out;
        const under = drawn.topAt(x, z, top + 0.3);
        if (under === null || under < top - DROP_M)
          wrong.push(`${name}: nothing under ${where} (${String(under?.toFixed(2))})`);
      }
    }
    expect(asked).toBeGreaterThan(2);
    expect(wrong).toEqual([]);
  }, 60_000);
});
