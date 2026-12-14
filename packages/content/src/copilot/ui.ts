/**
 * The words on Nosy's sheet: keys, labels, the confirm card and the privacy
 * panel. What Nosy *says* is in `voice.ts`; this is the interface around it.
 * Twelve words or fewer a line, no emoji, nothing a player could mistake
 * for a test string.
 */

import type { JobAvailabilityLabel } from './uiTypes.js';

export const COPILOT_UI = {
  keyLabel: 'Ask Nosy',
  sheetTitle: 'Nosy',
  close: 'Close Nosy',
  privacyOpen: 'What Nosy can see',
  privacyBack: 'Back to Nosy',
  whereUnknown: 'Not looking where you are',
  greeting: 'Lost, broke or curious? Ask away.',
  inputLabel: 'Ask Nosy a question',
  inputPlaceholder: 'Ask about places, money, work…',
  send: 'Ask',
  you: 'You',
  thinking: 'Asking around…',
  looking: 'Looking it up…',
  stop: 'Stop',

  /* Cards. */
  touch: 'Touch',
  keys: 'Keys',
  youAreHere: 'You are here',
  notOpenYet: 'Not open yet',
  openTill: (time: string): string => `Open till ${time}`,
  opensAt: (time: string): string => `Opens ${time}`,
  pays: (coins: string): string => `${coins} Coins`,
  hours: (opens: string, closes: string): string => `${opens} to ${closes}`,
  anyTime: 'Any time',
  notForYou: 'Needs papers or a level',
  balance: 'In the jar',
  rent: 'Rent',
  rentDay: (day: number): string => `Day ${day}`,
  short: 'Short by',
  covered: 'Covered',

  /* The confirm card. */
  confirmGoTitle: (name: string): string => `Go to ${name}?`,
  confirmGoLine: 'You pick walk or cab next. Nothing is spent until you leave.',
  confirmGoWays: 'Ways there',
  confirmGoFree: 'Free',
  confirmGoNone: 'Nothing runs there from here right now.',
  confirmGoMinutes: (minutes: number): string => `${minutes} min`,
  confirmYes: 'Do it',
  confirmNo: 'Not now',

  /* Privacy. */
  privacyTitle: 'What Nosy can see',
  privacyLine: 'Nosy answers on this device. Nothing you ask leaves it.',
  privacyLineSmarter: 'Your question, and only what you allow here, goes to our server.',
  smarter: 'Smarter answers',
  smarterLine: 'Nosy words its answers better. Your question leaves this device.',
  hints: 'Hints',
  hintsLine: 'A quiet tip beside the key, now and then.',
  shareWhere: 'Where I am',
  shareWhereLine: 'Suggests places and help for where you stand.',
  shareMoney: 'My money',
  shareMoneyLine: 'Reads your jar and rent day.',
  shareWork: 'My work',
  shareWorkLine: 'Reads your papers and shifts done today.',
  keepHistory: 'Keep this chat',
  keepHistoryLine: 'Off: every time you open Nosy, it starts clean.',
  clearHistory: 'Clear chat',
  clearHistoryDone: 'Chat cleared.',
} as const;

export const COPILOT_AVAILABILITY: Readonly<Record<JobAvailabilityLabel, string>> = {
  now: 'On now',
  later: 'Later today',
  shut: 'Shut for today',
  unknown: 'Ask at the site',
};
