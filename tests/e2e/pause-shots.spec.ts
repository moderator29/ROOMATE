/**
 * The pause hub, looked at.
 *
 * The master-prompt audit §11 lists pause among the screens that improve
 * by drawing rather than rebuilding, and names no fault. So this spec does
 * not assume one: it opens the hub at every playing size, measures what a
 * player can actually reach, and takes the shots to look at.
 */

import { expect, test, type Page, type TestInfo } from '@playwright/test';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 150_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

async function pause(page: Page, info: TestInfo): Promise<void> {
  test.skip(info.project.name === 'phone-upright', 'Upright is the rotate prompt, not a layout.');
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
  await page.goto('/#play');
  await expect(page.getByTestId('pause-button')).toBeVisible({ timeout: 60_000 });
  await page.getByTestId('pause-button').click();
  await expect(page.getByTestId('pause-sheet')).toBeVisible({ timeout: 15_000 });
}

test.describe.configure({ timeout: 120_000 });

test.describe('the pause hub', () => {
  test('every key in it is reachable by a thumb', async ({ page }, info) => {
    await pause(page, info);

    /*
     * Measured in one pass in the page rather than one round trip per key.
     * The hub carries about twenty keys over a live 3D scene, and asking
     * Playwright for each box in turn took longer than the whole spec is
     * allowed on a software renderer.
     */
    const keys = await page.evaluate(() => {
      const sheet = document.querySelector('[data-testid="pause-sheet"]');
      if (sheet === null) return null;
      const out: { id: string; height: number }[] = [];
      for (const el of sheet.querySelectorAll('button, a[href]')) {
        const box = el.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) continue;
        out.push({
          id: (el as HTMLElement).dataset['testid'] ?? (el.textContent ?? '?').slice(0, 24),
          height: Math.round(box.height),
        });
      }
      return out;
    });

    expect(keys, 'the sheet was not open').not.toBeNull();
    expect(keys?.length ?? 0, 'found nothing to press, so this guard is asleep').toBeGreaterThan(5);
    expect(
      (keys ?? []).filter((key) => key.height < 44),
      `under the 44 px touch target on ${info.project.name}`,
    ).toEqual([]);
  });

  test('never prints a label with its own words cut off', async ({ page }, info) => {
    await pause(page, info);
    const clipped = await page.evaluate(() => {
      const out: string[] = [];
      const sheet = document.querySelector('[data-testid="pause-sheet"]');
      if (sheet === null) return ['no sheet'];
      for (const el of sheet.querySelectorAll('button, h2, h3, p, span')) {
        if (!(el instanceof HTMLElement)) continue;
        if (el.scrollHeight > el.clientHeight + 1) continue;
        if (el.scrollWidth > el.clientWidth + 1) out.push(el.innerText.slice(0, 40));
      }
      return out;
    });
    expect(clipped, `on ${info.project.name}`).toEqual([]);
  });

  test('shot', async ({ page }, info) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await pause(page, info);
    const size = page.viewportSize();
    await page.screenshot({
      path: `docs/screens/pause/hub-${size?.width ?? 0}x${size?.height ?? 0}.png`,
      animations: 'disabled',
    });
    expect(errors, `console errors on ${info.project.name}`).toEqual([]);
  });
});
