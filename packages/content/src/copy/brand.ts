/**
 * Brand copy: the words that go on the box.
 *
 * The tagline and the menu subtitles are the founder's own, read off
 * `docs/refs/brand/10-roomate-app-board.png`. Do not rewrite them.
 */

import { type CopyGroup } from './types.js';

export const BRAND_COPY = {
  name: { id: 'brand.name', text: 'ROOMATE' },
  subtitle: { id: 'brand.subtitle', text: 'Life in the Trenches' },
  /** Founder's line. Locked. */
  tagline: { id: 'brand.tagline', text: 'SURVIVE. DECIDE. REPEAT.' },
  taglineAltRent: { id: 'brand.tagline.alt.rent', text: 'RENT. CHORES. REVENGE.' },
  taglineAltFlat: { id: 'brand.tagline.alt.flat', text: 'ONE FLAT. FOUR RACCOONS.' },
  taglineAltSurvive: { id: 'brand.tagline.alt.survive', text: 'SHARE. SURVIVE. SETTLE UP.' },
  pitch: {
    id: 'brand.pitch',
    text: 'Four raccoons, one flat, and rent that never waits.',
  },
  pitchLong: {
    id: 'brand.pitch.long',
    text: 'Live with strangers. Split the rent. Hide your snacks.',
  },
  storeDescription: {
    id: 'brand.store.description',
    text:
      'ROOMATE is a life sim about sharing a flat with raccoons who cannot be trusted. ' +
      'Cook, clean, nap, and quietly eat somebody else’s leftovers. Keep Health, ' +
      'Hunger and Sanity off the floor while the clock runs and the rent comes round. ' +
      'Every knock at the door is a choice with a consequence, and sometimes a reward. ' +
      'Play with friends or with whoever turns up. Survive. Decide. Repeat.',
  },
  storeShort: {
    id: 'brand.store.short',
    text: 'A life sim about rent, chores and raccoons you cannot trust.',
  },
  inviteShare: {
    id: 'brand.invite.share',
    text: 'The flat has a spare key. Come and split the rent.',
  },
  inviteShareWithCode: {
    id: 'brand.invite.share.code',
    text: 'Join my flat in ROOMATE. Room code: {code}',
  },
  inviteCopied: {
    id: 'brand.invite.copied',
    text: 'Link copied. Send it before they change their mind.',
  },
  studio: { id: 'brand.studio', text: 'EBEN STUDIO' },
} as const satisfies CopyGroup;
