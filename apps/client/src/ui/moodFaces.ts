import type { CharacterId, Expression } from '@roomate/content';

/** The faces every raccoon has a still of, beside his own (`pnpm portraits --moods`). */
export const MOOD_FACES = [
  'asleep',
  'sleepy',
  'happy',
  'frustrated',
  'sad',
  'hungry',
] as const satisfies readonly Expression[];

export type MoodFace = (typeof MOOD_FACES)[number];

/** Where the still of him in that mood is kept. */
export function moodPortrait(characterId: CharacterId, mood: MoodFace): string {
  return `/assets/portraits/moods/${characterId}-${mood}.webp`;
}
