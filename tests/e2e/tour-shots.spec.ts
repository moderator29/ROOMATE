/**
 * One picture of every area the game has: the tour.
 *
 * Asked for by the founder, 9 December — "screenshot all areas in app, about
 * 20, many different areas built". The other shot specs each prove one thing
 * about one place; this one proves nothing and surveys everything, so that a
 * single folder answers "what is actually built" without opening the app.
 *
 * Two kinds of area. A `route` is a flat screen behind a hash, which paints
 * as soon as its test id appears. A `place` is the game itself, opened at a
 * named vantage with `?at=`, which has a canvas to raise, models to fetch and
 * a crowd to stream in before the shutter is worth pressing — and which is
 * checked by `data-place` before it is photographed, because a picture
 * labelled "the square" showing a bedroom is worse than no picture.
 *
 * Console errors are collected per area and written beside the frames rather
 * than thrown at the first one: an abort halfway leaves the founder with half
 * a tour. The run still fails at the end if any area logged an error, so a
 * fault cannot pass unnoticed.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/tour';

/** A player who has been here before: the screens show real numbers. */
const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 125_000,
  level: 3,
  xp: 320,
  settings: {
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: true,
    quality: 'auto',
    reducedMotion: false,
  },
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
  /*
   * He has played before, so the beginner's coach marks are behind him.
   * Without this the tour photographed "Drag to walk." in every in-world
   * frame — a first-minute tip on a day-four save, which is not the game
   * these shots are meant to show.
   */
  coached: true,
};

interface Area {
  /** File name, and what it is called in the report. */
  readonly file: string;
  /** A hash screen: the route, and the test id that proves it painted. */
  readonly hash?: string;
  /** The game: the `?at=` vantage, or '' for home, and the place it must be. */
  readonly at?: string;
  readonly place?: string;
  /** A screen that raises its own canvas and has to load before the shutter. */
  readonly live?: boolean;
}

/**
 * Every area, the flat screens first and the places after, so a slow 3D
 * load cannot keep the quick screens out of the folder.
 */
const AREAS: readonly Area[] = [
  { file: '01-title', hash: 'title', live: true },
  { file: '02-home', hash: 'home' },
  { file: '03-profile', hash: 'profile' },
  { file: '04-stats', hash: 'stats' },
  { file: '05-shop', hash: 'shop' },
  { file: '06-friends', hash: 'friends' },
  { file: '07-leaderboard', hash: 'leaderboard' },
  { file: '08-events', hash: 'events' },
  { file: '09-map', hash: 'map' },
  { file: '10-inventory', hash: 'inventory' },
  { file: '11-wardrobe', hash: 'wardrobe' },
  { file: '12-settings', hash: 'settings' },
  { file: '13-jar', hash: 'jar' },
  { file: '14-papers', hash: 'papers' },
  { file: '15-work', hash: 'work' },
  { file: '16-larder', hash: 'larder' },
  { file: '17-den', hash: 'den' },
  { file: '18-life', hash: 'life' },
  { file: '19-trail', hash: 'trail' },
  { file: '20-stash', hash: 'stash' },
  { file: '21-send', hash: 'send' },
  { file: '22-mileposts', hash: 'mileposts' },
  { file: '23-forecourt', hash: 'forecourt' },
  { file: '24-kerb', hash: 'kerb' },
  { file: '25-character', hash: 'raccoon', live: true },
  { file: '26-create', hash: 'create', live: true },
  { file: '27-flat', at: '', place: 'flat-3b' },
  { file: '28-square', at: 'square' },
  { file: '29-venue-the-long-night', at: 'the-long-night' },
  { file: '30-corner-shop', at: 'corner-shop' },
  { file: '31-market-stalls', at: 'market-stalls' },
  { file: '32-grocer', at: 'grocer' },
  { file: '33-clothing-stall', at: 'clothing-stall' },
  { file: '34-hardware-stall', at: 'hardware-stall' },
  { file: '35-homeware-showroom', at: 'homeware-showroom' },
  { file: '36-dealer', at: 'market-row-dealer' },
  { file: '37-the-mend-front', at: 'the-mend-front' },
  { file: '38-the-mend', at: 'the-mend' },
];

/** Where each area's console errors land, so one fault cannot stop the tour. */
interface Note {
  readonly area: string;
  readonly shot: string;
  readonly place: string | null;
  readonly errors: readonly string[];
}

async function seed(page: Page): Promise<void> {
  const json = JSON.stringify(JSON.stringify(PROFILE));
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${json})`);
}

test.describe('the tour', () => {
  /* Thirty-six areas, ten of them 3D under software rendering. */
  test.setTimeout(1_800_000);

  test('every area the game has, at this size', async ({ page }) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    const size = `${viewport.width}x${viewport.height}`;
    await mkdir(OUT, { recursive: true });

    let errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await seed(page);
    const notes: Note[] = [];
    /** Areas that opened somewhere other than the place they are named for. */
    const astray: string[] = [];

    for (const area of AREAS) {
      errors = [];
      const shot = `${OUT}/${area.file}-${size}.png`;
      let place: string | null = null;

      if (area.hash !== undefined) {
        await page.goto(`/#${area.hash}`);
        await expect(
          page.getByTestId(`${area.hash === 'raccoon' ? 'character-test' : area.hash}-screen`),
        ).toBeVisible({
          timeout: 60_000,
        });
        /* A screen with a raccoon on it has GLBs to fetch; a flat one does not. */
        await page.waitForTimeout(area.live === true ? 5000 : 700);
      } else {
        const at = area.at === '' ? '' : `at=${area.at ?? ''}&`;
        await page.goto(`/?${at}debug=1&hour=13#play`);
        await page.waitForSelector('canvas', { timeout: 180_000 });
        await expect
          .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
            timeout: 120_000,
          })
          .not.toBeNull();
        place = await page.getAttribute('[data-testid=play-screen]', 'data-place');
        /*
         * Recorded, not thrown. A place expectation is a line in this spec
         * and can simply be wrong — the first run of this tour died on area
         * twenty-seven because the flat's id was guessed from a constant's
         * name — and a mistake of mine is no reason for the founder to lose
         * nine photographs. Every mismatch is asserted together at the end,
         * once the shutter has been round them all.
         */
        if (area.place !== undefined && (place === null || !place.includes(area.place))) {
          astray.push(`${area.file}: wanted ${area.place}, opened ${place ?? 'nothing'}`);
        }
        /* The crowd streams in and the district settles its instance buffers. */
        await page.waitForTimeout(9000);
      }

      await page.screenshot({ path: shot });
      notes.push({ area: area.file, shot, place, errors: [...errors] });
    }

    await writeFile(`${OUT}/tour-${size}.json`, `${JSON.stringify({ size, notes }, null, 2)}\n`);

    expect(astray, 'areas that opened somewhere else').toEqual([]);

    const faulty = notes.filter((note) => note.errors.length > 0);
    expect(
      faulty.map((note) => `${note.area}: ${note.errors.join(' | ')}`),
      'areas that logged a console error',
    ).toEqual([]);
  });
});
