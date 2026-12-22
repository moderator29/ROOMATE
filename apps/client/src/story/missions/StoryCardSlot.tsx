/**
 * One card in the flat's card column, never two.
 *
 * The founder's ruling is one thing on screen at a time, and the HUD layout
 * test holds the corners to 19% of a phone held sideways. The quest card
 * and the story pill stacked in one column came to 21%. So they share a
 * slot, and the rule for who has it is:
 *
 * 1. A story mission the player started: the story pill. It is what they
 *    are doing right now.
 * 2. For a new player who has met the household, the story's offer, until he
 *    has finished his first missions: it starts at home, and he was only
 *    told of it once he had found the way out (`whoHasTheSlot.ts`).
 * 3. Otherwise, a quest: the quest card. The house's running goals (rent,
 *    chores, eating) are the game's spine and no later offer hides them.
 * 4. Otherwise the story pill: the next chapter's offer, or when it picks up.
 *
 * The street has no quest card, so the story's offer is always on the
 * street's HUD; walking out of the door is where a chapter is picked up.
 */

import { CHAPTERS } from '@roomate/content';
import { nextMission } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { useStorySave } from '../../state/storySave.ts';
import { StoryPill } from './StoryPill.tsx';
import { whoHasTheSlot } from './whoHasTheSlot.ts';

interface StoryCardSlotProps {
  /** The quest card, drawn when the slot is the quest's. */
  readonly quest: React.JSX.Element;
}

export function StoryCardSlot({ quest }: StoryCardSlotProps): React.JSX.Element {
  const story = useStorySave((s) => s.story);
  const hour = useGameStore((s) => Math.floor(s.clock.minuteOfDay / 60) % 24);
  const questId = useGameStore((s) => s.quest?.id ?? null);
  const slot = whoHasTheSlot({
    playing: story.active !== null,
    offered: nextMission(story, CHAPTERS, hour) !== null,
    finished: story.done.length,
    questId,
  });
  return slot === 'story' ? <StoryPill /> : quest;
}
