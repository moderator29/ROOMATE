/** Throwaway: the list screens with something in them, for the queue 8 review. */
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/laneC/queue8';

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 125_000,
  level: 3,
  xp: 320,
  owned: {
    'instant-noodles': 3,
    'good-coffee': 1,
    'house-plant': 1,
    'hall-rug': 1,
    'flat-cap': 2,
    'dark-shades': 1,
    'gold-chain': 1,
  },
  settings: {
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: false,
    quality: 'auto',
    reducedMotion: false,
  },
  stats: { daysSurvived: 5, choresDone: 22, rentPaid: 1, snacksStolen: 4 },
  build: { height: 1.06, girth: 1.08 },
  welcome: { done: ['hello'], skipped: true },
};

const GRADES = ['A', 'B', 'S', 'C', 'B'] as const;
const DAYS = GRADES.map((grade, i) => ({
  day: 5 - i,
  score: 90 - i * 7,
  grade,
  line: 'The flat is still standing.',
  choresDone: 4,
  cleanliness: 72,
  balanceStart: 100_000,
  balanceEnd: 120_000,
  purseEarned: 4000,
  rentPaid: i === 0,
  daysUntilRent: 2,
  lowestNeed: 'energy',
  lowestNeedValue: 31,
  mates: [],
  ledger: [],
}));

async function seed(page: Page): Promise<void> {
  const p = JSON.stringify(JSON.stringify(PROFILE));
  const d = JSON.stringify(JSON.stringify(DAYS));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${p});` +
      `window.localStorage.setItem('roomate.days.v1', ${d});`,
  );
}

test('populated list screens', async ({ page }) => {
  test.setTimeout(120_000);
  const v = page.viewportSize();
  if (!v) throw new Error('needs a viewport');
  const size = `${v.width}x${v.height}`;
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await seed(page);
  for (const [hash, id, file] of [
    ['#leaderboard', 'leaderboard-screen', 'leaderboard-full'],
    ['#inventory', 'inventory-screen', 'inventory-full'],
    ['#stats', 'stats-screen', 'stats-full'],
    ['#friends', 'friends-screen', 'friends-live'],
  ] as const) {
    await page.goto(`/${hash}`);
    await expect(page.getByTestId(id)).toBeVisible();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/${file}-${size}.png` });
  }
  expect(errors, errors.join(' | ')).toEqual([]);
});
