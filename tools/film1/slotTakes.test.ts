/**
 * The second unit's slot takes (`MEET_SLOT_TAKES`) fit the cut: each runs
 * its slot's length, every voice ends inside it and is a voiced take, every
 * sound is a file the mix can find, and the blocking covers the whole take.
 */

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  FLOOR_DIRT,
  FLOOR_PATCHES,
  MEET_SETS,
  MEET_SLOT_TAKES,
  MEET_SLOT_WORDS,
  MEET_TAKE_SLOTS,
  sweepBeats,
} from '../../packages/content/src/index.ts';
import { sweepStand } from '../../packages/sim/src/clean/floorDirt.ts';
import { FILM1_LINES } from '../voiceover/film1.ts';

const lengths = JSON.parse(readFileSync('tools/voiceover/lengths.json', 'utf8')) as Record<
  string,
  number
>;
const slots = MEET_TAKE_SLOTS.filter((slot) => MEET_SLOT_TAKES[slot] !== undefined);

describe('film 1 slot takes', () => {
  it('has a take for at least the flat and the building slots', () => {
    expect(slots).toEqual(
      expect.arrayContaining(['bedroom', 'laundry', 'landlord', 'stairwell', 'roof']),
    );
  });

  it.each(slots)('%s runs its slot to the frame', (slot) => {
    const set = MEET_SETS.find((s) => s.id === slot);
    const take = MEET_SLOT_TAKES[slot];
    if (set === undefined || take === undefined) throw new Error(slot);
    expect(Math.abs(take.scene.seconds - (set.to - set.from))).toBeLessThan(1 / 30);
  });

  it.each(slots)('%s voices only voiced lines, each inside the take', (slot) => {
    const take = MEET_SLOT_TAKES[slot];
    if (take === undefined) throw new Error(slot);
    for (const voice of take.voices) {
      const seconds = lengths[voice.id];
      expect(seconds, voice.id).toBeDefined();
      expect(voice.at + (seconds ?? 0), voice.id).toBeLessThanOrEqual(take.scene.seconds);
    }
  });

  it.each(slots)('%s plays only sounds the mix has', (slot) => {
    const take = MEET_SLOT_TAKES[slot];
    if (take === undefined) throw new Error(slot);
    for (const cue of take.sounds) {
      expect(existsSync(`apps/client/public/assets/audio/${cue.sound}.mp3`), cue.sound).toBe(true);
      expect(cue.at).toBeLessThan(take.scene.seconds);
    }
  });

  it.each(slots)('%s blocks every raccoon from the first frame to the last', (slot) => {
    const take = MEET_SLOT_TAKES[slot];
    if (take === undefined) throw new Error(slot);
    for (const member of take.scene.cast) {
      const beats = member.blocking;
      expect(beats[0]?.from, member.id).toBe(0);
      expect(beats.at(-1)?.to, member.id).toBeGreaterThanOrEqual(take.scene.seconds - 1e-6);
      beats.forEach((beat, i) => {
        if (i > 0)
          expect(beat.from, `${member.id} beat ${String(i)}`).toBeCloseTo(beats[i - 1]?.to ?? -1);
      });
    }
  });

  it.each(FLOOR_PATCHES.map((patch) => patch.id))(
    'blocks a sweep of %s where the sim puts the broom on the crumbs',
    (id) => {
      const patch = FLOOR_PATCHES.find((p) => p.id === id);
      if (patch === undefined) throw new Error(id);
      const sweep = sweepBeats(id, 0, 10, 'neutral');
      const first = sweepStand(patch, 0);
      const last = sweepStand(patch, FLOOR_DIRT.sweepShare);
      expect(sweep.start[0]).toBeCloseTo(first.x);
      expect(sweep.start[1]).toBeCloseTo(first.z);
      expect(sweep.end[0]).toBeCloseTo(last.x);
      expect(sweep.end[1]).toBeCloseTo(last.z);
      expect(sweep.beats[0]?.facing).toBeCloseTo(first.facing);
      /* Halfway through his working move he is where the sim has him. */
      const move = sweep.beats[0];
      if (move?.path === undefined) throw new Error('no working move');
      const mid = (move.from + move.to) / 2;
      const at = sweepStand(patch, (mid / 10) * 1);
      const [a, b] = [move.path[0], move.path[1]];
      if (a === undefined || b === undefined) throw new Error('short path');
      expect(Math.hypot((a[0] + b[0]) / 2 - at.x, (a[1] + b[1]) / 2 - at.z)).toBeLessThan(0.01);
    },
  );
});

describe('film 1 slot captions', () => {
  it('captions every voiced slot line with the words that were voiced', () => {
    for (const slot of slots) {
      for (const voice of MEET_SLOT_TAKES[slot]?.voices ?? []) {
        const voiced = FILM1_LINES.find((line) => line.id === voice.id);
        expect(MEET_SLOT_WORDS[voice.id], voice.id).toBe(voiced?.words);
      }
    }
  });
});
