/**
 * Quests, as the player reads them.
 *
 * `condition` is the line under the quest name on the HUD card, so it states
 * the target plainly. `nudge` is the reminder, `success` the payoff, and
 * `failure` is written so a loss still feels like part of the joke.
 */

export interface QuestCopy {
  readonly name: { readonly id: string; readonly text: string };
  readonly condition: { readonly id: string; readonly text: string };
  readonly nudge: { readonly id: string; readonly text: string };
  readonly success: { readonly id: string; readonly text: string };
  readonly failure: { readonly id: string; readonly text: string };
}

export const QUEST_COPY = {
  payTheRent: {
    name: { id: 'quest.rent.name', text: 'Pay the rent' },
    condition: { id: 'quest.rent.condition', text: 'Collect {amount} by day {day}' },
    nudge: { id: 'quest.rent.nudge', text: 'Rent in {days} days. Start counting coins.' },
    success: { id: 'quest.rent.success', text: 'Rent paid. The flat is yours another month.' },
    failure: { id: 'quest.rent.failure', text: 'Rent missed. The landlord has notes.' },
  },
  cleanTheFlat: {
    name: { id: 'quest.clean.name', text: 'Clean the flat' },
    condition: { id: 'quest.clean.condition', text: 'Finish {count} chores before midnight' },
    nudge: { id: 'quest.clean.nudge', text: '{remaining} chores left. The sink is watching.' },
    success: { id: 'quest.clean.success', text: 'Spotless. Take a photo, nobody will believe it.' },
    failure: { id: 'quest.clean.failure', text: 'The mess won tonight. It usually does.' },
  },
  feedYourself: {
    name: { id: 'quest.feed.name', text: 'Feed yourself' },
    condition: { id: 'quest.feed.condition', text: 'Eat properly three days running' },
    nudge: { id: 'quest.feed.nudge', text: 'Day {day} of three. Do not skip dinner.' },
    success: { id: 'quest.feed.success', text: 'Three days fed. An actual adult raccoon.' },
    failure: { id: 'quest.feed.failure', text: 'Streak broken. Crisps are not dinner.' },
  },
  meetEveryRoommate: {
    name: { id: 'quest.meet.name', text: 'Meet the flat' },
    condition: { id: 'quest.meet.condition', text: 'Talk to all {count} roomates' },
    nudge: { id: 'quest.meet.nudge', text: '{remaining} still a stranger. Go and say hello.' },
    success: { id: 'quest.meet.success', text: 'You know everyone now. Good luck with that.' },
    failure: { id: 'quest.meet.failure', text: 'They left before you spoke. Next time.' },
  },
} as const satisfies Readonly<Record<string, QuestCopy>>;

export type QuestCopyKey = keyof typeof QUEST_COPY;

/** Shared quest-tracker furniture. */
export const QUEST_PANEL_COPY = {
  title: { id: 'quest.panel.title', text: 'Current quest' },
  newQuest: { id: 'quest.panel.new', text: 'New quest' },
  complete: { id: 'quest.panel.complete', text: 'Quest complete' },
  rewardCoins: { id: 'quest.panel.reward.coins', text: '+{amount} coins' },
  rewardXp: { id: 'quest.panel.reward.xp', text: '+{amount} XP' },
  track: { id: 'quest.panel.track', text: 'Track' },
  viewAll: { id: 'quest.panel.all', text: 'All quests' },
} as const;
