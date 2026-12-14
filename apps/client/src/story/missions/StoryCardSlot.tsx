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
 * 2. Otherwise, a quest: the quest card. The house's running goals (rent,
 *    chores, eating) are the game's spine and are never hidden by an offer.
 * 3. Otherwise the story pill: the next chapter's offer, or when it picks up.
 *
 * The street has no quest card, so the story's offer is always on the
 * street's HUD; walking out of the door is where a chapter is picked up.
 */

import { useGameStore } from '../../game/store.ts';
import { useStorySave } from '../../state/storySave.ts';
import { StoryPill } from './StoryPill.tsx';

interface StoryCardSlotProps {
  /** The quest card, drawn when the slot is the quest's. */
  readonly quest: React.JSX.Element;
}

export function StoryCardSlot({ quest }: StoryCardSlotProps): React.JSX.Element {
  const playing = useStorySave((s) => s.story.active !== null);
  const questing = useGameStore((s) => s.quest !== null);
  return playing || !questing ? <StoryPill /> : quest;
}
