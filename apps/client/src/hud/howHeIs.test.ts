import { describe, expect, it } from 'vitest';
import { faceOf, howHeIs } from './howHeIs.ts';

describe('how he is', () => {
  it('says it in one sentence', () => {
    expect(howHeIs({ hunger: 80, health: 40, sanity: 70 })).toBe('Fed, worn out, mostly sane.');
    expect(howHeIs({ hunger: 10, health: 90, sanity: 5 })).toBe(
      'Starving, in one piece, losing the plot.',
    );
  });

  it('wears the face of the worst of it', () => {
    expect(faceOf({ hunger: 90, health: 80, sanity: 70 })).toBe('happy');
    expect(faceOf({ hunger: 90, health: 50, sanity: 70 })).toBeUndefined();
    expect(faceOf({ hunger: 12, health: 50, sanity: 20 })).toBe('hungry');
    expect(faceOf({ hunger: 60, health: 50, sanity: 20 })).toBe('frustrated');
    expect(faceOf({ hunger: 60, health: 9, sanity: 20 })).toBe('sad');
  });
});
