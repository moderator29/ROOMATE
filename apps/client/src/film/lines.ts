/**
 * Film 2's voiced lines inside one shot: when each starts and ends in the
 * shot's seconds, who says it, and which take it is (`PITCH2_LINES`). Read
 * by the face close-ups, the mouths and the film's mix and captions
 * (`tools/film2`), so all four agree to the frame.
 */

import { PITCH2_TAKES, pitch2LineOf, type Pitch2Shot } from '@roomate/content';
import { layBeats } from '@roomate/sim';

export interface ShotLine {
  readonly id: string;
  readonly who: string;
  readonly text: string;
  /** Shot seconds: the voice starts, and stops. */
  readonly fromS: number;
  readonly toS: number;
}

export function shotLines(shot: Pitch2Shot): readonly ShotLine[] {
  const scene = shot.scene;
  if (scene === undefined) return [];
  const laid = layBeats(scene.beats, { cast: scene.roles, level: 0 });
  const out: ShotLine[] = [];
  for (const d of laid.directions) {
    if (d.beat !== 'say') continue;
    const line = pitch2LineOf(d.line);
    const take = line === undefined ? undefined : PITCH2_TAKES[line.id];
    if (line === undefined || take === undefined) continue;
    const fromS = scene.fromS + d.atMs / 1000;
    out.push({ id: line.id, who: d.who, text: d.line, fromS, toS: fromS + take });
  }
  return out;
}

/** A cut in to the speaker's face: from a beat before the line to a beat after it. */
export interface CloseUp {
  readonly who: string;
  readonly fromS: number;
  readonly toS: number;
  /** Which side of the face the lens stands, -1 or 1: alternates, shot and reverse shot. */
  readonly side: number;
}

/** Seconds the cut leads the line, and holds after it for the reaction. */
const LEAD_S = 0.25;
const HOLD_S = 0.45;

export function closeUpsOf(shot: Pitch2Shot): readonly CloseUp[] {
  const wanted = shot.closeUps ?? [];
  const faces = [
    ...shotLines(shot)
      .filter((line) => wanted.includes(line.text))
      .map((line) => ({
        who: line.who,
        fromS: Math.max(0.1, line.fromS - LEAD_S),
        toS: Math.min(shot.seconds, line.toS + HOLD_S),
      })),
    ...(shot.cutIns ?? []),
  ].sort((a, b) => a.fromS - b.fromS);
  const ups: CloseUp[] = [];
  for (const face of faces) {
    const prev = ups[ups.length - 1];
    /* Back to back: the next face takes over from the last one, with no wide between. */
    if (prev !== undefined && face.fromS < prev.toS)
      ups[ups.length - 1] = { ...prev, toS: face.fromS };
    ups.push({ ...face, side: ups.length % 2 === 0 ? 1 : -1 });
  }
  return ups.filter((up) => up.toS - up.fromS > 0.3);
}
