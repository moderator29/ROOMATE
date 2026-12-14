/**
 * Footwear and engines, as data: every foot kind and every vehicle kind has
 * a sound, and the engine mix moves from idle to drive with speed.
 */

import { describe, expect, it } from 'vitest';
import {
  ENGINE_OF_KIND,
  ENGINE_SETS,
  FOOTSTEP_SOUND,
  HOME_UNIT,
  SEED_CITY,
  SEED_DISTRICT,
  STORY_CUE,
} from '@roomate/content';
import { feetOf } from '@roomate/sim';
import { engineMix } from './EngineTone.tsx';
import { SOUND_IDS } from './sounds.ts';
import { storyCueFor } from './useStoryCue.ts';

describe('footsteps follow the feet model', () => {
  it('pads bare feet and shoes shoes', () => {
    expect(FOOTSTEP_SOUND[feetOf('none', undefined)].board.walk).toBe('padBoard');
    expect(FOOTSTEP_SOUND[feetOf('none', 'court-trainers')].board.walk).toBe('stepWalk');
    expect(FOOTSTEP_SOUND[feetOf('none', 'house-slippers')].tile.walk).toBe('padRug');
  });

  it('has a step for every kind of foot on every surface', () => {
    for (const steps of Object.values(FOOTSTEP_SOUND)) {
      for (const step of Object.values(steps)) {
        expect(SOUND_IDS).toContain(step.walk);
        expect(SOUND_IDS).toContain(step.run);
      }
    }
  });
});

describe('engine sets', () => {
  it('gives every engine set real sounds', () => {
    for (const set of Object.values(ENGINE_SETS)) {
      for (const sound of [set.idle, set.drive, set.pullAway, set.passBy]) {
        expect(SOUND_IDS).toContain(sound);
      }
      expect(set.rate[1]).toBeGreaterThan(set.rate[0]);
    }
  });

  it('gives a bicycle no engine and a coach a bus', () => {
    expect(ENGINE_OF_KIND.bicycle).toBeNull();
    expect(ENGINE_OF_KIND.coach).toBe('bus');
    expect(ENGINE_OF_KIND.motorcycle).toBe('motorbike');
  });

  it('idles at a standstill and drives, higher, at speed', () => {
    const stopped = engineMix(0, [0.8, 1.3]);
    const flat = engineMix(1, [0.8, 1.3]);
    expect(stopped.idle).toBe(1);
    expect(stopped.drive).toBe(0);
    expect(flat.idle).toBe(0);
    expect(flat.drive).toBe(1);
    expect(flat.rate).toBeCloseTo(1.3);
  });
});

describe('story cues (D-S2)', () => {
  it('plays each district its own cue, and Market Row for anywhere without one', () => {
    expect(storyCueFor(SEED_DISTRICT)).toBe('storyCueMarketRow');
    expect(storyCueFor(HOME_UNIT)).toBe('storyCueMarketRow');
    expect(storyCueFor(`${SEED_CITY}/lampside`)).toBe('storyCueLampside');
    const cues = Object.values(STORY_CUE);
    expect(new Set(cues).size).toBe(cues.length);
    for (const cue of cues) expect(SOUND_IDS).toContain(cue);
  });
});
