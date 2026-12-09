import { describe, expect, it } from 'vitest';
import {
  CAMERA_LADDER,
  CAMERA_READABILITY,
  ladderIndexOf,
  type CameraLevel,
} from '@roomate/content';
import { characterPixels, distanceForAspect, pitchForAspect } from './cameraFraming.ts';
import { framingAt, isInterior, levelAt, readableCeiling } from './cameraLadder.ts';

/**
 * The main target from CLAUDE.md §3: a phone held sideways.
 *
 * `PHONE` below is 390x844, which is the one size this game is not played
 * at — it is the rotate-prompt proof, and it predates the move to landscape
 * on 2026-12-08. The assertions that still use it are about the shape of the
 * ladder rather than about a screen, so they are left alone; anything about
 * how big the raccoon is uses these two.
 */
const SIDEWAYS = 844 / 390;
const SIDEWAYS_HEIGHT = 390;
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
    // At the character stop he has to be a real part of the frame, not a
    // speck: more than a quarter of the height of a phone held sideways,
    // which is the whole point of the stop. Measured off the stop rather
    // than asserted against a framed width, which is the number that turned
    // out never to take effect — see `cameraFraming.ts`.
    const [character] = CAMERA_LADDER;
    if (character === undefined) throw new Error('The ladder has no character stop.');
    const distance = distanceForAspect(SIDEWAYS, character);
    expect(characterPixels(SIDEWAYS_HEIGHT, distance, pitchForAspect(SIDEWAYS))).toBeGreaterThan(
      SIDEWAYS_HEIGHT * 0.25,
    );
  });

  /*
   * The game rests at the room stop, and the founder's note of 9 December is
   * about how big the raccoon is there: "a tiny figure lost inside an
   * enormous environment". At ten metres he was 15.5% of a landscape phone.
   * This is that note as a test, at all four playing sizes.
   */
  it('makes the raccoon the subject of the resting framing, at every playing size', () => {
    const playing = [
      { name: 'phone', width: 844, height: 390 },
      { name: 'phone-small', width: 780, height: 360 },
      { name: 'tablet', width: 1180, height: 820 },
      { name: 'desktop', width: 1440, height: 900 },
    ] as const;
    for (const { name, width, height } of playing) {
      const framing = framingAt(ladderIndexOf('room'), width / height);
      const fraction = characterPixels(height, framing.distance, framing.pitch) / height;
      expect(fraction, name).toBeGreaterThan(0.2);
      expect(fraction, name).toBeLessThan(0.3);
    }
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
