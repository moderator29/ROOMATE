/**
 * Talking in the flat: typed lines, voice notes and live voice, between two
 * real browsers and a real server, in the shipped game with its own HUD.
 *
 * Run it against production builds of both halves:
 *   pnpm --filter @roomate/server build && PORT=2591 node apps/server/dist/index.js
 *   VITE_SERVER_URL=http://localhost:2591 pnpm --filter @roomate/client exec vite build
 *   pnpm --filter @roomate/client exec vite preview --port 5192
 *   E2E_BASE_URL=http://localhost:5192 pnpm test:e2e chat
 *
 * The microphone is Chromium's fake device: a steady tone, granted without a
 * prompt. Two WebGL pages share one software renderer here, so the waits are
 * generous; on a phone all of this is instant.
 */

import { existsSync } from 'node:fs';
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

const SLOW = 90_000;
test.setTimeout(600_000);

const SHOTS = 'docs/screens/chat';

/** The config's own Chromium, plus the fake microphone. */
const bundled = '/opt/pw-browsers/chromium';
test.use({
  launchOptions: {
    ...(existsSync(bundled) ? { executablePath: bundled } : {}),
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
    ],
  },
});

const open: BrowserContext[] = [];

function profile(name: string, characterId: string): string {
  return JSON.stringify({
    name,
    characterId,
    created: true,
    coinsMinor: 32_000,
    welcome: { done: [], skipped: true },
    coached: true,
  });
}

async function player(
  browser: Browser,
  options: Parameters<Browser['newContext']>[0],
  name: string,
  characterId: string,
): Promise<Page> {
  const context = await browser.newContext({ ...options, permissions: ['microphone'] });
  open.push(context);
  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${message.text()}`);
  });
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(profile(name, characterId))})`,
  );
  return page;
}

const errors: string[] = [];

test.afterEach(async () => {
  for (const context of open.splice(0)) await context.close();
  errors.length = 0;
});

/** Ada opens her flat to play together; Bo follows her invite in. */
async function meet(ada: Page, bo: Page, debug = false): Promise<void> {
  await ada.goto('/#play');
  await expect(ada.getByTestId('hud')).toBeVisible({ timeout: SLOW });
  await ada.getByTestId('play-together').click();
  await expect(ada.getByTestId('copy-invite')).toBeVisible({ timeout: SLOW });
  await expect
    .poll(() => new URL(ada.url()).searchParams.get('flat'), { timeout: SLOW })
    .not.toBeNull();
  const code = new URL(ada.url()).searchParams.get('flat') ?? '';
  // `debug` lets the page answer how its live connections are doing.
  await bo.goto(`/?flat=${code}${debug ? '&debug=1' : ''}#play`);
  await expect(bo.getByTestId('net-here')).toContainText('1 other here', { timeout: SLOW });
  await expect(ada.getByTestId('net-here')).toContainText('1 other here', { timeout: SLOW });
}

/** The proof stays a picture of the game: no developer read-out in it. */
async function shoot(page: Page, name: string): Promise<void> {
  await page.addStyleTag({ content: '[data-testid="debug-overlay"]{visibility:hidden}' });
  const size = page.viewportSize();
  await page.screenshot({
    path: `${SHOTS}/${name}-${String(size?.width)}x${String(size?.height)}.png`,
  });
}

/** What Bo's page says about Ada's bubble, read in one go. */
interface SeenBubble {
  readonly box: { x: number; y: number; width: number; height: number };
  readonly plateCentre: number;
  readonly said: string | null;
  readonly quiet: string | null;
}

function centreX(box: { x: number; width: number } | null): number {
  return (box?.x ?? 0) + (box?.width ?? 0) / 2;
}

