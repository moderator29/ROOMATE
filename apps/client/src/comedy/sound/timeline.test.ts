/**
 * A scene's sound lands on its action: the fridge on its door cue, a voice
 * on every line, the thud as the Gym Bro hits the snow, and nobody chewing
 * through his own line.
 */

import { describe, expect, it } from 'vitest';
import { KITCHEN_3AM, STREET_SCENE } from '@roomate/content';
import { layBeats } from '@roomate/sim';
import { blockScene } from '../gate/blocking.ts';
import { SoundCursor } from './cursor.ts';
import {
  directedSound,
  moodOf,
  stagedSound,
  type CueMoment,
  type SoundMoment,
  type VoiceMoment,
} from './timeline.ts';

const cues = (moments: readonly SoundMoment[]): CueMoment[] =>
  moments.filter((m): m is CueMoment => m.kind === 'cue');
const voices = (moments: readonly SoundMoment[]): VoiceMoment[] =>
  moments.filter((m): m is VoiceMoment => m.kind === 'voice');

describe('the flat at 3am', () => {
  const moments = directedSound(KITCHEN_3AM, 'wood');

  it('is in time order', () => {
    for (let i = 1; i < moments.length; i += 1) {
      expect(moments[i]?.at ?? 0).toBeGreaterThanOrEqual(moments[i - 1]?.at ?? 0);
    }
  });

  it('opens the fridge on its door cue, and thunks it shut as the swing ends', () => {
    const open = cues(moments).find((m) => m.sound === 'fridgeOpen');
    const shut = cues(moments).find((m) => m.sound === 'fridgeClose');
    expect(open?.at).toBeCloseTo(6.7, 1);
    expect(shut?.at ?? 0).toBeGreaterThan(51.6);
    expect(shut?.at ?? 0).toBeLessThan(51.6 + 0.6);
  });

  it('takes the last slice with a sound as it goes', () => {
    expect(cues(moments).some((m) => m.sound === 'cardboard' && Math.abs(m.at - 39.3) < 0.2)).toBe(
      true,
    );
  });

  it('gives every line a voice, at its bubble', () => {
    const said = voices(moments);
    expect(said).toHaveLength(KITCHEN_3AM.lines.length);
    for (const line of KITCHEN_3AM.lines) {
      expect(said.some((v) => v.text === line.text && Math.abs(v.at - line.from) < 0.2)).toBe(true);
    }
  });

  it('walks with footsteps', () => {
    expect(
      cues(moments).filter((m) => m.sound === 'stepWood' || m.sound === 'tiptoe').length,
    ).toBeGreaterThan(10);
  });

  it('never has a raccoon chew through his own line', () => {
    for (const line of voices(moments)) {
      const chewing = cues(moments).filter(
        (m) =>
          m.sound === 'munch' &&
          m.who === line.who &&
          m.at > line.at &&
          m.at < line.at + line.maxSeconds,
      );
      expect(chewing).toEqual([]);
    }
  });
});

describe('the street story', () => {
  const laid = layBeats(STREET_SCENE.beats, { cast: STREET_SCENE.roles, level: 0 });
  const blocking = blockScene(
    laid.directions,
    STREET_SCENE,
    { objects: [], rooms: [] },
    laid.endMs,
    STREET_SCENE.ice.slideM,
  );
  const moments = stagedSound(blocking, laid.directions, 'snow');
  const fall = laid.directions.find((d) => d.beat === 'fall');

  it('lands the thud and the puff as he hits the snow, once', () => {
    expect(fall).toBeDefined();
    const landsAt = ((fall?.atMs ?? 0) + (fall?.ms ?? 0) * 0.45) / 1000;
    const thuds = cues(moments).filter((m) => m.sound === 'thud');
    expect(thuds).toHaveLength(1);
    expect(thuds[0]?.at).toBeCloseTo(landsAt, 1);
    expect(cues(moments).some((m) => m.sound === 'snowPuff')).toBe(true);
  });

  it('crunches its footsteps in the snow', () => {
    expect(cues(moments).filter((m) => m.sound === 'snowCrunch').length).toBeGreaterThan(10);
  });

  it('gives every bubble a voice', () => {
    expect(voices(moments).length).toBe(blocking.bubbles.length);
  });
});

describe('the feeling of a line', () => {
  it('rises on a question, falls when guilty, and shouts angry', () => {
    expect(moodOf('Who ate it?', 'say', null)).toBe('rising');
    expect(moodOf('It was me.', 'say', 'guilty')).toBe('falling');
    expect(moodOf('Put it back', 'shout', null)).toBe('angry');
    expect(moodOf('Fine.', 'say', null)).toBe('neutral');
  });
});

describe('the cursor', () => {
  const at = (t: number): SoundMoment => ({ kind: 'cue', at: t, sound: 'clap', gain: 1, take: 0 });
  const list = [at(0.5), at(1), at(1.2), at(3)];

  it('plays each moment once, as the clock passes it', () => {
    const cursor = new SoundCursor(list);
    expect(cursor.advance(0)).toEqual([]);
    expect(cursor.advance(0.4)).toEqual([]);
    expect(cursor.advance(0.6)).toEqual([at(0.5)]);
    expect(cursor.advance(0.6)).toEqual([]);
    expect(cursor.advance(1.05)).toEqual([at(1)]);
    expect(cursor.advance(1.3)).toEqual([at(1.2)]);
  });

  it('follows a loop or a seek without a burst of stale sounds', () => {
    const cursor = new SoundCursor([...list, at(8)]);
    cursor.advance(0.9);
    expect(cursor.advance(7.9)).toEqual([]);
    expect(cursor.advance(8.1)).toEqual([at(8)]);
    expect(cursor.advance(0.2)).toEqual([]);
    expect(cursor.advance(0.55)).toEqual([at(0.5)]);
  });

  it('still plays through a slow frame', () => {
    const cursor = new SoundCursor(list);
    cursor.advance(0.2);
    expect(cursor.advance(1.5)).toEqual([at(0.5), at(1), at(1.2)]);
  });
});
