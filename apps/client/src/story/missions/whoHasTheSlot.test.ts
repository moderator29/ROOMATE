import { MEET_QUEST_ID, QUESTS, STORY_FIRST_MISSIONS } from '@roomate/content';
import { describe, expect, it } from 'vitest';
import { whoHasTheSlot } from './whoHasTheSlot.ts';

const RENT = QUESTS[0]?.id ?? '';
const NEW = { playing: false, offered: true, finished: 0, questId: RENT };

describe('the one card in the flat', () => {
  it('is the mission he is on, whatever the house wants', () => {
    expect(whoHasTheSlot({ ...NEW, playing: true, questId: MEET_QUEST_ID })).toBe('story');
  });

  it('lets him meet the household first, then offers a new player the story at home', () => {
    expect(whoHasTheSlot({ ...NEW, questId: MEET_QUEST_ID })).toBe('quest');
    expect(whoHasTheSlot(NEW)).toBe('story');
  });

  it('is the house again once he knows where the story is, or none is on offer', () => {
    expect(whoHasTheSlot({ ...NEW, finished: STORY_FIRST_MISSIONS })).toBe('quest');
    expect(whoHasTheSlot({ ...NEW, offered: false })).toBe('quest');
    expect(whoHasTheSlot({ ...NEW, questId: null, offered: false })).toBe('story');
  });
});
