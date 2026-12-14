/**
 * The contextual interaction panel, proved in the flat.
 *
 * `docs/INTERACTION-CONTRACT.md` §6 step 4: the panel is proved against the
 * flat alone before it replaces anything. Four things have to be true, and
 * each of them is one of the founder's two rules about interfaces — every
 * screen reflects the real game state, and nothing on it is a dead button:
 *
 *   1. It lists what is actually near the raccoon, with the verbs on it.
 *   2. Exactly one row carries the gold.
 *   3. Pressing a row starts the real action, and the row becomes a ring
 *      with a way to stop it.
 *   4. A verb that cannot be taken is still drawn, with its reason on it,
 *      and is not a button at all.
 *
 * It also measures the panel against the two rungs beside it, because a
 * control that covers the way out is worse than no control.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { walkTo } from './helpers/walk.ts';

const OUT = 'docs/screens/panel';

/*
 * Landscape only. At 390x844 the rotate card is over the whole game, which
 * is the right answer there and is also an overlay: every press in this
 * spec would be aimed at the back of a card asking for the phone to be
 * turned. Upright is proof of that card, never a layout.
 */
test.skip(({ viewport }) => (viewport?.width ?? 0) < (viewport?.height ?? 0), 'landscape only');

/** The kitchen side of flat 3B: the sink, the cooker and the counter. */
const KITCHEN = { x: 1.5, z: 1.6 };

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 32_000,
  level: 1,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  owned: {},
});

async function openFlat(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/?debug=1&panel=1#play');
  await page.waitForSelector('canvas', { timeout: 120_000 });
  /* The dev server re-optimises its dependencies on a cold start and reloads
     the page under the test; let that happen before anything reads back. */
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

function overlaps(a: Box, b: Box): boolean {
  return (
    Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 0 &&
    Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 0
  );
}

test('the panel says what is here, and one row leads', async ({ page }, info) => {
  test.setTimeout(900_000);
  const size = info.project.name;
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text()}`);
  });

  await openFlat(page);
  await walkTo(page, KITCHEN, 0.9, 60);

  const panel = page.getByTestId('action-panel');
  await expect(panel).toBeVisible({ timeout: 30_000 });

  /* Something to do, and the panel knows what it is standing at. */
  const rows = page.getByTestId('panel-row');
  await expect(rows.first()).toBeVisible({ timeout: 30_000 });

  /* One gold, never two. */
  const leads = panel.locator('[data-lead="true"]');
  await expect(leads).toHaveCount(1);

  /* Every row is a real touch target and every word on it is readable. */
  const sizes = await panel.evaluate((node: Element) => {
    const out: { h: number; t: number }[] = [];
    for (const row of node.querySelectorAll('[data-testid="panel-row"]')) {
      const label = row.querySelector('span span');
      out.push({
        h: row.getBoundingClientRect().height,
        t: label === null ? 0 : Number.parseFloat(getComputedStyle(label).fontSize),
      });
    }
    return out;
  });
  expect(sizes.length).toBeGreaterThan(0);
  for (const row of sizes) {
    expect(row.h, 'a row is a 44px touch target').toBeGreaterThanOrEqual(44);
    expect(row.t, 'a row reads at 14px or more').toBeGreaterThanOrEqual(14);
  }

  await page.screenshot({ path: `${OUT}/panel-${size}.png` });

  /* Nothing on the right edge sits on anything else on it. */
  const boxes = await page.evaluate(`
    (() => {
      const read = (id) => {
        const node = document.querySelector('[data-testid="' + id + '"]');
        if (!node) return null;
        const r = node.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      };
      return { panel: read('action-panel'), way: read('way-out'), stick: read('joystick') };
    })()
  `);
  const edge = boxes as { panel: Box | null; way: Box | null; stick: Box | null };
  expect(edge.panel).not.toBeNull();
  if (edge.panel !== null && edge.way !== null) {
    expect(overlaps(edge.panel, edge.way), 'the panel sits on the ways out').toBe(false);
  }
  if (edge.panel !== null && edge.stick !== null) {
    expect(overlaps(edge.panel, edge.stick), 'the panel sits on the stick').toBe(false);
  }

  expect(errors).toEqual([]);
});

test('pressing a row does the thing, and the thing can be stopped', async ({ page }, info) => {
  test.setTimeout(900_000);
  const size = info.project.name;
  await mkdir(OUT, { recursive: true });

  await openFlat(page);
  await walkTo(page, KITCHEN, 0.9, 60);

  const lead = page.locator('[data-testid="action-panel"] [data-lead="true"]');
  await expect(lead).toBeVisible({ timeout: 30_000 });
  const verb = (await lead.locator('span span').first().textContent()) ?? '';
  expect(verb.length, 'the row names its own verb').toBeGreaterThan(0);

  /*
   * A verb with a wait on it, so there is something to watch and something
   * to stop. Half the flat's verbs are one beat — opening a door is over
   * before a ring could draw its first frame — and a beat proves nothing
   * about the ring or the way out of it. Whichever row it is, it is a row
   * a player can see and press.
   */
  await page.getByTestId('panel-more').click();
  const sheet = page.getByTestId('panel-sheet');
  await expect(sheet).toBeVisible({ timeout: 10_000 });
  const timed = sheet.getByTestId('panel-row').filter({ hasText: /min/ }).first();
  await expect(timed).toBeVisible({ timeout: 10_000 });
  await timed.click();

  /* Either he is on his way to it, or he is already doing it: both are the
     panel standing aside for the card that says what is happening. */
  const running = page.getByTestId('panel-running');
  const walking = page.getByTestId('action-approaching');
  await expect(running.or(walking)).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${OUT}/panel-doing-${size}.png` });

  /* A way out of it, named in words, wherever it ended up. */
  await expect(
    page.getByTestId('action-cancel').or(page.getByTestId('approach-cancel')),
  ).toBeVisible();

  /*
   * And the card saying what is happening is readable: it used to be deeper
   * than its rung and went under the ways-out panel, so a raccoon walking
   * to his slippers announced himself with a Stop button and no words.
   */
  const cards = await page.evaluate(`
    (() => {
      const read = (id) => {
        const node = document.querySelector('[data-testid="' + id + '"]');
        if (!node) return null;
        const r = node.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      };
      return { doing: read('action-approaching') ?? read('panel-running'), way: read('way-out') };
    })()
  `);
  const both = cards as { doing: Box | null; way: Box | null };
  if (both.doing !== null && both.way !== null) {
    expect(overlaps(both.doing, both.way), 'the doing card is under the ways out').toBe(false);
  }
});

