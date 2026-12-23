/**
 * The main action key can be read in every frame while it changes.
 *
 * Its plate eased from ink to gold while its word had already gone dark: the
 * key began as an empty navy square, and on a slow frame stayed one long
 * enough to be photographed (23 December). This
 * draws the key from its own stylesheet in a real browser, changes it, stops
 * its transitions every ten milliseconds and measures the word against
 * whatever lies under it there. No game is drawn.
 */

import { expect, test, type Page } from '@playwright/test';

/** The least a word this size may stand out (WCAG, normal text). */
const READABLE = 4.5;

type Change = 'in reach' | 'across the room' | 'errand on' | 'errand off';

async function drawKey(page: Page): Promise<void> {
  await page.goto('/admin.html');
  await page.evaluate(async () => {
    const at = (path: string): Promise<{ default: Record<string, string> }> => import(path);
    await at('/src/styles/global.css');
    const { default: hud } = await at('/src/hud/hud.module.css');
    document.body.innerHTML = `<div class="${String(hud['hud'])}" data-rm="ink"><div class="${String(hud['actions'])}" style="position:absolute;left:120px;top:200px;width:120px;height:120px"><button type="button" id="key" class="${String(hud['actionButton'])}"><span class="${String(hud['offer'])}"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7l5-3h6l5 3-2 4h-2v9H8v-9H6z"/></svg><span class="${String(hud['offerWord'])}">Slippers on</span></span></button></div></div>`;
    await Promise.all(document.getAnimations().map((one) => one.finished));
  });
}

/** Puts the key as it is before a change, with nothing moving any more. */
async function setBefore(page: Page, change: Change): Promise<void> {
  await page.evaluate(async (what) => {
    const key = document.getElementById('key');
    if (what === 'in reach') key?.setAttribute('data-walking', 'true');
    else key?.removeAttribute('data-walking');
    document.documentElement.toggleAttribute('data-errand', what === 'errand off');
    void getComputedStyle(key as Element).color;
    await Promise.all(document.getAnimations().map((one) => one.finished));
  }, change);
}

/** Makes the change and returns the contrast of the word every ten milliseconds through it. */
function contrastThrough(page: Page, change: Change): Promise<number[]> {
  return page.evaluate((what) => {
    const key = document.getElementById('key') as HTMLElement;
    const word = key.querySelector('span span') as HTMLElement;
    const dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (dot === null) throw new Error('No canvas');
    type Colour = readonly [number, number, number, number];
    const read = (css: string): Colour => {
      dot.clearRect(0, 0, 1, 1);
      dot.fillStyle = css;
      dot.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = dot.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Colour, under: Colour, share = 1): Colour => {
      const a = top[3] * share;
      const mix = (i: 0 | 1 | 2): number => top[i] * a + under[i] * (1 - a);
      return [mix(0), mix(1), mix(2), 1];
    };
    const light = (colour: Colour): number => {
      const one = (i: 0 | 1 | 2): number => {
        const c = colour[i] / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      };
      return one(0) * 0.2126 + one(1) * 0.7152 + one(2) * 0.0722;
    };
    if (what === 'in reach') key.removeAttribute('data-walking');
    else if (what === 'across the room') key.setAttribute('data-walking', 'true');
    else document.documentElement.toggleAttribute('data-errand', what === 'errand on');
    void getComputedStyle(key).color;
    const moving = document.getAnimations();
    for (const one of moving) one.pause();
    const seen: number[] = [];
    for (let t = 0; t <= 300; t += 10) {
      for (const one of moving) one.currentTime = t;
      const [plate, shade] = [getComputedStyle(key), getComputedStyle(key, '::after')];
      const pressed = shade.zIndex === '-1' ? Number(shade.opacity) : 0;
      /* A plate that lets the room through is read against the worst room. */
      const worst = ([0, 255] as const).map((room) => {
        const under = over(
          read(shade.backgroundColor),
          over(read(plate.backgroundColor), [room, room, room, 1]),
          pressed,
        );
        const [a, b] = [light(over(read(getComputedStyle(word).color), under)), light(under)];
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
      seen.push(Math.min(...worst));
    }
    for (const one of moving) one.finish();
    return seen;
  }, change);
}

for (const change of ['in reach', 'across the room', 'errand on', 'errand off'] as const) {
  test(`the main key is read all the way through: ${change}`, async ({ page }) => {
    await drawKey(page);
    await setBefore(page, change);
    const seen = await contrastThrough(page, change);
    expect(Math.min(...seen), seen.map((one) => one.toFixed(1)).join(' ')).toBeGreaterThan(
      READABLE,
    );
  });

  test(`and with a thumb coming off it: ${change}`, async ({ page }) => {
    await drawKey(page);
    await setBefore(page, change);
    await page.hover('#key');
    await page.mouse.down();
    await page.waitForTimeout(300);
    const down = await contrastThrough(page, change);
    await page.mouse.up();
    const up = await contrastThrough(page, change);
    expect(Math.min(...down, ...up)).toBeGreaterThan(READABLE);
  });
}
