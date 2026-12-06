/**
 * Lane L's proof: the street is alive, and it knows what time it is.
 *
 * The simulation's own half is proved in `packages/sim` — the same seed and
 * the same hour make the same crowd, and a person promoted from the far tier
 * keeps who they are. This is the visible half: the street at four hours of
 * the day, in three skies, at the five sizes in CLAUDE.md section 3, with
 * the lamps off at noon and on at night.
 */

import { test, expect, type Page } from '@playwright/test';

const OUT = 'docs/screens/laneL';

/** The hour, the framing and the sky each shot is of. */
const SHOTS = [
  { file: 'morning', query: 'view=street&hours=8&weather=bright&panel=off' },
  { file: 'midday', query: 'view=street&hours=13&weather=bright&panel=off' },
  { file: 'dusk', query: 'view=street&hours=19.4&weather=overcast&panel=off' },
  { file: 'night', query: 'view=street&hours=22.6&weather=bright&panel=off' },
  { file: 'busiest', query: 'view=crowd&hours=13&weather=bright&panel=off' },
  { file: 'busiest-evening', query: 'view=crowd&hours=18&weather=bright&panel=off' },
  { file: 'rain', query: 'view=street&hours=13&weather=rain&panel=off' },
  /* One with the tool showing: the budget is part of the proof. */
  { file: 'measured', query: 'view=street&hours=13&weather=bright' },
] as const;

function watch(page: Page, errors: string[]): void {
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
}

/** The street needs a moment: the crowd is stepped by the render loop. */
async function settle(page: Page): Promise<void> {
  await expect(page.locator('canvas')).toBeVisible();
  await page.waitForTimeout(1800);
}

test('the street through the day, at five sizes', async ({ page }) => {
  test.setTimeout(180_000);
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  const size = `${viewport.width}x${viewport.height}`;
  const errors: string[] = [];
  watch(page, errors);

  const shots = new Map<string, Buffer>();
  for (const shot of SHOTS) {
    await page.goto(`/world.html?${shot.query}`);
    await settle(page);
    shots.set(shot.file, await page.screenshot({ path: `${OUT}/${shot.file}-${size}.png` }));
  }

  // Two different hours are two different streets, not the same picture
  // twice: the light moves, the lamps come on and the crowd thins out.
  expect(shots.get('midday')?.equals(shots.get('night') ?? Buffer.alloc(0))).toBe(false);
  expect(shots.get('midday')?.equals(shots.get('rain') ?? Buffer.alloc(0))).toBe(false);
  expect(errors).toEqual([]);
});

test('the lamps are out at noon and lit at night', async ({ page }) => {
  const errors: string[] = [];
  watch(page, errors);

  await page.goto('/world.html?view=street&hours=13&weather=bright');
  await settle(page);
  await expect(page.getByTestId('harness-lamps')).toHaveText('off');

  await page.goto('/world.html?view=street&hours=22.6&weather=bright');
  await settle(page);
  await expect(page.getByTestId('harness-lamps')).toContainText('on');

  expect(errors).toEqual([]);
});

test('there are people on the pavement at midday and almost none at four', async ({ page }) => {
  const errors: string[] = [];
  watch(page, errors);

  const outdoors = async (): Promise<number> => {
    // The panel is written by the render loop, so wait for a real sample
    // rather than reading the dash it starts with.
    await expect(page.getByTestId('harness-crowd')).not.toHaveText('—');
    const text = (await page.getByTestId('harness-crowd').textContent()) ?? '';
    const numbers = [...text.matchAll(/(\d+)\s(?:near|mid|far)/g)].map((match) =>
      Number(match[1] ?? 0),
    );
    return numbers.reduce((total, value) => total + value, 0);
  };

  await page.goto('/world.html?view=street&hours=13&weather=bright');
  await settle(page);
  const busy = await outdoors();

  await page.goto('/world.html?view=street&hours=4&weather=bright');
  await settle(page);
  const quiet = await outdoors();

  expect(busy).toBeGreaterThan(8);
  expect(quiet).toBeLessThan(busy / 3);
  expect(errors).toEqual([]);
});