test('More holds the rest of it, reasons and all', async ({ page }, info) => {
  test.setTimeout(900_000);
  const size = info.project.name;
  await mkdir(OUT, { recursive: true });

  await openFlat(page);
  await walkTo(page, KITCHEN, 0.9, 60);

  const more = page.getByTestId('panel-more');
  await expect(more).toBeVisible({ timeout: 30_000 });
  await more.click();

  const sheet = page.getByTestId('panel-sheet');
  await expect(sheet).toBeVisible({ timeout: 10_000 });
  /* Something is in it: More that opens on nothing is the empty panel. */
  await expect(
    sheet.locator('[data-testid="panel-row"], [data-testid="panel-refused"]').first(),
  ).toBeVisible();
  await page.screenshot({ path: `${OUT}/panel-more-${size}.png` });

  /* Nothing in here is a dead control: a row that cannot be taken is not a
     button, and it carries a written reason. */
  const dead = await sheet.evaluate((node: Element) => {
    const out: string[] = [];
    for (const row of node.querySelectorAll('[data-testid="panel-refused"]')) {
      const reason = row.querySelector('span:last-of-type > span:last-child');
      const said = reason === null ? '' : (reason.textContent ?? '').trim();
      if (said === '') out.push((row.textContent ?? '').trim());
      if (row.tagName === 'BUTTON') out.push(`button: ${(row.textContent ?? '').trim()}`);
    }
    return out;
  });
  expect(dead, 'a refused row with no reason, or a dead button').toEqual([]);
});
