/**
 * First-run tips. Seven lines, one each, shown once and never again.
 *
 * Each tip teaches one thing and reads like a flatmate explaining the place,
 * not like a manual.
 */

import { type CopyList } from './types.js';

export const ONBOARDING_TIPS: CopyList = [
  { id: 'onboarding.1', text: 'Drag the left thumb pad to walk about.' },
  { id: 'onboarding.2', text: 'Tap a glowing tag to use the thing under it.' },
  { id: 'onboarding.3', text: 'The middle button opens your actions.' },
  { id: 'onboarding.4', text: 'Health, Hunger and Sanity drop all day. Mind them.' },
  { id: 'onboarding.5', text: 'Eat, wash and sleep to push them back up.' },
  { id: 'onboarding.6', text: 'Rent arrives on its own schedule. Save coins.' },
  { id: 'onboarding.7', text: 'Your flatmates are real people. Be slightly nice.' },
];

export const ONBOARDING_COPY = {
  welcomeTitle: { id: 'onboarding.welcome.title', text: 'Welcome to Flat 3B' },
  welcomeBody: {
    id: 'onboarding.welcome.body',
    text: 'Small flat, big problems. Here is the key.',
  },
  next: { id: 'onboarding.action.next', text: 'Next' },
  skip: { id: 'onboarding.action.skip', text: 'Skip' },
  start: { id: 'onboarding.action.start', text: 'Move in' },
  stepCounter: { id: 'onboarding.step', text: '{current} of {total}' },
} as const;
