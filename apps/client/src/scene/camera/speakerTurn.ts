/**
 * Turns the indoor lens to whoever is speaking.
 *
 * A joke whose teller is off the picture is a caption. While somebody speaks
 * the lens takes the smallest turn, with a step back and an aim between the
 * two if it must, that has the player and the speaker side by side in the
 * picture, neither behind the other. Where no turn the room allows does that, it stays where it is.
 *
 * The player's own hand comes first: once he turns the lens it does not turn
 * again until he has let it be and the talk is over. It used to turn back
 * against him, and a drag looked as if it had been lost.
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
  /** How far the aim leaves the player for the speaker: 0 is him, 0.5 is half way. */
  readonly aim: number;
}

export const NO_TURN: SpeakerShot = { turn: 0, arm: 1, aim: 0 };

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
  /** The longest the ceiling lets that arm be. */
  readonly longest: number;
  /** Half of what the lens sees across, in degrees. */
  readonly halfView: number;
}

/** Whether both are seen, and neither hides the other, in this shot. */
export function bothInShot(scene: SpeakerScene, { turn, arm: scale, aim }: SpeakerShot): boolean {
  const { inside, nearest, nearestShare, bodyMetres } = CAMERA_SPEAKER;
  const yaw = (scene.yaw + turn) * DEG;
  const arm = scene.arm * scale;
  const near = Math.max(nearest, arm * nearestShare);
  const edge = Math.tan(scene.halfView * DEG) * inside;
  /* Along the way the lens looks, and across it, from the point it aims at. */
  const depthOff = scene.dx * Math.sin(yaw) + scene.dz * Math.cos(yaw);
  const acrossOff = scene.dx * Math.cos(yaw) - scene.dz * Math.sin(yaw);
  const seen = (share: number): { depth: number; at: number } => {
    const depth = arm - depthOff * share;
    return { depth, at: (acrossOff * share) / depth };
  };
  const player = seen(-aim);
  const speaker = seen(1 - aim);
  if (Math.min(player.depth, speaker.depth) < near) return false;
  if (Math.max(Math.abs(player.at), Math.abs(speaker.at)) > edge) return false;
  /* The nearer one is the wider on the glass. */
  return Math.abs(player.at - speaker.at) >= bodyMetres / 2 / Math.min(player.depth, speaker.depth);
}

/** The smallest move that has both in the picture, or null where there is none. */
export function speakerShot(scene: SpeakerScene): SpeakerShot | null {
  const { armScales, aimShares, stepBackDegrees, stepAsideDegrees } = CAMERA_SPEAKER;
  let best: SpeakerShot | null = null;
  let cost = Number.POSITIVE_INFINITY;
  const reach = Math.max(1, scene.longest / scene.arm);
  for (const [i, wanted] of armScales.entries())
    for (const [j, aim] of aimShares.entries()) {
      const arm = Math.min(wanted, reach);
      const moved = i * stepBackDegrees + j * stepAsideDegrees;
      for (let step = 0; step <= scene.to - scene.from; step += STEP) {
        if (step + moved >= cost) break;
        for (const turn of step === 0 ? [0] : [step, -step]) {
          const yaw = scene.yaw + turn;
          if (yaw < scene.from || yaw > scene.to) continue;
          if (step + moved >= cost || !bothInShot(scene, { turn, arm, aim })) continue;
          best = { turn, arm, aim };
          cost = step + moved;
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
  /** Whose shot it is, while the lens has him in the picture beside the player. He is drawn solid in it. */
  framed: string | null;
}

export const speaking: Speaking = { id: null, x: 0, z: 0, framed: null };

/** The lens's own memory of it, from frame to frame. */
export interface SpeakerWatch {
  shot: SpeakerShot;
  id: string | null;
  quietMs: number;
  /** The player has taken the lens during this talk. */
  his: boolean;
}

export const newWatch = (): SpeakerWatch => ({ shot: NO_TURN, id: null, quietMs: 0, his: false });

export function watchSpeaker(
  watch: SpeakerWatch,
  scene: Omit<SpeakerScene, 'dx' | 'dz'>,
  player: { readonly x: number; readonly z: number },
  deltaMs: number,
  /** Since the player last turned the lens himself: 0 while he is at it. */
  sinceHisMs: number = Number.POSITIVE_INFINITY,
): SpeakerShot {
  if (sinceHisMs < CAMERA_SPEAKER.yieldMs) watch.his = true;
  if (watch.his) {
    watch.quietMs = speaking.id === null ? watch.quietMs + deltaMs : 0;
    watch.his = sinceHisMs < CAMERA_SPEAKER.yieldMs || watch.quietMs <= CAMERA_SPEAKER.holdMs;
    watch.shot = NO_TURN;
    watch.id = null;
    speaking.framed = null;
    return watch.shot;
  }
  if (speaking.id === null) {
    watch.quietMs += deltaMs;
    if (watch.quietMs > CAMERA_SPEAKER.holdMs) {
      watch.shot = NO_TURN;
      watch.id = null;
      speaking.framed = null;
    }
    return watch.shot;
  }
  watch.quietMs = 0;
  const now: SpeakerScene = { ...scene, dx: speaking.x - player.x, dz: speaking.z - player.z };
  /* Settled on somebody still in the picture: it does not fidget with his every step. */
  if (watch.id === speaking.id && bothInShot(now, watch.shot)) return watch.shot;
  watch.id = speaking.id;
  const found = speakerShot(now);
  /* Nowhere has them both: the plain view, rather than a picture of neither. */
  watch.shot = found ?? NO_TURN;
  speaking.framed = found === null ? null : speaking.id;
  return watch.shot;
}
