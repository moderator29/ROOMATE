/**
 * The game held upright, measured on every main screen.
 *
 * Upright is how the game is played, so a screen that runs off the edge, a
 * key too small for a thumb or two controls on top of each other is a bug
 * here and not a matter of taste. For each screen, at a small phone, a
 * phone and an upright tablet:
 *
 *   - the page is no wider than the window
 *   - every key on show is at least 44 px both ways and wholly on screen
 *   - no two controls of the HUD overlap
 *   - nothing asks the player to turn the phone
 *
 * It chooses its own window sizes, so it runs once, in the upright project.
 */

import { test, expect, type Page } from '@playwright/test';
import { answerAnyBeat } from './helpers/comedy.ts';

const SIZES = [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
] as const;

const SCREENS = [
  'home',
  'create',
  'settings',
  'leaderboard',
  'friends',
  'shop',
  'stats',
  'inventory',
  'wardrobe',
  'map',
  'events',
  'profile',
  'den',
  'mileposts',
  'jar',
  'send',
  'ask',
  'trail',
  'stash',
  'papers',
  'larder',
  'work',
  'life',
  'kerb',
  'forecourt',
  'help',
  'spin',
  'cast',
] as const;

const PROFILE = JSON.stringify({
  name: 'Maple',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 25_000,
  settings: { muted: true, reducedMotion: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

interface Faults {
  readonly overflow: number;
  readonly small: readonly string[];
  readonly off: readonly string[];
  readonly overlaps: readonly string[];
  readonly turn: string | null;
  readonly keys: number;
}

/**
 * Reads the page as a player would see it. A key inside something that
 * scrolls is allowed past that box's edge (it scrolls into view), and one
 * that is hidden, inert or behind another layer is not on show.
 */
async function faults(page: Page): Promise<Faults> {
  return page.evaluate(() => {
    const name = (el: Element): string =>
      el.getAttribute('data-testid') ??
      el.getAttribute('aria-label') ??
      (el.textContent ?? '').trim().slice(0, 24);
    const scrolled = (el: Element): boolean => {
      for (let up = el.parentElement; up !== null; up = up.parentElement) {
        const style = getComputedStyle(up);
        const x = /auto|scroll/u.test(style.overflowX) && up.scrollWidth > up.clientWidth + 1;
        const y = /auto|scroll/u.test(style.overflowY) && up.scrollHeight > up.clientHeight + 1;
        if (x || y) return true;
      }
      return false;
    };
    const shown = [...document.querySelectorAll('button, a[href], [role="button"]')].filter(
      (el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || el.closest('[inert]') !== null) return false;
        if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
        if (getComputedStyle(el).pointerEvents === 'none') return false;
        const x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2));
        const y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
        const hit = document.elementFromPoint(x, y);
        return scrolled(el) || hit === null || el.contains(hit) || hit.contains(el);
      },
    );
    const at = (el: Element): string => {
      const r = el.getBoundingClientRect();
      return `${name(el)} ${String(Math.round(r.width))}x${String(Math.round(r.height))} at ${String(Math.round(r.left))},${String(Math.round(r.top))}`;
    };
    /* A link inside a sentence is text; it has no key drawn round it. */
    const keys = shown.filter((el) => getComputedStyle(el).display !== 'inline');
    const small = keys.filter((el) => {
      /* What a thumb can press: the key, or the invisible reach round it. */
      const r = el.getBoundingClientRect();
      const sizes = ['::before', '::after'].map((part) => {
        const reach = getComputedStyle(el, part);
        if (reach.content === 'none' || reach.position !== 'absolute') return [0, 0];
        return [Number.parseFloat(reach.width) || 0, Number.parseFloat(reach.height) || 0];
      });
      const wide = Math.max(r.width, ...sizes.map(([w]) => w ?? 0));
      const tall = Math.max(r.height, ...sizes.map(([, h]) => h ?? 0));
      return Math.round(wide) < 44 || Math.round(tall) < 44;
    });
    const off = keys.filter((el) => {
      const r = el.getBoundingClientRect();
      const out =
        r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1;
      return out && !scrolled(el);
    });
    const hud = keys.filter((el) => el.closest('[data-testid="play-screen"]') !== null);
    const overlaps: string[] = [];
    hud.forEach((a, i) => {
      for (const b of hud.slice(i + 1)) {
        if (a.contains(b) || b.contains(a)) continue;
        const p = a.getBoundingClientRect();
        const q = b.getBoundingClientRect();
        const w = Math.min(p.right, q.right) - Math.max(p.left, q.left);
        const h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
        /* Round keys on an arc: their boxes may touch at a corner. */
        if (w > 6 && h > 6) overlaps.push(`${at(a)} over ${at(b)}`);
      }
    });
    const words = document.body.innerText;
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      small: small.map(at),
      off: off.map(at),
      overlaps,
      turn:
        /(turn|rotate|flip|hold) (your|the) (phone|device|screen)|sideways|landscape/iu.exec(
          words,
        )?.[0] ?? null,
      keys: keys.length,
    };
  });
}

