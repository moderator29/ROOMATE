/**
 * Every clip of every raccoon's own model, played through: his hips stay
 * over his mark and at his own height, and his feet stay on the floor.
 */

import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '@roomate/content';
import { Vector3 } from 'three';
import { onTheMark } from './onTheMark.ts';
import { loadBody, loadFile, type PosedBody } from './posedBody.testkit.ts';

/** The most a clip may sway him over his own feet, metres. */
const SWAY_M = 0.3;

/** From his knee to his ankle and from his hips to his head's root, metres: neither changes when he waves. */
function sizeOf(body: PosedBody): number {
  const at = (bone: string): Vector3 => {
    const joint = body.joint(`mixamorig${bone}`);
    if (joint === undefined) throw new Error(`no ${bone}`);
    return new Vector3().setFromMatrixPosition(joint);
  };
  return at('LeftLeg').distanceTo(at('LeftFoot')) + at('Spine').distanceTo(at('Spine1'));
}

/** The clips that move a body for a living: the bed and the seat have their own rules. */
const MOVES = new Set(['sit', 'lie']);

describe('a clip played on the spot', () => {
  it('keeps every raccoon on his mark, his own size, on the floor', async () => {
    const wrong: string[] = [];
    for (const { id, model } of CHARACTERS) {
      if (model === null) continue;
      const body = await loadBody(model);
      const idle = body.pose('idle', 0);
      const home = idle.hip;
      for (const { name, seconds } of body.own) {
        if (MOVES.has(name)) continue;
        let strayed = 0;
        let low = Infinity;
        for (let k = 0; k < 8; k += 1) {
          const posed = body.pose(name, (seconds * k) / 8);
          strayed = Math.max(strayed, Math.hypot(posed.hip.x - home.x, posed.hip.z - home.z));
          low = Math.min(low, ...posed.toes.map((toe) => toe.y));
        }
        if (strayed > SWAY_M) wrong.push(`${id} ${name} strays ${strayed.toFixed(2)} m`);
        const grown = sizeOf(body.pose(name, seconds / 2)) / sizeOf(idle);
        if (Math.abs(grown - 1) > 0.1) wrong.push(`${id} ${name} is ${grown.toFixed(2)} his size`);
        if (low > 0.1) wrong.push(`${id} ${name} floats, feet at ${low.toFixed(2)} m`);
      }
    }
    expect(wrong).toEqual([]);
  }, 300_000);

  /* An approved raccoon is never rescaled: it is these two raccoons' borrowed clips that are cut to them. */
  it('leaves everybody and everything else exactly as it came', async () => {
    const recut: string[] = [];
    for (const { id, model } of CHARACTERS) {
      if (model === null) continue;
      const { animations } = await loadFile(model);
      const played = onTheMark(animations);
      animations.forEach((clip, i) => {
        const bones = (of: typeof clip | undefined): string =>
          JSON.stringify(
            of?.tracks
              .filter(({ name }) => name.endsWith('.position') && !name.includes('Hips'))
              .map(({ name, values }) => [name, values[0], values[1], values[2]]),
          );
        if (bones(played[i]) !== bones(clip)) recut.push(`${id} ${clip.name}`);
      });
      const idle = animations.findIndex(({ name }) => name === 'idle');
      expect(played[idle], `${id} standing`).toBe(animations[idle]);
    }
    const seven = ['look-around', 'phone', 'dance', 'wave', 'carry', 'push', 'jump'];
    expect(recut.sort()).toEqual(
      ['billpayer', 'freeloader'].flatMap((id) => seven.map((clip) => `${id} ${clip}`)).sort(),
    );
  }, 120_000);

  it.each(['billpayer', 'freeloader'] as const)(
    'has %s as tall in those clips as he stands, with his feet on the floor',
    async (id) => {
      const model = CHARACTERS.find((one) => one.id === id)?.model ?? null;
      if (model === null) throw new Error('no model');
      const body = await loadBody(model);
      const idle = body.pose('idle', 0);
      const lengths = (of: PosedBody): readonly number[] => {
        const chain = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'];
        const leg = ['LeftUpLeg', 'LeftLeg', 'LeftFoot'];
        const arm = ['LeftArm', 'LeftForeArm', 'LeftHand'];
        const at = (bone: string): Vector3 => {
          const joint = of.joint(`mixamorig${bone}`);
          if (joint === undefined) throw new Error(`no ${bone}`);
          return new Vector3().setFromMatrixPosition(joint);
        };
        return [chain, leg, arm].flatMap((bones) =>
          bones.slice(1).map((bone, i) => at(bones[i] ?? bone).distanceTo(at(bone))),
        );
      };
      const own = lengths(idle);
      for (const name of ['look-around', 'phone', 'dance', 'wave', 'carry', 'push']) {
        const seconds = body.own.find((clip) => clip.name === name)?.seconds ?? 0;
        let floor = Infinity;
        for (let k = 0; k < 8; k += 1) {
          const posed = body.pose(name, (seconds * k) / 8);
          lengths(posed).forEach((bone, i) => {
            expect(bone, `${name}, bone ${String(i)}`).toBeCloseTo(own[i] ?? 0, 3);
          });
          floor = Math.min(floor, ...posed.points.map(({ y }) => y));
        }
        expect(Math.abs(floor), `${name}: his lowest point off the floor`).toBeLessThan(0.05);
      }
    },
    120_000,
  );
});
