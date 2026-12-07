import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

/**
 * The five sizes from CLAUDE.md section 3, phone first.
 * The mid-tier mobile profile stands in for the 2021 Android reference phone.
 */
export const SCREEN_SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'phone-small', width: 360, height: 780 },
  { name: 'ipad-portrait', width: 820, height: 1180 },
  { name: 'ipad-landscape', width: 1180, height: 820 },
  { name: 'desktop', width: 1440, height: 900 },
] as const;

/**
 * Software rendering, because nothing we run this on has a GPU.
 */
const CHROMIUM_ARGS = [
  '--no-sandbox',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  /*
   * Only one page can be in front, and Chromium stops animating and throttles
   * the others. The multiplayer spec drives two players at once and each of
   * them is a real person with their own screen, so the throttling comes off.
   * Harmless for every other spec, and cheaper than one spec owning its own
   * browser launch and the browser path that goes with it.
   */
  '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding',
] as const;

/**
 * Which Chromium to drive.
 *
 * This development image ships one build and no matching download, so every
 * project is pointed at it rather than fetching a second copy. Anywhere else
 * — a GitHub runner, somebody's laptop — that path does not exist, and
 * naming a binary that is not there fails every test before it starts. So it
 * is used only if it is really on disk; otherwise Playwright uses the
 * browser it installed itself, which is the normal case everywhere but here.
 */
function chromiumPath(): string | undefined {
  const named = process.env['PLAYWRIGHT_CHROMIUM'];
  if (named !== undefined && named !== '') return named;
  const bundled = '/opt/pw-browsers/chromium';
  return existsSync(bundled) ? bundled : undefined;
}

const found = chromiumPath();

const LAUNCH = {
  ...(found === undefined ? {} : { executablePath: found }),
  args: [...CHROMIUM_ARGS],
};

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  /* One worker on CI, and the machine's own choice locally: the key is left
     out rather than set to undefined, which this repo's strict optional
     properties refuse. */
  ...(process.env['CI'] ? { workers: 1 } : {}),
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:5173',
    trace: 'off',
    launchOptions: LAUNCH,
  },
  // One project per required size, so a run covers all five and no two
  // projects can write to the same screenshot path.
  projects: SCREEN_SIZES.map((size) => ({
    name: size.name,
    use: {
      ...(size.width < 500 ? devices['Pixel 7'] : devices['Desktop Chrome']),
      viewport: { width: size.width, height: size.height },
      deviceScaleFactor: 2,
    },
  })),
  /*
   * Started only when no base URL was handed in. Spread rather than set to
   * `undefined`, because the key being present and undefined is not the same
   * as the key being absent, and Playwright's own types say so.
   */
  ...(process.env['E2E_BASE_URL']
    ? {}
    : {
        webServer: {
          /*
           * `--bypass-lock` because Vite refuses to start a second dev
           * server for the same project and tells you to pass it. On a CI
           * runner there is never another one, so the flag changes nothing
           * there; on a machine where somebody is already working it is the
           * difference between this config running and this config failing
           * before the first test. The CI job was unverifiable locally
           * without it.
           */
          command: 'pnpm --filter @roomate/client exec vite --port 5173 --strictPort --bypass-lock',
          url: 'http://localhost:5173',
          reuseExistingServer: !process.env['CI'],
          timeout: 120_000,
        },
      }),
});
