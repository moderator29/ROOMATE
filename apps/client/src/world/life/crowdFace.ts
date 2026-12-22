/**
 * The face a near crowd figure wears, from what its slot says it is doing
 * (`CROWD_FACES`): a laugh in a conversation, chat, a diner at the table, a
 * queue, a phone. Pure, so the mapping is tested without a scene.
 */

import { CROWD_FACES, RESIDENT_FACE, type CrowdFaceCue, type Expression } from '@roomate/content';
import type { CrowdActivity, Pastime, ResidentShown, TalkAct } from '@roomate/sim';
import { hashUnit } from './crowdCasting.ts';

export interface CrowdFaceInput {
  readonly id: string;
  readonly activity: CrowdActivity;
  readonly talk: TalkAct | null;
  readonly pastime: Pastime | null;
  /** What a resident is doing, about you or on their own, which their face goes by first. */
  readonly resident?: Pick<ResidentShown, 'doing' | 'gesture'> | null;
}

/** What the slot is doing, as a face cue; null for a walker or anyone with nothing on. */
export function crowdFaceCue(input: CrowdFaceInput): CrowdFaceCue | null {
  if (input.talk !== null) return input.talk;
  if (input.pastime === 'phone' || input.pastime === 'coffee' || input.pastime === 'shopping')
    return input.pastime;
  if (input.activity === 'sitting') return 'sitting';
  if (input.activity === 'queuing') return 'queuing';
  if (input.activity === 'talking') return 'listen';
  return null;
}

/** The expression, `seconds` into this person's stay in the slot; null is their own idle face. */
export function crowdFace(input: CrowdFaceInput, seconds: number): Expression | null {
  const resident = input.resident ?? null;
  if (resident !== null && resident.gesture !== null)
    return RESIDENT_FACE.gesture[resident.gesture];
  const own =
    resident === null || resident.doing === 'walk'
      ? undefined
      : RESIDENT_FACE.doing[resident.doing];
  if (own !== undefined) return own;
  const cue = crowdFaceCue(input);
  if (cue === null) return null;
  const list = CROWD_FACES.byCue[cue];
  const turn = Math.floor(Math.max(0, seconds) / CROWD_FACES.holdSeconds);
  const start = Math.floor(hashUnit(`${input.id}#face`) * list.length);
  return list[(start + turn) % list.length] ?? null;
}

/** A speaker's mouth level this moment: a syllable beat, shut for anyone not speaking. */
export function crowdTalk(input: CrowdFaceInput, seconds: number): number {
  if (input.talk !== 'speak') return 0;
  const { level, hz } = CROWD_FACES.talk;
  const phase = hashUnit(`${input.id}#talk`) * Math.PI * 2;
  return level * Math.max(0, Math.sin(seconds * hz * Math.PI * 2 + phase));
}
