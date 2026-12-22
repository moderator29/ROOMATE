/**
 * The holiday, end to end: buy a seat to Saltmere Coast at the desk, scan
 * the pass at security, board at the gate, sit in the cabin in the seat on
 * the pass, land, and stand at Gull Point;
 * then fly home to Number 14.
 *
 * Every step is the game's own (`world/airport/AirportVisit.tsx`,
 * `state/flight.ts`, `state/trip.ts`). The one thing the spec moves is the
 * saved clock, forward to the minute his group is called, so the run does
 * not wait an hour of sim time at the gate.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Locator, type Page } from '@playwright/test';

const OUT = 'docs/screens/coast';

/** His own street, `SEED_DISTRICT` in `packages/content/src/city/places.ts`. */
const HOME_STREET = /\/riverside\/market-row$/;

/** A player past the welcome, with the sound off and the fare in his purse. */
const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 125_000,
  level: 3,
  xp: 320,
  settings: { soundVolume: 0, musicVolume: 0, muted: true, quality: 'low', reducedMotion: false },
  stats: { daysSurvived: 4, choresDone: 11, rentPaid: 1, snacksStolen: 6 },
  build: { height: 1.06, girth: 1.08 },
  welcome: {
    done: [
      'hello',
      'account',
      'character',
      'world',
      'household',
      'move',
      'interact',
      'needs',
      'quest',
      'interface',
      'freeplay',
    ],
    skipped: false,
  },
};

/* A journey, not a photograph: one pixel per point keeps four software-
   rendered places (hall, security, gate, coast) inside a test machine's memory. */
test.use({ deviceScaleFactor: 1 });

interface StoredTicket {
  readonly seat: string;
  readonly gate: string;
  readonly group: number;
  readonly boardsAt: number;
  readonly cleared: boolean;
  readonly holdBag: boolean;
  readonly bagDropped: boolean;
  readonly boarded: boolean;
  readonly toName: string;
}

/** The pass as the game saved it. */
async function savedTicket(page: Page): Promise<StoredTicket | null> {
  return page.evaluate(() => {
    const raw = window.localStorage.getItem('roomate.flight.v1');
    if (raw === null) return null;
    const saved = JSON.parse(raw) as { ticket: StoredTicket | null };
    return saved.ticket;
  });
}

/**
 * A tap on a button, through its own click handler. A software-rendered
 * page under load starves the pointer's "stable" check (the prompts rise
 * in on an animation that a starved frame clock never finishes), so the
 * spec presses the button the way a tap reaches it rather than waiting.
 */
async function press(target: Locator): Promise<void> {
  await expect(target).toBeVisible({ timeout: 60_000 });
  await target.dispatchEvent('click');
}

async function land(page: Page, at: string): Promise<void> {
  await page.goto(`/?at=${at}&debug=1#play`);
  await page.waitForSelector('canvas', { timeout: 180_000 });
  await expect
    .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
      timeout: 120_000,
    })
    .not.toBeNull();
}

