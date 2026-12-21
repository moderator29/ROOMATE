/** The FAQ page's head, what each reading page is called, and the light it stands in. */

import { SITE_PAGES, type SitePage } from '../siteRoute.ts';

export const FAQ_PAGE = {
  title: 'Asked, answered.',
  intro: 'What ROOMATE is, how to play, accounts, friends and devices, in short answers.',
  updated: '21 December 2026',
  updatedIso: '2026-12-21',
} as const;


export const PAGE_NAMES: Readonly<Record<SitePage, string>> = {
  guide: 'How to play',
  faq: 'Questions and answers',
  collections: 'Collections',
  rules: 'Community rules',
  privacy: 'Privacy policy',
  terms: 'Terms of service',
};

/** The hour of the landing's day each page opens in (`sections.module.css`). */
export const PAGE_HOUR: Readonly<
  Record<SitePage, 'snow' | 'noon' | 'plaster' | 'dusk' | 'sunrise'>
> = {
  guide: 'noon',
  faq: 'plaster',
  collections: 'dusk',
  rules: 'sunrise',
  privacy: 'snow',
  terms: 'snow',
};

export const RELATED: readonly { readonly page: SitePage; readonly label: string }[] = SITE_PAGES.map(
  (page) => ({ page, label: PAGE_NAMES[page] }),
);
