/**
 * The second unit's slot takes (`MEET_SLOT_TAKES`) fit the cut: each runs
 * its slot's length, every voice ends inside it and is a voiced take, every
 * sound is a file the mix can find, and the blocking covers the whole take.
 */

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MEET_SETS, MEET_SLOT_TAKES, MEET_TAKE_SLOTS } from '../../packages/content/src/index.ts';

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
});
