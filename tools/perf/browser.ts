/**
 * The browser and the server the two perf tools drive.
 *
 * Chromium with SwiftShader, the same software renderer `playwright.config.ts`
 * uses, because nothing this runs on has a GPU. The client is served by Vite
 * on a port of the caller's choosing (dev server for the scene harness, the
 * production preview for the first-load test), or not at all when a base URL
 * is handed in.
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chromium, type Browser } from '@playwright/test';

const CHROMIUM_ARGS = [
  '--no-sandbox',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding',
  /* Lets the probe read the script heap (`performance.memory`) at full precision. */
  '--enable-precise-memory-info',
  /* Lets the probe collect garbage before it reads the heap, so the number is steady. */
  '--js-flags=--expose-gc',
];

function chromiumPath(): string | undefined {
  const named = process.env['PLAYWRIGHT_CHROMIUM'];
  if (named !== undefined && named !== '') return named;
  const bundled = '/opt/pw-browsers/chromium';
  return existsSync(bundled) ? bundled : undefined;
}

export async function launch(): Promise<Browser> {
  const path = chromiumPath();
  return chromium.launch({
    ...(path === undefined ? {} : { executablePath: path }),
    args: CHROMIUM_ARGS,
  });
}

export interface Served {
  readonly baseUrl: string;
  stop: () => void;
}

async function waitFor(url: string, timeoutMs: number): Promise<void> {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      /* Not listening yet. */
    }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`Nothing answered at ${url} within ${timeoutMs / 1000} s.`);
}

/**
 * Starts Vite for the client: `dev` for the scene harness (its `?at=`
 * instrument is dev-only), `preview` to serve the production build.
 */
async function answers(url: string): Promise<boolean> {
  try {
    await fetch(url);
    return true;
  } catch {
    return false;
  }
}

export async function serve(mode: 'dev' | 'preview', port: number): Promise<Served> {
  /*
   * Something already on the port would answer the readiness check, and the
   * run would measure it instead: a dev server left running once made the
   * first-load test count 22 MB of unbundled dev modules as the production
   * build. So a busy port is an error, not a server.
   */
  if (await answers(`http://localhost:${port}/`)) {
    throw new Error(
      `Port ${port} is already serving something. Stop it, or pass --port or --base-url.`,
    );
  }
  const args =
    mode === 'dev'
      ? [
          '--filter',
          '@roomate/client',
          'exec',
          'vite',
          '--port',
          String(port),
          '--strictPort',
          '--bypass-lock',
        ]
      : [
          '--filter',
          '@roomate/client',
          'exec',
          'vite',
          'preview',
          '--port',
          String(port),
          '--strictPort',
        ];
  const child: ChildProcess = spawn('pnpm', args, { detached: true, stdio: 'ignore' });
  const stop = (): void => {
    if (child.pid === undefined) return;
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      /* Already gone. */
    }
  };
  const baseUrl = `http://localhost:${port}`;
  try {
    await waitFor(`${baseUrl}/`, 120_000);
  } catch (error) {
    stop();
    throw error;
  }
  return { baseUrl, stop };
}

/**
 * A player past the welcome, sound off, at the graphics choice given, with
 * everything else as a player has it. Motion too: with it reduced there is
 * no first look and no easing, and a picture taken so showed twenty rooms in
 * a way nobody meets them.
 */
function seededProfile(quality: 'low' | 'medium' | 'high', reducedMotion: boolean): string {
  return JSON.stringify({
    name: 'Maple',
    characterId: 'boss',
    personality: 'chill',
    created: true,
    coinsMinor: 400_000,
    level: 1,
    xp: 0,
    settings: {
      masterVolume: 0,
      soundVolume: 0,
      musicVolume: 0,
      muted: true,
      quality,
      reducedMotion,
      haptics: false,
      textSize: 'regular',
      stickSide: 'left',
      highContrast: false,
    },
    stats: { daysSurvived: 0, choresDone: 0, rentPaid: 0, snacksStolen: 0 },
    welcome: { done: [], skipped: true },
    coached: true,
    owned: {},
    build: { height: 1, girth: 1 },
  });
}

/** The storage key the client keeps its profile under. */
const PROFILE_KEY = 'roomate.profile.v2';

/**
 * A page init script that saves the seeded profile before the game reads it.
 * A string, because this package is compiled without the DOM's types.
 * Reduced motion is for a picture of reduced motion.
 */
export function seedScript(quality: 'low' | 'medium' | 'high', reducedMotion = false): string {
  return `window.localStorage.setItem(${JSON.stringify(PROFILE_KEY)}, ${JSON.stringify(seededProfile(quality, reducedMotion))});`;
}

/** Reads `--name value` from the command line. */
export function flag(name: string): string | undefined {
  const at = process.argv.indexOf(`--${name}`);
  if (at === -1) return undefined;
  return process.argv[at + 1];
}

export function has(name: string): boolean {
  return process.argv.includes(`--${name}`);
}
