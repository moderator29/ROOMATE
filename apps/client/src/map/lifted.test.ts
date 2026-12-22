import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cityDrawing } from './draw/city.ts';
import { FIGURES } from './draw/landmarks/index.ts';
import { districtEntry } from './entry.ts';
import { openedSince } from './lifted.ts';

const at = (green: string) => [
  { id: 'market-row', state: 'open' },
  { id: 'the-green', state: green },
];

describe('the mist over a shut district', () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lifts once, the first time a player looks after it opens', () => {
    expect(openedSince(at('planned'))).toEqual([]);
    expect(openedSince(at('planned'))).toEqual([]);
    expect(openedSince(at('open'))).toEqual(['the-green']);
    expect(openedSince(at('open'))).toEqual([]);
  });

  it('never lifts for a new player, to whom nothing has changed', () => {
    expect(openedSince(at('open'))).toEqual([]);
  });

  it('lies on exactly the districts nobody can enter: Larkhill has homes to visit', () => {
    for (const district of cityDrawing().districts)
      expect(district.state === 'open', district.id).toBe(districtEntry(district.id) !== 'shut');
  });

  it('has one landmark standing out of every district', () => {
    expect(Object.keys(FIGURES).sort()).toEqual(
      cityDrawing()
        .districts.map((district) => district.id)
        .sort(),
    );
  });
});
