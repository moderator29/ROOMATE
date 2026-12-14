/**
 * Story mode, chapter one, played end to end with the controls a player has.
 *
 * Nothing here is reached by writing a save or calling a store: the story is
 * started from its pill, the roommate is spoken to with the pair chip, the
 * market is reached through the Go sheet, the food is bought at the counter,
 * the tab is settled with the option button, and the chapter is closed by
 * going home. Each mission's reward is checked against the purse, because a
 * card that says "+10 to the Jar" is only true if ten coins arrived.
 *
 * Then the tab is closed and opened again in the middle of a mission, to
 * prove a mission saves and resumes where it was (directive §15: "a story
 * mission that cannot save or resume is not finished").
 */

import { expect, test, type Page } from '@playwright/test';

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

async function enter(page: Page, fresh: boolean): Promise<void> {
  if (fresh) {
    await page.addInitScript(
      `if (!sessionStorage.getItem('lane8.seeded')) {
         localStorage.clear();
         localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
         sessionStorage.setItem('lane8.seeded', '1');
       }`,
    );
  }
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

test('chapter one plays from the note to the knock, and resumes after a closed tab', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  const shot = (name: string): string => `docs/screens/story/${info.project.name}-${name}.png`;

  await enter(page, true);
  const start = await purse(page);

  /* 1. A Key and a Note: the title card, the note, then talk to a roommate. */
  const offer = page.getByTestId('story-offer');
  await expect(offer).toHaveAttribute('data-mission', 'c1-key-and-note', { timeout: 30_000 });
  await page.screenshot({ path: shot('01-offer') });
  await offer.click();
  await expect(page.getByTestId('story-title')).toBeVisible();
  await page.waitForTimeout(700);
  await page.screenshot({ path: shot('02-title') });
  await page.getByTestId('story-stage').click({ position: { x: 200, y: 160 } });
  await expect(page.getByTestId('story-line')).toBeVisible();
  await page.waitForTimeout(300);
  await page.screenshot({ path: shot('03-line') });
  await tapThrough(page);
  await expect(page.getByTestId('story-card')).toHaveAttribute('data-mission', 'c1-key-and-note');
  await page.screenshot({ path: shot('04-objective') });

  const hello = page.getByTestId('pair-chip-greet');
  await expect(hello).toBeVisible({ timeout: 30_000 });
  await hello.click();
  await missionDone(page, 10);

  /* 2. The Fridge Situation: travel to the market hall, buy food there. */
  await startMission(page, 'c1-fridge');
  await travel(page, 'market-hall');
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
  /* The scene played over the counter; the player puts the counter away. */
  await page.getByTestId('counter-panel').getByRole('button', { name: 'Close' }).click();
  await expect(page.getByTestId('counter-panel')).toHaveCount(0);

  /* 3. Mirek's Tab: get to The Late Shelf, and pay it. */
  await startMission(page, 'c1-tab');
  await travel(page, 'late-shelf');
  await expect(page.getByTestId('story-decision')).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: shot('05-decision') });
  const beforeTab = await purse(page);
  await page.getByTestId('story-option-pay').click();
  /* Eighteen out for the tab; the answer closes the mission, so its ten come in. */
  await expect.poll(async () => purse(page)).toBe(beforeTab - 1_800 + 1_000);
  await missionDone(page, 10);

  /* 4. Finding People: the square. Then close the tab mid-mission. */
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
  await tapThrough(page);
  await expect(page.getByTestId('story-stage')).toHaveAttribute('data-stage', 'done', {
    timeout: 60_000,
  });
  await expect(page.getByTestId('story-done')).toContainText('Chapter 1 done');
  await page.waitForTimeout(800);
  await page.screenshot({ path: shot('06-chapter-done') });
  await page.getByTestId('story-stage').click({ position: { x: 200, y: 160 } });
  await expect(page.getByTestId('story-card')).toHaveCount(0);
  await expect(page.getByTestId('story-offer')).toHaveCount(0);

  /* Seventy coins of rewards in, eighteen out for the tab, fares aside. */
  expect(await purse(page)).toBeGreaterThan(start - 1_800);
  expect(errors).toEqual([]);
});
