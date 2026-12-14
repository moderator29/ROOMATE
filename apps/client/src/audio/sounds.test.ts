/**
 * The sound set has to be real.
 *
 * Three ways a sound layer goes quiet without anybody noticing: a name with
 * no file behind it, a file that was never committed, and a level left at
 * zero. All three pass a typecheck and all three are silence, so they are
 * checked here against the files on disk.
 */

import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ENGINE_SETS,
  AUDIO_LEVELS,
  AUDIO_PITCH_SPREAD,
  BUILDING_SOUND,
  VEHICLE_SOUND,
  CLUB_SOUNDS,
  RAIL_ENGINES,
  SOUND_ZONE_IDS,
  SOUND_ZONES,
} from '@roomate/content';
import { SOUNDS, SOUND_IDS } from './sounds.ts';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));

/** The smallest MP3 in the set is a 70-millisecond click, at 797 bytes. */
const SMALLEST_REAL_FILE = 400;

function pathOf(src: string): string {
  return join(PUBLIC, src);
}

describe('the sound set', () => {
  it('has a sound for every level, and a level for every sound', () => {
    expect([...SOUND_IDS].sort()).toEqual(Object.keys(AUDIO_LEVELS).sort());
  });

  it('plays a real file for every take of every sound', () => {
    const missing: string[] = [];
    const empty: string[] = [];
    for (const id of SOUND_IDS) {
      for (const src of SOUNDS[id].takes) {
        const path = pathOf(src);
        if (!existsSync(path)) {
          missing.push(`${id}: ${src}`);
          continue;
        }
        // A zero-byte or stub file is silence that looks like a sound.
        if (statSync(path).size < SMALLEST_REAL_FILE) empty.push(`${id}: ${src}`);
      }
    }
    expect(missing, `no file behind these sounds:\n${missing.join('\n')}`).toEqual([]);
    expect(empty, `these files are too small to hold a sound:\n${empty.join('\n')}`).toEqual([]);
  });

  it('is audible: no level is zero, and none is over one', () => {
    for (const id of SOUND_IDS) {
      const { volume } = SOUNDS[id];
      expect(volume, `${id} is silent`).toBeGreaterThan(0);
      expect(volume, `${id} is over full scale`).toBeLessThanOrEqual(1);
    }
  });

  it('loops only the beds, the music and the things placed in the world', () => {
    /*
     * A loop on the world bus is a spot sound with a place: a club's stems
     * from its speakers, an appliance in a room. Anything else looping there
     * is a one-shot that forgot to stop.
     */
    const placed = new Set<string>([
      ...CLUB_SOUNDS.flatMap((club) => Object.values(club.stems)),
      BUILDING_SOUND.escalator.sound,
      ...Object.values(VEHICLE_SOUND).map((engine) => engine.sound),
      // The driven car's own engine set rides the car (`EngineTone`).
      ...Object.values(ENGINE_SETS).flatMap((set) => [set.idle, set.drive]),
      ...Object.values(RAIL_ENGINES).map((engine) => engine.sound),
      ...SOUND_ZONE_IDS.flatMap((zone) =>
        (SOUND_ZONES[zone].emitters ?? []).filter((e) => e.loop === true).map((e) => e.sound),
      ),
    ]);
    for (const id of SOUND_IDS) {
      const def = SOUNDS[id];
      if (def.loop !== true || placed.has(id)) continue;
      expect(def.channel, `${id} loops on the effects channel`).not.toBe('sfx');
    }
  });

  it('gives the sounds that repeat several takes or some pitch spread', () => {
    // A footstep that is one file at one pitch is the machine-gun bug.
    for (const id of ['stepWalk', 'stepRun', 'stepTileWalk', 'stepRugWalk'] as const) {
      const def = SOUNDS[id];
      expect(def.takes.length, `${id} has one take`).toBeGreaterThan(1);
      expect(def.pitchSpread, `${id} has no pitch spread`).toBeGreaterThan(0);
    }
  });

  it('spreads pitch only on sounds that exist', () => {
    for (const id of Object.keys(AUDIO_PITCH_SPREAD)) {
      expect(SOUND_IDS).toContain(id);
    }
  });
});
