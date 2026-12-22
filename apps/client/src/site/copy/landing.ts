/**
 * The words round the landing: the brand, the bar, the day's timetable, the
 * hero and the footer. The page is one day in ROOMATE, so every stop has an
 * hour (`story.ts` and `sections.ts` hold the stops' own words).
 *
 * The site keeps its own copy rather than reading the game's tables in
 * `@roomate/content`: the landing must paint without the game's content
 * chunk. Every claim here is something the game does today. Where a line
 * talks about the future it says so.
 */

export const BRAND = {
  name: 'ROOMATE',
  markLabel: 'ROOMATE',
  homeLabel: 'ROOMATE home',
  motto: 'Slow is smooth. Smooth is fast.',
  mottoTwist: 'But living with these raccoons is never smooth!',
  studio: 'EBEN STUDIO',
} as const;

export interface Stop {
  /** The section's id on the page. */
  readonly id: string;
  /** Minutes after midnight. Past 24 hours it is already tomorrow. */
  readonly at: number;
  readonly label: string;
}

/** The day, in page order. The dock, the menu and the sections all read it. */
export const STOPS = [
  { id: 'top', at: 7 * 60, label: 'Good morning' },
  { id: 's-flat', at: 7 * 60 + 30, label: 'The flat' },
  { id: 's-characters', at: 8 * 60 + 30, label: 'The file' },
  { id: 's-day', at: 10 * 60, label: 'A day, in theory' },
  { id: 's-race', at: 11 * 60, label: 'The shop run' },
  { id: 's-world', at: 12 * 60, label: 'The city' },
  { id: 's-gameplay', at: 15 * 60, label: 'Things that happen' },
  { id: 's-together', at: 18 * 60, label: 'Rent day' },
  { id: 's-night', at: 20 * 60, label: 'Who is still up' },
  { id: 's-coming', at: 20 * 60 + 30, label: 'What is coming' },
  { id: 's-tomorrow', at: 21 * 60, label: 'Tomorrow' },
  { id: 's-news', at: 22 * 60, label: 'News' },
  { id: 's-early', at: 23 * 60 + 30, label: 'Early access' },
  { id: 's-faq', at: 27 * 60, label: 'Questions' },
  { id: 's-final', at: 31 * 60, label: 'Move in' },
] as const satisfies readonly Stop[];

export type StopId = (typeof STOPS)[number]['id'];

export const NAV = {
  sound: 'City sound',
  soundOn: 'Sound on',
  soundOff: 'Sound off',
  label: 'Main',
  skip: 'Skip to content',
  pages: [
    { id: 'guide', label: 'How to play', href: '/guide' },
    { id: 'collections', label: 'Collections', href: '/collections' },
    { id: 'faq', label: 'Questions and answers', href: '/faq' },
    { id: 'rules', label: 'Community rules', href: '/rules' },
    { id: 'privacy', label: 'Privacy', href: '/privacy' },
    { id: 'terms', label: 'Terms', href: '/terms' },
  ],
  pagesLabel: 'Guide and policies',
  menu: 'Menu',
  menuTitle: 'Where in the day?',
  close: 'Close',
  signIn: 'Sign in',
  create: 'Create account',
  play: 'Play',
  continue: 'Continue',
  dock: 'The day so far',
  /** At the top of the page: the street in the picture. */
  street: 'Market Row',
  dial: 'Time of day. Drag to move through the page',
} as const;

export const HERO = {
  /** The first line of the headline, at any hour, for somebody who has not moved in yet. */
  greeting: ['Good', 'morning.'],
  /**
   * The rest of it, across the sky: the story, a word at a time. Where it breaks
   * is the stylesheet's business, three lines on a tall screen and two on a
   * squat one.
   */
  title: ['Someone', 'ate', 'your', 'breakfast.'],
  /** Under the headline: what you are about to move into. */
  pitch: ['Your flat.', 'Your roommates.', 'Your problem.'],
  /** The first line for somebody who lives here already, by their own clock. */
  hours: {
    morning: ['Good', 'morning.'],
    afternoon: ['Good', 'grief.'],
    evening: ['Good', 'evening.'],
    night: ['Go to', 'bed.'],
  },
  /** Under the picture, for somebody who has not moved in yet. */
  turn: 'Everybody is a suspect.',
  lede: 'Share a flat, pay the rent, survive the day. One of them has crumbs on.',
  /** For somebody whose flat is on this device: the true day and the true rent. */
  back: {
    today: 'Rent is due today.',
    tomorrow: 'Rent is due tomorrow.',
    inDays: (days: number) => `Rent is due in ${String(days)} days.`,
    day: (day: number, name: string) =>
      name === '' ? `Day ${String(day)}.` : `Day ${String(day)}, ${name}.`,
    quiet: 'Nobody has mentioned it.',
    landlord: 'The Landlord is already on your street.',
  },
  play: 'Play ROOMATE',
  continue: 'Keep playing',
  signedInAs: 'Signed in as',
  castLabel: 'Your flatmates. Tap one.',
  cast: [
    { id: 'bosslady', name: 'The Boss Lady', line: 'I labelled it. In capital letters.' },
    { id: 'freeloader', name: 'The Freeloader', line: 'What breakfast? This is my breakfast.' },
    { id: 'gymbro', name: 'The Gym Bro', line: 'Breakfast? I had eleven eggs. Mine.' },
    { id: 'fourth', name: 'The Bill-Payer', line: 'I paid for that breakfast.' },
  ],
} as const;

export const FOOTER = {
  label: 'The rest of the site',
  columns: [
    {
      title: 'The game',
      links: [
        { label: 'How to play', href: '/guide' },
        { label: 'Collections', href: '/collections' },
        { label: 'What is coming', href: '/#s-coming' },
      ],
    },
    {
      title: 'Help',
      links: [
        { label: 'Questions and answers', href: '/faq' },
        { label: 'Support', href: '/play#help' },
        { label: 'Community rules', href: '/rules' },
      ],
    },
    {
      title: 'Small print',
      links: [
        { label: 'Privacy', href: '/privacy' },
        { label: 'Terms', href: '/terms' },
      ],
    },
  ],
  /** For whoever read this far and still wonders how to get in. */
  way: 'It opens in your browser, with nothing to install, and it is free to play.',
  copyright: '© 2026 EBEN STUDIO',
  top: 'Start the day again',
} as const;