test('a typed line and a voice note land over the sender, in the other browser', async ({
  browser,
}, info) => {
  test.skip(info.project.name === 'phone-upright', 'Upright only proves the rotate prompt.');
  const viewport = info.project.use.viewport ?? { width: 844, height: 390 };
  const shape = {
    viewport,
    isMobile: info.project.use.isMobile ?? false,
    hasTouch: info.project.use.hasTouch ?? false,
    // One device pixel per CSS pixel: two software-rendered pages at 2x
    // took longer to photograph than a bubble stays up.
    deviceScaleFactor: 1,
  };
  const ada = await player(browser, shape, 'Ada', 'boss');
  const bo = await player(browser, shape, 'Bo', 'freeloader');
  await meet(ada, bo);

  // Ada: one tap to the sheet, type, send.
  await ada.bringToFront();
  await ada.getByTestId('chat-open').click();
  await expect(ada.getByTestId('chat-sheet')).toBeVisible();
  await ada.getByTestId('chat-input').fill('Another day in this crazy house...');
  await shoot(ada, 'sheet-open');
  await ada.getByTestId('chat-send').click();
  await expect(ada.getByTestId('chat-line').last()).toContainText(
    'Another day in this crazy house',
  );

  // Bo sees it over Ada's raccoon: the bubble names her and sits over her nameplate.
  await bo.bringToFront();
  const bubble = bo.locator('[data-testid="chat-anchor"][data-kind="text"]');
  const plate = bo.locator('[data-testid="nameplate"][data-name="Ada"]');
  await expect(plate).toBeVisible({ timeout: SLOW });
  /*
   * A typed bubble holds for about five seconds, as it should over a head.
   * Two software-rendered pages can take longer than that to answer a few
   * separate questions, so the page reads everything about the bubble
   * itself, in one go, once it has been up for a few frames to settle.
   */
  const seen = await bo.waitForFunction(
    () => {
      const anchor = document.querySelector<HTMLElement>(
        '[data-testid="chat-anchor"][data-kind="text"]',
      );
      const note = anchor?.querySelector('[role="note"]');
      const tag = document.querySelector('[data-testid="nameplate"][data-name="Ada"]');
      const state = window as unknown as { bubbleSince?: number | undefined };
      if (!anchor || !note || !tag) {
        state.bubbleSince = undefined;
        return null;
      }
      state.bubbleSince ??= performance.now();
      if (performance.now() - state.bubbleSince < 400) return null;
      const box = note.getBoundingClientRect();
      const plateBox = tag.getBoundingClientRect();
      return {
        box: { x: box.x, y: box.y, width: box.width, height: box.height },
        plateCentre: plateBox.x + plateBox.width / 2,
        said: anchor.textContent,
        quiet: tag.getAttribute('data-quiet'),
      };
    },
    undefined,
    { timeout: SLOW, polling: 'raf' },
  );
  const read = (await seen.jsonValue()) as SeenBubble | null;
  if (read === null) throw new Error('The bubble was never read.');
  const { box: bubbleBox, plateCentre, said, quiet } = read;
  /*
   * A full-size software screenshot can outlast the bubble, which leaves a
   * picture with no bubble in it. If it has gone by the time the picture is
   * done, Ada says it again and the picture is retaken.
   */
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await shoot(bo, 'text-bubble');
    if (await bubble.isVisible()) break;
    await ada.getByTestId('chat-input').fill('Another day in this crazy house...');
    await ada.getByTestId('chat-send').click();
    await expect(bubble).toBeVisible({ timeout: SLOW });
  }
  expect(said).toContain('Another day in this crazy house...');
  expect(said).toContain('Ada');
  // Over her head, and wholly on the screen: nothing cut off by the glass.
  expect(Math.abs(centreX(bubbleBox) - plateCentre)).toBeLessThan(60);
  expect(bubbleBox.y).toBeGreaterThanOrEqual(0);
  expect(bubbleBox.y + bubbleBox.height).toBeLessThanOrEqual(viewport.height);
  // Her plate steps out of the bubble's way while it is up.
  expect(quiet).toBe('true');
  // Nothing sits under the action cluster on the right edge.
  expect(bubbleBox.x + bubbleBox.width).toBeLessThanOrEqual(viewport.width - 8);

  // Ada holds the microphone for six seconds and lets go: long enough to photograph it playing.
  await ada.bringToFront();
  const record = ada.getByTestId('chat-record');
  const box = await record.boundingBox();
  await ada.mouse.move(centreX(box), (box?.y ?? 0) + (box?.height ?? 0) / 2);
  await ada.mouse.down();
  await expect(ada.getByTestId('chat-recording')).toBeVisible({ timeout: SLOW });
  await ada.waitForTimeout(6_000);
  await ada.mouse.up();
  await expect(ada.getByTestId('chat-notice')).toContainText('Voice note sent', { timeout: SLOW });

  // Bo hears it from Ada's raccoon: the waveform bubble, playing.
  await bo.bringToFront();
  const voice = bo.locator('[data-testid="chat-anchor"][data-kind="voice"]');
  await expect(voice).toHaveAttribute('data-playing', 'true', { timeout: SLOW });
  await expect(voice).toContainText('Voice note');
  await shoot(bo, 'voice-bubble');

  expect(errors, errors.join('\n')).toEqual([]);
});

