/**
 * The flat clean and the flat dirty, at every playing size, side by side.
 *
 * Lane M built the fifteen mess and damage states of
 * `docs/refs/props/sheet-13-mess-damage.png` and keyed ten of them to the
 * household's cleanliness. The proof that it works is not a passing test:
 * it is the same room, the same camera, one shot with `?mess=100` and one
 * with `?mess=0&faults`, laid next to each other so the difference is the
 * only thing in the picture.
 *
 * It also records what the mess costs. `docs/GRAPHICS.md` §7 forbids
 * claiming a frame rate from this container, which renders in software and
 * has no GPU, so draw calls and triangles are what is measured — the clean
 * flat first, then the filthy one, in the same browser at the same size.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import sharp from 'sharp';

const OUT = 'docs/screens/mess';

/** The whole flat from the dollhouse end of the zoom. */
const WIDE = 'zoom=wide&focus=6,4.4';
/** The hall and living room: the trail in, the spill, the split arm. */
const CLOSE = 'focus=2.4,3.2&distance=8';
/** The working end: the hob, the bin, the laundry, the basin, the chair. */
const SERVICE = 'focus=9.8,4.4&distance=9';

interface Cost {
  readonly drawCalls: number;
  readonly triangles: number;
}

/**
 * Load a framing, let it settle, and read what it costs.
 *
 * The counter is read over a second and a half and the highest reading
 * kept, rather than whichever frame happened to be last. The flat's
 * cutaway dissolves geometry in and out as the camera eases in, so a
 * single sample lands anywhere in a four-call band and a clean flat can
 * read lower than itself from one run to the next. The peak is the stable
 * number, and it is the one that matters: it is what the phone has to
 * draw at the worst moment.
 */
async function shoot(page: Page, query: string): Promise<Cost> {
  await page.goto(`/?debug=1&room&${query}`);
  await expect(page.getByTestId('house-scene')).toBeVisible({ timeout: 60_000 });
  // The camera eases in and the scene's own life settles.
  await page.waitForTimeout(3500);
  return page.evaluate(async () => {
    const read = (): Cost => {
      const stats = window.__roomatePerf as unknown as Record<string, number> | undefined;
      return { drawCalls: stats?.drawCalls ?? 0, triangles: stats?.triangles ?? 0 };
    };
    let peak = read();
    for (let i = 0; i < 30; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      const now = read();
      if (now.drawCalls > peak.drawCalls) peak = now;
    }
    return peak;
  });
}

/** Height of the strip the two frames are labelled in, in pixels. */
const LABEL = 34;

/**
 * Two frames pinned next to each other, labelled, so the pair is one file.
 *
 * Composed with sharp rather than by laying the pair out in the browser and
 * photographing that. On a tablet at twice the device ratio, the sheet is
 * 4,720 pixels across, and asking a software renderer with no GPU to paint
 * it timed the whole spec out.
 */
async function compare(clean: Buffer, dirty: Buffer, path: string): Promise<void> {
  const { width = 0, height = 0 } = await sharp(clean).metadata();
  const label = Buffer.from(
    `<svg width="${String(width * 2)}" height="${String(LABEL)}">` +
      `<rect width="100%" height="100%" fill="#1d241c"/>` +
      `<text x="${String(width / 2)}" y="23" fill="#f4f2e9" font-family="sans-serif" ` +
      `font-size="15" font-weight="600" text-anchor="middle">Clean</text>` +
      `<text x="${String(width * 1.5)}" y="23" fill="#f4f2e9" font-family="sans-serif" ` +
      `font-size="15" font-weight="600" text-anchor="middle">Neglected</text></svg>`,
  );
  await sharp({
    create: {
      width: width * 2,
      height: height + LABEL,
      channels: 4,
      background: { r: 29, g: 36, b: 28, alpha: 1 },
    },
  })
    .composite([
      { input: label, top: 0, left: 0 },
      { input: clean, top: LABEL, left: 0 },
      { input: dirty, top: LABEL, left: width },
    ])
    .png()
    .toFile(path);
}

test('the flat, clean and neglected', async ({ page }, info) => {
  test.setTimeout(600_000);
  const view = page.viewportSize();
  if (!view) throw new Error('This spec needs a fixed viewport.');
  const size = `${String(view.width)}x${String(view.height)}`;
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const cleanCost = await shoot(page, `${WIDE}&mess=100`);
  const cleanWide = await page.screenshot({ path: `${OUT}/clean-wide-${size}.png` });
  const dirtyCost = await shoot(page, `${WIDE}&mess=0&faults`);
  const dirtyWide = await page.screenshot({ path: `${OUT}/dirty-wide-${size}.png` });

  await shoot(page, `${CLOSE}&mess=100`);
  const cleanClose = await page.screenshot({ path: `${OUT}/clean-close-${size}.png` });
  await shoot(page, `${CLOSE}&mess=0&faults`);
  const dirtyClose = await page.screenshot({ path: `${OUT}/dirty-close-${size}.png` });

  await shoot(page, `${SERVICE}&mess=100`);
  const cleanService = await page.screenshot({ path: `${OUT}/clean-service-${size}.png` });
  await shoot(page, `${SERVICE}&mess=0&faults`);
  const dirtyService = await page.screenshot({ path: `${OUT}/dirty-service-${size}.png` });

  await compare(cleanWide, dirtyWide, `${OUT}/wide-${size}.png`);
  await compare(cleanClose, dirtyClose, `${OUT}/close-${size}.png`);
  await compare(cleanService, dirtyService, `${OUT}/service-${size}.png`);

  await writeFile(
    `${OUT}/cost-${size}.json`,
    `${JSON.stringify({ size, clean: cleanCost, dirty: dirtyCost }, null, 2)}\n`,
  );

  await info.attach('cost', {
    body: JSON.stringify({ clean: cleanCost, dirty: dirtyCost }),
    contentType: 'application/json',
  });

  expect(errors, `console errors: ${errors.join(' | ')}`).toEqual([]);
  // The promise this lane made: the mess may cost the flat two draw calls
  // and no more. It is counted exactly, without a browser, in
  // `apps/client/src/scene/props/mess.test.ts`; this is the same claim
  // measured in the renderer that actually draws it.
  expect(dirtyCost.drawCalls).toBeLessThanOrEqual(cleanCost.drawCalls + 2);
});
