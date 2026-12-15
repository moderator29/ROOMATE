import { describe, expect, it } from 'vitest';
import {
  CAMERA_LADDER,
  CAMERA_READABILITY,
  ladderIndexOf,
  type CameraLevel,
} from '@roomate/content';
import {
  characterFraction,
  characterPixels,
  distanceForAspect,
  pitchForAspect,
} from './cameraFraming.ts';
import {
  STREET_REST,
  framingAt,
  isInterior,
  levelAt,
  readableCeiling,
  restingIndex,
  streetFramingAt,
} from './cameraLadder.ts';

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
   * 14 December, late night: he said it again, "reduce the size of the
   * characters … it's too big". Every person went to 0.82 of the ruler
   * (`size.ts`, the city's median townsperson), and the band came down to a
   * quarter, give or take: 22% to 30%. Still the subject, no longer the room.
   *
   * How much of the frame he fills depends only on the distance and the
   * pitch — see `characterFraction` — so one band holds at every playing
   * size, and that is asserted rather than assumed below.
   */
  it('makes the raccoon the subject of the resting framing, at every playing size', () => {
    for (const { name, width, height } of PLAYING) {
      const framing = framingAt(ladderIndexOf('room'), width / height);
      const fraction = characterFraction(framing.distance, framing.pitch);
      expect(fraction, name).toBeGreaterThan(0.22);
      expect(fraction, name).toBeLessThan(0.3);
      // And the same number the other way round, in pixels of real screen.
      expect(characterPixels(height, framing.distance, framing.pitch) / height, name).toBeCloseTo(
        fraction,
        10,
      );
    }
  });

  /*
   * VISUAL-REBOOT §2.1, 15 December (binding): a chase camera 3.5 to 5 m
   * back. That puts him at about a quarter of the screen, near the band the
   * room stop holds, which the founder's 14 December "too big" brought down
   * to 22-30%. BUILD-FLOW ruling 3's fifth of the screen is superseded.
   */
  it('rests the street camera with the raccoon at about a quarter of the screen, at every size', () => {
    for (const { name, width, height } of PLAYING) {
      const framing = streetFramingAt(STREET_REST, width / height);
      const fraction = characterFraction(framing.distance, framing.pitch, framing.fov);
      expect(fraction, name).toBeGreaterThan(0.22);
      expect(fraction, name).toBeLessThan(0.3);
      expect(
        characterPixels(height, framing.distance, framing.pitch, framing.fov) / height,
      ).toBeCloseTo(fraction, 10);
    }
  });

  it('keeps the street camera a chase camera: 1.6 to 2.4 m up, 3.5 to 5 m back, a 50 to 60 degree lens', () => {
    const framing = streetFramingAt(STREET_REST, SIDEWAYS);
    const pitch = (framing.pitch * Math.PI) / 180;
    // The scenes aim at 0.6 m (`CAMERA_AIM_HEIGHT` in StreetScene and FlatGame), then lift.
    const up = 0.6 + framing.aimLift + framing.distance * Math.sin(pitch);
    const back = framing.distance * Math.cos(pitch);
    expect(framing.fov).toBeGreaterThanOrEqual(50);
    expect(framing.fov).toBeLessThanOrEqual(60);
    expect(up).toBeGreaterThanOrEqual(1.6);
    expect(up).toBeLessThanOrEqual(2.4);
    expect(back).toBeGreaterThanOrEqual(3.5);
    expect(back).toBeLessThanOrEqual(5);
  });

  it('keeps the horizon in the frame of the street camera', () => {
    const framing = streetFramingAt(STREET_REST, SIDEWAYS);
    expect(framing.pitch).toBeLessThan(framing.fov / 2);
  });

  it('lifts from the street to the roofs with no jump, and is the ladder from the building up', () => {
    let previous = streetFramingAt(0, SIDEWAYS);
    for (let position = 0.05; position <= CAMERA_LADDER.length - 1; position += 0.05) {
      const here = streetFramingAt(position, SIDEWAYS);
      expect(here.distance, position.toFixed(2)).toBeGreaterThan(previous.distance);
      expect(here.distance / previous.distance, position.toFixed(2)).toBeLessThan(1.25);
      expect(Math.abs(here.fov - previous.fov), position.toFixed(2)).toBeLessThan(2);
      expect(Math.abs(here.pitch - previous.pitch), position.toFixed(2)).toBeLessThan(2);
      previous = here;
    }
    const building = ladderIndexOf('building');
    expect(streetFramingAt(building, SIDEWAYS).distance).toBeCloseTo(
      framingAt(building, SIDEWAYS).distance,
      6,
    );
  });

  it('rests a scene on the stop it names, and the street on the street camera', () => {
    const levels: CameraLevel[] = ['character', 'room', 'building', 'neighbourhood', 'city'];
    for (const level of levels) expect(restingIndex(level)).toBe(ladderIndexOf(level));
    expect(STREET_REST).toBe(ladderIndexOf('room'));
  });

  it('still lets the player pinch out to the whole place, indoors and out', () => {
    for (const { name, width, height } of PLAYING) {
      for (const outdoors of [false, true]) {
        expect(
          readableCeiling(width / height, height, outdoors),
          `${name} ${outdoors ? 'street' : 'flat'}`,
        ).toBeGreaterThanOrEqual(ladderIndexOf('building'));
      }
    }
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
