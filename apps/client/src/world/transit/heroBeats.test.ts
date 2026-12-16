import { describe, expect, it } from 'vitest';
import { GET_IN, GET_OUT, heroGetIn, heroGetOut } from './heroBeats.ts';

describe('getting into the hero car in the game', () => {
  it('climbs in, shuts the door, belts up, then starts the engine, then drives', () => {
    expect(GET_IN.click).toBeLessThan(GET_IN.start);
    expect(GET_IN.start).toBeLessThan(GET_IN.ready);
    expect(heroGetIn(0.1).clip).toBe('car-enter');
    expect(heroGetIn(0.5).door).toBeGreaterThan(0.5);
    expect(heroGetIn(GET_IN.shutHome).door).toBe(0);
    expect(heroGetIn(GET_IN.click - 0.05).belted).toBe(false);
    expect(heroGetIn(GET_IN.click + 0.05).belted).toBe(true);
    expect(heroGetIn(GET_IN.start - 0.05).dash).toBe(0);
    expect(heroGetIn(GET_IN.start + 0.4).dash).toBeGreaterThan(1);
    expect(heroGetIn(GET_IN.ready - 0.05).ready).toBe(false);
    expect(heroGetIn(GET_IN.ready).ready).toBe(true);
    expect(heroGetIn(GET_IN.ready + 5).clip).toBe('drive');
  });

  it('sounds the door, the shut, the click and the key once each, in that order', () => {
    const ids = heroGetIn(GET_IN.ready + 1).cues.map((c) => c.id);
    expect(ids).toEqual(['open', 'shut', 'click', 'start']);
  });
});

describe('getting out of it', () => {
  it('engine off, belt off, door open, then out', () => {
    expect(heroGetOut(0).engine).toBe(false);
    expect(heroGetOut(0).belted).toBe(true);
    expect(heroGetOut(GET_OUT.click + 0.05).belted).toBe(false);
    expect(heroGetOut(GET_OUT.door - 0.05).door).toBe(0);
    expect(heroGetOut(GET_OUT.climb).door).toBeGreaterThan(0.2);
    expect(heroGetOut(GET_OUT.off - 0.05).done).toBe(false);
    expect(heroGetOut(GET_OUT.off).done).toBe(true);
    expect(heroGetOut(GET_OUT.climb + 0.1).clip).toBe('car-exit');
  });
});
