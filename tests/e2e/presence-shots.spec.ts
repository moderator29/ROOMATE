/**
 * Character presence: how big the playable raccoon is on the screen.
 *
 * The founder, 9 December, on the flat and the street: the raccoon is "a
 * tiny figure lost inside an enormous environment", and he asked for the
 * experiment to be split — "test a slightly taller model and a closer
 * default camera SEPARATELY". So this spec photographs the same ten
 * moments before and after a tuning change and writes the camera distance
 * and the draw-call cost beside each frame, which is what makes the two
 * sets comparable rather than two sets of impressions.
 *
 * `PRESENCE_PHASE=before|after` names the set. It asserts almost nothing on
 * purpose: the judgement is made by looking at the pictures, and the
 * arithmetic behind them is asserted in `apps/client/src/scene/*.test.ts`.
 *
 * This machine has no GPU and renders in software. Nothing here measures or
 * implies a frame rate; what it measures is draw calls, triangles and the
 * camera's own distance.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { walkTo, type Where } from './helpers/walk';
import { inReach, takeWay } from './helpers/go';
import { openVerbs } from './helpers/verbs.ts';

const OUT = 'docs/screens/presence';
const PHASE = process.env['PRESENCE_PHASE'] ?? 'before';

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

/** A car in the player's name at their own kerb, as `driving.spec.ts` seeds it. */
const GARAGE = JSON.stringify({
  vehicles: [
    {
      id: 'veh-1',
      kindId: 'hatchback',
      colour: '#c86f52',
      boughtOnDay: 1,
      paidMinor: 120_000,
      keptAt: 'home-kerb',
      requestId: 'seeded',
    },
  ],
  nextId: 2,
});

/** The sofa's own spot, copied from `sofa-sit.spec.ts`. */
const SOFA = { x: 4.6, z: 2.4 } as const;

/** Where the kitchen sink says to stand, from `flat-3b.ts`'s `interactAt`. */
const SINK = { x: 10.8, z: 1.2 } as const;

/** The driver's door of that car, copied from `driving.spec.ts`. */
const CAR_DOOR = { x: -22.9, z: 22.6 } as const;

interface Reading {
  readonly drawCalls: number;
  readonly triangles: number;
  readonly cameraDistance: number;
  readonly cameraLevel: string;
}

async function readingOf(page: Page): Promise<Reading> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, unknown> | undefined;
    return {
      drawCalls: Number(stats?.['drawCalls'] ?? 0),
      triangles: Number(stats?.['triangles'] ?? 0),
      cameraDistance: Number(stats?.['cameraDistance'] ?? 0),
      cameraLevel: typeof stats?.['cameraLevel'] === 'string' ? stats['cameraLevel'] : '',
    };
  });
}

/**
 * How tall the raccoon is on this screen, in CSS pixels, worked out from the
 * camera distance the rig actually reported.
 *
 * The drawing buffer is cleared once composited, so a canvas readback cannot
 * measure him. This is the same arithmetic as `characterPixels` in
 * `apps/client/src/scene/cameraFraming.ts`, kept here because a Playwright
 * spec is compiled on its own and does not resolve the workspace packages —
 * every other spec in this directory copies its constants the same way. If
 * the camera's field of view or the model's height moves, these two move
 * with them and `cameraZoom.test.ts` is what fails first.
 */
const FOV = 35;
/**
 * The model contract's height, in metres. An override is read from the
 * environment so that the model arm of the experiment — a taller raccoon at
 * the same camera — measures itself rather than the raccoon it replaced.
 */
const CHARACTER_HEIGHT = Number(process.env['PRESENCE_CHARACTER_HEIGHT'] ?? '1.1');

function characterPx(viewportHeight: number, distance: number, pitchDeg: number): number {
  if (distance <= 0) return viewportHeight;
  const rad = Math.PI / 180;
  const standing = CHARACTER_HEIGHT * Math.cos(pitchDeg * rad);
  const visible = 2 * distance * Math.tan((FOV / 2) * rad);
  return (viewportHeight * standing) / visible;
}

/** The pitch the rig blends to at this aspect: `pitchForAspect`, copied. */
function pitchFor(aspect: number): number {
  const t = Math.min(Math.max((aspect - 0.55) / (1.3 - 0.55), 0), 1);
  return 36 + (27 - 36) * t;
}

interface Shot {
  readonly name: string;
  readonly status: string;
  readonly note: string;
  readonly reading?: Reading;
  readonly characterPx?: number;
  readonly fractionOfHeight?: number;
}

function shots(): { list: Shot[]; add: (s: Shot) => void } {
  const list: Shot[] = [];
  return { list, add: (s) => void list.push(s) };
}

async function frame(
  page: Page,
  name: string,
  size: { width: number; height: number },
): Promise<{ reading: Reading; px: number }> {
  const reading = await readingOf(page);
  const px = characterPx(size.height, reading.cameraDistance, pitchFor(size.width / size.height));
  await page.screenshot({
    path: `${OUT}/${PHASE}-${name}-${String(size.width)}x${String(size.height)}.png`,
  });
  return { reading, px };
}

