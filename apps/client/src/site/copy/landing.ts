/**
 * Every word on the landing, in one table (docs/LANDING-BRIEF.md).
 *
 * The site keeps its own copy rather than reading the game's tables in
 * `@roomate/content`: the landing must paint without the game's 311 KB
 * content chunk, and one file per page is still one place to translate.
 * Game facts the landing shows (names, taglines, personalities) are read
 * from content inside the lazy sections that draw the raccoons.
 *
 * Every claim here is something the game does today. Where a line talks
 * about the future it says so.
 */

export const BRAND = {
  name: 'ROOMATE',
  markLabel: 'ROOMATE',
  homeLabel: 'ROOMATE home',
  motto: 'Slow is smooth. Smooth is fast.',
  mottoTwist: 'But living with these raccoons is never smooth.',
  studio: 'EBEN STUDIO',
} as const;

export const NAV = {
  label: 'Main',
  skip: 'Skip to content',
  /** Every destination, in page order. The menu sheet lists them all. */
  links: [
    { id: 'home', label: 'Home', href: '#top' },
    { id: 'game', label: 'The Game', href: '#s-game' },
    { id: 'world', label: 'The World', href: '#s-world' },
    { id: 'characters', label: 'Characters', href: '#s-characters' },
    { id: 'gameplay', label: 'Gameplay', href: '#s-gameplay' },
    { id: 'coming', label: "What's Coming", href: '#s-coming' },
    { id: 'news', label: 'News', href: '#s-news' },
    { id: 'community', label: 'Community', href: '#s-community' },
  ],
  /** The few that stay in the bar on a wide screen. */
  bar: ['world', 'characters', 'coming', 'news'],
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
  signIn: 'Sign in',
  create: 'Create account',
  play: 'Play now',
  continue: 'Continue',
  menuOpen: 'Open menu',
  menuClose: 'Close menu',
  progress: 'How far down the page you are',
} as const;

export const HERO = {
  eyebrow: 'Raccoon life sim · Free in your browser',
  headline: ['A whole city of', 'roommate problems.'],
  lede: 'Share a flat with raccoons who have opinions. Split the rent, raid the fridge, then go out into a city that never sleeps.',
  play: 'Play now',
  playLine: 'No download. Starts in your browser.',
  continue: 'Continue playing',
  continueLine: 'Your flat is where you left it.',
  explore: 'Explore the world',
  create: 'Create account',
  signIn: 'Sign in',
  signedInAs: 'Signed in as',
  scroll: 'Scroll',
  place: 'Late Lane, Lampside',
  sceneLabel: 'Raccoon roommates on a city street at night, from the game',
  live: 'Live from the game',
  awake: 'The city is awake',
  still: 'A still from the game',
} as const;

export const FOOTER = {
  blurb: 'A raccoon life sim about sharing a flat, a city and the bill.',
  columns: [
    {
      title: 'Play',
      links: [
        { label: 'Play now', href: '/play' },
        { label: 'How to play', href: '/guide' },
        { label: 'Characters', href: '/#s-characters' },
        { label: 'The world', href: '/#s-world' },
        { label: 'What’s coming', href: '/#s-coming' },
      ],
    },
    {
      title: 'Collections',
      links: [
        { label: 'Characters', href: '/collections#characters' },
        { label: 'Outfits and accessories', href: '/collections#outfits' },
        { label: 'Places', href: '/collections#places' },
        { label: 'Vehicles', href: '/collections#vehicles' },
        { label: 'Media', href: '/collections#media' },
      ],
    },
    {
      title: 'Help',
      links: [
        { label: 'Questions and answers', href: '/faq' },
        { label: 'Help and support', href: '/play#help' },
        { label: 'Community rules', href: '/rules' },
      ],
    },
    {
      title: 'Legal',
      links: [
        { label: 'Privacy policy', href: '/privacy' },
        { label: 'Terms of service', href: '/terms' },
      ],
    },
  ],
  copyright: '© 2026 EBEN STUDIO',
  top: 'Back to top',
  sound: 'City sound',
  soundOn: 'Sound on',
  soundOff: 'Sound off',
} as const;
