/**
 * What the end of a day sounds like.
 *
 * The recap is the last thing a tester sees before deciding whether the
 * build was any good, and until now it played one cheerful chime whatever
 * had happened. A flourish over a day that went badly reads as mockery, so
 * the grade picks the sound: a three-note landing that walks up for a day
 * that went well, and the same shape walked down, softer and lower, for one
 * that did not. Neither is a buzzer — the flat is still standing.
 *
 * Pure choice, separate from the playing, so the mapping can be tested
 * without a browser or a speaker.
 */

import type { DayGrade } from '@roomate/content';
import { haptic } from '../ui/haptics.ts';
import { playSound } from './bus.ts';
import type { SoundId } from './sounds.ts';

export interface GradeSound {
  readonly id: Extract<SoundId, 'dayGood' | 'daySoft'>;
  /** Playback rate. A good day lifts a little; a bad one settles. */
  readonly rate: number;
}

const GRADE_SOUND: Readonly<Record<DayGrade, GradeSound>> = {
  S: { id: 'dayGood', rate: 1.06 },
  A: { id: 'dayGood', rate: 1 },
  B: { id: 'dayGood', rate: 0.96 },
  C: { id: 'daySoft', rate: 1 },
  D: { id: 'daySoft', rate: 0.92 },
};

export function gradeSound(grade: DayGrade): GradeSound {
  return GRADE_SOUND[grade];
}

/** Play the day's ending. Call it once, as the recap arrives. */
export function playDayGrade(grade: DayGrade): void {
  const choice = gradeSound(grade);
  playSound(choice.id, { rate: choice.rate });
  // A good day lands; a bad one is only acknowledged.
  haptic(choice.id === 'dayGood' ? 'goal' : 'tick');
}
