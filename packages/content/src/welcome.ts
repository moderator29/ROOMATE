/**
 * The front door: the welcome screen and the first-screen flow (Lane 39).
 *
 * Its words and its tuning numbers, kept apart from `copy.ts` so the shell
 * table and this one can move on different branches without colliding. The
 * rules are the same as the shell's: twelve words or fewer on a line, no
 * currency symbols, no "coming soon", no emoji. Every line here is true of
 * the game as it ships; a line that needs data names its placeholder.
 */

export const WELCOME_COPY = {
  'front.slogan': 'Slow is smooth. Smooth is fast.',
  'front.press': 'Tap anywhere to start',
  'front.press.keys': 'Press any key or click to start',
  'front.press.aria': 'Start',
  'front.skip': 'Skip',
  'front.intro.1': 'A small city on the sea.',
  'front.intro.2': 'One flat. Four raccoons. One kitchen.',
  'front.intro.3': 'Rent is due every week. Plan for it.',

  'front.continue': 'Continue',
  'front.continue.line': 'Day {day}, {phase}. {name} is home.',
  'front.continue.fresh': '{name} is waiting at the flat.',
  'front.start': 'Start your life',
  'front.start.line': 'Move into Flat 3B tonight.',
  'front.create': 'Make your raccoon',
  'front.look': 'Change your look',
  'front.map': 'The city',
  'front.friends': 'Friends',
  'front.ranks': 'Leaderboard',
  'front.settings': 'Settings',
  'front.menu.aria': 'Main menu',

  'front.flat.heading': 'Flat 3B',
  'front.flat.new': 'Keys on the mat. Nobody has moved in.',
  'front.flat.rentPaid': 'Rent paid to day {day}',
  'front.flat.rentDue': 'Rent due today',
  'front.flat.rentLate': 'Rent is late',
  'front.flat.tidy': 'Tidy {percent}',
  'front.flat.balance': 'Kitty {amount}',

  'front.streak.heading': 'Nights in',
  'front.streak.none': 'Your first night starts on Play.',
  'front.streak.count': '{days} in a row',
  'front.streak.best': 'Best {best}',
  'front.next.heading': 'Next up',
  'front.next.rentIn': 'Rent in {days} days',
  'front.next.rentTomorrow': 'Rent is due tomorrow',
  'front.next.rentToday': 'Rent is due today',

  'front.level': 'Level {level}',
  'front.offline': 'Offline. Friends and ranks wait for a signal.',
  'front.scene.failed': 'The view would not load. Everything else works.',

  'front.loading.heading': 'Heading home',
  'front.loading.aria': 'Loading the flat',
  'front.tip.label': 'Tip',

  'front.rotate.title': 'Turn it sideways',
  'front.rotate.line': 'ROOMATE plays like a console game, phone on its side.',
} as const;

export type WelcomeCopyId = keyof typeof WELCOME_COPY;

/** Looks a front-door line up, filling `{placeholders}` from `vars`. */
export function frontLine(
  id: WelcomeCopyId,
  vars?: Readonly<Record<string, string | number>>,
): string {
  const line: string = WELCOME_COPY[id];
  if (vars === undefined) return line;
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = vars[key];
    return value === undefined ? whole : String(value);
  });
}

/**
 * What the loading card says while the flat loads: the founder's own brand
 * lines (identity prompt of 10 December), which are true whatever the build.
 * The slogan is one of them, not all of them.
 */
export const LOADING_LINES: readonly string[] = [
  'Slow is smooth. Smooth is fast.',
  'A little planning goes a long way.',
  'Handle today before tomorrow handles you.',
  "The rent doesn't care about your excuses.",
  'Good plans. Questionable roommates.',
  'Small decisions. Big consequences.',
  'You had a plan. The raccoon had other ideas.',
  'Not every shortcut is actually shorter.',
];

/**
 * The title scene's clock: the tram's loop past the level crossing, the
 * crossing's warning, the camera's drift and the intro's beats. Seconds unless
 * named otherwise.
 */
export const FRONT_DOOR = {
  /** One full loop of the tram: a pass, then the wait before the next one. */
  tramLoopSeconds: 30,
  /** How long the tram's nose takes from one end of its run to the other. */
  tramCrossSeconds: 18,
  /** The run, in metres: from this far left of the crossing to as far right. */
  tramRunMetres: 110,
  /** Two cars, end to end. */
  tramLengthMetres: 27,
  /** Half the road's width at the crossing: the part the barriers close. */
  crossingHalfWidth: 4.2,
  /** The crossing starts ringing this long before the tram reaches it. */
  warnLeadSeconds: 5,
  /** And stays down this long after the last car has passed. */
  warnTailSeconds: 2.2,
  /** How long a barrier arm takes to come down or go up. */
  barrierSeconds: 1.4,
  /** One flash of the crossing's two lamps (each lamp lit half of it). */
  lampFlashSeconds: 0.9,
  /** The camera's slow drift, one full sway. */
  driftSeconds: 32,
  /** How far it sways, in metres either side. */
  driftMetres: 0.9,
  /** One caption of the intro, on screen. */
  introBeatMs: 2600,
  /** The logo's reveal before the press prompt appears. */
  revealMs: 1400,
  /** How long the loading card stays at the least, so a tip can be read. */
  loadingFloorMs: 1800,
  /** A tip on the loading card, before the next. */
  loadingLineMs: 3200,
} as const;

/**
 * The seafront's palette at golden hour. The scene is lit by the sun, so
 * these are surfaces and air, not interface colours (the interface reads
 * `styles/tokens.css`). The tram's two tones are ours: teal and cream.
 */
export const SEAFRONT_COLOURS = {
  skyZenith: '#4f7fb8',
  skyMid: '#9cb8d6',
  skyHorizon: '#f4d6a4',
  sunCore: '#fff6df',
  sunGlow: '#ffc778',
  cloud: '#fde7c6',
  seaDeep: '#1d3d5c',
  seaNear: '#2d5f7c',
  seaHorizon: '#a9b9c6',
  foam: '#eef2ee',
  island: '#55617a',
  islandTrees: '#3e4c5c',
  asphalt: '#4a4d55',
  asphaltLine: '#e9e6dc',
  pavement: '#a7a298',
  kerb: '#c9c3b6',
  seawall: '#b9b2a2',
  railing: '#d8d6cf',
  ballast: '#5d5852',
  sleeper: '#6b5540',
  rail: '#9a9690',
  deck: '#e2b23a',
  hazardBlack: '#1d1d1f',
  hazardYellow: '#f2c230',
  lampRed: '#ff2a1a',
  lampOff: '#3a1512',
  mast: '#8d8f93',
  wire: '#2d2f33',
  tramLower: '#2f6f6a',
  tramUpper: '#efe2bf',
  tramRoof: '#2a5f5b',
  tramGlass: '#1d2a33',
  tramInterior: '#ffd9a0',
  tramLamp: '#fff3cf',
  sunLight: '#ffd7a1',
  skyLight: '#9fb9e0',
  groundBounce: '#7c6a55',
  platform: '#8f9aa6',
  tactile: '#e9c43a',
  canopy: '#6e4b34',
} as const;
