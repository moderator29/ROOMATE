/**
 * The landing, at the widths people arrive with: nothing is wider than the
 * screen, nothing rests under the dock, the gold key can be read, the day
 * can be driven from the keyboard, and Play opens the game.
 */

import sharp from 'sharp';
import { expect, test, type Page } from '@playwright/test';

/* This file sets its own sizes, so one project is enough. */
test.beforeEach(({ page: _page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one project covers every width');
});

const SIZES = [
  [360, 740],
  [390, 844],
  [820, 1180],
  [844, 390],
  [1180, 820],
  [1440, 900],
  [1920, 1080],
] as const;

async function open(page: Page): Promise<string[]> {
  const said: string[] = [];
  page.on('pageerror', (error) => said.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') said.push(message.text());
  });
  /* The hero greets by the visitor's hour: these visitors all come at breakfast. */
  await page.clock.setFixedTime(new Date(2026, 11, 22, 8, 0));
  await page.goto('/');
  await page.locator('#s-final').waitFor({ state: 'attached', timeout: 60_000 });
  return said;
}

/** Text, keys and fields whose box is inside the dock's right now. */
async function underDock(page: Page, id: string): Promise<string[]> {
  return page.evaluate((id) => {
    const dock = document.querySelector('[data-testid="site-dock"]');
    if (dock === null) return ['no dock'];
    const bar = dock.getBoundingClientRect();
    const own = document.querySelectorAll(
      ['p', 'button', 'a', 'input', 'h2', 'h3'].map((tag) => `#${id} ${tag}`).join(),
    );
    return [...own]
      .filter((node) => {
        const box = node.getBoundingClientRect();
        return (
          node.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
          box.width > 1 &&
          box.bottom > bar.top + 1 &&
          box.top < bar.bottom &&
          box.right > bar.left &&
          box.left < bar.right
        );
      })
      .map((node) => `${node.tagName} ${node.textContent.slice(0, 40)}`);
  }, id);
}

for (const [width, height] of SIZES) {
  test(`fits ${String(width)}x${String(height)} and stays clear of the dock`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    const said = await open(page);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBe(width);

    /* Each one-screen scene as it is arrived at, and the foot of every section. */
    const ids = await page
      .locator('main > section')
      .evaluateAll((all) =>
        all.map((one) => ({ id: one.id, scene: one.querySelector('[data-scene]') !== null })),
      );
    expect(ids.length).toBeGreaterThanOrEqual(11);
    /* The dock slides in from under the screen, once. */
    await page.waitForTimeout(1_600);
    /*
     * On a phone held upright a section ends where its words do, and the next
     * one comes up under them: room for the dock at every foot was a tenth of
     * the page with nothing on it. What is arrived at is clear of the dock,
     * and so is the foot of the page, which cannot be scrolled any further.
     */
    const phone = width < 700 && height > width;
    for (const { id, scene } of ids) {
      const places = [...(scene ? ['start'] : []), ...(phone ? [] : ['end'])];
      for (const at of places) {
        await page.evaluate(
          ([id, at]) => {
            const section = document.getElementById(id ?? '');
            if (section === null) return;
            const box = section.getBoundingClientRect();
            const top = box.top + window.scrollY;
            const end = Math.max(top, top + box.height - window.innerHeight);
            window.scrollTo({ top: at === 'start' ? top : end, behavior: 'instant' });
          },
          [id, at],
        );
        /* The dock takes one calm transition to grow or shrink. */
        await page.waitForTimeout(700);
        /* On a phone what is under the scene is still to come, not hidden. */
        const what = phone ? `${id} [data-scene]` : id;
        expect.soft(await underDock(page, what), `${id} ${at}`).toEqual([]);
      }
    }
    await page.evaluate(() => {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
    });
    await page.waitForTimeout(700);
    expect.soft(await underDock(page, 'root footer'), 'the foot of the page').toEqual([]);
    expect(said).toEqual([]);
  });
}