async function openFlat(page: Page, query = ''): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
     window.localStorage.setItem('roomate.garage.v1', ${JSON.stringify(GARAGE)});`,
  );
  await page.goto(`/?debug=1${query}#play`);
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
}

/**
 * Opens the action sheet where he stands and takes the first verb in it that
 * matches, skipping the sheet's own Close button.
 *
 * Returns whether a chore actually started. A sheet that opens with nothing
 * in it is a finding, not a crash, so this answers false rather than
 * throwing: the frame is still worth looking at and the note says what
 * happened.
 */
async function runVerb(page: Page, wanted: RegExp): Promise<boolean> {
  const button = page.getByTestId('action-button');
  if (!(await button.isVisible().catch(() => false))) return false;
  await openVerbs(page);
  const sheet = page.getByTestId('verb-sheet');
  if (!(await sheet.isVisible({ timeout: 5_000 }).catch(() => false))) {
    return page
      .getByTestId('action-running')
      .isVisible({ timeout: 10_000 })
      .catch(() => false);
  }
  const verb = sheet
    .getByRole('button')
    .filter({ hasNotText: /^$/ })
    .filter({ hasText: wanted })
    .first();
  if (!(await verb.isVisible().catch(() => false))) return false;
  await verb.click();
  return page
    .getByTestId('action-running')
    .isVisible({ timeout: 20_000 })
    .catch(() => false);
}

/**
 * Walks to a spot and says whether it got there.
 *
 * `walkTo` reads the position out of the page between pushes of the stick,
 * and crossing the flat can take the raccoon through a door — a place
 * change is a navigation, and it destroys the context that read is made in.
 * That is a fact about the walk, not a failure of the moment being
 * photographed, so it is caught and reported rather than thrown.
 */
async function reach(page: Page, spot: Where, steps = 60): Promise<boolean> {
  try {
    const got = await walkTo(page, spot, 1.1, steps);
    return Math.hypot(got.x - spot.x, got.z - spot.z) <= 2.5;
  } catch {
    return false;
  }
}

/** The clip the renderer says it is drawing the local raccoon in. */
async function poseOf(page: Page): Promise<string> {
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, unknown> | undefined;
    const drawn = stats?.['bodyPose'];
    return typeof drawn === 'string' ? drawn : '';
  });
}

/**
 * The two framings every playing size gets: the flat the game rests in, and
 * the street, which rests a whole rung further out and is where the founder's
 * "enormous environment" is most literally true.
 */
test('the resting framing, flat and street', async ({ page }) => {
  test.setTimeout(600_000);
  const size = page.viewportSize();
  if (!size) throw new Error('This spec needs a fixed viewport.');
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const { list, add } = shots();

  await openFlat(page);
  /* The roommates walk off their spawn and the cards animate in. */
  await page.waitForTimeout(4500);
  const flat = await frame(page, '01-standing-flat', size);
  add({
    name: '01 full-body standing (flat)',
    status: 'TESTED',
    note: 'The camera the flat rests at.',
    reading: flat.reading,
    characterPx: flat.px,
    fractionOfHeight: flat.px / size.height,
  });

  await page.goto(`/?at=corner-shop&debug=1&hour=11#play`);
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect
    .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
      timeout: 120_000,
    })
    .toBe('mainland/riverside/market-row');
  await page.waitForTimeout(5000);
  const street = await frame(page, '11-standing-street', size);
  add({
    name: '11 full-body standing (Market Row)',
    status: 'TESTED',
    note: 'The street rests a rung further out than the flat: `zoom="wide"`.',
    reading: street.reading,
    characterPx: street.px,
    fractionOfHeight: street.px / size.height,
  });

  await writeFile(
    `${OUT}/${PHASE}-resting-${String(size.width)}x${String(size.height)}.json`,
    `${JSON.stringify({ phase: PHASE, size, shots: list, errors }, null, 2)}\n`,
  );
  expect(errors).toEqual([]);
});

/**
 * The rest of the founder's ten, at the main target only.
 *
 * One size, because these are about the character and not the layout, and
 * because a software renderer photographs them slowly. Each moment that
 * needs a walk gets a fresh page: crossing the flat can take the raccoon
 * through his own front door, and a place change is a navigation that
 * destroys whatever the walk was reading the position out of.
 */
