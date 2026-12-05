/**
 * Empty states. Never "coming soon", never a blank panel.
 *
 * Each one is a written line that says what is true, plus a warm second line
 * that tells the player what happens next or what to tap.
 */

import { type EmptyStateCopy } from './types.js';

export const EMPTY_STATE_COPY = {
  friends: {
    headline: { id: 'empty.friends.headline', text: 'Nobody on the list yet.' },
    body: { id: 'empty.friends.body', text: 'Send an invite and the flat gets louder.' },
    action: { id: 'empty.friends.action', text: 'Invite a friend' },
  },
  friendRequests: {
    headline: { id: 'empty.requests.headline', text: 'No knocks at the door.' },
    body: { id: 'empty.requests.body', text: 'Requests from other players land here.' },
  },
  shop: {
    headline: { id: 'empty.shop.headline', text: 'The shelves are bare.' },
    body: { id: 'empty.shop.body', text: 'Season 1 opens when the flat does.' },
  },
  shopCategory: {
    headline: { id: 'empty.shop.category.headline', text: 'Nothing in this aisle yet.' },
    body: { id: 'empty.shop.category.body', text: 'Try another tab while we restock.' },
  },
  inventory: {
    headline: { id: 'empty.inventory.headline', text: 'Your pockets are empty.' },
    body: { id: 'empty.inventory.body', text: 'Cook, buy or borrow something and it shows here.' },
  },
  leaderboard: {
    headline: { id: 'empty.leaderboard.headline', text: 'No scores on the board.' },
    body: { id: 'empty.leaderboard.body', text: 'Survive a day and the first name is yours.' },
    action: { id: 'empty.leaderboard.action', text: 'Play' },
  },
  leaderboardFriends: {
    headline: {
      id: 'empty.leaderboard.friends.headline',
      text: 'None of your friends have played.',
    },
    body: { id: 'empty.leaderboard.friends.body', text: 'Invite one and settle it properly.' },
  },
  events: {
    headline: { id: 'empty.events.headline', text: 'A quiet day in the flat.' },
    body: { id: 'empty.events.body', text: 'Enjoy it. The landlord has a calendar.' },
  },
  quests: {
    headline: { id: 'empty.quests.headline', text: 'No quest right now.' },
    body: { id: 'empty.quests.body', text: 'The next one arrives with the next morning.' },
  },
  stats: {
    headline: { id: 'empty.stats.headline', text: 'Nothing to count yet.' },
    body: { id: 'empty.stats.body', text: 'Play a day and the numbers start piling up.' },
  },
  map: {
    headline: { id: 'empty.map.headline', text: 'One flat on the map.' },
    body: { id: 'empty.map.body', text: 'The street beyond opens in Season 1.' },
  },
  notifications: {
    headline: { id: 'empty.notifications.headline', text: 'Nothing needs you.' },
    body: { id: 'empty.notifications.body', text: 'Rare. Go and enjoy the sofa.' },
  },
  roommates: {
    headline: { id: 'empty.roommates.headline', text: 'You have the flat to yourself.' },
    body: { id: 'empty.roommates.body', text: 'Eat the good snacks before anyone joins.' },
    action: { id: 'empty.roommates.action', text: 'Invite' },
  },
  search: {
    headline: { id: 'empty.search.headline', text: 'No match for that.' },
    body: { id: 'empty.search.body', text: 'Check the spelling and have another go.' },
  },
} as const satisfies Readonly<Record<string, EmptyStateCopy>>;

export type EmptyStateKey = keyof typeof EMPTY_STATE_COPY;
