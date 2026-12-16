/**
 * Waits until the 3D scene is really on screen, not just mounted.
 *
 * A HUD still taken the moment the clock pill appears can be a blank navy
 * frame: the HUD is up while the room has not drawn yet. This waits on the
 * performance mark 'roomate:first-playable' where the build sets it, and
 * otherwise on the canvas itself: a frame that is one flat colour has not
 * drawn the room, and a frame with real spread across the middle of its
 * pixels has.
 */

import sharp from 'sharp';
import type { Page } from '@playwright/test';

const MARK = 'roomate:first-playable';
/** Mean per-channel spread a drawn room clears and a flat fill does not. */
const DRAWN_SPREAD = 24;

async function marked(page: Page): Promise<boolean> {
  return page.evaluate((name) => performance.getEntriesByName(name).length > 0, MARK);
}

async function spread(page: Page): Promise<number> {
  const shot = await page.locator('canvas').first().screenshot({ type: 'png' });
  /* The middle third only: the HUD lives on the edges and is not the room. */
  const image = sharp(shot);
  const { width = 0, height = 0 } = await image.metadata();
  const middle = {
    left: Math.floor(width / 3),
    top: Math.floor(height / 3),
    width: Math.max(1, Math.floor(width / 3)),
    height: Math.max(1, Math.floor(height / 3)),
  };
  const { channels } = await image.extract(middle).stats();
  const rgb = channels.slice(0, 3);
  return rgb.reduce((sum, channel) => sum + channel.stdev, 0) / rgb.length;
}

export async function waitForSceneDrawn(page: Page, timeoutMs = 240_000): Promise<void> {
  const until = Date.now() + timeoutMs;
  await page.waitForSelector('canvas', { timeout: timeoutMs });
  let last = 0;
  while (Date.now() < until) {
    if (await marked(page)) break;
    last = await spread(page);
    if (last >= DRAWN_SPREAD) break;
    await page.waitForTimeout(2_000);
  }
  if (Date.now() >= until) {
    throw new Error(`The scene never drew: pixel spread ${last.toFixed(1)}.`);
  }
  /* A beat for the frames after the first to settle the light. */
  await page.waitForTimeout(2_000);
}
