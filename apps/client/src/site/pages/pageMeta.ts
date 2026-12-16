/** The FAQ page's head, and the reading pages each one points on to. */

import type { SitePage } from '../siteRoute.ts';

export const FAQ_PAGE = {
  kicker: 'Questions and answers',
  title: 'Asked, answered.',
  intro: 'What ROOMATE is, how to play, accounts, friends and devices, in short answers.',
  updated: '16 December 2026',
  updatedIso: '2026-12-16',
} as const;

export const RELATED: readonly { readonly page: SitePage; readonly label: string }[] = [
  { page: 'guide', label: 'How to play' },
  { page: 'faq', label: 'Questions and answers' },
  { page: 'collections', label: 'Collections' },
  { page: 'rules', label: 'Community rules' },
  { page: 'privacy', label: 'Privacy policy' },
  { page: 'terms', label: 'Terms of service' },
];
