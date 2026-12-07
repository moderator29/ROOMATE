import { describe, expect, it } from 'vitest';
import { BUILD_RANGE, PLAYABLE_CHARACTERS, PERSONALITIES, clampBuild } from '@roomate/content';
import { createRng } from '@roomate/sim';
import {
  applyChange,
  canUndo,
  createHistory,
  defaultBuildFor,
  randomiseDraft,
  undo,
  type Draft,
} from './createDraft.ts';

const START: Draft = {
  characterId: 'boss',
  personality: 'chill',
  build: { height: 1, girth: 1 },
  name: '',
};

describe('the create draft history', () => {
  it('has nothing to undo until something changes', () => {
    expect(canUndo(createHistory(START))).toBe(false);
  });

  it('steps back one change at a time', () => {
    let history = createHistory(START);
    history = applyChange(history, 'character', { ...START, characterId: 'freeloader' });
    history = applyChange(history, 'personality', {
      ...history.current,
      personality: 'messy',
    });
    expect(history.current.personality).toBe('messy');

    history = undo(history);
    expect(history.current.personality).toBe('chill');
    expect(history.current.characterId).toBe('freeloader');

    history = undo(history);
    expect(history.current).toEqual(START);
    expect(canUndo(history)).toBe(false);
  });

  it('collapses a slider drag into one undo step', () => {
    let history = createHistory(START);
    for (const height of [1.02, 1.04, 1.06, 1.08]) {
      history = applyChange(history, 'build', { ...history.current, build: { height, girth: 1 } });
    }
    expect(history.current.build.height).toBe(1.08);
    expect(undo(history).current.build.height).toBe(1);
  });

  it('refuses to undo past the beginning', () => {
    const history = createHistory(START);
    expect(undo(history)).toEqual(history);
  });
});

describe('randomise', () => {
  it('rolls a raccoon that is always valid, and never touches the name', () => {
    let rng = createRng(1);
    const named: Draft = { ...START, name: 'Bin Goblin' };
    for (let i = 0; i < 200; i += 1) {
      const rolled = randomiseDraft(named, rng);
      rng = rolled.rng;
      expect(rolled.draft.name).toBe('Bin Goblin');
      expect(PLAYABLE_CHARACTERS.some((c) => c.id === rolled.draft.characterId)).toBe(true);
      expect(PERSONALITIES.some((p) => p.id === rolled.draft.personality)).toBe(true);
      expect(clampBuild(rolled.draft.build)).toEqual(rolled.draft.build);
      expect(rolled.draft.build.height).toBeGreaterThanOrEqual(BUILD_RANGE.height.min);
      expect(rolled.draft.build.height).toBeLessThanOrEqual(BUILD_RANGE.height.max);
      expect(rolled.draft.build.girth).toBeGreaterThanOrEqual(BUILD_RANGE.girth.min);
      expect(rolled.draft.build.girth).toBeLessThanOrEqual(BUILD_RANGE.girth.max);
    }
  });

  it('is seeded: the same state rolls the same raccoon', () => {
    const a = randomiseDraft(START, createRng(7));
    const b = randomiseDraft(START, createRng(7));
    expect(a.draft).toEqual(b.draft);
  });

  it('moves on: two rolls from one seed differ', () => {
    const first = randomiseDraft(START, createRng(7));
    const second = randomiseDraft(first.draft, first.rng);
    expect(second.draft).not.toEqual(first.draft);
  });
});

describe('a reset control', () => {
  it('goes back to the build the character was drawn with', () => {
    for (const character of PLAYABLE_CHARACTERS) {
      expect(defaultBuildFor(character.id)).toEqual(character.build);
    }
  });
});
