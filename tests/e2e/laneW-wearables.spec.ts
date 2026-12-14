/**
 * A raccoon actually wearing the clothes, and what they cost to draw.
 *
 * Lane W built the fifteen garments on `docs/refs/props/sheet-11-wearables.png`
 * — tee, hooded top, jumper, denim jacket, raincoat, puffer, overalls, apron,
 * hi-vis vest, shorts, jeans, tracksuit bottoms, baseball cap, woolly hat,
 * scarf. A garment that is not on a raccoon is not a garment, so this dresses
 * one and photographs it rather than photographing the clothes on their own.
 *
 * It also measures the thing that actually constrains clothing: **draw
 * calls**. The same flat is shot bare and dressed, and the difference is what
 * a full outfit costs. `docs/FEEL.md` §6 puts the budget at forty.
 *
 * No frame rate is claimed anywhere here: this container has no GPU and
 * renders in software. `docs/GRAPHICS.md` §7 forbids it.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/wearables';

/**
 * What a whole outfit may add to the frame.
 *
 * Twenty-two is what the clothing cost **before** this lane, counted off the
 * code it replaced: the five slots the game could then fill drew eleven
 * meshes — a two-piece cap, three-piece shades, a two-piece chain, two-piece
 * gloves and two slippers — and the flat renders a shadow map, so every mesh
 * that casts is drawn twice. The body slot had no wearable at all and there
 * was no legs slot.
 *
 * So the ceiling is the old maximum. Seven slots now fill, clothing
 * included, and they have to fit inside what five used to cost.
 */
const OUTFIT_BATCH_CEILING = 22;

const PROFILE = {
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 400_000,
  xp: 0,
  settings: { masterVolume: 0, soundVolume: 0, musicVolume: 0, muted: true, reducedMotion: false },
  welcome: { done: [], skipped: true },
  coached: true,
  build: { height: 1, girth: 1 },
};

/**
 * The outfits photographed, each a line of the sheet read onto a raccoon.
 *
 * `full` is the worst case the budget has to survive: every one of the seven
 * slots filled at once. The other three are the sheet's own rows, so each
 * garment on it is seen on a body at least once.
 */
const OUTFITS = [
  { name: 'bare', wear: [] },
  /* The richest outfit the game could draw before this lane: five slots,
     no top and no trousers. Here for the before-and-after. */
  {
    name: 'legacy-five',
    wear: ['flat-cap', 'dark-shades', 'gold-chain', 'rubber-gloves', 'house-slippers'],
  },
  {
    name: 'everyday',
    wear: ['plain-tee', 'jeans-blue', 'baseball-cap', 'wool-scarf', 'house-slippers'],
  },
  {
    name: 'cold-snap',
    wear: ['puffer-coat', 'tracksuit-bottoms', 'wool-beanie', 'rubber-gloves'],
  },
  {
    name: 'working',
    wear: ['hi-vis-vest', 'cotton-shorts', 'flat-cap', 'rubber-gloves', 'house-slippers'],
  },
  {
    name: 'full',
    wear: [
      'hooded-top',
      'jeans-blue',
      'baseball-cap',
      'wool-scarf',
      'dark-shades',
      'rubber-gloves',
      'house-slippers',
    ],
  },
] as const;

/** The rest of the sheet, worn one layer at a time for the close-ups. */
const SHEET_PAIRS = [
  { name: 'jumper-and-shorts', wear: ['wool-jumper', 'cotton-shorts', 'wool-beanie'] },
  { name: 'jacket-and-jeans', wear: ['denim-jacket', 'jeans-blue', 'baseball-cap'] },
  { name: 'raincoat', wear: ['rain-coat', 'tracksuit-bottoms', 'wool-scarf'] },
  { name: 'overalls', wear: ['dungarees', 'cotton-shorts'] },
  /* The apron and the tee both fill the body slot, so the apron is worn on
     its own: one thing per slot is the rule the wardrobe keeps. */
  { name: 'apron', wear: ['rubber-apron', 'jeans-blue', 'wool-scarf'] },
  { name: 'tee-and-shorts', wear: ['plain-tee', 'cotton-shorts', 'wool-scarf'] },
] as const;

/**
 * Which slot each thing photographed here fills.
 *
 * Written out rather than imported: a Playwright spec is compiled on its own
 * and does not resolve the workspace packages. A slot named here that drifts
 * from `packages/content` shows up as a garment in the wrong place in the
 * frame, which is the right way round.
 *
 * The flat works the outfit out from the worn lines itself; the wardrobe's
 * stage reads the profile's own copy, which is written when a player puts
 * something on. A save seeded from outside has to fill both.
 */
const SLOT: Readonly<Record<string, string>> = {
  'plain-tee': 'body',
  'hooded-top': 'body',
  'wool-jumper': 'body',
  'denim-jacket': 'body',
  'rain-coat': 'body',
  'puffer-coat': 'body',
  dungarees: 'body',
  'rubber-apron': 'body',
  'hi-vis-vest': 'body',
  'cotton-shorts': 'legs',
  'jeans-blue': 'legs',
  'tracksuit-bottoms': 'legs',
  'baseball-cap': 'head',
  'wool-beanie': 'head',
  'wool-scarf': 'neck',
  'flat-cap': 'head',
  'dark-shades': 'face',
  'gold-chain': 'neck',
  'rubber-gloves': 'hands',
  'house-slippers': 'feet',
};

