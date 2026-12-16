/**
 * The landscape HUD, edge by edge, at the two phone sizes (wave 53).
 *
 * Shoots flat play, the first tour hint and street play, and checks what
 * a still cannot be trusted to show: no two HUD boxes overlap, nothing sits
 * in the middle of the screen (the room is the game), and no label a player
 * can see ends in an ellipsis.
 */

import { mkdir } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { waitForSceneDrawn } from './helpers/drawn';

const OUT = 'docs/screens/hud-landscape';

function profile(tour: boolean): string {
  return JSON.stringify({
    name: 'Maple',
    characterId: 'boss',
    created: true,
    coinsMinor: 32_000,
    settings: { stickSide: 'left', muted: true },
    welcome: tour
      ? { done: ['hello', 'account', 'character', 'world', 'household'], skipped: false }
      : { done: [], skipped: true },
    coached: true,
  });
}

async function seed(page: Page, tour: boolean): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(profile(tour))});
     window.localStorage.setItem('roomate.front.intro.v1', 'seen');`,
  );
}

async function shoot(page: Page, name: string): Promise<void> {
  const view = page.viewportSize();
  const tag = view === null ? 'unknown' : `${String(view.width)}x${String(view.height)}`;
  await mkdir(OUT, { recursive: true });
  await page.screenshot({ path: `${OUT}/${name}-${tag}.jpg`, type: 'jpeg', quality: 76 });
}

interface Problems {
  readonly overlaps: string[];
  readonly middle: string[];
  readonly ellipses: string[];
}

/** Reads every control and card the HUD draws, and what is wrong with them. */
async function audit(page: Page): Promise<Problems> {
  return page.evaluate(() => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const shown = (node: Element): boolean => {
      const box = node.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) return false;
      /* Ancestors count: a chip inside a faded dock is not on screen. */
      return node.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    };
    const name = (node: Element): string =>
      node.getAttribute('data-testid') ??
      node.getAttribute('aria-label') ??
      (node.textContent ?? '').trim().slice(0, 24);

    /* The HUD's own pieces: its keys and its cards. Speech and nameplates
       ride on the world and are checked against faces, not the edges. */
    const pieces = [
      ...document.querySelectorAll(
        '[data-testid=hud] button, [data-testid=hud-cards] > *, [data-testid=flat-coach] [role=status], [data-testid=play-screen] > button',
      ),
    ].filter(
      (node) =>
        shown(node) &&
        node.closest('[data-testid=speech-layer], [data-testid=nameplates], [role=dialog]') ===
          null,
    );
    /* Outermost only: a key inside a card is the card's business. */
    const tops = pieces.filter(
      (node) => !pieces.some((other) => other !== node && other.contains(node)),
    );

    const overlaps: string[] = [];
    for (let i = 0; i < tops.length; i += 1) {
      for (let j = i + 1; j < tops.length; j += 1) {
        const a = tops[i]?.getBoundingClientRect();
        const b = tops[j]?.getBoundingClientRect();
        if (a === undefined || b === undefined) continue;
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (x > 2 && y > 2)
          overlaps.push(`${name(tops[i] as Element)} x ${name(tops[j] as Element)}`);
      }
    }

    const middle = tops
      .filter((node) => {
        const box = node.getBoundingClientRect();
        return (
          box.right > W / 3 && box.left < (2 * W) / 3 && box.bottom > H / 3 && box.top < (2 * H) / 3
        );
      })
      .map(name);

    const ellipses = [
      ...document.querySelectorAll('[data-testid=hud] *, [data-testid=flat-coach] *'),
    ]
      .filter((node) => {
        if (!shown(node) || node.children.length > 0) return false;
        const style = getComputedStyle(node);
        return style.textOverflow === 'ellipsis' && node.scrollWidth > node.clientWidth + 1;
      })
      .map(name);

    return { overlaps, middle, ellipses };
  });
}

async function ready(page: Page): Promise<void> {
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 240_000 });
  await expect(page.getByTestId('hud-clock')).toBeVisible({ timeout: 240_000 });
  await waitForSceneDrawn(page);
}

test.describe('the landscape HUD', () => {
  test.setTimeout(600_000);

  test('flat play: clear edges, clear middle, whole labels', async ({ page }) => {
    await seed(page, false);
    await page.goto('/#play');
    await ready(page);
    await shoot(page, 'flat-play');
    expect(await audit(page)).toEqual({ overlaps: [], middle: [], ellipses: [] });
  });

  test('the first tour hint sits at the stick', async ({ page }) => {
    await seed(page, true);
    await page.goto('/#play');
    await ready(page);
    const hint = page.getByTestId('flat-coach').getByRole('status');
    await expect(hint).toBeVisible({ timeout: 60_000 });
    await shoot(page, 'flat-tour');
    const box = await hint.boundingBox();
    const view = page.viewportSize();
    expect(box).not.toBeNull();
    if (box !== null && view !== null) {
      /* Small, and in the bottom-left quarter where the left thumb is. */
      expect(box.width).toBeLessThanOrEqual(230);
      expect(box.x + box.width).toBeLessThan(view.width / 2);
      expect(box.y + box.height).toBeGreaterThan(view.height / 2);
    }
    expect(await audit(page)).toEqual({ overlaps: [], middle: [], ellipses: [] });
  });

  test('street play: clear edges, clear middle, whole labels', async ({ page }) => {
    await seed(page, false);
    await page.goto('/?at=corner-shop#play');
    await ready(page);
    await shoot(page, 'street-play');
    expect(await audit(page)).toEqual({ overlaps: [], middle: [], ellipses: [] });
  });

  test('the quest pill: the won moment in gold, the missed one plain', async ({ page }) => {
    await seed(page, false);
    await page.goto('/?debug=1#play');
    await ready(page);
    await expect(page.getByTestId('quest-card')).toBeVisible({ timeout: 60_000 });
    await shoot(page, 'quest-pill');

    /* The debug hook holds each moment for 20 s, not the game's 3.2 s: a
       frame on a loaded machine can take longer than the real hold. */
    for (const kind of ['done', 'missed'] as const) {
      const shown = await page.evaluate((k) => {
        const hook = (window as unknown as { __roomateQuestMoment?: (kind: string) => boolean })
          .__roomateQuestMoment;
        return hook?.(k) ?? false;
      }, kind);
      expect(shown).toBe(true);
      const moment = page.getByTestId('quest-moment');
      await expect(moment).toHaveAttribute('data-kind', kind);
      expect(await audit(page)).toEqual({ overlaps: [], middle: [], ellipses: [] });
      await page.waitForTimeout(1_000);
      await shoot(page, `quest-${kind === 'done' ? 'won' : 'missed'}`);
      /* Past its hold, the moment gives the card back to the quest. */
      await expect(page.getByTestId('quest-card')).toBeVisible({ timeout: 40_000 });
    }
  });
});
