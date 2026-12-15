/**
 * Indoors, the frame is the room: measured, not described.
 *
 * The founder's direction is that a bedroom shot frames the bedroom. Lane
 * 3's earlier shots still showed the facade down a quarter of the phone
 * frame. `roomShare` (debug only) casts a grid of rays from the lens and
 * reports the share that goes into the room the player is in, so this reads
 * how much of each playing size is the room, in bed and standing beside it.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/camera';
const JPEG = { type: 'jpeg', quality: 72 } as const;
/** Most of the frame is the room; the rest is its own far wall tops and the sky over them. */
const ROOM_SHARE = 0.8;

async function share(page: Page): Promise<number> {
  return page.evaluate(() => {
    const s = window.__roomatePerf as { roomShare?: number } | undefined;
    return s?.roomShare ?? -1;
  });
}

for (const [name, url] of [
  ['in-bed', '/?room&debug=1&rest=bed-a&anim=lie&settled'],
  ['by-the-bed', '/?room&debug=1&rest=bed-a&anim=lie'],
] as const) {
  test(`the bedroom fills the frame: ${name}`, async ({ page }, info) => {
    test.skip(info.project.name === 'phone-upright', 'Upright is only the rotate card.');
    test.setTimeout(240_000);
    await mkdir(OUT, { recursive: true });
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url);
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await expect.poll(() => share(page), { timeout: 120_000 }).toBeGreaterThanOrEqual(0);
    /* Past the camera's glide into the room. */
    await page.waitForTimeout(4000);
    const measured = await share(page);
    await page.screenshot({ path: `${OUT}/room-frame-${name}-${info.project.name}.jpg`, ...JPEG });
    expect(measured, `room share at ${info.project.name}`).toBeGreaterThanOrEqual(ROOM_SHARE);
    expect(errors, errors.join('\n')).toEqual([]);
  });
}
