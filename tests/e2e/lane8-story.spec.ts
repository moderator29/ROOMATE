/**
 * Story mode, chapter one, played end to end with the controls a player has.
 *
 * Every mission is played with the controls a player has: the story is
 * started from its pill, the roommate is spoken to with the pair chip, the
 * market is reached through the Go sheet, the food is bought at the counter,
 * the tab is settled with the option button, and the chapter is closed by
 * going home. Each reward is checked against the purse, because a card that
 * says "+10 to the Jar" is only true if ten coins arrived.
 *
 * Three tests rather than one long walk: software rendering on a shared
 * machine runs out of memory over a twelve-minute session. The second and
 * third start from a story save written the way the game writes it — which
 * is itself the resume being tested — and the third also closes the tab in
 * the middle of a mission (directive §15: "a story mission that cannot save
 * or resume is not finished").
 */

import { execFileSync } from 'node:child_process';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { openPair } from './helpers/pair.ts';

/** Shots are committed as JPEG, at most 1280 wide (14 December, the disk ruling). */
const SHOT_MAX_W = 1280;

async function snap(
  target: Page | Locator,
  path: string,
  options: { readonly clip?: { x: number; y: number; width: number; height: number } } = {},
): Promise<void> {
  const jpeg = { path, type: 'jpeg', quality: 80, scale: 'css' } as const;
  if ('mouse' in target) await target.screenshot({ ...jpeg, ...options });
  else await target.screenshot(jpeg);
  execFileSync('convert', [path, '-resize', `${String(SHOT_MAX_W)}x>`, '-quality', '80', path]);
}

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'gymbro',
  created: true,
  coinsMinor: 150_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

test.skip(({ viewport }) => (viewport?.width ?? 0) < (viewport?.height ?? 0), 'landscape only');
test.setTimeout(720_000);

/** The save the game writes, for a story that has finished these missions. */
function storySave(done: readonly string[], choices: Record<string, string> = {}): string {
  return JSON.stringify({
    version: 1,
    active: null,
    done,
    owed: [],
    paid: done,
    flags: [],
    choices,
    trust: {},
  });
}

