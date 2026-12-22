import { CAMERA_SPEAKER } from '@roomate/content';
import { afterEach, describe, expect, it } from 'vitest';
import {
  NO_TURN,
  bothInShot,
  speakerShot,
  speaking,
  watchSpeaker,
  type SpeakerScene,
  type SpeakerWatch,
} from './speakerTurn.ts';

const ROOM = { yaw: 0, from: -70, to: 70, arm: 2.6, halfView: 17 };
const at = (dx: number, dz: number): SpeakerScene => ({ ...ROOM, dx, dz });

describe('the lens turning to whoever speaks', () => {
  it('stays where it is for somebody already beside him in the picture', () => {
    expect(speakerShot(at(0.8, -1.5))).toEqual(NO_TURN);
  });

  it('steps round for somebody hidden behind him, and has both after', () => {
    const scene = at(0, -2);
    expect(bothInShot(scene, 0, ROOM.arm)).toBe(false);
    const shot = speakerShot(scene);
    if (shot === null) throw new Error('no shot');
    expect(Math.abs(shot.turn)).toBeGreaterThan(0);
    expect(bothInShot(scene, shot.turn, ROOM.arm * shot.arm)).toBe(true);
  });

  it('turns to somebody off to the side, never past what the room allows', () => {
    for (const dx of [-2.5, 2.5]) {
      const shot = speakerShot(at(dx, 0));
      if (shot === null) throw new Error('no shot');
      expect(Math.abs(shot.turn)).toBeLessThanOrEqual(70);
      expect(bothInShot(at(dx, 0), shot.turn, ROOM.arm * shot.arm)).toBe(true);
    }
  });

  it('never takes a view that puts the speaker against the glass', () => {
    /* The Boss Lady at the far end of the flat, 4.6 m off: the lens went and stood beside her. */
    const scene: SpeakerScene = {
      dx: 4.6,
      dz: -0.5,
      yaw: 45,
      from: -90,
      to: 90,
      arm: 4.7,
      halfView: 17,
    };
    const shot = speakerShot(scene);
    if (shot === null) throw new Error('no shot');
    const yaw = ((scene.yaw + shot.turn) * Math.PI) / 180;
    const arm = scene.arm * shot.arm;
    const depth = arm - (scene.dx * Math.sin(yaw) + scene.dz * Math.cos(yaw));
    expect(depth).toBeGreaterThan(arm * CAMERA_SPEAKER.nearestShare);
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
    const watch: SpeakerWatch = { shot: NO_TURN, id: null, quietMs: 0 };
    const step = (ms: number) => watchSpeaker(watch, ROOM, { x: 0, z: 0 }, ms);
    Object.assign(speaking, { id: 'bosslady', x: 2.5, z: 0 });
    const turned = step(16);
    expect(turned.turn).not.toBe(0);
    speaking.id = null;
    expect(step(CAMERA_SPEAKER.holdMs / 2)).toBe(turned);
    expect(step(CAMERA_SPEAKER.holdMs)).toBe(NO_TURN);
  });
});
