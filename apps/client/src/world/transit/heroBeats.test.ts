import { describe, expect, it } from 'vitest';
import {
  BEAT_START,
  GET_IN,
  GET_OUT,
  GET_OUT_CONTACTS,
  getInContacts,
  heroGetIn,
  heroGetOut,
  stepBeat,
  walkUp,
} from './heroBeats.ts';

/** Every frame's moment, from the first to the last contact, at this many seconds a frame. */
function played(contacts: readonly number[], frame: number): readonly number[] {
  const seen: number[] = [];
  const last = contacts.at(-1) ?? 0;
  let clock = BEAT_START;
  while (clock.at < last - 1e-6 && seen.length < 5000) {
    clock = stepBeat(clock, frame, contacts);
    seen.push(clock.at);
  }
  return seen;
}

describe('getting into the hero car in the game', () => {
  it('walks up, opens the door, climbs in, shuts it, belts up, starts the engine, then drives', () => {
    expect(GET_IN.click).toBeLessThan(GET_IN.start);
    expect(GET_IN.start).toBeLessThan(GET_IN.ready);
    expect(heroGetIn(0.1).foot).not.toBeNull();
    expect(heroGetIn(GET_IN.step).door).toBeGreaterThan(0.5);
    expect(heroGetIn(GET_IN.climb + 0.1)).toMatchObject({ foot: null, clip: 'car-enter' });
    expect(heroGetIn(GET_IN.shutHome).door).toBeCloseTo(0);
    expect(heroGetIn(GET_IN.click - 0.05).belted).toBe(false);
    expect(heroGetIn(GET_IN.click + 0.05).belted).toBe(true);
    expect(heroGetIn(GET_IN.start - 0.05).dash).toBe(0);
    expect(heroGetIn(GET_IN.start + 0.4).dash).toBeGreaterThan(1);
    expect(heroGetIn(GET_IN.ready - 0.05).ready).toBe(false);
    expect(heroGetIn(GET_IN.ready).ready).toBe(true);
    expect(heroGetIn(GET_IN.ready + 5).clip).toBe('drive');
  });

  it('sounds the door, the shut, the click and the key once each', () => {
    const ids = heroGetIn(GET_IN.ready + 1).cues.map((c) => c.id);
    expect(ids).toEqual(['open', 'shut', 'click', 'start']);
  });

  it('walks from where he stood to the handle without a jump, and never far', () => {
    const near = walkUp({ x: 2.4, z: -1.4 });
    expect(heroGetIn(0, near).foot).toMatchObject({ x: 2.4, z: -1.4 });
    const before = heroGetIn(near.seconds - 1e-4, near).foot;
    const after = heroGetIn(near.seconds + 1e-4, near).foot;
    expect(
      Math.hypot((before?.x ?? 9) - (after?.x ?? 0), (before?.z ?? 9) - (after?.z ?? 0)),
    ).toBeLessThan(0.01);
    expect(walkUp({ x: 40, z: 0 }).seconds).toBeLessThan(2);
  });
});

describe('the clock the beats are played by', () => {
  it('shows every contact, however slow the frames, and takes no longer for it', () => {
    for (const contacts of [getInContacts(0.6), GET_OUT_CONTACTS]) {
      const last = contacts.at(-1) ?? 0;
      for (const frame of [1 / 60, 1 / 30, 0.1, 0.4]) {
        const seen = played(contacts, frame);
        for (const contact of contacts)
          expect(seen.some((t) => Math.abs(t - contact) < 1e-6 || frame < 0.05)).toBe(true);
        /* On time: never late by more than a frame for each contact it stopped at. */
        expect(seen.length * frame).toBeGreaterThanOrEqual(last - 1e-6);
        expect(seen.length * frame).toBeLessThan(last + frame * 2.5);
      }
      /* Two seconds a frame: still one frame for each, and next to nothing between. */
      const crawl = played(contacts, 2);
      for (const contact of contacts)
        expect(crawl.some((t) => Math.abs(t - contact) < 1e-6)).toBe(true);
      expect(crawl.length).toBeLessThanOrEqual(contacts.length + 1);
    }
  });

  it('waits by the door for a car that is not there yet, and owes nothing for the wait', () => {
    let clock = BEAT_START;
    for (let i = 0; i < 100; i += 1) clock = stepBeat(clock, 0.1, getInContacts(0.5), 0.5);
    expect(clock).toEqual({ at: 0.5, owed: 0 });
    expect(stepBeat(clock, 0.1, getInContacts(0.5)).at).toBeCloseTo(0.6);
  });
});

describe('getting out of it', () => {
  it('engine off, belt off, door open, out, and clear of the door', () => {
    expect(heroGetOut(0)).toMatchObject({ engine: false, belted: true, foot: null });
    expect(heroGetOut(GET_OUT.click + 0.05).belted).toBe(false);
    expect(heroGetOut(GET_OUT.door - 0.05).door).toBe(0);
    expect(heroGetOut(GET_OUT.climb).door).toBeGreaterThan(0.2);
    expect(heroGetOut(GET_OUT.climb + 0.1)).toMatchObject({ clip: 'car-exit', foot: null });
    expect(heroGetOut(GET_OUT.off + 0.1)).toMatchObject({ clip: 'car-exit', done: false });
    expect(heroGetOut(GET_OUT.off + 0.1).foot).not.toBeNull();
    expect(heroGetOut(GET_OUT.clear).done).toBe(true);
  });
});
