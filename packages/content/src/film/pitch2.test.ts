import { describe, expect, it } from 'vitest';
import { PITCH2_SHOTS, pitch2Starts } from './pitch2.js';

const total = PITCH2_SHOTS.reduce((sum, shot) => sum + shot.seconds, 0);

describe('film 2, The City Never Sleeps', () => {
  it('shoots enough for a three-minute cut, and not twice that', () => {
    /* The played train ride is shot whole (the game plays all of it) and cut down in the edit. */
    expect(total).toBeGreaterThanOrEqual(165);
    expect(total).toBeLessThanOrEqual(330);
  });

  it('ends the night in Number 14’s lift, its presses in order and inside the shot', () => {
    const lift = PITCH2_SHOTS.at(-2);
    expect(lift?.stage).toBe('lift');
    const at = (lift?.lift ?? []).map((press) => press.atS);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(at.every((s) => s >= 0 && s <= (lift?.seconds ?? 0))).toBe(true);
  });

  it('opens on the hook, then the motto, and closes on the end card', () => {
    expect(PITCH2_SHOTS[0]?.id).toBe('snowball');
    expect(PITCH2_SHOTS[1]?.id).toBe('card-open');
    expect(PITCH2_SHOTS.at(-1)?.id).toBe('card-close');
  });

  it('visits the city, the station and the club, and never the airport', () => {
    const stages = new Set(PITCH2_SHOTS.map((shot) => shot.stage));
    for (const stage of ['street', 'station', 'club', 'play'] as const)
      expect(stages.has(stage)).toBe(true);
    expect(stages.has('airport')).toBe(false);
    const said = PITCH2_SHOTS.flatMap((shot) => shot.scene?.beats ?? [])
      .flatMap((beat) => ('lines' in beat ? beat.lines : []))
      .join(' ');
    expect(said).not.toMatch(/airport|taxi|holiday/i);
  });

  it('has unique shots, each with its camera inside its own length', () => {
    expect(new Set(PITCH2_SHOTS.map((s) => s.id)).size).toBe(PITCH2_SHOTS.length);
    for (const shot of PITCH2_SHOTS) {
      for (const key of shot.camera ?? []) {
        expect(key.t, shot.id).toBeGreaterThanOrEqual(0);
        expect(key.t, shot.id).toBeLessThanOrEqual(shot.seconds);
      }
    }
  });

  it('opens every street shot out in the street, not in the flat', () => {
    for (const shot of PITCH2_SHOTS.filter((s) => s.stage === 'street' || s.stage === 'play'))
      expect(shot.query, shot.id).toMatch(/^at=[a-z-]+&/);
  });

  it('lays the shots end to end', () => {
    const starts = pitch2Starts();
    expect(starts[0]?.fromS).toBe(0);
    const last = starts.at(-1);
    expect((last?.fromS ?? 0) + (PITCH2_SHOTS.at(-1)?.seconds ?? 0)).toBeCloseTo(total);
  });
});
