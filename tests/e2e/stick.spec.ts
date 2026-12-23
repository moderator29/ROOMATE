/**
 * The movement stick under real fingers: Move, Fixed and Off, in the flat
 * and in the box in Settings where a player tries it.
 *
 * Touches go in through the browser's own touch input, so what is tested is
 * what a thumb does: capture, hit testing and all. What the stick says is
 * read from the number the game reads (`stickPush`), not from a picture.
 */

import { test, expect, type CDPSession, type Page } from '@playwright/test';
import { answerAnyBeat } from './helpers/comedy.ts';
import { cameraYaw, where } from './helpers/walk.ts';

/** Travel of the middle size, in pixels (`STICK.radiusPx`). */
const TRAVEL = 38;

interface Settings {
  readonly stickMode?: 'move' | 'fixed' | 'off';
  readonly stickSide?: 'left' | 'right';
}

const profile = (settings: Settings): string =>
  JSON.stringify({
    name: 'Maple',
    characterId: 'boss',
    created: true,
    coinsMinor: 32_000,
    settings: { muted: true, quality: 'low', reducedMotion: true, haptics: false, ...settings },
    welcome: { done: [], skipped: true },
    coached: true,
  });

interface Point {
  readonly x: number;
  readonly y: number;
}

const SLIDE_STEPS = 6;

/** Fingers on the glass. Every call says where all of them are. */
class Fingers {
  private last: readonly Point[] = [];

  constructor(private readonly cdp: CDPSession) {}

  async down(...points: readonly Point[]): Promise<void> {
    await this.send('touchStart', points);
  }
  /**
   * A thumb slides, it does not jump: lifted straight after a jump, the
   * browser takes it for a wild fling and swallows the click of the next tap.
   */
  async to(...points: readonly Point[]): Promise<void> {
    const from = this.last;
    for (let step = 1; step <= SLIDE_STEPS; step += 1) {
      const done = step / SLIDE_STEPS;
      await this.send(
        'touchMove',
        points.map((point, id) => {
          const start = from[id] ?? point;
          return {
            x: start.x + (point.x - start.x) * done,
            y: start.y + (point.y - start.y) * done,
          };
        }),
      );
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
  /** All of them lift. */
  async up(): Promise<void> {
    await this.send('touchEnd', []);
  }
  /** The second one lifts and the first stays down: the browser is told which is going. */
  async secondUp(at: Point): Promise<void> {
    await this.cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [{ id: 1, x: at.x, y: at.y }],
    });
  }
  private async send(type: 'touchStart' | 'touchMove' | 'touchEnd', points: readonly Point[]) {
    this.last = points;
    await this.cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map((point, id) => ({ id, x: point.x, y: point.y })),
    });
  }
}

async function fingers(page: Page): Promise<Fingers> {
  return new Fingers(await page.context().newCDPSession(page));
}