for (const [width, height] of [
  [360, 740],
  [390, 844],
] as const) {
  test(`every key and field can be brought clear of the dock at ${String(width)}x${String(height)}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    await page.waitForTimeout(1_600);
    const stuck = await page.evaluate(async () => {
      const dock = document.querySelector('[data-testid="site-dock"]');
      if (dock === null) return ['no dock'];
      const drawn = (): Promise<void> =>
        new Promise((done) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              done();
            });
          });
        });
      const left: string[] = [];
      const controls = document.querySelectorAll<HTMLElement>(
        'main button, main a, main input, footer button, footer a',
      );
      for (const one of controls) {
        const page = one.getBoundingClientRect().top + window.scrollY;
        let clear = false;
        let met = false;
        /* Slowly past it, as a thumb would: pinned scenes only show theirs part of the way. */
        for (let at = page - 700; at <= page + 100 && !clear; at += 120) {
          window.scrollTo({ top: at, behavior: 'instant' });
          await drawn();
          const box = one.getBoundingClientRect();
          if (box.width < 2 || !one.checkVisibility({ visibilityProperty: true })) continue;
          met = true;
          clear = box.top >= 0 && box.bottom <= dock.getBoundingClientRect().top;
        }
        if (met && !clear) left.push(`${one.tagName} ${one.textContent.slice(0, 40)}`);
      }
      return left;
    });
    expect(stuck).toEqual([]);
  });
}

test('the gold key reads at 4.5 to 1 or better', async ({ page }) => {
  await open(page);
  const ratio = await page.getByTestId('site-hero-play').evaluate((key) => {
    const light = (css: string): number => {
      const [r = 0, g = 0, b = 0] = (css.match(/[\d.]+/g) ?? []).map((part) => {
        const c = Number(part) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const style = getComputedStyle(key);
    const [a, b] = [light(style.color), light(style.backgroundColor)];
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
  expect(ratio).toBeGreaterThan(4.5);
});

/** WCAG luminance of one sRGB pixel. */
function light(r: number, g: number, b: number): number {
  const linear = (value: number): number => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

for (const [width, height] of [
  [390, 844],
  [1180, 820],
  [1440, 900],
] as const) {
  test(`the news reads at 4.5 to 1 under its own lamps at ${String(width)}x${String(height)}`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height });
    await open(page);
    /* A phone stops at three floors. */
    const landings = page.locator('#s-news li:has(h3):visible');
    const floors = width < 700 ? 3 : 4;
    expect(await landings.count()).toBe(floors);
    for (let floor = 0; floor < floors; floor += 1) {
      const landing = landings.nth(floor);
      await landing.evaluate((node) => {
        const top = node.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top - window.innerHeight * 0.15, behavior: 'instant' });
      });
      /* The lamp comes on as the landing is reached. */
      await page.waitForTimeout(1_500);
      const words = await landing.evaluate((node) =>
        [...node.querySelectorAll('h3, time, p')]
          .filter((one) => one.closest('[aria-hidden]') === null)
          .map((one) => {
            const range = document.createRange();
            range.selectNodeContents(one);
            const { left, top, width, height } = range.getBoundingClientRect();
            return {
              said: one.textContent,
              colour: getComputedStyle(one).color,
              box: { left, top, width, height },
            };
          }),
      );
      expect(words.length).toBeGreaterThan(2);
      const hide = await page.addStyleTag({
        content:
          '#s-news li * { color: transparent !important; transition: none !important } #s-news li p svg { visibility: hidden }',
      });
      await page.waitForTimeout(300);
      const wall = sharp(await page.screenshot({ scale: 'css' }));
      await hide.evaluate((node) => {
        (node as HTMLElement).remove();
      });
      for (const { said, colour, box } of words) {
        const { data, info } = await wall
          .clone()
          .extract({
            left: Math.round(box.left),
            top: Math.round(box.top),
            width: Math.round(box.width),
            height: Math.round(box.height),
          })
          .removeAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        const [r = 0, g = 0, b = 0] = (colour.match(/[\d.]+/g) ?? []).map(Number);
        const type = light(r, g, b);
        let worst = Infinity;
        for (let at = 0; at < data.length; at += info.channels) {
          const behind = light(data[at] ?? 0, data[at + 1] ?? 0, data[at + 2] ?? 0);
          worst = Math.min(
            worst,
            (Math.max(type, behind) + 0.05) / (Math.min(type, behind) + 0.05),
          );
        }
        expect.soft(worst, `${String(floor)}: ${said}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
}

test('there is never more than one gold Play on the screen', async ({ page }) => {
  await open(page);
  const gold = page.locator('a[href^="/play#"]');
  const seen = async (): Promise<number> => {
    /* The dock's key takes one calm transition to come and go. */
    await page.waitForTimeout(900);
    return gold.evaluateAll(
      (keys) =>
        keys.filter((key) => {
          const box = key.getBoundingClientRect();
          const on = box.width > 0 && box.bottom > 0 && box.top < window.innerHeight;
          /* `--site-gold`, whatever the key says on it. */
          const slab = getComputedStyle(key).backgroundColor;
          return (
            on &&
            slab === 'rgb(255, 192, 46)' &&
            key.closest('[inert]') === null &&
            key.checkVisibility({ opacityProperty: true, visibilityProperty: true })
          );
        }).length,
    );
  };
  expect(await seen()).toBe(1);
  for (const id of ['s-day', 's-world', 's-news']) {
    await page.locator(`#${id}`).evaluate((node) => {
      node.scrollIntoView({ behavior: 'instant' });
    });
    expect(await seen(), id).toBe(1);
  }
  /* The last door, open: its own key is up and the dock's has gone. */
  await page.locator('#s-final [data-scene]').evaluate((node) => {
    const run = node.parentElement ?? node;
    const box = run.getBoundingClientRect();
    window.scrollTo({ top: box.bottom + window.scrollY - window.innerHeight, behavior: 'instant' });
  });
  expect(await seen()).toBe(1);
});

for (const [width, height] of [
  [390, 844],
  [844, 390],
  [1440, 900],
] as const) {
  test(`the last door opens on its own line at ${String(width)}x${String(height)}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    await page.locator('#s-final [data-scene]').evaluate((node) => {
      const run = node.parentElement ?? node;
      const foot = run.getBoundingClientRect().bottom + window.scrollY;
      window.scrollTo({ top: foot - window.innerHeight, behavior: 'instant' });
    });
    await page.waitForTimeout(600);
    const title = await page.locator('#final-title').boundingBox();
    if (title === null) throw new Error('the last door has no line');
    expect(title.x).toBeGreaterThan(0);
    expect(title.y).toBeGreaterThan(0);
    expect(title.x + title.width).toBeLessThan(width);
    expect(Math.abs(title.x + title.width / 2 - width / 2)).toBeLessThan(width * 0.06);
  });
}

test('the calendar tears itself, and stops when it is touched', async ({ page }) => {
  await open(page);
  const calendar = page.getByTestId('site-calendar');
  const day = (): Promise<string> =>
    calendar.locator('span[aria-hidden="false"] > span').nth(1).innerText();
  await calendar.scrollIntoViewIfNeeded();
  await expect.poll(day, { timeout: 15_000 }).toBe('3');
  await calendar.click();
  await page.waitForTimeout(1_200);
  const held = await day();
  await page.waitForTimeout(6_000);
  expect(await day()).toBe(held);
});

test('with less motion the calendar waits to be asked', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const calendar = page.getByTestId('site-calendar');
  await calendar.scrollIntoViewIfNeeded();
  await page.waitForTimeout(6_000);
  await expect(calendar.locator('span[aria-hidden="false"] > span').nth(1)).toHaveText('1');
});

test('coming back tomorrow names no coins, on any page of the calendar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const section = page.locator('#s-tomorrow');
  const calendar = page.getByTestId('site-calendar');
  const seen: string[] = [];
  /* Eight pages, torn off by hand, and the ninth press hangs a new block. */
  for (let sheet = 0; sheet < 8; sheet += 1) {
    const top = calendar.locator('span[aria-hidden="false"]');
    await expect(top).toBeVisible();
    seen.push((await top.innerText()).replace(/\s+/g, ' '));
    await calendar.click();
  }
  expect(new Set(seen).size).toBe(8);
  expect(await section.innerHTML()).not.toMatch(/coin/i);
});

test('the day can be driven from the keyboard', async ({ page }) => {
  await open(page);
  const dial = page.getByTestId('site-dial');
  await dial.focus();
  await page.keyboard.press('ArrowRight');
  await expect(dial).toHaveAttribute('aria-valuetext', /07:30, The flat/);
  await page.keyboard.press('ArrowLeft');
  await expect(dial).toHaveAttribute('aria-valuetext', /07:00, Good morning/);
  await page.keyboard.press('End');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(5_000);
  await expect(dial).toHaveAttribute('aria-valuetext', /07:00, Move in/);
});

test('a touch unfolds the day on a tablet, and the next one uses it', async ({ browser }) => {
  const tablet = await browser.newContext({
    viewport: { width: 1180, height: 820 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await tablet.newPage();
  await open(page);
  const dock = page.getByTestId('site-dock');
  const folded = (): Promise<boolean> =>
    dock.evaluate((node) => /0px 0px 0px [1-9]/.test(getComputedStyle(node).clipPath));
  await expect.poll(folded).toBe(true);
  await page.getByTestId('site-dock-menu').tap();
  await expect.poll(folded).toBe(false);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByTestId('site-dock-menu').tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  await tablet.close();
});

test('the fridge opens, the pot goes, and the fridge shuts', async ({ page }) => {
  const said = await open(page);
  const key = page.getByTestId('site-fridge');
  const inside = page.getByRole('group', { name: 'Inside the fridge' });
  await expect(key).toHaveAccessibleName('Open the fridge');
  await key.focus();
  await page.keyboard.press('Enter');
  await expect(inside.getByText('Yours')).toBeVisible();
  /* The label is left to be read before anybody takes the pot. */
  await expect(inside.getByText('It was like this when I got here.')).toBeVisible({
    timeout: 15_000,
  });
  await expect(inside.getByText('Yours')).toHaveCount(0);
  await expect(key).toHaveAccessibleName('Close the fridge');
  await key.click();
  await expect(key).toHaveAttribute('aria-expanded', 'false');
  /* What was taken stays taken. */
  await key.click();
  await expect(inside.getByText('Yours')).toHaveCount(0);
  expect(said).toEqual([]);
});

test('with less motion the whole rota is there, crossed out and noted', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const notes = page.locator('#s-day li > p:last-child');
  await expect(notes).toHaveCount(4);
  for (const note of await notes.all()) await expect(note).toHaveCSS('opacity', '1');
});

test('Play opens the game', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  await page.getByTestId('site-hero-play').click();
  await expect(page.getByTestId('site-curtain')).toBeVisible();
  await expect(page).toHaveURL(/\/play/, { timeout: 90_000 });
  await expect(page.getByTestId('site-hero')).toHaveCount(0);
});

for (const { width, height } of [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 820, height: 1180 },
  { width: 1180, height: 820 },
  { width: 1440, height: 900 },
]) {
  test(`rent day: nobody pays, and it is you, at ${String(width)}x${String(height)}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const scene = page.locator('#s-together');
    await scene.waitFor({ state: 'attached' });
    await scene.evaluate((node) => {
      node.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    const bill = page.getByTestId('site-rent-share');
    await expect(bill).toContainText('240');
    let left = 5;
    for (const id of ['freeloader', 'boss', 'billpayer', 'bosslady']) {
      const friend = page.getByTestId(`site-rent-${id}`);
      // On his head: they stand in front of one another.
      const box = await friend.boundingBox();
      if (box === null) throw new Error('nobody there');
      await friend.click({ position: { x: box.width / 2, y: box.height * 0.16 } });
      await expect(friend).toHaveAttribute('aria-pressed', 'true');
      left -= 1;
      await expect(bill).toContainText(String(1200 / left));
    }
    const invite = page.getByTestId('site-together-create');
    await expect(invite).toBeVisible();
    // What is said never lies on the bill.
    const said = await scene.getByRole('status').boundingBox();
    const paper = await bill.boundingBox();
    if (said === null || paper === null) throw new Error('nothing to measure');
    expect(said.y + said.height).toBeLessThanOrEqual(paper.y);
    // From the top, without looking for it.
    await page.getByTestId('site-together-again').click();
    await expect(bill).toContainText('240');
    await expect(invite).toBeHidden();
  });
}

test('rent day by keyboard, with less motion: the excuse is said, then the shrug, then the Landlord', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const scene = page.locator('#s-together');
  await scene.waitFor({ state: 'attached' });
  await scene.evaluate((node) => {
    node.scrollIntoView({ behavior: 'instant', block: 'start' });
  });
  const said = scene.getByRole('status');
  const boss = scene.getByRole('button', { name: 'The Boss', exact: true });
  await boss.focus();
  const top = async (): Promise<number> => (await boss.boundingBox())?.y ?? 0;
  const standing = await top();
  await page.keyboard.press('Enter');
  await expect(said).toContainText('Send me an invoice');
  await expect(said).toContainText('300 coins each');
  // He is seen to shrug before he is gone.
  expect(await top()).toBeCloseTo(standing, 0);
  await expect.poll(top).toBeGreaterThan(standing + 50);
  for (const name of ['The Boss Lady', 'The Freeloader', 'The Bill-Payer']) {
    await scene.getByRole('button', { name, exact: true }).focus();
    await page.keyboard.press('Enter');
  }
  await expect(said).toContainText('I am resting');
  await expect(said).toContainText('It is always you');
  await scene.getByRole('button', { name: 'Ask them again' }).focus();
  await page.keyboard.press('Enter');
  await expect(scene.getByRole('button', { name: 'The Boss Lady', exact: true })).toBeFocused();
  await expect(said).toContainText('Tap a flatmate');
});

for (const { width, height } of [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
]) {
  test(`the shop run: walking wins, hurrying costs the eggs, at ${String(width)}x${String(height)}`, async ({
    page,
  }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const scene = page.locator('#s-race');
    await scene.waitFor({ state: 'attached' });
    const arrive = (): Promise<void> =>
      scene.evaluate((node) => {
        node.scrollIntoView({ behavior: 'instant', block: 'start' });
      });
    await arrive();
    const said = scene.getByRole('status');
    const street = page.getByTestId('site-race');
    /* Nobody touches anything: he gets there, with all of it. */
    await expect(street).toHaveAttribute('data-phase', 'walk', { timeout: 30_000 });
    await expect(said).toContainText('Walked. 0:14. All the eggs.', { timeout: 60_000 });
    await expect(said).toContainText('Slow is smooth. Smooth is fast.');

    await page.getByTestId('site-race-again').click();
    const key = page.getByTestId('site-race-hurry');
    await key.focus();
    await page.keyboard.down('Space');
    await expect(street).toHaveAttribute('data-phase', 'run');
    await expect(street).toHaveAttribute('data-phase', 'fall', { timeout: 20_000 });
    await page.keyboard.up('Space');
    await expect(said).toContainText('No eggs.', { timeout: 90_000 });
    await expect(said).toContainText('never smooth!');
    await expect(scene.getByRole('heading')).toContainText('Slow is smooth.');
    /* The thumb that hurried him is not down for the next race. */
    await page.getByTestId('site-race-again').click();
    await expect(street).toHaveAttribute('data-phase', 'walk');
  });
}

test('the shop run lets a scroll through, starting on its key', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const key = page.getByTestId('site-race-hurry');
  await key.waitFor({ state: 'attached' });
  expect(await key.evaluate((node) => getComputedStyle(node).touchAction)).toBe('pan-y');
});