interface PeerView {
  id: string;
  state: string;
  tracks: number;
  gain: number;
}

async function peers(page: Page): Promise<PeerView[]> {
  return page.evaluate<PeerView[]>('(window.roomateLive ? window.roomateLive() : [])');
}

test('live voice: a tap on the mic, heard nearby, fainter further off', async ({
  browser,
}, info) => {
  test.skip(info.project.name !== 'phone', 'Proved once, at the main size.');
  const shape = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 };
  const ada = await player(browser, shape, 'Ada', 'boss');
  const bo = await player(browser, shape, 'Bo', 'freeloader');
  await meet(ada, bo, true);

  // Off until tapped.
  expect(await peers(bo)).toEqual([]);
  await ada.bringToFront();
  await ada.getByTestId('live-mic').click();
  await expect(ada.getByTestId('live-mic')).toHaveAttribute('aria-label', 'Stop talking out loud');

  /*
   * One open microphone is not a call. A connection is built only once both
   * players have tapped, because answering an offer hands the caller this
   * device's addresses, and nobody is put in that position by standing
   * still (audit 2026-12-09, finding 1).
   */
  await bo.bringToFront();
  expect(await peers(bo)).toEqual([]);
  await bo.getByTestId('live-mic').click();
  await expect(bo.getByTestId('live-mic')).toHaveAttribute('aria-label', 'Stop talking out loud');

  // Bo's connection to Ada comes up and carries an audio track.
  await bo.bringToFront();
  await expect.poll(async () => (await peers(bo))[0]?.state, { timeout: SLOW }).toBe('connected');
  await expect
    .poll(async () => (await peers(bo))[0]?.tracks ?? 0, { timeout: SLOW })
    .toBeGreaterThan(0);
  // The ring is over Ada's head on Bo's screen.
  await expect(bo.getByTestId('live-ring')).toBeVisible({ timeout: SLOW });
  await expect
    .poll(async () => (await peers(bo))[0]?.gain ?? 0, { timeout: SLOW })
    .toBeGreaterThan(0);
  const near = (await peers(bo))[0]?.gain ?? 0;
  await shoot(bo, 'live-ring');

  /*
   * Bo walks off across the flat, and Ada fades. Furniture stands in the
   * way of any one heading, so he tries each in turn until she is fainter.
   * Software rendering runs the game loop slowly, so each walk is held long.
   */
  for (const key of ['KeyA', 'KeyS', 'KeyD', 'KeyW']) {
    await bo.keyboard.down(key);
    await bo.waitForTimeout(6_000);
    await bo.keyboard.up(key);
    await bo.waitForTimeout(1_000);
    if (((await peers(bo))[0]?.gain ?? 1) < near * 0.8) break;
  }
  await expect
    .poll(async () => (await peers(bo))[0]?.gain ?? 1, { timeout: SLOW })
    .toBeLessThan(near * 0.8);

  test.info().annotations.push({
    type: 'live gain',
    description: `near ${near.toFixed(3)}, far ${((await peers(bo))[0]?.gain ?? 0).toFixed(3)}`,
  });
  expect(errors, errors.join('\n')).toEqual([]);
});