async function seed(page: Page, settings: Settings): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(profile(settings))})`,
  );
  return errors;
}

async function openFlat(page: Page, settings: Settings): Promise<string[]> {
  const errors = await seed(page, settings);
  await page.goto('/?debug=1#play');
  await expect(page.getByTestId('hud')).toBeVisible({ timeout: 120_000 });
  await expect(page.getByTestId('scene-loading')).toHaveCount(0, { timeout: 120_000 });
  await page.waitForFunction(() => (window.__roomatePerf?.x ?? 0) !== 0, undefined, {
    timeout: 120_000,
  });
  await answerAnyBeat(page);
  return errors;
}

async function push(page: Page): Promise<number> {
  return page.evaluate(() => (window.__roomatePerf as unknown as { stickPush: number }).stickPush);
}

/** He is somewhere else than `from`. */
async function walked(page: Page, from: Point | { x: number; z: number }): Promise<void> {
  const z = 'z' in from ? from.z : from.y;
  await page.waitForFunction(
    ([x0, z0]) => {
      const at = window.__roomatePerf;
      return at !== undefined && Math.hypot(at.x - (x0 ?? 0), at.z - (z0 ?? 0)) > 0.15;
    },
    [from.x, z],
    { timeout: 60_000 },
  );
}

/** The middle of what is drawn, whatever its box. */
async function middle(page: Page, testId: string): Promise<Point> {
  return page.getByTestId(testId).evaluate((element) => {
    const box = element.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  });
}

test.use({ hasTouch: true, deviceScaleFactor: 1 });

test.beforeEach(({ page: _ }, info) => {
  test.skip(info.project.name !== 'phone-upright', 'Sizes are set here, once.');
  test.setTimeout(400_000);
});

test('Move: it comes along with the thumb and answers a turn back at once', async ({ page }) => {
  const errors = await openFlat(page, {});
  const hand = await fingers(page);
  const from = { x: 90, y: 600 };

  await expect(page.getByTestId('joystick')).toHaveAttribute('data-mode', 'move');
  await hand.down(from);
  expect(await push(page), 'a press is not a push').toBe(0);
  const landed = await middle(page, 'joystick-live');
  expect(landed.x).toBeCloseTo(from.x, 0);
  expect(landed.y).toBeCloseTo(from.y, 0);

  const stood = await where(page);
  await hand.to({ x: 190, y: 600 });
  await hand.to({ x: 330, y: 600 });
  expect(await push(page)).toBeCloseTo(1);
  await expect(page.getByTestId('joystick')).toHaveAttribute('data-run', '');
  expect((await middle(page, 'joystick-live')).x, 'towed along').toBeCloseTo(330 - TRAVEL, 0);
  await walked(page, stood);

  await hand.to({ x: 318, y: 600 });
  expect(await push(page), 'twelve pixels back and he has slowed').toBeLessThan(0.75);
  await hand.to({ x: 330 - TRAVEL, y: 600 });
  expect(await push(page), 'one travel back is the centre').toBe(0);

  await hand.up();
  expect(await push(page)).toBe(0);
  await expect(page.getByTestId('joystick')).not.toHaveAttribute('data-held');
  expect(errors).toEqual([]);
});

test('Move: buttons and the camera keep their own thumbs', async ({ page }) => {
  const errors = await openFlat(page, {});
  const hand = await fingers(page);

  await test.step('a thumb just off a button is not the stick', async () => {
    await page.evaluate(() => {
      const key = document.createElement('button');
      key.dataset['testid'] = 'near-key';
      key.style.cssText = 'position:fixed;left:40px;top:560px;width:48px;height:48px;z-index:50';
      key.addEventListener('click', () => {
        key.dataset['pressed'] = 'yes';
      });
      document.body.append(key);
    });
    await hand.down({ x: 97, y: 584 });
    await hand.to({ x: 150, y: 584 });
    expect(await push(page)).toBe(0);
    await hand.up();
    await page.getByTestId('near-key').tap();
    await expect(page.getByTestId('near-key')).toHaveAttribute('data-pressed', 'yes');
    await page.getByTestId('near-key').evaluate((key) => {
      key.remove();
    });
  });

  await test.step('the other side still turns the camera, and only that', async () => {
    const yaw = await cameraYaw(page);
    await hand.down({ x: 330, y: 560 });
    for (let x = 320; x >= 230; x -= 15) await hand.to({ x, y: 560 });
    await expect
      .poll(async () => Math.abs((await cameraYaw(page)) - yaw), { timeout: 60_000 })
      .toBeGreaterThan(2);
    expect(await push(page)).toBe(0);
    await hand.up();
  });

  /* A roommate may have asked something while no thumb was down. */
  await answerAnyBeat(page);
  await test.step('a button works while the other thumb walks', async () => {
    const from = { x: 90, y: 600 };
    await hand.down(from);
    await hand.to({ x: from.x, y: from.y - 30 });
    expect(await push(page)).toBeGreaterThan(0.5);
    const pause = await middle(page, 'pause-button');
    await hand.down({ x: from.x, y: from.y - 30 }, pause);
    await hand.secondUp(pause);
    await expect(page.getByTestId('pause-sheet')).toHaveCount(1, { timeout: 30_000 });
    expect(await push(page), 'and the open sheet stops him').toBe(0);
    await hand.up();
  });

  expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, 0]);
  expect(errors).toEqual([]);
});

test('Fixed: it keeps its corner and is pushed from its own centre', async ({ page }) => {
  const errors = await openFlat(page, { stickMode: 'fixed' });
  const hand = await fingers(page);
  const pad = await middle(page, 'joystick-pad');

  await hand.down({ x: pad.x + TRAVEL, y: pad.y });
  expect(await push(page), 'a press on the rim is a push').toBeCloseTo(1);
  await hand.to({ x: pad.x + 150, y: pad.y });
  expect(await push(page)).toBeCloseTo(1);
  expect(await middle(page, 'joystick-pad'), 'it has not moved').toEqual(pad);
  await hand.to(pad);
  expect(await push(page)).toBe(0);
  await hand.up();

  await test.step('the ground above it is the camera’s', async () => {
    const yaw = await cameraYaw(page);
    await hand.down({ x: 40, y: 560 });
    for (let x = 50; x <= 150; x += 20) await hand.to({ x, y: 560 });
    expect(await push(page)).toBe(0);
    await expect
      .poll(async () => Math.abs((await cameraYaw(page)) - yaw), { timeout: 60_000 })
      .toBeGreaterThan(2);
    await hand.up();
  });
  expect(errors).toEqual([]);
});

test('the camera is his while a roommate talks', async ({ page }) => {
  const errors = await openFlat(page, { stickMode: 'fixed' });
  const hand = await fingers(page);
  /* Whoever asked something on the way in may still have the lens: it goes back first. */
  await page.waitForTimeout(4000);
  const before = await cameraYaw(page);
  /* Somebody off to the side who never stops talking, by the module the lens reads. */
  await page.evaluate(async (at) => {
    const { speaking } = (await import(at)) as { speaking: object };
    const here = window.__roomatePerf;
    const fixed = { id: 'bosslady', x: here?.x ?? 0, z: (here?.z ?? 0) - 1.5 };
    for (const [key, value] of Object.entries(fixed))
      Object.defineProperty(speaking, key, { get: () => value, set: () => undefined });
  }, '/src/scene/camera/speakerTurn.ts');
  await expect
    .poll(async () => Math.abs((await cameraYaw(page)) - before), { timeout: 60_000 })
    .toBeGreaterThan(5);
  await page.waitForTimeout(4000);

  const turned = await cameraYaw(page);
  await hand.down({ x: 90, y: 560 });
  for (let x = 100; x <= 150; x += 10) await hand.to({ x, y: 560 });
  await expect.poll(() => cameraYaw(page), { timeout: 60_000 }).toBeCloseTo(turned - 60 * 0.32, 0);
  await hand.up();
  await page.waitForTimeout(9000);
  expect(await cameraYaw(page), 'and it stays where he put it').toBeCloseTo(turned - 60 * 0.32, 0);
  expect(errors).toEqual([]);
});

test('Off: nothing is drawn and he walks all the same', async ({ page }) => {
  const errors = await openFlat(page, { stickMode: 'off' });
  const hand = await fingers(page);
  const nothing = async (when: string): Promise<void> => {
    expect(await page.getByTestId('joystick').locator('*').count(), when).toBe(0);
  };
  await nothing('waiting');
  const stood = await where(page);
  await hand.down({ x: 90, y: 600 });
  await hand.to({ x: 90, y: 480 });
  await nothing('held');
  expect(await push(page)).toBeCloseTo(1);
  await walked(page, stood);
  await hand.to({ x: 90, y: 492 });
  expect(await push(page), 'and it follows, unseen').toBeLessThan(0.75);
  await hand.up();
  expect(await push(page)).toBe(0);
  expect(errors).toEqual([]);
});

test('Settings: each choice is kept, and can be tried on the spot', async ({ page }) => {
  const errors = await seed(page, {});
  await page.goto('/#settings');
  await page.getByTestId('settings-tab-controls').tap();
  const says = page.getByTestId('stick-trial-says');
  const hand = await fingers(page);
  const middleOfBox = await middle(page, 'joystick-trial');

  const tryIt = async (): Promise<void> => {
    await expect(says).toHaveText('Try it here');
    await hand.down(middleOfBox);
    await hand.to({ x: middleOfBox.x, y: middleOfBox.y - 24 });
    await expect(says).toHaveText('Walking');
    await hand.to({ x: middleOfBox.x, y: middleOfBox.y - 60 });
    await expect(says).toHaveText('Running');
    await hand.up();
    await expect(says).toHaveText('Try it here');
  };
  await tryIt();

  const mode = page.getByTestId('stick-mode-control');
  /* Straight from a Move that has been pushed about: Fixed stands in its corner all the same. */
  await mode.getByTestId('segment-fixed').tap();
  const box = await page.getByTestId('joystick-trial').boundingBox();
  const corner = await middle(page, 'joystick-pad');
  expect(corner.x - (box?.x ?? 0), 'from the left').toBeCloseTo(16 + 61, 0);
  expect((box?.y ?? 0) + (box?.height ?? 0) - corner.y, 'from the foot').toBeCloseTo(16 + 61, 0);
  await mode.getByTestId('segment-off').tap();
  await expect(page.getByTestId('stick-mode-note')).toHaveText(/still works/);
  await expect(page.getByTestId('joystick-trial').locator('*')).toHaveCount(0);
  await tryIt();
  await mode.getByTestId('segment-fixed').tap();
  await expect(page.getByTestId('joystick-trial')).toHaveAttribute('data-mode', 'fixed');
  await page.getByTestId('stick-size-control').getByTestId('segment-large').tap();
  await page.getByTestId('stick-feel-control').getByTestId('segment-quick').tap();
  await page.getByTestId('stick-look-control').getByTestId('segment-bold').tap();
  await page.getByTestId('stick-side-control').getByTestId('segment-right').tap();
  const kept = await page.evaluate(() => {
    const saved = window.localStorage.getItem('roomate.profile.v2') ?? '{}';
    return (JSON.parse(saved) as { settings: Record<string, unknown> }).settings;
  });
  expect(kept).toMatchObject({
    stickMode: 'fixed',
    stickSize: 'large',
    stickFeel: 'quick',
    stickLook: 'bold',
    stickSide: 'right',
  });
  expect(errors).toEqual([]);
});
