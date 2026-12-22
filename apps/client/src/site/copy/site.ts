/** The site's shared words: page titles, the curtain, the failure card. */

import type { SitePage } from '../siteRoute.ts';

export const PAGE_TITLES: Readonly<Record<SitePage | 'landing', string>> = {
  landing: 'ROOMATE: a raccoon life sim in your browser',
  guide: 'How to play ROOMATE',
  faq: 'Questions and answers · ROOMATE',
  collections: 'Collections · ROOMATE',
  privacy: 'Privacy policy · ROOMATE',
  terms: 'Terms of service · ROOMATE',
  rules: 'Community rules · ROOMATE',
};

export const SITE_TEXT = {
  entering: 'Opening the game',
  flatWait: 'Finding your keys.',
  failedTitle: 'This page tripped over the rug.',
  failedLine: 'Something broke while drawing it. A reload usually sorts it.',
  failedRetry: 'Reload the page',
  failedPlay: 'Go to the game',
  droppedTitle: 'The signal wandered off.',
  droppedLine: 'Part of the game did not arrive. Check your connection.',
  droppedRetry: 'Try again',
  pageWait: 'Loading the page',
} as const;
