/**
 * Two real browsers, one flat.
 *
 * This is the gate for the demo: two separate browser contexts join the same
 * room, see each other, watch each other move, and watch the fridge open.
 * Nothing here is mocked — a real Colyseus server is on the other end.
 *
 * Run it with a server and client already up:
 *   PORT=2570 pnpm --filter @roomate/server dev
 *   VITE_SERVER_URL=http://localhost:2570 pnpm --filter @roomate/client dev --port 5174
 *   E2E_BASE_URL=http://localhost:5174 pnpm test:e2e multiplayer
 */

import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';

/**
 * Two 3D contexts in one container share a software renderer, so everything
 * here is given room to breathe. On real hardware it is seconds, not minutes.
 */
const SLOW = 60_000;
/*
 * Ten minutes, because five was not enough to finish here and a test that
 * cannot finish is not a gate. Measured in this container twice: the walk to
 * the kitchen was still going at the five-minute mark, two thirds of the way
 * through the spec, on both the current build and the one before it. There is
 * no GPU here — two WebGL contexts share a software rasteriser — so this is
 * the machine, not the game. On real hardware the whole spec is seconds.
 */
test.setTimeout(600_000);

/**
 * Two pages in one browser: only one of them can be in front, and Chromium
 * stops animating and throttles the other. A real pair of players each have
 * their own screen, so the throttling is switched off here.
 */
test.use({
  launchOptions: {
    executablePath: process.env['PLAYWRIGHT_CHROMIUM'] ?? '/opt/pw-browsers/chromium',
    args: [
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
    ],
  },
});

const SHOTS = 'docs/screens/multiplayer';

/**
 * Every context is closed when the test ends, pass or fail. A leaked context
 * keeps a WebGL canvas alive and starves whichever test runs next.
 */
const openContexts: BrowserContext[] = [];

async function freshContext(
  browser: Browser,
  options?: Parameters<Browser['newContext']>[0],
): Promise<BrowserContext> {
  const context = await browser.newContext(options);
  openContexts.push(context);
  return context;
}

test.afterEach(async () => {
  for (const context of openContexts.splice(0)) await context.close();
});

async function join(page: Page, name: string, code: string | null): Promise<void> {
  const url = code === null ? '/net.html?debug=1' : `/net.html?flat=${code}&debug=1`;
  await page.goto(url);
  await page.getByTestId('join-name').fill(name);
  await page.getByTestId('play').click();
  await expect(page.getByTestId('net-game')).toBeVisible();
  await expect(page.getByTestId('flat-count')).toContainText('in the flat', { timeout: SLOW });
}

/**
 * Screenshot without the developer read-out in the frame.
 *
 * The specs need `?debug=1` because they read the raccoon's position off
 * that overlay, but the images land in `docs/screens/` and are shown to the
 * founder — and one of them used to advertise "fps 7", a software-rasteriser
 * number from a container with no GPU, which is meaningless as a device
 * figure and worse than no number at all. The overlay is hidden with a
 * style tag so the proof stays a picture of the game. It is not put back:
 * every call site shoots and then finishes, and the assertions that read
 * the overlay use its text, which `visibility: hidden` leaves intact.
 */
async function shoot(page: Page, path: string): Promise<void> {
  await page.addStyleTag({ content: '[data-testid="debug-overlay"]{visibility:hidden}' });
  await page.screenshot({ path });
}

/** The flat code the first browser ended up in, read from its address bar. */
async function codeOf(page: Page): Promise<string> {
  await expect
    .poll(() => new URL(page.url()).searchParams.get('flat'), { timeout: SLOW })
    .not.toBeNull();
  const code = new URL(page.url()).searchParams.get('flat');
  if (code === null) throw new Error('The first browser never got a room code');
  return code;
}

/** Where the fridge is used from, straight out of the flat's own data. */
const FRIDGE_AT = { x: 9.1, z: 1.5 };

/**
 * The way to the kitchen.
 *
 * Flat 3B's living room has a sofa and a rug table in the middle, so the way
 * east is the clear strip along z = 1.8, between the north wall's furniture
 * and the sofa. These corners come from a breadth-first search over the
 * flat's own walkable grid (`buildObstacles` + `isWalkable`), not from
 * guesswork.
 */
