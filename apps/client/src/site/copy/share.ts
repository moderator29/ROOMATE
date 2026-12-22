/**
 * How each public address unfolds when somebody pastes it into a chat: a
 * title, one line and a picture (`public/share/`, drawn by
 * `tools/stills/share-cards.ts`). A scraper runs no script, so the build
 * writes these into a page of HTML for each address (`vite.config.ts`).
 */

import type { SitePage } from '../siteRoute.ts';

export interface ShareCard {
  readonly title: string;
  readonly line: string;
  /** The joke on the picture, in one or two lines. */
  readonly says: readonly string[];
  /** Who is on it, and the ground they stand on (a `--site-*` colour). */
  readonly who: string;
  readonly ground: string;
  /** Dark grounds take snow type. */
  readonly dark?: boolean;
}

export const SHARE: Readonly<Record<SitePage, ShareCard>> = {
  guide: {
    title: 'How to play ROOMATE',
    line: 'Rent, chores, pranks and the people you share a fridge with.',
    says: ['How to live', 'with them.'],
    who: 'bosslady',
    ground: 'noon',
  },
  faq: {
    title: 'ROOMATE: asked, answered',
    line: 'What it is, what it runs on, and whether your friends can come.',
    says: ['Asked.', 'Answered.'],
    who: 'freeloader-poked',
    ground: 'plaster',
  },
  collections: {
    title: 'Everybody who lives in ROOMATE',
    line: 'The raccoons, what they wear, and what they do all day.',
    says: ['Meet the', 'neighbours.'],
    who: 'influencer',
    ground: 'dusk',
  },
  rules: {
    title: 'ROOMATE community rules',
    line: 'Be kind to the people. The raccoons can take it.',
    says: ['House', 'rules.'],
    who: 'landlord-poked',
    ground: 'sunrise',
  },
  privacy: {
    title: 'ROOMATE privacy policy',
    line: 'What we keep, why, and how to have it deleted.',
    says: ['What we', 'keep.'],
    who: 'nightowl',
    ground: 'evening',
    dark: true,
  },
  terms: {
    title: 'ROOMATE terms of service',
    line: 'The agreement between you, us and your flatmates.',
    says: ['The small', 'print.'],
    who: 'banker',
    ground: 'snow-shade',
  },
};

/** The one page of HTML, readdressed: the same app, another card. */
export function sharedAs(html: string, page: SitePage): string {
  const { title, line } = SHARE[page];
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*/, `$1${line}`)
    .replace(/(<meta\s+(?:property="og|name="twitter):title"\s+content=")[^"]*/g, `$1${title}`)
    .replace(/(<meta\s+(?:property="og|name="twitter):description"\s+content=")[^"]*/g, `$1${line}`)
    .replace(/(<meta\s+property="og:url"\s+content="[^"]*)/, `$1${page}`)
    .replaceAll('/share/home.jpg', `/share/${page}.jpg`);
}

/**
 * Where the game lives, for the addresses a pasted link needs in full: the
 * one somebody set, else the project's own production address, which Vercel
 * gives every build without its `https://`. Null on any other machine.
 */
export function siteAddress(env: Readonly<Record<string, string | undefined>>): string | null {
  const set = env['VITE_SITE_URL']?.trim();
  if (set) return set.replace(/\/$/, '');
  const project = env['VERCEL_PROJECT_PRODUCTION_URL']?.trim();
  return project ? `https://${project.replace(/\/$/, '')}` : null;
}
