import { describe, expect, it } from 'vitest';
import {
  CAMERA_LADDER,
  CAMERA_READABILITY,
  ZOOM_LEVEL,
  ladderIndexOf,
  type CameraLevel,
} from '@roomate/content';
import {
  characterFraction,
  characterPixels,
  distanceForAspect,
  pitchForAspect,
} from './cameraFraming.ts';
import { framingAt, isInterior, levelAt, readableCeiling, restingRung } from './cameraLadder.ts';

/**
 * The sizes this game is played at, in the order CLAUDE.md §3 sets them:
 * a phone held sideways first, then a small one, then a tablet, then a
 * desktop. Every assertion about how big the raccoon is runs over all four.
 */
const PLAYING = [
  { name: 'phone', width: 844, height: 390 },
  { name: 'phone-small', width: 780, height: 360 },
  { name: 'tablet', width: 1180, height: 820 },
  { name: 'desktop', width: 1440, height: 900 },
] as const;

/** The main target: a phone held sideways. */
const SIDEWAYS = 844 / 390;
const SIDEWAYS_HEIGHT = 390;
const DESKTOP = 1440 / 900;

/**
 * A phone held upright. This is not a size the game is played at — it is
 * the one the rotate card is shown on (CLAUDE.md §3) — so it appears here
 * only where the question is "does the ladder still behave when the window
 * is the wrong shape", never as a screen the raccoon has to look right on.
 * Until 9 December it was called `PHONE` and went first in every list,
 * which is how a landscape game ended up with a portrait test file.
 */
const UPRIGHT = 390 / 844;

