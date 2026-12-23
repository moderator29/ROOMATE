/**
 * What can go wrong with a shot of Meet the Roommates before it is drawn:
 * a line cut off by the next shot, a raccoon pushed off his mark by the
 * others, a lens inside a sofa.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MEET_SHOTS, type MeetShot } from '@roomate/content';
import { glide, shotRun, stageCast } from '../comedy/directed/stager.ts';

const LENGTHS = JSON.parse(
  readFileSync(new URL('../../../../tools/voiceover/lengths.json', import.meta.url), 'utf8'),
) as Readonly<Record<string, number>>;

/** A step aside this small is not seen; a larger one moves him out of his frame. */
const NOTICED_M = 0.3;
/** Glass this near a thing shows nothing else, metres. */
const LENS_ROOM_M = 0.05;
const DEG = Math.PI / 180;

const roomOf = ({ interior, scene }: MeetShot): MeetShot['interior'] => ({
  ...interior,
  objects: [...interior.objects.filter(({ id }) => !scene.struck.includes(id)), ...scene.dressing],
});

/** The moments of a shot that are seen, ten a second. */
const moments = ({ lead, scene }: MeetShot): number[] =>
  Array.from({ length: Math.floor((scene.seconds - lead) * 10) }, (_, i) => lead + i / 10);

describe.each(MEET_SHOTS.map((shot) => [shot.id, shot] as const))('%s', (_, shot) => {
  it('lets every line finish', () => {
    for (const { id, at } of shot.voices) {
      const length = LENGTHS[id];
      expect(length, `${id} has no recording`).toBeDefined();
      expect(at + (length ?? 0), id).toBeLessThanOrEqual(shot.scene.seconds + 0.05);
    }
  });

  it('keeps everybody on his mark', () => {
    const staged = stageCast(shot.scene, roomOf(shot));
    const pushed = new Set<string>();
    /* From `closerFrom` the page itself puts them on their marks (`eyes.ts`). */
    for (const t of moments(shot).filter((at) => at < (shot.closerFrom ?? Infinity)))
      for (const { id, blocking } of shot.scene.cast) {
        const beat = blocking.filter(({ from }) => from <= t).at(-1);
        const at = staged.at(id, t);
        if (beat?.at === undefined || beat.rest !== undefined || at === undefined) continue;
        const off = Math.hypot(at[0] - beat.at[0], at[1] - beat.at[1]);
        if (off > NOTICED_M) pushed.add(`${id} is ${off.toFixed(2)} m off at ${t.toFixed(1)} s`);
      }
    expect([...pushed]).toEqual([]);
  });

  it('never puts the lens in the furniture', () => {
    const solid = roomOf(shot).objects.filter((one) => one.solid);
    const hit = new Set<string>();
    for (const t of moments(shot)) {
      const keys = shotRun(shot.scene.camera, t);
      if (keys.some(({ follow }) => follow !== undefined)) continue;
      const [x = 0, y = 0, z = 0, azimuth = 0, pitch = 0, distance = 0] = glide(
        keys.map((key) => ({
          t: key.t,
          values: [...key.target, key.azimuth, key.pitch, key.distance],
        })),
        t,
      );
      const flat = Math.cos(pitch * DEG) * distance;
      const lens = [
        x + Math.sin(azimuth * DEG) * flat,
        y + Math.sin(pitch * DEG) * distance,
        z + Math.cos(azimuth * DEG) * flat,
      ] as const;
      for (const one of solid) {
        const turned = Math.abs(Math.round(one.rotation / 90)) % 2 === 1;
        const [w, d] = turned ? [one.depth, one.width] : [one.width, one.depth];
        const floor = one.elevation ?? 0;
        if (
          Math.abs(lens[0] - one.x) < w / 2 + LENS_ROOM_M &&
          Math.abs(lens[2] - one.z) < d / 2 + LENS_ROOM_M &&
          lens[1] > floor - LENS_ROOM_M &&
          lens[1] < floor + one.height + LENS_ROOM_M
        )
          hit.add(one.id);
      }
    }
    expect([...hit]).toEqual([]);
  });
});