test('the ten moments, at the main target', async ({ page }, info) => {
  test.setTimeout(1_200_000);
  const size = page.viewportSize();
  if (!size) throw new Error('This spec needs a fixed viewport.');
  test.skip(info.project.name !== 'phone', 'The ten moments are shot at 844x390.');
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const { list, add } = shots();

  /** Shoots the moment and files it, whatever the attempt to stage it did. */
  const note = async (name: string, file: string, status: string, said: string): Promise<void> => {
    const shot = await frame(page, file, size);
    add({
      name,
      status,
      note: said,
      reading: shot.reading,
      characterPx: shot.px,
      fractionOfHeight: shot.px / size.height,
    });
  };

  await openFlat(page);
  await page.waitForTimeout(4000);

  /* 2. Walking. One key held, photographed while it is still down. */
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(900);
  await note('02 walking', '02-walking', 'TESTED', 'Arrow held, shot mid-stride.');
  await page.keyboard.up('ArrowDown');

  /* 3. Running. Shift is the sprint; the gait flips above the run line. */
  await page.keyboard.down('Shift');
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(1100);
  const pose = await page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, unknown> | undefined;
    const drawn = stats?.['bodyPose'];
    return typeof drawn === 'string' ? drawn : '';
  });
  await note(
    '03 running',
    '03-running',
    pose === 'run' ? 'TESTED' : 'NEEDS IMPROVEMENT',
    pose === 'run'
      ? 'Sprint held; the renderer reported the run clip.'
      : `Sprint held but the clip drawn was "${pose}" — the flat may be too small to reach the run line.`,
  );
  await page.keyboard.up('ArrowUp');
  await page.keyboard.up('Shift');

  /* 4. Talking to another character: Say Hello to a roommate. */
  const greet = page.getByTestId('greet-button');
  let greeted = false;
  for (let tries = 0; tries < 8 && !greeted; tries += 1) {
    if (await greet.isVisible().catch(() => false)) {
      await greet.click();
      greeted = true;
      break;
    }
    const key = tries % 2 === 0 ? 'ArrowUp' : 'ArrowRight';
    await page.keyboard.down(key);
    await page.waitForTimeout(600);
    await page.keyboard.up(key);
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(900);
  await note(
    '04 talking to another character',
    '04-talking',
    greeted ? 'TESTED' : 'BLOCKED',
    greeted
      ? 'Say Hello to a roommate, inside the three-metre greet range.'
      : 'No roommate came within greet range inside eight pushes of the stick.',
  );

  /* 9. A group: the flat with its roommates in it. */
  await page.waitForTimeout(600);
  await note(
    '09 several characters together',
    '09-group',
    'IMPLEMENTED',
    'The flat with its roommates. Remote players in one frame are a two-page test (`multiplayer.spec.ts`) and are not photographed here.',
  );

  /* 5. Sitting: a fresh flat, then the sofa's own spot from `sofa-sit.spec.ts`. */
  await openFlat(page);
  await page.waitForTimeout(3500);
  const walkedToSofa = await reach(page, SOFA);
  const sat = walkedToSofa ? await runVerb(page, /sit|perch|lie/i) : false;
  await page.waitForTimeout(1200);
  const seated = await poseOf(page);
  await note(
    '05 sitting',
    '05-sitting',
    sat ? 'TESTED' : 'NEEDS IMPROVEMENT',
    sat
      ? `Sat down by the sofa; the clip drawn was "${seated}".`
      : 'Walked to the sofa, but nothing that would seat him was offered there.',
  );

  /* 8. Using a piece of furniture: the kitchen sink, which has its own
     `verbs` list and its own `interactAt` in `flat-3b.ts`. */
  await openFlat(page);
  await page.waitForTimeout(3500);
  const walkedToSink = await reach(page, SINK);
  const used = walkedToSink ? await runVerb(page, /./) : false;
  await page.waitForTimeout(1200);
  await note(
    '08 interacting with furniture',
    '08-furniture',
    used ? 'TESTED' : 'NEEDS IMPROVEMENT',
    used
      ? 'A chore running at the kitchen sink, with the raccoon at the object.'
      : 'Walked towards the sink, but no verb there would run.',
  );

  /* 6. Entering a building: out of the flat door onto the landing of Number 14. */
  await openFlat(page);
  await page.waitForTimeout(3500);
  let entered = false;
  if (await inReach(page, 'flat-out')) {
    await takeWay(page, 'flat-out');
    await page.waitForTimeout(4000);
    const place = await page.getAttribute('[data-testid=play-screen]', 'data-place');
    entered = place !== null && place.endsWith('/f3');
  }
  await note(
    '06 entering a building',
    '06-entering',
    entered ? 'TESTED' : 'NEEDS IMPROVEMENT',
    entered
      ? 'Through the flat door onto the third-floor landing of Number 14.'
      : 'The front-door pill did not take him out of the flat; the frame is the flat.',
  );

  /* 7. Beside a vehicle: the seeded car at the player's own kerb. */
  await page.goto(`/?at=corner-shop&debug=1&hour=11#play`);
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await expect
    .poll(async () => page.getAttribute('[data-testid=play-screen]', 'data-place'), {
      timeout: 120_000,
    })
    .toBe('mainland/riverside/market-row');
  await page.waitForTimeout(3000);
  const atCar = await reach(page, CAR_DOOR, 90);
  await page.waitForTimeout(800);
  await note(
    '07 beside a vehicle',
    '07-vehicle',
    atCar ? 'TESTED' : 'NEEDS IMPROVEMENT',
    atCar
      ? 'At the driver\u2019s door of the seeded hatchback, on the pavement.'
      : 'The walk did not reach the car door; the frame is the street where it stopped.',
  );

  await writeFile(
    `${OUT}/${PHASE}-moments-${String(size.width)}x${String(size.height)}.json`,
    `${JSON.stringify({ phase: PHASE, size, shots: list, errors }, null, 2)}\n`,
  );
});