test('book a seat to the coast, land, and stand at Gull Point', async ({ page }, info) => {
  test.setTimeout(900_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify(PROFILE))})`,
  );

  /* The desk: a walk-up seat on the next flight to the coast. */
  await land(page, 'airport-desk');
  await press(page.getByTestId('air-desk-prompt'));
  await press(page.getByTestId('air-flight').filter({ hasText: 'Saltmere' }).first());
  /* Comfort boards first, so the gate is open for the longest stretch of a
     clock that keeps running while a software-rendered page loads. */
  await press(page.getByTestId('air-cabin').getByText('Comfort'));
  await press(page.getByTestId('air-buy-comfort'));
  await expect
    .poll(async () => (await savedTicket(page))?.toName ?? '', { timeout: 30_000 })
    .toContain('Saltmere');
  /* Comfort comes with a hold bag: on the belt it goes, at the same desk. */
  if ((await savedTicket(page))?.holdBag === true) {
    await press(page.getByTestId('air-drop-bag'));
    await expect.poll(async () => (await savedTicket(page))?.bagDropped ?? false).toBe(true);
  }

  /* Security: the pass scanned. */
  await land(page, 'airport-pass');
  await press(page.getByTestId('air-security-prompt'));
  await expect.poll(async () => (await savedTicket(page))?.cleared ?? false).toBe(true);

  /* The gate, at the minute his group is called. */
  const ticket = await savedTicket(page);
  if (ticket === null) throw new Error('The desk sold no pass.');
  const called = ticket.boardsAt + (ticket.group - 1) * 5 + 1;
  /* Off the game first, so its own periodic save cannot write the old
     clock back over the moved one. */
  await page.goto('/icon.svg');
  await page.evaluate((minute) => {
    const raw = window.localStorage.getItem('roomate.flat.v1');
    if (raw === null) throw new Error('The day was never saved.');
    const flat = JSON.parse(raw) as { clock: { day: number; minuteOfDay: number } };
    flat.clock = { day: Math.floor(minute / 1440) + 1, minuteOfDay: minute % 1440 };
    window.localStorage.setItem('roomate.flat.v1', JSON.stringify(flat));
  }, called);
  await land(page, `airport-board-${ticket.gate}`);
  /* The gate desk answers once the saved clock has loaded and his group is
     up; until then Marlo says "not yet", so the pass is handed over again. */
  await expect
    .poll(
      async () => {
        const board = page.getByTestId('air-gate-prompt');
        if (await board.isVisible()) await board.dispatchEvent('click');
        const said = await page.getByTestId('toast-host').innerText();
        const pass = await savedTicket(page);
        return `${pass === null ? 'landed' : pass.boarded ? 'boarded' : 'waiting'} ${said}`;
      },
      { timeout: 400_000, intervals: [2000] },
    )
    .toMatch(/^(boarded|landed)/);

  /* In the air: his seat in the cabin, the flight along the top, the
     gate's prompt and pass chip gone. Skipped once the still is taken. */
  await expect(page.getByTestId('cabin-ride')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('cabin-chip')).toContainText(ticket.seat);
  await expect(page.getByTestId('air-gate-prompt')).toBeHidden();
  await expect(page.getByTestId('air-pass')).toBeHidden();
  /* He boards along the jet bridge: the still is taken as he comes aboard. */
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/cabin-${size}.png` });
  /* Skip once to the touchdown, and once more off the plane. */
  const skip = page.getByTestId('cabin-skip');
  if (await skip.isVisible()) await skip.dispatchEvent('click');
  await expect(page.getByTestId('cabin-chip')).toHaveAttribute(
    'data-phase',
    /landing|taxi-in|unbelting|rising|leaving/,
    { timeout: 30_000 },
  );
  if (await skip.isVisible()) await skip.dispatchEvent('click');

  /* Wheels down: the landing card, then the halt at Gull Point. */
  await expect(page.getByTestId('coast-play')).toBeVisible({ timeout: 180_000 });
  await expect(page.getByTestId('coast-title')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(9000);
  await page.screenshot({ path: `${OUT}/arrival-${size}.png` });
  expect(await savedTicket(page)).toBeNull();

  /* And home again, to his own street. */
  const flyHome = page.getByTestId('coast-fly-home');
  await expect(flyHome).toBeInViewport({ timeout: 30_000 });
  await page.screenshot({ path: `${OUT}/halt-${size}.png` });
  await press(flyHome);
  await expect(page.getByTestId('trip-beat-home')).toBeVisible();
  await expect(page.getByTestId('coast-play')).toBeHidden({ timeout: 30_000 });
  await expect
    .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'))
    .toMatch(HOME_STREET);
  /* Back on his own street, in this build's season (`SEASON`, winter). */
  await page.waitForTimeout(9000);
  await page.screenshot({ path: `${OUT}/home-${size}.png` });

  expect(errors).toEqual([]);
  expect(info.project.name.length).toBeGreaterThan(0);
});