const TO_THE_KITCHEN: readonly { x: number; z: number }[] = [
  { x: 3.2, z: 1.8 },
  { x: 6.0, z: 1.8 },
  { x: 9.0, z: 1.8 },
  FRIDGE_AT,
];

/** Read the raccoon's position off the ?debug=1 overlay. */
async function positionOf(page: Page): Promise<{ x: number; z: number }> {
  const text = (await page.getByTestId('debug-position').textContent()) ?? '0, 0';
  const [x, z] = text.split(',').map((part) => Number(part.trim()));
  return { x: x ?? 0, z: z ?? 0 };
}

/** Hold a key for a while, so the raccoon actually walks. */
async function hold(page: Page, key: string, ms: number): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  await page.keyboard.up(key);
}

const KEY = { east: 'KeyD', west: 'KeyA', south: 'KeyS', north: 'KeyW' } as const;

/**
 * Walk to one point. Straight at it first; if a prop blocks the way, try one
 * side and then the other, and go back to straight the moment it moves again.
 * Three tries round the houses is enough for a one-room flat.
 */
async function walkLeg(page: Page, target: { x: number; z: number }): Promise<void> {
  let last = await positionOf(page);
  let detour = 0;
  for (let burst = 0; burst < 30; burst += 1) {
    const here = await positionOf(page);
    const dx = target.x - here.x;
    const dz = target.z - here.z;
    if (Math.hypot(dx, dz) < 0.35) return;

    const moved = Math.hypot(here.x - last.x, here.z - last.z);
    last = here;
    detour = burst > 0 && moved < 0.1 ? (detour + 1) % 3 : 0;

    const alongX = Math.abs(dx) > Math.abs(dz);
    const straight = alongX ? (dx > 0 ? KEY.east : KEY.west) : dz > 0 ? KEY.south : KEY.north;
    const sideA = alongX ? KEY.south : KEY.east;
    const sideB = alongX ? KEY.north : KEY.west;
    const key = detour === 0 ? straight : detour === 1 ? sideA : sideB;
    await hold(page, key, detour === 0 ? 500 : 350);
  }
}

/** Walk the whole way, stopping early once the button we came for wakes up. */
async function walkRoute(
  page: Page,
  route: readonly { x: number; z: number }[],
  until: ReturnType<Page['getByTestId']>,
): Promise<void> {
  // Two laps: on a loaded machine a leg can run out of bursts short of its
  // corner, and the next lap picks up from wherever the raccoon stopped.
  for (let lap = 0; lap < 2; lap += 1) {
    for (const point of route) {
      if (await until.isEnabled()) return;
      await walkLeg(page, point);
    }
  }
}