for (const { width, height } of [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
]) {
  test(`the file: a page for each, one for you, at ${String(width)}x${String(height)}`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const scene = page.locator('#s-characters');
    await scene.waitFor({ state: 'attached' });
    await scene.evaluate((node) => {
      node.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    const sheet = page.getByTestId('site-file-page');
    await expect(sheet).toContainText('The Freeloader');
    /* The pages and the dock glide in. Pressed in that instant, the tool moves the page itself. */
    await page.waitForTimeout(1_200);
    const arrived = await page.evaluate(() => window.scrollY);
    /* Somebody to be, picked and kept. */
    await page.getByTestId('site-character-move-in').click();
    await expect(page.getByTestId('account-scrim')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('account-scrim')).toBeHidden();
    await expect(page.getByTestId('site-character-move-in')).toContainText('This is you now');

    /* The sign-up card came and went, and he is where he was. */
    expect(await page.evaluate(() => window.scrollY)).toBe(arrived);

    /* A page goes with a pull, and comes back with an arrow. */
    const box = await sheet.boundingBox();
    if (box === null) throw new Error('no page to pull');
    const y = box.y + box.height * 0.62;
    await page.mouse.move(box.x + box.width * 0.8, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.3, y, { steps: 6 });
    await page.mouse.up();
    await expect(sheet).toContainText('The Boss');
    await sheet.press('ArrowLeft');
    await expect(sheet).toContainText('The Freeloader');
    await expect(sheet).toContainText('This is you now');

    /* On every page the stamp lands clear of every word. */
    const next = page.getByTestId('site-file-next');
    while (await next.isEnabled()) {
      await page.waitForTimeout(1_000);
      const covered = await sheet.evaluate((node) => {
        const stamp = node.querySelector('[data-stamp]')?.getBoundingClientRect();
        if (stamp === undefined) return ['no stamp'];
        const words = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        const under: string[] = [];
        for (let one = words.nextNode(); one !== null; one = words.nextNode()) {
          if (one.parentElement?.hasAttribute('data-stamp') === true) continue;
          const range = document.createRange();
          range.selectNodeContents(one);
          for (const box of range.getClientRects())
            if (
              box.right > stamp.left &&
              box.left < stamp.right &&
              box.bottom > stamp.top + 2 &&
              box.top < stamp.bottom - 2
            )
              under.push(one.textContent ?? '');
        }
        return under;
      });
      expect(covered).toEqual([]);
      await next.click();
    }
    await expect(sheet).toContainText('Nobody yet');
    await expect(sheet).toContainText('I leave the hall light on.');
    await expect(page.getByTestId('site-file-name')).toBeVisible();
  });
}

test('nothing of the shop run is fetched until it is near', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const asked: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/media/landing/race/')) asked.push(request.url());
  });
  await page.goto('/');
  await page.locator('#s-final').waitFor({ state: 'attached' });
  await page.waitForTimeout(1_500);
  expect(asked).toEqual([]);
  await page.locator('#s-race').evaluate((node) => {
    node.scrollIntoView({ behavior: 'instant', block: 'start' });
  });
  await expect.poll(() => asked.length).toBeGreaterThan(5);
});
