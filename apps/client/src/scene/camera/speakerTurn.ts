/**
 * Turns the indoor lens to whoever is speaking.
 *
 * A joke whose teller is off the picture is a caption. While somebody speaks
 * the lens takes the smallest turn, and a step back if it must, that has the
 * player and the speaker side by side in the picture, neither behind the
 * other. Where no turn the room allows does that, it stays where it is.
 *
 * Pure: bearings in degrees, the lens standing at `yaw` from the player.
 */

import { CAMERA_SPEAKER } from '@roomate/content';

const DEG = Math.PI / 180;
const STEP = 5;

export interface SpeakerShot {
  /** Degrees on top of the bearing the lens would have. */
  readonly turn: number;
  /** How much longer the arm is. */
  readonly arm: number;
}

export const NO_TURN: SpeakerShot = { turn: 0, arm: 1 };

export interface SpeakerScene {
  /** From the player to the speaker, in metres. */
  readonly dx: number;
  readonly dz: number;
  /** The bearing the lens would have with nobody speaking. */
  readonly yaw: number;
  /** The lowest and highest bearing the room allows. */
  readonly from: number;
  readonly to: number;
  /** The arm along the floor, in metres. */
  readonly arm: number;
  /** Half of what the lens sees across, in degrees. */
  readonly halfView: number;
}

/** Whether both are seen, and neither hides the other, from `yaw` at `arm` metres. */
export function bothInShot(scene: SpeakerScene, yaw: number, arm: number): boolean {
  const { inside, nearest, nearestShare, bodyMetres } = CAMERA_SPEAKER;
  const sin = Math.sin(yaw * DEG);
  const cos = Math.cos(yaw * DEG);
  /* Along the way the lens looks, and across it: the player is at `arm`, on the line. */
  const depth = arm - (scene.dx * sin + scene.dz * cos);
  const across = scene.dx * cos - scene.dz * sin;
  if (depth < Math.max(nearest, arm * nearestShare)) return false;
  const seen = Math.abs(across / depth);
  if (seen > Math.tan(scene.halfView * DEG) * inside) return false;
  /* The nearer one is the wider on the glass. */
  return seen >= (bodyMetres / 2) * (1 / Math.min(depth, arm));
}

/** The smallest move that has both in the picture, or null where there is none. */
export function speakerShot(scene: SpeakerScene): SpeakerShot | null {
  let best: SpeakerShot | null = null;
  let cost = Number.POSITIVE_INFINITY;
  for (const [i, scale] of CAMERA_SPEAKER.armScales.entries()) {
    const back = i * CAMERA_SPEAKER.stepBackDegrees;
    for (let turn = 0; turn <= scene.to - scene.from; turn += STEP) {
      for (const signed of turn === 0 ? [0] : [turn, -turn]) {
        const yaw = scene.yaw + signed;
        if (yaw < scene.from || yaw > scene.to || turn + back >= cost) continue;
        if (!bothInShot(scene, yaw, scene.arm * scale)) continue;
        best = { turn: signed, arm: scale };
        cost = turn + back;
      }
    }
  }
  return best;
}

/** Who is speaking now. Written by the scene's own layer, read by the lens. */
export interface Speaking {
  id: string | null;
  x: number;
  z: number;
}

export const speaking: Speaking = { id: null, x: 0, z: 0 };

/** The lens's own memory of it, from frame to frame. */
export interface SpeakerWatch {
  shot: SpeakerShot;
  id: string | null;
  quietMs: number;
}

export function watchSpeaker(
  watch: SpeakerWatch,
  scene: Omit<SpeakerScene, 'dx' | 'dz'>,
  player: { readonly x: number; readonly z: number },
  deltaMs: number,
): SpeakerShot {
  if (speaking.id === null) {
    watch.quietMs += deltaMs;
    if (watch.quietMs > CAMERA_SPEAKER.holdMs) {
      watch.shot = NO_TURN;
      watch.id = null;
    }
    return watch.shot;
  }
  watch.quietMs = 0;
  const now: SpeakerScene = { ...scene, dx: speaking.x - player.x, dz: speaking.z - player.z };
  /* Settled on somebody still in the picture: it does not fidget with his every step. */
  if (
    watch.id === speaking.id &&
    bothInShot(now, scene.yaw + watch.shot.turn, scene.arm * watch.shot.arm)
  )
    return watch.shot;
  watch.id = speaking.id;
  watch.shot = speakerShot(now) ?? watch.shot;
  return watch.shot;
}
