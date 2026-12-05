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

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  workers: process.env['CI'] ? 1 : undefined,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:5173',
    trace: 'off',
    launchOptions: {
      // This image ships one Chromium build; point every project at it rather
      // than downloading a second copy for the pinned Playwright version.
      executablePath: process.env['PLAYWRIGHT_CHROMIUM'] ?? '/opt/pw-browsers/chromium',
      args: [
        '--no-sandbox',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
      ],
    },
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
  webServer: process.env['E2E_BASE_URL']
    ? undefined
    : {
        command: 'pnpm --filter @roomate/client dev',
        url: 'http://localhost:5173',
        reuseExistingServer: !process.env['CI'],
        timeout: 120_000,
      },
});