describe('the zoom ladder', () => {
  it('climbs away from the world at every step, at every viewport', () => {
    for (const aspect of [SIDEWAYS, DESKTOP, UPRIGHT]) {
      let previous = framingAt(0, aspect).distance;
      for (let position = 0.1; position <= CAMERA_LADDER.length - 1; position += 0.1) {
        const { distance } = framingAt(position, aspect);
        expect(distance, `position ${position.toFixed(1)}`).toBeGreaterThan(previous);
        previous = distance;
      }
    }
  });

  it('never jumps: one small step on the ladder is one small step in metres', () => {
    for (const aspect of [SIDEWAYS, DESKTOP, UPRIGHT]) {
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
      expect(framingAt(index, SIDEWAYS).level).toBe(level);
    });
  });

  it('goes no closer than the character stop, whatever it is handed', () => {
    expect(framingAt(-5, SIDEWAYS).distance).toBe(framingAt(0, SIDEWAYS).distance);
    expect(framingAt(99, SIDEWAYS).distance).toBe(
      framingAt(CAMERA_LADDER.length - 1, SIDEWAYS).distance,
    );
  });

  it('frames a raccoon big enough to read at the character stop', () => {
    // At the character stop he has to be a real part of the frame, not a
    // speck, and a clear rung closer than the one the game rests at — so
    // more of the screen than the resting band's upper edge. Measured off
    // the stop rather than asserted against a framed width, which is the
    // number that turned out never to take effect — see `cameraFraming.ts`.
    const [character] = CAMERA_LADDER;
    if (character === undefined) throw new Error('The ladder has no character stop.');
    const distance = distanceForAspect(SIDEWAYS, character);
    expect(characterPixels(SIDEWAYS_HEIGHT, distance, pitchForAspect(SIDEWAYS))).toBeGreaterThan(
      SIDEWAYS_HEIGHT * 0.34,
    );
  });

  /*
   * The founder's note of 9 December, as a test: the raccoon is "a tiny
   * figure lost inside an enormous environment". At the ten metres the flat
   * used to rest at he was 15.5% of a landscape phone, and the street,
   * which arrives a whole rung further out, 9.1%.
   *
   * The band was a fifth to three tenths when only the camera had moved.
   * He looked at 22.2% and said it was still too small, so the model arm
   * ran too — `CAMERA_READABILITY.characterHeight` 1.1 to 1.6 — and the
   * band moved with it. Both edges matter: under 28% he is a figure in a
   * room again, and over 34% the player cannot see enough of the room to
   * walk him round it.
   *
   * How much of the frame he fills depends only on the distance and the
   * pitch — see `characterFraction` — so one band holds at every playing
   * size, and that is asserted rather than assumed below.
   */
  it('makes the raccoon the subject of the resting framing, at every playing size', () => {
    for (const { name, width, height } of PLAYING) {
      const framing = framingAt(ladderIndexOf('room'), width / height);
      const fraction = characterFraction(framing.distance, framing.pitch);
      expect(fraction, name).toBeGreaterThan(0.28);
      expect(fraction, name).toBeLessThan(0.34);
      // And the same number the other way round, in pixels of real screen.
      expect(characterPixels(height, framing.distance, framing.pitch) / height, name).toBeCloseTo(
        fraction,
        10,
      );
    }
  });

  /*
   * The street. It arrives naming the building stop — the whole-place
   * framing, 17 m — and the raccoon was 9.1% of the screen on it. A rung
   * meant for reading a place is not a rung to play on, so `restingRung`
   * brings an arrival down to the last one he is still the subject of.
   * The player may still pinch back out to it; that is the next test.
   */
  it('refuses to rest a scene on a rung the raccoon is lost in, at every playing size', () => {
    for (const { name, width, height } of PLAYING) {
      const aspect = width / height;
      const asked = framingAt(ladderIndexOf(ZOOM_LEVEL.wide), aspect);
      expect(characterFraction(asked.distance, asked.pitch), `${name} asked`).toBeLessThan(0.28);

      const framing = framingAt(restingRung(ZOOM_LEVEL.wide, aspect), aspect);
      const fraction = characterFraction(framing.distance, framing.pitch);
      expect(fraction, name).toBeGreaterThan(0.28);
      expect(fraction, name).toBeLessThan(0.34);
    }
  });

  it('leaves the flat where it already was, and never rests past what it was asked for', () => {
    const levels: CameraLevel[] = ['character', 'room', 'building', 'neighbourhood', 'city'];
    for (const { name, width, height } of PLAYING) {
      const aspect = width / height;
      expect(restingRung('room', aspect), name).toBe(ladderIndexOf('room'));
      expect(restingRung('character', aspect), name).toBe(ladderIndexOf('character'));
      for (const level of levels) {
        expect(restingRung(level, aspect), `${name} ${level}`).toBeLessThanOrEqual(
          ladderIndexOf(level),
        );
      }
    }
  });

  it('still lets the player pinch out to the whole place the scene named', () => {
    // The rule is about where the game comes to rest, not about how far the
    // ladder goes: the building stop is still there, and on a phone held
    // sideways the readable ceiling is still above it.
    for (const { name, width, height } of PLAYING) {
      expect(readableCeiling(width / height, height), name).toBeGreaterThanOrEqual(
        ladderIndexOf('building'),
      );
    }
  });

  it('keeps the rotate-prompt window on the resting rung rather than inside a wall', () => {
    // Upright is the one shape nobody plays at, and nothing on the ladder
    // clears the fraction there. The answer is the rotate card, not a
    // camera jammed against the character stop.
    expect(restingRung('building', UPRIGHT)).toBe(ladderIndexOf('room'));
  });

  it('looks further down the higher it climbs, and keeps the room angle inside', () => {
    expect(framingAt(0, SIDEWAYS).pitch).toBe(framingAt(1, SIDEWAYS).pitch);
    expect(framingAt(4, SIDEWAYS).pitch).toBeGreaterThan(framingAt(2, SIDEWAYS).pitch);
  });

  it('knows which stops are looking into a room and which at a world', () => {
    expect(isInterior('character')).toBe(true);
    expect(isInterior('room')).toBe(true);
    expect(isInterior('building')).toBe(false);
    expect(framingAt(0, SIDEWAYS).nearWalls).toBe('cut');
    expect(framingAt(2, SIDEWAYS).nearWalls).toBe('roof-off');
  });
});

/**
 * The ceiling, at the four playing sizes and the rotate-prompt one from
 * CLAUDE.md §3, in that order. The founder's screenshot
 * is the case these have to refuse: a pinch that ends in a city of roofs
 * with no raccoon anywhere in the frame.
 */
describe('the ceiling the raccoon sets', () => {
  /*
   * The four playing sizes, sideways first, and then the upright phone —
   * last, and present only because the ceiling has to behave on a window
   * the game is never played on. CLAUDE.md §3.
   */
  const SIZES = [...PLAYING, { name: 'upright (rotate prompt)', width: 390, height: 844 }] as const;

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
    const phone = readableCeiling(SIDEWAYS, SIDEWAYS_HEIGHT);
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
