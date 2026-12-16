import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { WORLD_CARD, WORLD_SHOTS, worldShot } from './worldTour.js';

const CLIENT = join(__dirname, '../../../../apps/client');

describe('film 4, the world', () => {
  it('names every shot once, and finds it by name', () => {
    const ids = WORLD_SHOTS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(worldShot(id)?.id).toBe(id);
  });

  it('runs five to eight minutes in quick shots that are never rushed', () => {
    const total = WORLD_SHOTS.reduce((sum, s) => sum + s.seconds, 0) + WORLD_CARD.seconds;
    expect(total).toBeGreaterThanOrEqual(5 * 60);
    expect(total).toBeLessThanOrEqual(8 * 60 + 30);
    for (const shot of WORLD_SHOTS) {
      expect(shot.seconds).toBeGreaterThanOrEqual(3.5);
      expect(shot.seconds).toBeLessThanOrEqual(7);
    }
  });

  it('opens each shot on a page the client serves, with sound it has', () => {
    for (const shot of WORLD_SHOTS) {
      expect(existsSync(join(CLIENT, shot.page)), shot.page).toBe(true);
      expect(shot.sound.length).toBeGreaterThan(0);
      for (const name of shot.sound) {
        expect(existsSync(join(CLIENT, 'public/assets/audio', `${name}.mp3`)), name).toBe(true);
      }
    }
  });

  it('flies key moves forward in time (the lens fits them to the shot)', () => {
    for (const shot of WORLD_SHOTS) {
      if (shot.move.kind !== 'keys') continue;
      const times = shot.move.keys.map((k) => k.t);
      expect(times).toEqual([...times].sort((a, b) => a - b));
      expect(times.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('ends on the title card and its line, with no invented date', () => {
    expect(WORLD_CARD.title).toBe('ROOMATE');
    expect(WORLD_CARD.line).toBe('Slow is smooth. Smooth is fast.');
    expect(WORLD_CARD.tease).not.toMatch(/\d/);
  });
});
