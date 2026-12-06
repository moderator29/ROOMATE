import { describe, expect, it } from 'vitest';
import { CAMERA_LADDER, type CameraLevel } from '@roomate/content';
import { framingAt, isInterior, levelAt } from './cameraLadder.ts';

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
