import { describe, expect, it } from 'vitest';
import { GESTURES } from '@roomate/content';
import { gestureFor, gestureSlot, gestureWeight, noticeGesture, noticeOf } from './gesture.js';
import { createNeeds } from '../needs/needs.js';
import { seedFromString } from '../core/rng.js';

const seed = seedFromString('flat-3b');
const rested = createNeeds();
const shattered = createNeeds({ energy: 5 });
const grubby = createNeeds({ hygiene: 8 });

/** Every gesture this raccoon does over a sim day, counted. */
function overADay(
  who: string,
  needs = rested,
  personality = 'chill' as const,
): Map<string, number> {
  const out = new Map<string, number>();
  for (let minute = 0; minute < 1440; minute += GESTURES.everyMinutes) {
    const gesture = gestureFor(seed, who, minute, personality, needs);
    const key = gesture?.kind ?? 'still';
    out.set(key, (out.get(key) ?? 0) + 1);
  }
  return out;
}

describe('idle life', () => {
  it('gives the same answer for the same raccoon, seed and minute', () => {
    for (const minute of [0, 7, 103, 999]) {
      const once = gestureFor(seed, 'boss', minute, 'hustler', rested);
      const twice = gestureFor(seed, 'boss', minute, 'hustler', rested);
      expect(twice).toEqual(once);
    }
  });

  it('holds one gesture for the whole slot of the clock it belongs to', () => {
    const start = gestureSlot(140) * GESTURES.everyMinutes;
    const first = gestureFor(seed, 'boss', start, 'hustler', rested);
    const later = gestureFor(seed, 'boss', start + GESTURES.everyMinutes - 1, 'hustler', rested);
    expect(later).toEqual(first);
    if (first) expect(first.startedMinute).toBe(start);
  });

  it('gives two raccoons different lives from the same clock', () => {
    const boss = overADay('boss');
    const freeloader = overADay('freeloader');
    expect([...boss.entries()]).not.toEqual([...freeloader.entries()]);
  });

  it('stands still a good share of the time, and moves the rest', () => {
    const day = overADay('boss');
    const total = [...day.values()].reduce((sum, n) => sum + n, 0);
    const still = day.get('still') ?? 0;
    expect(still).toBeGreaterThan(total * 0.2);
    expect(still).toBeLessThan(total * 0.8);
  });

  it('makes a tired raccoon yawn and a grubby one scratch', () => {
    expect(gestureWeight('yawn', 'chill', shattered)).toBeGreaterThan(
      gestureWeight('yawn', 'chill', rested),
    );
    expect(gestureWeight('scratch', 'chill', grubby)).toBeGreaterThan(
      gestureWeight('scratch', 'chill', rested),
    );
    const yawns = overADay('boss', shattered).get('yawn') ?? 0;
    expect(yawns).toBeGreaterThan(overADay('boss', rested).get('yawn') ?? 0);
  });

  it('lets personality show: a night owl looks about more than a hustler', () => {
    expect(gestureWeight('look', 'nightowl', rested)).toBeGreaterThan(
      gestureWeight('look', 'chill', rested),
    );
  });

  it('never picks the reaction off the dice', () => {
    for (let minute = 0; minute < 2880; minute += GESTURES.everyMinutes) {
      expect(gestureFor(seed, 'boss', minute, 'messy', rested)?.kind).not.toBe('notice');
    }
  });

  it('looks round at something close by and ignores the far side of the flat', () => {
    expect(noticeGesture(1.5, 400)?.kind).toBe('notice');
    expect(noticeGesture(GESTURES.noticeMetres + 0.1, 400)).toBeNull();
  });
});

describe('looking round at what just happened', () => {
  const near = { actorId: 'boss', x: 2, z: 2 };

  it('turns a raccoon standing close by', () => {
    expect(noticeOf('freeloader', 3, 2, near, 400)?.kind).toBe('notice');
  });

  it('leaves the one who spoke alone', () => {
    expect(noticeOf('boss', 2, 2, near, 400)).toBeNull();
  });

  it('leaves a raccoon in another room alone', () => {
    expect(noticeOf('freeloader', 2 + GESTURES.noticeMetres + 1, 2, near, 400)).toBeNull();
  });

  it('is null when nothing has happened', () => {
    expect(noticeOf('freeloader', 2, 2, null, 400)).toBeNull();
  });
});
