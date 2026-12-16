import { describe, expect, it } from 'vitest';
import { FACE_REACTIONS } from '@roomate/content';
import { reactionCues, reactionFace, reactionSeconds } from './reaction.js';

describe('reactionFace', () => {
  it('plays the beats in order and then hands the face back', () => {
    const cue = { event: 'prank-landed', role: 'witness', at: 10 } as const;
    const beats = FACE_REACTIONS['prank-landed'].witness;
    expect(reactionFace(cue, 9.9)).toBeNull();
    let t = 10;
    for (const beat of beats) {
      expect(reactionFace(cue, t + 0.01)).toBe(beat.expression);
      expect(reactionFace(cue, t + beat.seconds - 0.01)).toBe(beat.expression);
      t += beat.seconds;
    }
    expect(reactionFace(cue, 10 + reactionSeconds('prank-landed', 'witness') + 0.01)).toBeNull();
  });

  it('is the same face for the same moment: pure', () => {
    const cue = { event: 'meal', role: 'doer', at: 3 } as const;
    expect(reactionFace(cue, 3.5)).toBe(reactionFace(cue, 3.5));
  });
});

describe('reactionCues', () => {
  const raccoons = [
    { id: 'local', x: 0, z: 0 },
    { id: 'near', x: 2, z: 1 },
    { id: 'far', x: 30, z: 0 },
  ];

  it('makes the doer the doer and the raccoons nearby witnesses', () => {
    const cues = reactionCues('chore-done', 'local', { x: 0, z: 0 }, raccoons, 7, 5);
    expect(cues.get('local')?.role).toBe('doer');
    expect(cues.get('near')?.role).toBe('witness');
    expect(cues.has('far')).toBe(false);
    expect(cues.get('near')?.at).toBe(5);
  });

  it('gives the prank victim the gasp and the prankster the laugh', () => {
    const cues = reactionCues('prank-landed', 'near', { x: 2, z: 1 }, raccoons, 7, 0);
    const victim = cues.get('near');
    const prankster = cues.get('local');
    if (victim === undefined || prankster === undefined) throw new Error('missing cue');
    expect(reactionFace(victim, 0.1)).toBe('gasp');
    const laughs = [0.6, 1.2, 2.2].map((t) => reactionFace(prankster, t));
    expect(laughs).toContain('laughing');
  });
});