test('two raccoons share one flat', async ({ browser }) => {
  const one = await freshContext(browser);
  const two = await freshContext(browser);
  const host = await one.newPage();
  const guest = await two.newPage();

  const consoleErrors: string[] = [];
  for (const page of [host, guest]) {
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('websocket', (socket) => {
      socket.on('close', () => console.log('[e2e] websocket closed', socket.url()));
    });
  }

  await join(host, 'Ada', null);
  const code = await codeOf(host);
  expect(code).toMatch(/^[BCDFGHJKLMNPRSTVWXZ]{4}$/);

  await join(guest, 'Bo', code);

  // Both browsers agree that there are two raccoons in the flat.
  await expect(host.getByTestId('flat-count')).toContainText('2 in the flat', { timeout: SLOW });
  await expect(guest.getByTestId('flat-count')).toContainText('2 in the flat', { timeout: SLOW });

  // Each sees the other's nameplate, with the other player's name on it.
  // Each page is brought to the front first: two players have two screens,
  // and a browser stops animating a window that is behind another.
  await host.bringToFront();
  await expect(host.locator('[data-testid="nameplate"][data-name="Bo"]')).toBeVisible({
    timeout: SLOW,
  });
  await guest.bringToFront();
  await expect(guest.locator('[data-testid="nameplate"][data-name="Ada"]')).toBeVisible({
    timeout: SLOW,
  });

  await shoot(host, `${SHOTS}/host-joined.png`);
  await shoot(guest, `${SHOTS}/guest-joined.png`);

  // The guest watches the host walk: sample the host's nameplate position in
  // the guest's own window, before and after.
  const plate = guest.locator('[data-testid="nameplate"][data-name="Ada"]');
  const before = await plate.boundingBox();
  await host.bringToFront();
  await hold(host, 'KeyD', 2500);
  await guest.bringToFront();
  await guest.waitForTimeout(1500);
  const after = await plate.boundingBox();

  expect(before).not.toBeNull();
  expect(after).not.toBeNull();
  /*
   * Centres, not left edges. The nameplate carries what the raccoon is
   * doing, so it grows when he starts walking — and because it is centred
   * on him, growing moves its left edge the opposite way to the raccoon.
   * Measured on the running pair: the plate went from 66.5px wide to
   * 80.3px over the same walk, and the left edge once came out at 27.99px
   * of travel, under this threshold, while the raccoon had plainly crossed
   * the room. The centre cancels the resize and measures the walk.
   */
  const centre = (box: { x: number; y: number; width: number; height: number } | null) => ({
    x: (box?.x ?? 0) + (box?.width ?? 0) / 2,
    y: (box?.y ?? 0) + (box?.height ?? 0) / 2,
  });
  const from = centre(before);
  const to = centre(after);
  const moved = Math.hypot(to.x - from.x, to.y - from.y);
  expect(moved, 'the guest should see the host move across the room').toBeGreaterThan(30);

  await shoot(guest, `${SHOTS}/guest-sees-host-move.png`);
  await host.bringToFront();

  // The host walks the rest of the way to the kitchen. The fridge button is
  // live only within reach, which is also how the player knows, so the walk
  // simply carries on until it is.
  const fridgeButton = host.getByTestId('use-fridge');
  await walkRoute(host, TO_THE_KITCHEN, fridgeButton);
  await expect(fridgeButton).toBeEnabled({ timeout: SLOW });
  await fridgeButton.click();

  await guest.bringToFront();
  await expect(guest.getByTestId('use-fridge')).toContainText('Close fridge', { timeout: SLOW });
  await expect(host.getByTestId('use-fridge')).toContainText('Close fridge');

  // The door swings shut by itself after four seconds, so for the picture it
  // is opened once more and both screens are caught in the same moment.
  const guestFridge = guest.getByTestId('use-fridge');
  if (((await guestFridge.textContent()) ?? '').includes('Open fridge')) {
    await host.bringToFront();
    await fridgeButton.click();
    await expect(guestFridge).toContainText('Close fridge', { timeout: SLOW });
  }
  await Promise.all([
    shoot(host, `${SHOTS}/host-fridge-open.png`),
    shoot(guest, `${SHOTS}/guest-sees-fridge-open.png`),
  ]);

  // The debug overlay is where the measurements come from.
  const ping = await host.getByTestId('debug-ping').textContent();
  const fps = await host.getByTestId('debug-fps').textContent();
  const players = await host.getByTestId('debug-players').textContent();
  expect(players).toBe('2');
  test
    .info()
    .annotations.push(
      { type: 'ping', description: ping ?? '' },
      { type: 'fps', description: fps ?? '' },
    );

  expect(consoleErrors, consoleErrors.join('\n')).toEqual([]);
});

test('the invite link copies and the toast confirms', async ({ browser }) => {
  const context = await freshContext(browser, {
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  await join(page, 'Cass', null);
  await page.getByTestId('copy-invite').click();
  await expect(page.getByText('Invite link copied')).toBeVisible();
  // Evaluated as source text: the test project has no DOM types.
  const copied = await page.evaluate<string>('navigator.clipboard.readText()');
  expect(copied).toContain('flat=');
});

test('the debug overlay stays hidden without the flag', async ({ browser }) => {
  const context = await freshContext(browser);
  const page = await context.newPage();
  await page.goto('/net.html');
  await page.getByTestId('join-name').fill('Dee');
  await page.getByTestId('play').click();
  await expect(page.getByTestId('net-game')).toBeVisible();
  await expect(page.getByTestId('debug-overlay')).toHaveCount(0);
});