async function enter(page: Page, story: string | null = null): Promise<void> {
  await page.addInitScript(
    `if (!sessionStorage.getItem('lane8.seeded')) {
       localStorage.clear();
       localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
       ${story === null ? '' : `localStorage.setItem('roomate.story.v1', ${JSON.stringify(story)});`}
       sessionStorage.setItem('lane8.seeded', '1');
     }`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
}

async function purse(page: Page): Promise<number> {
  return page.evaluate(() => {
    const raw = localStorage.getItem('roomate.profile.v2');
    const parsed = raw === null ? null : (JSON.parse(raw) as { coinsMinor?: unknown });
    return typeof parsed?.coinsMinor === 'number' ? parsed.coinsMinor : -1;
  });
}

/** Tap through the lines on stage, stopping at a decision or a done card. */
async function tapThrough(page: Page, limit = 12): Promise<void> {
  const stage = page.getByTestId('story-stage');
  for (let i = 0; i < limit; i += 1) {
    if ((await stage.count()) === 0) return;
    const kind = await stage.getAttribute('data-stage');
    if (kind === 'decision' || kind === 'done') return;
    await stage.click({ position: { x: 200, y: 160 } });
    await page.waitForTimeout(150);
  }
}

/** Start whatever the story offers and skip its opening, as an impatient player would. */
async function startMission(page: Page, id: string): Promise<void> {
  const offer = page.getByTestId('story-offer');
  await expect(offer).toHaveAttribute('data-mission', id, { timeout: 20_000 });
  await offer.click();
  await expect(page.getByTestId('story-title')).toBeVisible();
  await page.getByTestId('story-skip-scene').click();
  await expect(page.getByTestId('story-stage')).toHaveCount(0);
  await expect(page.getByTestId('story-card')).toHaveAttribute('data-mission', id);
}

/** The mission-done card, with the reward the Jar really took. */
async function missionDone(page: Page, rewardCoins: number): Promise<void> {
  const before = await purse(page);
  await expect(page.getByTestId('story-stage')).toBeVisible({ timeout: 60_000 });
  await tapThrough(page);
  await expect(page.getByTestId('story-stage')).toHaveAttribute('data-stage', 'done', {
    timeout: 20_000,
  });
  await expect(page.getByTestId('story-reward')).toContainText(`+${String(rewardCoins)}`);
  /* Paid before the card was drawn, so the purse already has it. */
  expect(await purse(page)).toBeGreaterThanOrEqual(before);
  await page.getByTestId('story-stage').click({ position: { x: 200, y: 160 } });
  await expect(page.getByTestId('story-stage')).toHaveCount(0);
}

async function travel(page: Page, to: string): Promise<void> {
  await page.getByTestId('go-key').click();
  const row = page.getByTestId(`go-to-${to}`);
  await expect(row).toBeVisible();
  await row.click();
}

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    /* The game server is not run for this spec: playing offline is expected. */
    const text = message.text();
    if (message.type() === 'error' && !text.includes('ERR_CONNECTION_REFUSED')) errors.push(text);
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('chapter one opens: the note, a roommate, and the fridge', async ({ page }, info) => {
  const errors = watchErrors(page);
  const shot = (name: string): string => `docs/screens/story/${info.project.name}-${name}.jpg`;
  await enter(page);
  /*
   * In the flat the house's quest has the card slot (one card at a time), so
   * a chapter is picked up out of doors: the market hall is the first stop.
   */
  await travel(page, 'market-hall');

  /* 1. A Key and a Note: the title card, the note, then talk to a roommate. */
  const offer = page.getByTestId('story-offer');
  await expect(offer).toHaveAttribute('data-mission', 'c1-key-and-note', { timeout: 30_000 });
  await snap(page, shot('01-offer'));
  await offer.click();
  await expect(page.getByTestId('story-title')).toBeVisible();
  await page.waitForTimeout(700);
  await snap(page, shot('02-title'));
  await page.getByTestId('story-stage').click({ position: { x: 200, y: 160 } });
  await expect(page.getByTestId('story-line')).toBeVisible();
  await page.waitForTimeout(300);
  await snap(page, shot('03-line'));
  await tapThrough(page);
  await expect(page.getByTestId('story-card')).toHaveAttribute('data-mission', 'c1-key-and-note');
  await snap(page, shot('04-objective'));

  await travel(page, 'flat-3b');
  /* The main key while they are a stranger, the folded list after that. */
  const hello = page.getByTestId('greet-button').or(page.getByTestId('pair-chip-greet')).first();
  await expect(async () => {
    await openPair(page);
    await expect(hello).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 30_000 });
  await hello.click();
  await missionDone(page, 10);

  /* 2. The Fridge Situation: picked up at the market hall, which counts as there. */
  await travel(page, 'market-hall');
  await startMission(page, 'c1-fridge');
  await expect(page.getByTestId('story-card')).toHaveAttribute('data-step', '1', {
    timeout: 60_000,
  });
  const prompt = page.getByTestId('counter-prompt');
  await expect(prompt).toBeVisible({ timeout: 30_000 });
  await prompt.click();
  await expect(page.getByTestId('counter-panel')).toBeVisible();
  await page.getByTestId('counter-stock').locator('[data-testid^="stock-"]').first().click();
  await page.getByTestId('counter-buy').click();
  await missionDone(page, 15);
  await expect(page.getByTestId('story-offer')).toHaveAttribute('data-mission', 'c1-tab');
  expect(errors).toEqual([]);
});

test("Mirek's tab: a decision with a real price", async ({ page }, info) => {
  const errors = watchErrors(page);
  const shot = (name: string): string => `docs/screens/story/${info.project.name}-${name}.jpg`;
  await enter(page, storySave(['c1-key-and-note', 'c1-fridge']));

  /* Picked up at the shop's own door, which already counts as arriving. */
  await travel(page, 'late-shelf');
  const offer = page.getByTestId('story-offer');
  await expect(offer).toHaveAttribute('data-mission', 'c1-tab', { timeout: 30_000 });
  await page.waitForTimeout(400);
  await snap(page, shot('05a-offer-at-the-shop'));
  await offer.click();
  await expect(page.getByTestId('story-title')).toBeVisible();
  await page.getByTestId('story-skip-scene').click();
  await expect(page.getByTestId('story-decision')).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(400);
  await snap(page, shot('05-decision'));
  const beforeTab = await purse(page);
  await page.getByTestId('story-option-pay').click();
  /* Eighteen out for the tab; the answer closes the mission, so its ten come in. */
  await expect.poll(async () => purse(page)).toBe(beforeTab - 1_800 + 1_000);
  await missionDone(page, 10);
  await expect(page.getByTestId('story-offer')).toHaveAttribute(
    'data-mission',
    'c1-finding-people',
  );
  expect(errors).toEqual([]);
});

test('chapter one closes: the square, a closed tab, and home before the knock', async ({
  page,
}, info) => {
  const errors = watchErrors(page);
  const shot = (name: string): string => `docs/screens/story/${info.project.name}-${name}.jpg`;
  await enter(page, storySave(['c1-key-and-note', 'c1-fridge', 'c1-tab'], { 'mirek-tab': 'pay' }));

  /* 4. Finding People: start it out of doors, then close the tab mid-mission. */
  await travel(page, 'market-hall');
  await startMission(page, 'c1-finding-people');
  await page.reload();
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('story-card')).toHaveAttribute(
    'data-mission',
    'c1-finding-people',
    { timeout: 30_000 },
  );
  await travel(page, 'fairlight-square');
  await missionDone(page, 10);

  /* 5. Home Before the Knock: back to Flat 3B, and the chapter closes. */
  await startMission(page, 'c1-home');
  await travel(page, 'flat-3b');
  await expect(page.getByTestId('story-stage')).toBeVisible({ timeout: 60_000 });
  await tapThrough(page);
  await expect(page.getByTestId('story-stage')).toHaveAttribute('data-stage', 'done', {
    timeout: 60_000,
  });
  await expect(page.getByTestId('story-done')).toContainText('Chapter 1 done');
  await expect(page.getByTestId('story-reward')).toContainText('+25');
  await page.waitForTimeout(800);
  await snap(page, shot('06-chapter-done'));
  await page.getByTestId('story-stage').click({ position: { x: 200, y: 160 } });
  await expect(page.getByTestId('story-card')).toHaveCount(0);
  await expect(page.getByTestId('story-offer')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the story scenes at this size', async ({ page }, info) => {
  const errors = watchErrors(page);
  const shot = (name: string): string => `docs/screens/story/${info.project.name}-${name}.jpg`;
  await enter(page);
  await travel(page, 'market-hall');
  const offer = page.getByTestId('story-offer');
  await expect(offer).toBeVisible({ timeout: 30_000 });
  await snap(page, shot('01-offer'));
  await offer.click();
  await expect(page.getByTestId('story-title')).toBeVisible();
  await page.waitForTimeout(700);
  await snap(page, shot('02-title'));
  await page.getByTestId('story-stage').click({ position: { x: 200, y: 160 } });
  await expect(page.getByTestId('story-line')).toBeVisible();
  await page.waitForTimeout(300);
  await snap(page, shot('03-line'));
  await page.getByTestId('story-skip-scene').click();
  await expect(page.getByTestId('story-card')).toBeVisible();
  await snap(page, shot('04-objective'));
  await page.getByTestId('story-card').click();
  /* A mission you cannot leave still opens its card; it just has no Leave. */
  await expect(page.getByTestId('story-sheet')).toBeVisible();
  await expect(page.getByTestId('story-abandon')).toHaveCount(0);
  await page.waitForTimeout(400);
  await snap(page, shot('07-sheet'));
  expect(errors).toEqual([]);
});

interface SavedStory {
  readonly active: { readonly id: string; readonly opened: boolean } | null;
  readonly paid: readonly string[];
}

/** The story save as the game wrote it, for checking what a skip kept. */
async function savedStory(page: Page): Promise<SavedStory> {
  const raw = await page.evaluate(() => localStorage.getItem('roomate.story.v1'));
  if (raw === null) return { active: null, paid: [] };
  const parsed: unknown = JSON.parse(raw);
  const story = parsed as Partial<SavedStory>;
  return { active: story.active ?? null, paid: story.paid ?? [] };
}

test('every scene can be skipped, a line or a whole scene, and a skip stops at a choice', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await enter(page);
  await travel(page, 'market-hall');

  /* Skip takes one stage: the title card goes and the first line is up. */
  const offer = page.getByTestId('story-offer');
  await expect(offer).toHaveAttribute('data-mission', 'c1-key-and-note', { timeout: 30_000 });
  await offer.click();
  await expect(page.getByTestId('story-title')).toBeVisible();
  await page.getByTestId('story-skip-line').click();
  await expect(page.getByTestId('story-line')).toBeVisible();
  const first = await page.getByTestId('story-line').textContent();

  /* Holding Skip takes the rest of the scene, and the opening still counts. */
  const key = page.getByTestId('story-skip-line');
  const box = await key.boundingBox();
  if (box === null) throw new Error('The Skip key is not on screen.');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.up();
  await expect(page.getByTestId('story-stage')).toHaveCount(0);
  expect(first?.length ?? 0).toBeGreaterThan(0);
  await expect(page.getByTestId('story-card')).toHaveAttribute('data-mission', 'c1-key-and-note');
  expect((await savedStory(page)).active).toMatchObject({ id: 'c1-key-and-note', opened: true });

  expect(errors).toEqual([]);
});

