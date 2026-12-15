/**
 * Shorthand for writing beats, so a bit reads like a stage direction rather
 * than a pile of object literals. Every helper returns plain `BitBeat` data.
 */

import type { ObjectKind } from '../apartment/types.js';
import type {
  ActorRef,
  BitBeat,
  ComedyFace,
  ComedyGesture,
  ComedyMark,
  ComedyProp,
  ComedySting,
  Pace,
  SpotDef,
  Tone,
  UseVerb,
} from './types.js';

export const at = {
  object: (objectKind: ObjectKind): SpotDef => ({ kind: 'object', objectKind }),
  piece: (id: string): SpotDef => ({ kind: 'objectId', id }),
  role: (role: ActorRef): SpotDef => ({ kind: 'role', role }),
  room: (room: string): SpotDef => ({ kind: 'room', room }),
  door: { kind: 'door' } as SpotDef,
};

export const go = (who: ActorRef, to: SpotDef, pace: Pace = 'walk'): BitBeat => ({
  beat: 'move',
  who,
  to,
  pace,
});
export const enter = (who: ActorRef, from: SpotDef = at.door): BitBeat => ({
  beat: 'enter',
  who,
  from,
});
export const leave = (who: ActorRef, to: SpotDef = at.door, quick = false): BitBeat => ({
  beat: 'exit',
  who,
  to,
  quick,
});
export const look = (who: ActorRef, role: ActorRef): BitBeat => ({
  beat: 'look',
  who,
  at: at.role(role),
});
export const lookAt = (who: ActorRef, spot: SpotDef): BitBeat => ({ beat: 'look', who, at: spot });
export const use = (who: ActorRef, objectKind: ObjectKind, verb: UseVerb): BitBeat => ({
  beat: 'use',
  who,
  objectKind,
  verb,
});
export const eat = (who: ActorRef, item: ComedyProp): BitBeat => ({ beat: 'eat', who, item });
export const freeze = (who: ActorRef): BitBeat => ({ beat: 'freeze', who });
export const hide = (who: ActorRef, item: ComedyProp): BitBeat => ({ beat: 'hide', who, item });
export const does = (who: ActorRef, gesture: ComedyGesture, toward?: ActorRef): BitBeat =>
  toward === undefined
    ? { beat: 'gesture', who, gesture }
    : { beat: 'gesture', who, gesture, at: at.role(toward) };
/** One line, or one per level of escalation. */
export const say = (who: ActorRef, lines: string | readonly string[], tone?: Tone): BitBeat => ({
  beat: 'say',
  who,
  lines: typeof lines === 'string' ? [lines] : lines,
  ...(tone === undefined ? {} : { tone }),
});
export const shout = (who: ActorRef, lines: string | readonly string[]): BitBeat =>
  say(who, lines, 'loud');
export const mark = (who: ActorRef, m: ComedyMark): BitBeat => ({ beat: 'emote', who, mark: m });
export const face = (who: ActorRef, f: ComedyFace): BitBeat => ({ beat: 'face', who, face: f });
export const slip = (who: ActorRef): BitBeat => ({ beat: 'slip', who });
export const fall = (who: ActorRef, onto?: SpotDef): BitBeat =>
  onto === undefined ? { beat: 'fall', who } : { beat: 'fall', who, onto };
export const getUp = (who: ActorRef, casual = true): BitBeat => ({ beat: 'getUp', who, casual });
export const chase = (who: ActorRef, after: ActorRef): BitBeat => ({ beat: 'chase', who, after });
export const place = (prop: ComedyProp, spot: SpotDef): BitBeat => ({
  beat: 'prop',
  action: 'place',
  prop,
  at: spot,
});
export const remove = (prop: ComedyProp, spot: SpotDef): BitBeat => ({
  beat: 'prop',
  action: 'remove',
  prop,
  at: spot,
});
export const catchCam = (on: ActorRef): BitBeat => ({ beat: 'catchCam', on });
export const sting = (s: ComedySting): BitBeat => ({ beat: 'sting', sting: s });
export const pause = (ms: number): BitBeat => ({ beat: 'wait', ms });
/** The same beat, started with the one before it. */
export const withPrev = (beat: BitBeat): BitBeat => ({ ...beat, with: true });