function outfitOf(items: readonly string[]): Record<string, string> {
  const outfit: Record<string, string> = {};
  for (const itemId of items) {
    const slot = SLOT[itemId];
    if (slot !== undefined) outfit[slot] = itemId;
  }
  return outfit;
}

/** A worn line in the things store, as `things.ts` persists one. */
function wornLines(items: readonly string[]): string {
  return JSON.stringify({
    items: items.map((itemId, index) => ({
      id: index + 1,
      itemId,
      count: 1,
      place: 'worn',
      acquiredDay: 1,
      paidMinor: 0,
      stacks: false,
    })),
    nextId: items.length + 1,
    placements: [],
  });
}

async function dress(page: Page, items: readonly string[]): Promise<void> {
  const profile = JSON.stringify({ ...PROFILE, outfit: outfitOf(items) });
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(profile)});
     window.localStorage.setItem('roomate.things.v1', ${JSON.stringify(wornLines(items))});`,
  );
}

async function costOf(page: Page): Promise<{ drawCalls: number; triangles: number }> {
  /* The read-out is written each frame behind `?debug=1`; a page that has
     not drawn yet reports nothing, and a nought would pass every budget. */
  await expect
    .poll(
      async () =>
        page.evaluate(
          () =>
            (window.__roomatePerf as unknown as Record<string, number> | undefined)?.drawCalls ?? 0,
        ),
      { timeout: 60_000 },
    )
    .toBeGreaterThan(0);
  return page.evaluate(() => {
    const stats = window.__roomatePerf as unknown as Record<string, number> | undefined;
    return { drawCalls: stats?.drawCalls ?? 0, triangles: stats?.triangles ?? 0 };
  });
}

test('a raccoon wears the sheet, and the flat still fits its budget', async ({ browser }, info) => {
  /* Ten pages of a software-rendered flat, at up to 2880x1640 once the
     device scale factor is applied, on a machine with no GPU. */
  test.setTimeout(1_800_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  const costs: Record<string, { drawCalls: number; triangles: number }> = {};

  for (const outfit of OUTFITS) {
    /* A fresh context per outfit: the save is seeded before the page loads. */
    const context = await browser.newContext({
      ...(info.project.use.viewport ? { viewport: info.project.use.viewport } : {}),
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await dress(page, outfit.wear);

    /* The flat, from the game's own camera: the shot that decides whether a
       garment reads at the distance a player actually plays at. */
    await page.goto('/?debug=1&hour=11#play');
    await page.waitForSelector('canvas', { timeout: 120_000 });
    await page.waitForTimeout(4500);
    await page.screenshot({ path: `${OUT}/flat-${outfit.name}-${size}.png` });
    costs[outfit.name] = await costOf(page);

    /* The wardrobe's stage, which is the same raccoon and the same worn
       models, close enough to see a cuff. */
    await page.goto('/#wardrobe');
    await page.waitForSelector('[data-testid=wardrobe-raccoon]', { timeout: 120_000 });
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `${OUT}/close-${outfit.name}-${size}.png` });

    await context.close();
  }

  await writeFile(`${OUT}/cost-${size}.json`, `${JSON.stringify({ size, ...costs }, null, 2)}\n`);

  const bare = costs['bare']?.drawCalls ?? 0;
  expect(bare, `the flat drew nothing at ${size}`).toBeGreaterThan(0);
  for (const [what, cost] of Object.entries(costs)) {
    expect(cost.drawCalls, `nothing was drawn, ${what}, ${size}`).toBeGreaterThan(0);
    expect(cost.drawCalls - bare, `what the outfit added, ${what}, ${size}`).toBeLessThanOrEqual(
      OUTFIT_BATCH_CEILING,
    );
  }
  expect(errors, `console at ${size}`).toEqual([]);
});

test('every garment on the sheet is seen on a body', async ({ browser }, info) => {
  test.setTimeout(1_800_000);
  const size = `${info.project.use.viewport?.width ?? 0}x${info.project.use.viewport?.height ?? 0}`;
  /* The close-ups are the same at every size; one pass is the proof. */
  test.skip(size !== '844x390', 'the garment close-ups are shot once, at phone landscape');
  await mkdir(OUT, { recursive: true });

  const errors: string[] = [];
  for (const outfit of SHEET_PAIRS) {
    const context = await browser.newContext({
      ...(info.project.use.viewport ? { viewport: info.project.use.viewport } : {}),
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await dress(page, outfit.wear);
    await page.goto('/#wardrobe');
    await page.waitForSelector('[data-testid=wardrobe-raccoon]', { timeout: 120_000 });
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `${OUT}/close-${outfit.name}-${size}.png` });
    await context.close();
  }
  expect(errors, 'console during the garment close-ups').toEqual([]);
});