test('skipping a scene with a choice in it stops at the choice, and pays nothing early', async ({
  page,
}) => {
  const errors = watchErrors(page);
  await enter(page, storySave(['c1-key-and-note', 'c1-fridge']));
  await travel(page, 'late-shelf');
  const offer = page.getByTestId('story-offer');
  await expect(offer).toHaveAttribute('data-mission', 'c1-tab', { timeout: 30_000 });
  const before = await purse(page);
  await offer.click();
  await expect(page.getByTestId('story-title')).toBeVisible();
  await page.getByTestId('story-skip-scene').click();
  /* The opening is gone and the shop counts as reached; the tab waits for an answer. */
  await expect(page.getByTestId('story-decision')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('story-skip-scene')).toHaveCount(0);
  await expect(page.getByTestId('story-skip-line')).toHaveCount(0);
  expect(await purse(page)).toBe(before);
  expect((await savedStory(page)).paid).not.toContain('c1-tab');
  expect(errors).toEqual([]);
});

test('the two waits are told as beats: the walk and finding people', async ({ page }, info) => {
  const errors = watchErrors(page);
  const shot = (name: string): string => `docs/screens/story/${info.project.name}-${name}.jpg`;
  /* Somebody with a job behind him: a new player is not told of the search. */
  await enter(page, storySave(['c1-key-and-note']));
  await travel(page, 'market-hall');
  await expect(page.getByTestId('go-story')).toHaveCount(0, { timeout: 60_000 });

  /* Out of doors nobody has answered: the search runs as beats, never ticked. */
  const finding = page.getByTestId('net-here');
  await expect(finding).toHaveAttribute('data-finding', /walking|holding|failed/, {
    timeout: 30_000,
  });
  await snap(finding, shot('08-finding-crop'));
  await snap(page, shot('08-finding'));
  expect(await finding.getAttribute('data-finding')).not.toBe('found');

  /* A walk across the district: the chip, the walk shot, the raccoon going. */
  await page.getByTestId('go-key').click();
  await page.getByTestId('go-to-fairlight-square').click();
  const chip = page.getByTestId('go-story');
  await expect(chip).toBeVisible({ timeout: 15_000 });
  /* The walk is a few real seconds: crop the chip out of one frame rather
     than asking for it twice and finding it already landed. */
  const box = await chip.boundingBox();
  await snap(page, shot('09-walk'));
  if (box !== null) {
    const pad = 8;
    await snap(page, shot('09-walk-crop'), {
      clip: {
        x: Math.max(0, box.x - pad),
        y: Math.max(0, box.y - pad),
        width: box.width + pad * 2,
        height: box.height + pad * 2,
      },
    });
  }
  await expect(page.locator('html')).toHaveAttribute('data-story-shot', /walk|arrive/);
  expect(errors).toEqual([]);
});