function check(found: Faults, where: string): void {
  expect.soft(found.overflow, `${where}: wider than the window`).toBeLessThanOrEqual(0);
  expect.soft(found.small, `${where}: keys under 44 px`).toEqual([]);
  expect.soft(found.off, `${where}: keys off the screen`).toEqual([]);
  expect.soft(found.overlaps, `${where}: controls on top of each other`).toEqual([]);
  expect.soft(found.turn, `${where}: asks for the phone to be turned`).toBeNull();
}

async function seed(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)})`,
  );
}

for (const size of SIZES) {
  const label = `${String(size.width)}x${String(size.height)}`;

  test.describe(`upright at ${label}`, () => {
    test.use({ viewport: size, deviceScaleFactor: 1 });
    test.beforeEach(({ page: _page }, info) => {
      test.skip(info.project.name !== 'phone-upright', 'It sets its own sizes.');
    });

    test('every screen fits and every key can be pressed', async ({ page }) => {
      test.setTimeout(600_000);
      await seed(page);
      for (const screen of SCREENS) {
        await page.goto(`/?debug=1#${screen}`);
        await expect(page.locator('button').first()).toBeVisible({ timeout: 90_000 });
        await page.waitForTimeout(1500);
        const found = await faults(page);
        expect.soft(found.keys, `${screen}: has a key on show`).toBeGreaterThan(0);
        check(found, `${screen} ${label}`);
      }
    });

    test('the HUD and its sheets fit', async ({ page }) => {
      test.setTimeout(600_000);
      await seed(page);
      await page.goto('/?debug=1#play');
      await expect(page.getByTestId('pause-button')).toBeVisible({ timeout: 180_000 });
      await answerAnyBeat(page);
      check(await faults(page), `play ${label}`);

      for (const [open, sheet] of [
        ['pause-button', 'pause-sheet'],
        ['phone-key', 'phone'],
      ] as const) {
        await page.getByTestId(open).click({ timeout: 60_000 });
        await expect(page.getByTestId(sheet)).toBeVisible({ timeout: 60_000 });
        await page.waitForTimeout(1500);
        check(await faults(page), `${sheet} ${label}`);
        const box = await page.getByTestId(sheet).boundingBox();
        expect(box, `${sheet} is drawn`).not.toBeNull();
        /* It stands on the bottom edge and leaves the world above it. */
        expect.soft((box?.y ?? 0) / size.height).toBeGreaterThan(0.08);
        expect.soft((box?.y ?? 0) + (box?.height ?? 0)).toBeGreaterThan(size.height - 24);
        /* And the handle pulls it shut. */
        const handle = await page.getByTestId(sheet).getByTestId('sheet-handle').boundingBox();
        expect(handle, `${sheet} has its handle`).not.toBeNull();
        const x = (handle?.x ?? 0) + (handle?.width ?? 0) / 2;
        const y = (handle?.y ?? 0) + (handle?.height ?? 0) / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x, y + size.height * 0.45, { steps: 6 });
        await page.mouse.up();
        await expect(page.getByTestId(sheet)).toBeHidden({ timeout: 30_000 });
      }
    });
  });
}
