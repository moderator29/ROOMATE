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
  still: 'A still from the game',
} as const;

/** Real lines the raccoons say in the game. */
export const TICKER = {
  label: 'Things overheard in the flat',
  lines: [
    'Rent is coming. It always was.',
    'Somebody finished it and nobody did.',
    'Three ideas for rent. Two are legal.',
    'One jar. Nobody remembers buying it.',
    'Rent paid. The landlord looks almost disappointed.',
    'The fridge is a cold, empty room.',
    'Window shopping is still shopping. Technically.',
    'Payday exists. Somewhere ahead. Allegedly.',
  ],
} as const;

export const RACCOONS = {
  number: '01',
  kicker: 'The roommates',
  title: 'Everyone in this flat is a character.',
  lede: 'Real raccoons from the game, each with a temper, a habit and a way of ruining your evening.',
  pick: 'Pick a roommate',
  personality: 'Personality',
  height: 'Height',
  stageLabel: 'The chosen roommate, turning on a stage',
  loading: 'Bringing them out',
  still: 'Portrait of the chosen roommate',
  drag: 'Drag to turn',
} as const;

export interface WorldChapter {
  readonly id: string;
  readonly number: string;
  readonly place: string;
  readonly title: string;
  readonly body: string;
  readonly image: string;
  readonly alt: string;
}

export const WORLD = {
  number: '02',
  kicker: 'The world',
  title: 'Step outside. The city is already up.',
  lede: 'Every place is built to be lived in: walk in, sit down, order, argue, leave.',
  chapters: [
    {
      id: 'flat',
      number: '2.1',
      place: 'Flat 3B',
      title: 'Home, technically.',
      body: 'A real flat with a kitchen that works, a sofa everyone wants and a rota nobody follows.',
      image: '/assets/site/world-flat',
      alt: 'The living room of Flat 3B with raccoons at home',
    },
    {
      id: 'street',
      number: '2.2',
      place: 'Market Row',
      title: 'The street outside.',
      body: 'Shops with their lights on, cars and buses, and neighbours with opinions.',
      image: '/assets/site/world-street',
      alt: 'A shopping street in the city at dusk',
    },
    {
      id: 'mall',
      number: '2.3',
      place: 'The mall',
      title: 'Spend money you do not have.',
      body: 'Escalators, a food court and every shop you need for a new look.',
      image: '/assets/site/world-mall',
      alt: 'The mall atrium with escalators and banners',
    },
    {
      id: 'airport',
      number: '2.4',
      place: 'The airport',
      title: 'Check in. Board. Fly.',
      body: 'Desks, gates, a departures board and a real flight to the coast.',
      image: '/assets/site/world-airport',
      alt: 'The airport terminal with check-in desks',
    },
    {
      id: 'coast',
      number: '2.5',
      place: 'Saltmere Coast',
      title: 'The weekend away.',
      body: 'Sand, sea and a sunburn waiting to happen.',
      image: '/assets/site/world-coast',
      alt: 'The seafront at golden hour',
    },
  ] satisfies readonly WorldChapter[],
} as const;

export const MAP = {
  number: '03',
  kicker: 'The map',
  title: 'Eight districts. One rent.',
  lede: 'A look at the city plan. In the game the map takes you there.',
  label: 'The districts of the city',
  hint: 'Pick a district',
  districts: [
    { id: 'market-row', name: 'Market Row', line: 'Stalls, shops and the best bad coffee.' },
    { id: 'lampside', name: 'Lampside', line: 'Bright signs and a late night.' },
    { id: 'the-green', name: 'The Green', line: 'A park, a pond and a lot of jogging.' },
    { id: 'larkhill', name: 'Larkhill', line: 'Quiet houses with very loud neighbours.' },
    { id: 'old-lanes', name: 'Old Lanes', line: 'Cobbles, corners and somewhere to eat.' },
    { id: 'hillcrest', name: 'Hillcrest', line: 'Big views and bigger rent.' },
    { id: 'tower-quay', name: 'Tower Quay', line: 'Glass towers and the office crowd.' },
    { id: 'saltmere', name: 'Saltmere', line: 'The coast, a short flight away.' },
  ],
} as const;

export interface PlayBeat {
  readonly id: string;
  readonly title: string;
  readonly body: string;
}

export const PLAYS = {
  number: '04',
  kicker: 'How it plays',
  title: 'Four things you will do every day.',
  beats: [
    {
      id: 'share',
      title: 'Share the flat',
      body: 'Eat, sleep, shower and queue for the bathroom. Your raccoon has needs and so does everyone else.',
    },
    {
      id: 'rent',
      title: 'Pay the rent',
      body: 'Work shifts, earn coins, pay the bills. Rent day comes every week and the landlord remembers.',
    },
    {
      id: 'chaos',
      title: 'Cause some chaos',
      body: 'Prank, argue, make up. Roommates remember what you did, and so does the fridge.',
    },
    {
      id: 'out',
      title: 'Go out',
      body: 'Walk the city, drive, shop, eat out, take the train or a flight to the coast.',
    },
  ] satisfies readonly PlayBeat[],
} as const;

export const TOGETHER = {
  number: '05',
  kicker: 'Together',
  title: 'Better with real roommates.',
  lede: 'Bring friends into your flat. Everyone sees the same mess.',
  points: [
    {
      id: 'household',
      title: 'One household',
      body: 'Invite friends to share your flat and your bills.',
    },
    {
      id: 'friends',
      title: 'Friends and chat',
      body: 'Add friends, send coins, talk in the flat.',
    },
    {
      id: 'saves',
      title: 'Your flat, saved',
      body: 'Sign in and your flat follows you to any device.',
    },
  ],
} as const;

export const FINAL = {
  kicker: 'Your room is ready',
  title: 'Move in tonight.',
  lede: 'Free in your browser, on a phone held sideways, a tablet or a computer.',
  play: 'Play now',
  create: 'Create account',
} as const;

export const FOOTER = {
  blurb: 'A raccoon life sim about sharing a flat, a city and the bill.',
  columns: [
    {
      title: 'Play',
      links: [
        { label: 'Play now', href: '/play' },
        { label: 'How to play', href: '/guide' },
        { label: 'The raccoons', href: '/#s-raccoons' },
        { label: 'The world', href: '/#s-world' },
      ],
    },
    {
      title: 'Help',
      links: [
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
