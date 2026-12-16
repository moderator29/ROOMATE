import { describe, expect, it } from 'vitest';
import { RIVERSIDE_CENTRAL } from '../rail/station.js';
import { HERO_TRAIN_DOORS } from '../rail/film.js';
import { tailwayLine } from '../rail/network.js';
import { SIGN_TONES, signDistance, type SignFace } from './kit.js';
import {
  PLATFORM_GATES,
  RIVERSIDE_BOARDING,
  RIVERSIDE_EXITS,
  RIVERSIDE_QUEUE_MARKS,
  RIVERSIDE_TRACKS,
  riversideHallSigns,
  riversidePlatformSigns,
  trackDestinations,
} from './riverside.js';
import { carNumber, nextStopFrom, trainSigns } from './train.js';

const words = (face: SignFace): string[] =>
  [face.label, face.sub, ...(face.rows ?? []).flatMap((r) => [r.label, r.value])].filter(
    (w): w is string => w !== undefined,
  );

describe('Riverside Central wayfinding', () => {
  it('numbers one exit per entrance, west to east', () => {
    expect(RIVERSIDE_EXITS.map((e) => e.x)).toEqual([...RIVERSIDE_CENTRAL.entrances.at]);
    expect(RIVERSIDE_EXITS.map((e) => e.number)).toEqual(['1', '2', '3']);
  });

  it('signs only exits that exist', () => {
    const numbers = new Set(RIVERSIDE_EXITS.map((e) => e.number));
    for (const sign of riversideHallSigns()) {
      for (const face of [sign.face, sign.back]) {
        if (face?.tone !== 'exit') continue;
        if (face.badge !== undefined) expect(numbers.has(face.badge)).toBe(true);
        for (const row of face.rows ?? []) {
          if (row.badge !== undefined) expect(numbers.has(row.badge)).toBe(true);
        }
      }
    }
  });

  it('puts a boarding position at every door of every train, and the hero door among them', () => {
    for (const track of RIVERSIDE_TRACKS) {
      const cars = tailwayLine(track.line)?.cars ?? 0;
      expect(RIVERSIDE_BOARDING.filter((d) => d.platform === track.platform)).toHaveLength(
        cars * 3,
      );
    }
    for (const door of HERO_TRAIN_DOORS) {
      const match = RIVERSIDE_BOARDING.find(
        (d) => d.platform === '3' && Math.abs(d.x - door.at[0]) < 1e-6,
      );
      expect(match).toBeDefined();
    }
  });

  it('leaves the gate opening wider than the train door, and the queue clear of it', () => {
    expect(PLATFORM_GATES.opening).toBeGreaterThan(RIVERSIDE_CENTRAL.train.doorWidth + 0.4);
    for (const mark of RIVERSIDE_QUEUE_MARKS) {
      const door = RIVERSIDE_BOARDING.find(
        (d) => d.platform === mark.platform && d.code === mark.code,
      );
      expect(door).toBeDefined();
      expect(Math.abs(mark.at[0] - (door?.x ?? 0))).toBeGreaterThan(
        RIVERSIDE_CENTRAL.train.doorWidth / 2,
      );
    }
  });

  it('names the network’s own destinations on the platform signs', () => {
    const p3 = RIVERSIDE_TRACKS.find((t) => t.platform === '3');
    if (p3 === undefined) throw new Error('no platform 3');
    expect(trackDestinations(p3).towards).toEqual(['Tower Quay', 'Harbour']);
    const texts = riversidePlatformSigns().flatMap((s) => words(s.face));
    expect(texts).toContain('To Tower Quay and Harbour');
    expect(texts).toContain('Arrivals only');
  });

  it('keeps every line of a sign short', () => {
    for (const sign of [...riversideHallSigns(), ...riversidePlatformSigns()]) {
      for (const face of [sign.face, sign.back]) {
        if (face === undefined) continue;
        for (const text of words(face)) expect(text.split(/\s+/).length).toBeLessThanOrEqual(6);
      }
    }
  });

  it('every tone has ink', () => {
    for (const tone of Object.values(SIGN_TONES)) expect(tone.ink).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('rounds walks the way signs do', () => {
    expect(signDistance(162)).toBe('160 m');
    expect(signDistance(3)).toBe('10 m');
    expect(signDistance(1210)).toBe('1.2 km');
  });
});

describe('train lettering', () => {
  it('numbers every car and names the next stop', () => {
    expect(carNumber('moss', 0, 1)).not.toBe(carNumber('moss', 0, 2));
    expect(nextStopFrom('moss', 0, 'central')).toBe('Tower Quay');
    expect(nextStopFrom('copper', 0, 'central')).toBeNull();
    const signs = trainSigns('moss', 0, [0, -20], -1, 'Tower Quay');
    const boards = signs.filter((s) => s.face.tone === 'led');
    expect(boards).toHaveLength(2 * 2 * 3);
    expect(boards.filter((s) => s.face.sub === 'Doors open this side')).toHaveLength(2 * 3);
  });
});
