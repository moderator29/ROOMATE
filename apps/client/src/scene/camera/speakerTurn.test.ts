import { CAMERA_SPEAKER } from '@roomate/content';
import { afterEach, describe, expect, it } from 'vitest';
import {
  NO_TURN,
  bothInShot,
  newWatch,
  speakerShot,
  speaking,
  watchSpeaker,
  type SpeakerScene,
  type SpeakerWatch,
} from './speakerTurn.ts';

const ROOM = { yaw: 0, from: -70, to: 70, arm: 2.6, longest: 4, halfView: 17 };
const at = (dx: number, dz: number): SpeakerScene => ({ ...ROOM, dx, dz });

describe('the lens turning to whoever speaks', () => {
  it('stays where it is for somebody already beside him in the picture', () => {
    expect(speakerShot(at(0.8, -1.5))).toEqual(NO_TURN);
  });

  it('steps round for somebody hidden behind him, and has both after', () => {
    const scene = at(0, -2);
    expect(bothInShot(scene, NO_TURN)).toBe(false);
    const shot = speakerShot(scene);
    if (shot === null) throw new Error('no shot');
    expect(Math.abs(shot.turn)).toBeGreaterThan(0);
    expect(bothInShot(scene, shot)).toBe(true);
  });

  it('turns to somebody off to the side, never past what the room allows', () => {
    for (const dx of [-2.5, 2.5]) {
      const shot = speakerShot(at(dx, 0));
      if (shot === null) throw new Error('no shot');
      expect(Math.abs(shot.turn)).toBeLessThanOrEqual(70);
      expect(bothInShot(at(dx, 0), shot)).toBe(true);
    }
  });

  it('has both of them from one end of the living room to the other', () => {
    /* The Boss Lady 4.6 m off, held upright: the lens once went and stood beside her head. */
    const scene: SpeakerScene = {
      dx: 4.6,
      dz: -0.4,
      yaw: 45,
      from: -25,
      to: 115,
      arm: 4.4,
      longest: 5.85,
      halfView: 17.9,
    };
    const shot = speakerShot(scene);
    if (shot === null) throw new Error('no shot');
    expect(bothInShot(scene, shot)).toBe(true);
    expect(scene.arm * shot.arm).toBeLessThanOrEqual(scene.longest);
  });

  it('gives up on somebody standing behind the lens', () => {
    expect(speakerShot(at(0, 6))).toBeNull();
  });
});

describe('the lens over a scene', () => {
  afterEach(() => {
    speaking.id = null;
  });

  it('holds between two lines and goes back when it is over', () => {
    const watch: SpeakerWatch = newWatch();
    const step = (ms: number) => watchSpeaker(watch, ROOM, { x: 0, z: 0 }, ms);
    Object.assign(speaking, { id: 'bosslady', x: 2.5, z: 0 });
    const turned = step(16);
    expect(turned.turn).not.toBe(0);
    expect(speaking.framed).toBe('bosslady');
    speaking.id = null;
    expect(step(CAMERA_SPEAKER.holdMs / 2)).toBe(turned);
    expect(step(CAMERA_SPEAKER.holdMs)).toBe(NO_TURN);
    expect(speaking.framed).toBeNull();
  });

  it('keeps the plain view when no picture has them both', () => {
    const watch: SpeakerWatch = {
      shot: { turn: 30, arm: 1, aim: 0 },
      id: 'billpayer',
      quietMs: 0,
      his: false,
    };
    Object.assign(speaking, { id: 'bosslady', x: 0, z: 9 });
    expect(watchSpeaker(watch, ROOM, { x: 0, z: 0 }, 16)).toBe(NO_TURN);
    expect(speaking.framed).toBeNull();
  });

  it('leaves the lens to the player who turns it, to the end of the talk', () => {
    const watch = newWatch();
    const step = (ms: number, sinceHisMs?: number) =>
      watchSpeaker(watch, ROOM, { x: 0, z: 0 }, ms, sinceHisMs);
    Object.assign(speaking, { id: 'bosslady', x: 2.5, z: 0 });
    expect(step(16).turn).not.toBe(0);
    expect(step(16, 0)).toBe(NO_TURN);
    expect(speaking.framed).toBeNull();
    /* Still talking long after he let go, and somebody else joining in: it is his all the same. */
    expect(step(16, CAMERA_SPEAKER.yieldMs * 3)).toBe(NO_TURN);
    speaking.id = 'boss';
    expect(step(16, CAMERA_SPEAKER.yieldMs * 3)).toBe(NO_TURN);
    speaking.id = null;
    step(CAMERA_SPEAKER.holdMs + 1, CAMERA_SPEAKER.yieldMs * 3);
    speaking.id = 'bosslady';
    expect(step(16, CAMERA_SPEAKER.yieldMs * 3).turn).not.toBe(0);
  });
});
