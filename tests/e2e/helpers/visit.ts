/**
 * One player's visit, carried from one test to the next.
 *
 * A reload is half of many proofs, and each load of the flat takes most of a
 * minute on a machine that draws in software. So the first test keeps what
 * the game saved and the next opens the game on it, as a reload does. The
 * two run in order (`test.describe.serial`); the second on its own reads the
 * last visit kept, and says so if there is none.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, type Page } from '@playwright/test';

const file = (name: string): string => join(tmpdir(), `roomate-visit-${name}.json`);

export async function keepVisit(page: Page, name: string): Promise<void> {
  /* Leaving the page is when the flat writes its last save. */
  const saved = await page.evaluate(() => JSON.stringify({ ...window.localStorage }));
  writeFileSync(file(name), saved);
}

export async function openVisit(page: Page, name: string, address = '/#play'): Promise<void> {
  expect(existsSync(file(name)), `the visit "${name}" was kept by the test before this`).toBe(true);
  const saved = readFileSync(file(name), 'utf8');
  await page.addInitScript(
    `if (window.sessionStorage.getItem('visit') === null) {
       window.sessionStorage.setItem('visit', 'open');
       for (const [key, value] of Object.entries(${saved})) window.localStorage.setItem(key, value);
     }`,
  );
  await page.goto(address);
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 90_000 });
}
