import { describe, expect, it } from 'vitest';
import {
  BUILD_PRESETS,
  CREATE_ACCESSORIES,
  NO_LOOK,
  PLAYABLE_CHARACTERS,
  PERSONALITIES,
  RACCOON_NAMES,
  accessoriesFor,
  clampBuild,
  getCharacter,
} from '@roomate/content';
import { createRng } from '@roomate/sim';
import {
  applyChange,
  canUndo,
  createHistory,
  defaultBuildFor,
  outfitFrom,
  randomiseDraft,
  rollName,
  undo,
  withCharacter,
  type Draft,
} from './createDraft.ts';

const START: Draft = {
  characterId: 'boss',
  personality: 'chill',
  build: { height: 1, girth: 1 },
  name: '',
  accessoryIds: [],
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

  it('collapses a typed name into one undo step', () => {
    let history = createHistory(START);
    for (const name of ['B', 'Bi', 'Bin', 'Bin G']) {
      history = applyChange(history, 'name', { ...history.current, name });
    }
    expect(history.current.name).toBe('Bin G');
    expect(undo(history).current.name).toBe('');
  });

  it('keeps every tap on a row as its own step', () => {
    let history = createHistory(START);
    history = applyChange(history, 'look', { ...history.current, accessoryIds: ['baseball-cap'] });
    history = applyChange(history, 'look', {
      ...history.current,
      accessoryIds: ['dark-shades'],
    });
    expect(undo(history).current.accessoryIds).toEqual(['baseball-cap']);
    expect(undo(undo(history)).current.accessoryIds).toEqual([]);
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
      const draft = rolled.draft;
      expect(draft.name).toBe('Bin Goblin');
      expect(PLAYABLE_CHARACTERS.some((c) => c.id === draft.characterId)).toBe(true);
      expect(PERSONALITIES.some((p) => p.id === draft.personality)).toBe(true);
      expect(clampBuild(draft.build)).toEqual(draft.build);
      expect(BUILD_PRESETS.some((b) => b.build.height === draft.build.height)).toBe(true);
      const worn = draft.accessoryIds.map((id) =>
        CREATE_ACCESSORIES.find((look) => look.id === id),
      );
      expect(worn).not.toContain(undefined);
      // One thing per slot: no raccoon wears two pairs of glasses.
      const slots = worn.map((look) => look?.slot);
      expect(new Set(slots).size).toBe(slots.length);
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

describe('the name dice', () => {
  it('always rolls a name from the pool', () => {
    let rng = createRng(3);
    for (let i = 0; i < 50; i += 1) {
      const rolled = rollName('', rng);
      rng = rolled.rng;
      expect(RACCOON_NAMES).toContain(rolled.name);
    }
  });

  it('never hands back the name already in the field', () => {
    let rng = createRng(11);
    let name = '';
    for (let i = 0; i < 50; i += 1) {
      const rolled = rollName(name, rng);
      rng = rolled.rng;
      expect(rolled.name).not.toBe(name);
      name = rolled.name;
    }
  });
});

describe('the outfit a draft turns into', () => {
  it('dresses the slots the rows landed in', () => {
    /* The Delivery Rider: most of the cast wear frames in their own art and
       are never dressed in a second pair, so this is one of the two who can. */
    const outfit = outfitFrom({
      ...START,
      characterId: 'rider',
      accessoryIds: ['dark-shades'],
    });
    expect(outfit).toEqual({ face: 'dark-shades' });
  });

  it('leaves an empty row empty rather than inventing a garment', () => {
    expect(outfitFrom({ ...START, accessoryIds: [NO_LOOK] })).toEqual({});
  });

  it('never dresses a raccoon in something no shelf sells', () => {
    expect(outfitFrom({ ...START, accessoryIds: ['a-hat-we-deleted', 'gold-chain'] })).toEqual({
      neck: 'gold-chain',
    });
  });

  /*
   * The creator offers no top and no bottoms: the raccoons wear their clothes
   * baked into their meshes and a garment shell could not cover them, so a
   * draft never puts anything on the body or the legs.
   */
  it('never dresses the body or the legs', () => {
    const outfit = outfitFrom({ ...START, accessoryIds: ['dark-shades', 'baseball-cap'] });
    expect(outfit.body).toBeUndefined();
    expect(outfit.legs).toBeUndefined();
  });
});

describe('a reset control', () => {
  it('goes back to the build the character was drawn with', () => {
    for (const character of PLAYABLE_CHARACTERS) {
      expect(defaultBuildFor(character.id)).toEqual(character.build);
    }
  });
});

describe('eyewear on a raccoon who has his own', () => {
  it('is never offered to a raccoon whose art wears glasses or shades', () => {
    for (const character of PLAYABLE_CHARACTERS) {
      const offersShades = accessoriesFor(character.id).some((look) => look.id === 'dark-shades');
      expect(offersShades, character.id).toBe(!getCharacter(character.id).ownEyewear);
    }
  });

  it('comes off quietly when the player switches to one, and the rest stays on', () => {
    const dressed: Draft = {
      ...START,
      characterId: 'billpayer',
      accessoryIds: ['dark-shades', 'baseball-cap'],
    };
    const boss = withCharacter(dressed, 'boss');
    expect(boss.accessoryIds).toEqual(['baseball-cap']);
    expect(outfitFrom(boss)).toEqual({ head: 'baseball-cap' });
    expect(withCharacter(dressed, 'rider').accessoryIds).toEqual(['dark-shades', 'baseball-cap']);
  });

  it('is never rolled for him either', () => {
    let rng = createRng(7);
    for (let i = 0; i < 200; i += 1) {
      const rolled = randomiseDraft(START, rng);
      rng = rolled.rng;
      if (getCharacter(rolled.draft.characterId).ownEyewear) {
        expect(rolled.draft.accessoryIds).not.toContain('dark-shades');
      }
    }
  });
});
