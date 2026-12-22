/**
 * Opening a panel never moves the game behind it.
 *
 * On 22 December the phone took the focus and the whole game slid 120 pixels
 * to the left: a name tag hung past the right edge, and a hidden box scrolls
 * to what is hidden. The roots are cut now (`overflow: clip`), which cannot
 * scroll whatever a panel does, so this checks the roots and then every
 * panel the HUD opens.
 */

import { expect, test, type Locator, type Page } from '@playwright/test';
import { answerAnyBeat } from './helpers/comedy.ts';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true, quality: 'low', reducedMotion: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

/** Each panel: the presses that open it, and what to press to shut it (Escape if nothing). */
const PANELS: readonly {
  readonly name: string;
  readonly open: readonly string[];
  readonly shut?: string;
}[] = [
  { name: 'the places', open: ['phone-key'] },
  { name: 'Mates', open: ['phone-key', 'phone-place-mates'] },
  { name: 'Messages', open: ['phone-key', 'phone-place-mates', 'tab:messages'] },
  { name: 'Notices', open: ['phone-key', 'phone-place-mates', 'tab:notices'] },
  { name: 'Nosy', open: ['phone-key', 'phone-app-nosy'] },
  { name: 'pause', open: ['pause-button'] },
  { name: 'Go', open: ['go-key'] },
  { name: 'how you are', open: ['hud-status-toggle'], shut: 'hud-status-toggle' },
  { name: 'the objective', open: ['quest-toggle'], shut: 'quest-toggle' },
  { name: 'Actions', open: ['radial-centre'], shut: 'radial-centre' },
  { name: 'reactions', open: ['emote-button'], shut: 'emote-button' },
];

/** A key by its test id, or `tab:<id>` for a section of the open panel. */
function keyOf(page: Page, key: string): Locator {
  return key.startsWith('tab:')
    ? page.locator(`[role="tab"][data-id="${key.slice(4)}"]`)
    : page.getByTestId(key);
}

/** Every box from the page down to the HUD that has been scrolled, and by how much. */
function moved(page: Page): Promise<readonly string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    let box: Element | null = document.querySelector('[data-testid="hud"]');
    for (; box !== null; box = box.parentElement) {
      if (box.scrollLeft !== 0 || box.scrollTop !== 0) {
        found.push(`${box.tagName}#${box.id} ${String(box.scrollLeft)},${String(box.scrollTop)}`);
      }
    }
    return found;
  });
}

test.describe('the game behind a panel', () => {
  test.setTimeout(300_000);
  test.skip(
    ({ viewport }) => viewport?.width !== 390 && viewport?.width !== 844,
    'The two ways a phone is held.',
  );

  test('stays where it is, whichever panel opens', async ({ page }) => {
    await page.addInitScript(
      `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
    );
    await page.goto('/#play');
    await expect(page.getByTestId('hud')).toBeVisible({ timeout: 90_000 });
    await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 60_000 });
    await answerAnyBeat(page);

    /* The roots cannot be scrolled at all, by this panel or one not written yet. */
    const pushed = await page.evaluate(() => {
      const flat = document.querySelector<HTMLElement>('[data-testid="hud"]')?.parentElement;
      const root = document.getElementById('root');
      if (flat === null || flat === undefined || root === null) return null;
      const push = (): readonly number[] => {
        const hangs = document.createElement('div');
        hangs.style.cssText = 'position:absolute;left:150%;top:150%;width:9px;height:9px';
        hangs.tabIndex = -1;
        flat.append(hangs);
        hangs.focus();
        const at = [root, flat].flatMap((box) => [box.scrollLeft, box.scrollTop]);
        hangs.remove();
        return at;
      };
      const cut = push();
      /* The same push at a hidden box, to know this would see it move. */
      flat.style.overflow = 'hidden';
      const hidden = push();
      flat.style.overflow = '';
      flat.scrollTo(0, 0);
      return { cut, hidden };
    });
    expect(pushed?.cut).toEqual([0, 0, 0, 0]);
    expect(pushed?.hidden).not.toEqual([0, 0, 0, 0]);

    const opened: string[] = [];
    for (const { name, open, shut } of PANELS) {
      if ((await page.getByTestId(open[0] ?? '').count()) === 0) continue;
      for (const key of open) await keyOf(page, key).first().dispatchEvent('click');
      await page.waitForTimeout(350);
      expect.soft(await moved(page), `${name} is open`).toEqual([]);
      opened.push(name);
      if (shut === undefined) await page.keyboard.press('Escape');
      else await page.getByTestId(shut).first().dispatchEvent('click');
      await page.waitForTimeout(350);
      expect.soft(await moved(page), `${name} has shut`).toEqual([]);
    }
    expect(opened).toEqual(
      expect.arrayContaining(['the places', 'Messages', 'Nosy', 'pause', 'Go']),
    );
  });
});
