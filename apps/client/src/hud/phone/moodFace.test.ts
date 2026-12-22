import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '@roomate/content';
import { MOOD_FACES, moodPortrait } from '../../ui/moodFaces.ts';
import { moodFace } from './moodFace.ts';

const PUBLIC = fileURLToPath(new URL('../../../public', import.meta.url));

describe('the face on a roommate\'s row', () => {
  it('shuts his eyes when he is asleep, whatever he thinks of you', () => {
    expect(moodFace({ doing: 'Asleep · Bedroom', mark: 'heart' }, 'sleep')).toBe('asleep');
  });

  it('is hungry on his way to eat, cross with a grudge, and his own otherwise', () => {
    expect(moodFace({ doing: 'Eating', mark: 'alert' }, 'eat')).toBe('hungry');
    expect(moodFace({ doing: 'Tidying', mark: 'alert' }, 'tidy')).toBe('frustrated');
    expect(moodFace({ doing: 'Tidying', mark: 'question' }, 'tidy')).toBeUndefined();
  });

  it('has a still of every raccoon in every mood: run pnpm portraits --moods', () => {
    const missing = CHARACTERS.filter((one) => one.model !== null)
      .flatMap((one) => MOOD_FACES.map((mood) => moodPortrait(one.id, mood)))
      .filter((file) => !existsSync(`${PUBLIC}${file}`));
    expect(missing).toEqual([]);
  });
});
