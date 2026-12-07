import { describe, expect, it } from 'vitest';
import {
  CAMERA_LADDER,
  CAMERA_READABILITY,
  ladderIndexOf,
  type CameraLevel,
} from '@roomate/content';
import { characterPixels } from './cameraFraming.ts';
import { framingAt, isInterior, levelAt, readableCeiling } from './cameraLadder.ts';

const PHONE = 390 / 844;
const DESKTOP = 1440 / 900;

describe('the zoom ladder', () => {
  it('climbs away from the world at every step, at every viewport', () => {
    for (const aspect of [PHONE, DESKTOP]) {
      let previous = framingAt(0, aspect).distance;
      for (let position = 0.1; position <= CAMERA_LADDER.length - 1; position += 0.1) {
        const { distance } = framingAt(position, aspect);
        expect(distance, `position ${position.toFixed(1)}`).toBeGreaterThan(previous);
        previous = distance;
      }
    }
  });

  it('never jumps: one small step on the ladder is one small step in metres', () => {
    for (const aspect of [PHONE, DESKTOP]) {
      for (let position = 0; position < CAMERA_LADDER.length - 1; position += 0.05) {
        const here = framingAt(position, aspect).distance;
        const next = framingAt(position + 0.05, aspect).distance;
        // A twentieth of a level is never more than a fifth further out.
        expect(next / here, `position ${position.toFixed(2)}`).toBeLessThan(1.2);
      }
    }
  });

  it('lands on each stop at its own whole number', () => {
    const levels: CameraLevel[] = ['character', 'room', 'building', 'neighbourhood', 'city'];
    levels.forEach((level, index) => {
      expect(levelAt(index)).toBe(level);
      expect(framingAt(index, PHONE).level).toBe(level);
    });
  });

  it('goes no closer than the character stop, whatever it is handed', () => {
    expect(framingAt(-5, PHONE).distance).toBe(framingAt(0, PHONE).distance);
    expect(framingAt(99, PHONE).distance).toBe(framingAt(CAMERA_LADDER.length - 1, PHONE).distance);
  });

  it('frames a raccoon big enough to read at the character stop', () => {
    // A raccoon is about 0.9 m tall. At the character stop he has to be a
    // real part of the frame, not a speck: the stop's framed width is a
    // handful of raccoons across, not a roomful.
    const [character] = CAMERA_LADDER;
    expect(character?.framedWidth).toBeLessThan(4);
  });

  it('looks further down the higher it climbs, and keeps the room angle inside', () => {
    expect(framingAt(0, PHONE).pitch).toBe(framingAt(1, PHONE).pitch);
    expect(framingAt(4, PHONE).pitch).toBeGreaterThan(framingAt(2, PHONE).pitch);
  });

  it('knows which stops are looking into a room and which at a world', () => {
    expect(isInterior('character')).toBe(true);
    expect(isInterior('room')).toBe(true);
    expect(isInterior('building')).toBe(false);
    expect(framingAt(0, PHONE).nearWalls).toBe('cut');
    expect(framingAt(2, PHONE).nearWalls).toBe('roof-off');
  });
});

/**
 * The ceiling, at the five sizes from CLAUDE.md §3. The founder's screenshot
 * is the case these have to refuse: a pinch that ends in a city of roofs
 * with no raccoon anywhere in the frame.
 */
describe('the ceiling the raccoon sets', () => {
  const SIZES = [
    { name: 'phone', width: 390, height: 844 },
    { name: 'phone-small', width: 360, height: 780 },
    { name: 'ipad-portrait', width: 820, height: 1180 },
    { name: 'ipad-landscape', width: 1180, height: 820 },
    { name: 'desktop', width: 1440, height: 900 },
  ] as const;

  it('leaves him readable at the very top of the climb, at every size', () => {
    for (const { name, width, height } of SIZES) {
      const ceiling = readableCeiling(width / height, height);
      const framing = framingAt(ceiling, width / height);
      expect(characterPixels(height, framing.distance, framing.pitch), name).toBeGreaterThanOrEqual(
        CAMERA_READABILITY.minCharacterPx - 1e-6,
      );
    }
  });

  it('never takes the game’s own resting framing away', () => {
    for (const { name, width, height } of SIZES) {
      expect(readableCeiling(width / height, height), name).toBeGreaterThanOrEqual(
        ladderIndexOf('room'),
      );
    }
  });

  it('lets a phone out past the whole flat, but not into the roofs', () => {
    const phone = readableCeiling(390 / 844, 844);
    expect(phone).toBeGreaterThan(ladderIndexOf('building'));
    expect(phone).toBeLessThan(CAMERA_LADDER.length - 1);
  });

  it('gives a taller window more rope than a shorter one', () => {
    expect(readableCeiling(820 / 1180, 1180)).toBeGreaterThan(readableCeiling(360 / 780, 780));
  });

  it('refuses the framing from the founder’s screenshot, everywhere', () => {
    for (const { name, width, height } of SIZES) {
      const framing = framingAt(readableCeiling(width / height, height), width / height);
      expect(framing.distance, name).toBeLessThan(100);
    }
  });
});
