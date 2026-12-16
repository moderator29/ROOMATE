import { describe, expect, it } from 'vitest';
import { PITCH2_SHOTS, pitch2Starts } from './pitch2.js';

const total = PITCH2_SHOTS.reduce((sum, shot) => sum + shot.seconds, 0);

describe('film 2, The City Never Sleeps', () => {
  it('runs between 2:20 and 3:20', () => {
    expect(total).toBeGreaterThanOrEqual(140);
    expect(total).toBeLessThanOrEqual(200);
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
