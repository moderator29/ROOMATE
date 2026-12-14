/**
 * The component kit, photographed in every state it owns.
 *
 * `CLAUDE.md` section 6 asks for four states on every control, type no
 * smaller than 14px and a hit area no smaller than 44px. Three of those can
 * be measured and one — the pressed and hovered look — can only be seen, so
 * this spec does both: it forces `:hover` and `:active` on the kit's state
 * matrix through the dev tools protocol, photographs the result, and then
 * measures every control and every line of text on the page.
 *
 * The gallery is a workshop with no route and it is not in the production
 * build's inputs, so nothing here is a player-facing screen. It is the only
 * place where every component is on screen at once, which is what makes it
 * the right place to measure the kit rather than one screen's use of it.
 *
 * No frame rate is claimed: this machine renders in software and has no GPU.
 */

import { mkdir } from 'node:fs/promises';
import { test, expect, type Page, type BrowserContext } from '@playwright/test';

const OUT = 'docs/screens/ui';
const GALLERY = '/src/ui/gallery/index.html';

/** The floors from CLAUDE.md section 6. */
const TEXT_FLOOR_PX = 14;
const TOUCH_FLOOR_PX = 44;

/**
 * The rows worth a picture of their own: the controls, the inputs, the two
 * waits and the failure with a retry on it.
 */
const ROWS = [
  ['buttons', 'Buttons'],
  ['forms', 'Forms'],
  ['waits', 'Waiting and nothing'],
  ['failure', 'When it breaks'],
  ['messages', 'Messages'],
] as const;

/** The rows of the state matrix in `ui/gallery/Gallery.tsx`. */
const STATE_IDS = [
  'button',
  'secondary',
  'icon',
  'chip',
  'choice',
  'menurow',
  'tile',
  'field',
  'toggle',
] as const;

/**
 * Turns on a CSS pseudo-class that no user action can be simulated into.
 *
 * Playwright can hover a control, but it cannot hover nine of them at once
 * and it cannot hold nine of them down, which is exactly what a column of a
 * state matrix needs. Chromium's dev tools protocol can, and it is the same
 * switch the Styles pane's "Toggle element state" tick boxes throw.
 */
async function force(
  context: BrowserContext,
  page: Page,
  selector: string,
  pseudo: readonly string[],
): Promise<void> {
  const cdp = await context.newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  expect(nodeId, `no node for ${selector}`).toBeGreaterThan(0);
  await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [...pseudo] });
}

async function openGallery(page: Page): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => {
    errors.push(error.message);
  });
  await page.goto(GALLERY);
  await page.getByRole('heading', { name: 'Pointer states' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  return errors;
}

/**
 * Lets the page be taller than the window, for one shot only.
 *
 * The workshop is its own scroll container, and a screenshot of an element
 * inside one stops at the bottom of the window: the first state matrix came
 * back with four rows and a field of empty night under them. Nothing a
 * player sees is changed by this — it runs after the measurements and only
 * in the shots.
 */
async function unroll(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const node of document.querySelectorAll<HTMLElement>('[class*="page"]')) {
      node.style.height = 'auto';
      node.style.overflow = 'visible';
    }
    document.documentElement.style.height = 'auto';
    document.body.style.height = 'auto';
  });
}

test.describe('the component kit', () => {
  test.beforeAll(async () => {
    await mkdir(OUT, { recursive: true });
  });

  test('every state, on the controls a player meets most', async ({ page, context }, testInfo) => {
    const size = testInfo.project.name;
    // Upright is not a layout: the rotate card is the only thing it proves,
    // and the kit is only ever drawn on a screen held sideways.
    test.skip(size === 'phone-upright', 'the kit is only drawn in landscape');

    const errors = await openGallery(page);

    for (const id of STATE_IDS) {
      await force(context, page, `[data-testid="st-${id}-hover"]`, ['hover']);
      await force(context, page, `[data-testid="st-${id}-pressed"]`, ['hover', 'active']);
    }

    await unroll(page);
    const matrix = page.locator('section', { has: page.getByText('Pointer states') }).first();
    await matrix.screenshot({ path: `${OUT}/states-${size}.png` });

    // The refused column has to be visibly refused, not merely inert: an
    // opacity of 1 on a disabled control is the bug this lane found on
    // OptionTile, where the only signal was a cursor no phone has.
    for (const id of STATE_IDS) {
      const refused = page.locator(`[data-testid="st-${id}-refused"]`);
      const opacity = await refused.evaluate((node) => {
        const own = Number(getComputedStyle(node).opacity);
        // Field dims its input rather than its wrapper.
        const inner = node.querySelector('input,button');
        const child = inner === null ? 1 : Number(getComputedStyle(inner).opacity);
        return Math.min(own, child);
      });
      expect(opacity, `${id} refused is not visibly refused`).toBeLessThan(1);
    }

    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('the kit, top to bottom', async ({ page }, testInfo) => {
    const size = testInfo.project.name;
    test.skip(size === 'phone-upright', 'the kit is only drawn in landscape');

    const errors = await openGallery(page);
    await unroll(page);
    for (const [name, heading] of ROWS) {
      await page
        .locator('section', { has: page.getByText(heading, { exact: true }) })
        .first()
        .screenshot({ path: `${OUT}/${name}-${size}.png` });
    }
    // Everything above is the kit behaving. Nothing in it may log an error,
    // and the break below is the only one allowed to.
    expect(errors, errors.join('\n')).toEqual([]);

    /*
     * Now break it on purpose. "Every failure has a friendly message and a
     * retry" cannot be proved by a panel that is working, and React writes
     * the thrown error to the console on its way past — which is why this
     * is the last thing the test does.
     */
    const broken = page.locator('section', { has: page.getByText('When it breaks') }).first();
    await page.getByTestId('break-panel').click();
    await page.getByText('That did not load').waitFor();
    await broken.screenshot({ path: `${OUT}/failure-${size}.png` });

    // And the retry has to put it back.
    await page.getByRole('button', { name: 'Try again' }).click();
    await page.getByText('Nothing wrong here yet').waitFor();
  });

  test('type and hit areas clear the floors', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'phone', 'measured once, on the main target');

    await openGallery(page);

    const small = await page.evaluate((floor) => {
      const bad: string[] = [];
      for (const node of document.querySelectorAll('*')) {
        if (!(node instanceof HTMLElement)) continue;
        const text = [...node.childNodes].some(
          (child) => child.nodeType === Node.TEXT_NODE && (child.textContent ?? '').trim() !== '',
        );
        if (!text) continue;
        const size = Number.parseFloat(getComputedStyle(node).fontSize);
        if (size < floor)
          bad.push(`${node.className} ${String(size)}px: ${node.innerText.slice(0, 28)}`);
      }
      return bad;
    }, TEXT_FLOOR_PX);
    expect(small, small.join('\n')).toEqual([]);

    const tight = await page.evaluate((floor) => {
      const bad: string[] = [];
      for (const node of document.querySelectorAll('button,input,[role="switch"]')) {
        const box = node.getBoundingClientRect();
        if (box.width === 0 && box.height === 0) continue;
        if (box.width + 0.5 < floor || box.height + 0.5 < floor) {
          bad.push(
            `${node.className} ${String(Math.round(box.width))}x${String(Math.round(box.height))}`,
          );
        }
      }
      return bad;
    }, TOUCH_FLOOR_PX);
    expect(tight, tight.join('\n')).toEqual([]);
  });
});
