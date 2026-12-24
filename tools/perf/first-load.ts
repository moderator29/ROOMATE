/**
 * The first-load test: what a new player downloads before playing.
 *
 *   tools/dev/heavy.sh pnpm build:client
 *   tools/dev/heavy.sh pnpm perf:first-load
 *
 * Serves the production build with `vite preview` (or uses `--base-url`),
 * opens it in a fresh headless Chromium with an empty cache and service
 * workers blocked, and walks a new player's first session in one tab: the
 * title screen, the character studio, then the flat. Every response is
 * counted once, from the DevTools protocol; a file the cache answers on a
 * later step costs nothing, as it would on a phone.
 *
 * Two sizes per file: what the preview server sent (it never compresses)
 * and what a compressing host serves, which is brotli for text and the file
 * itself for media. The budget (`FIRST_LOAD_BUDGET`, 8 MB, CLAUDE.md §9) is
 * held against the second. Exit 1 when over.
 *
 * Writes `docs/perf/first-load.json` and refreshes `docs/perf/BUDGETS.md`.
 */

import { brotliCompressSync, constants } from 'node:zlib';
import { existsSync } from 'node:fs';
import { devices, type CDPSession, type Page } from '@playwright/test';
import { flatModels } from './flatModels.ts';
import { flag, launch, seedScript, serve, type Served } from './browser.ts';
import {
  compressible,
  judgeFirstLoad,
  kindOf,
  splitAtCutoff,
  type FirstLoadFile,
  type LoadStep,
  type TimedFile,
} from './report.ts';
import {
  FIRST_PLAYABLE_MARK,
  FIRST_PLAYABLE_SETTLE_MS,
} from '../../packages/content/src/perf/budgets.ts';
import { LATE_DRESSING } from '../../packages/content/src/furniture/models.ts';
import { DIST, writeFirstLoad } from './files.ts';

interface Pending {
  url: string;
  mimeType: string;
  cached: boolean;
  requestedAt: number;
}

class Recorder {
  private readonly pending = new Map<string, Pending>();
  private readonly inFlight = new Set<string>();
  private readonly askedAt = new Map<string, number>();
  private files: TimedFile[] = [];
  private bodies: Promise<void>[] = [];
  lastActivity = Date.now();

  constructor(private readonly cdp: CDPSession) {
    cdp.on('Network.requestWillBeSent', (event) => {
      this.inFlight.add(event.requestId);
      /* A redirect re-sends the same id: the first ask is the one that counts. */
      /*
       * The browser's own clock for when it asked, not when this process
       * heard: on a loaded machine the events arrive seconds late, and the
       * cutoff below is taken on the same browser clock.
       */
      if (!this.askedAt.has(event.requestId))
        this.askedAt.set(event.requestId, event.wallTime * 1000);
      this.lastActivity = Date.now();
    });
    cdp.on('Network.responseReceived', (event) => {
      const { response } = event;
      this.pending.set(event.requestId, {
        url: response.url,
        mimeType: response.mimeType,
        requestedAt: this.askedAt.get(event.requestId) ?? Date.now(),
        cached:
          response.fromDiskCache === true ||
          response.fromServiceWorker === true ||
          response.fromPrefetchCache === true ||
          response.status === 304,
      });
    });
    cdp.on('Network.loadingFailed', (event) => {
      this.inFlight.delete(event.requestId);
      this.pending.delete(event.requestId);
      this.lastActivity = Date.now();
    });
    cdp.on('Network.loadingFinished', (event) => {
      this.inFlight.delete(event.requestId);
      this.lastActivity = Date.now();
      const seen = this.pending.get(event.requestId);
      this.pending.delete(event.requestId);
      if (seen === undefined || seen.cached || !/^https?:/.test(seen.url)) return;
      const kind = kindOf(seen.url, seen.mimeType);
      const wireBytes = event.encodedDataLength;
      const { requestedAt } = seen;
      if (!compressible(seen.url, kind)) {
        this.files.push({ url: seen.url, wireBytes, servedBytes: wireBytes, kind, requestedAt });
        return;
      }
      this.bodies.push(
        this.cdp
          .send('Network.getResponseBody', { requestId: event.requestId })
          .then((body) => {
            const raw = Buffer.from(body.body, body.base64Encoded ? 'base64' : 'utf8');
            const brotli = brotliCompressSync(raw, {
              params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
            });
            this.files.push({
              url: seen.url,
              wireBytes,
              servedBytes: Math.min(brotli.byteLength, raw.byteLength),
              kind,
              requestedAt,
            });
          })
          .catch(() => {
            this.files.push({
              url: seen.url,
              wireBytes,
              servedBytes: wireBytes,
              kind,
              requestedAt,
            });
          }),
      );
    });
  }

  /** Waits until nothing has been asked for or answered for `quietMs`. */
  async settle(quietMs: number, timeoutMs: number): Promise<void> {
    const until = Date.now() + timeoutMs;
    while (Date.now() < until) {
      if (this.inFlight.size === 0 && Date.now() - this.lastActivity >= quietMs) break;
      await new Promise((done) => setTimeout(done, 250));
    }
    await Promise.all(this.bodies);
  }

  /** The files finished since the last call. */
  async take(): Promise<TimedFile[]> {
    await Promise.all(this.bodies);
    const taken = this.files;
    this.files = [];
    this.bodies = [];
    return taken;
  }
}

const QUIET_MS = 3_000;
const STEP_TIMEOUT_MS = 90_000;
/** Without a graphics chip the flat's door alone has taken 70 s. */
const PLAYABLE_TIMEOUT_MS = 150_000;
/** After the mark: the last of the late ones is asked for this long after the player is in, and some more. */
const LATE_MS = LATE_DRESSING.afterSeconds * 1000 + 12_000;

async function step(
  recorder: Recorder,
  name: string,
  description: string,
  act: () => Promise<void>,
): Promise<LoadStep> {
  await act();
  /* The quiet window starts at the action, not at the last step's final response. */
  recorder.lastActivity = Date.now();
  await recorder.settle(QUIET_MS, STEP_TIMEOUT_MS);
  return { name, description, files: splitAtCutoff(await recorder.take(), Infinity).first };
}

/**
 * The step that ends the first load. It waits for the game's own
 * first-playable mark, then the fixed settle, and takes that moment as the
 * cutoff. It still waits for the network to go quiet, so everything the
 * game asks for afterwards is measured, but those files arrive late and are
 * held to their own budget.
 */
async function playableStep(
  recorder: Recorder,
  page: Page,
  name: string,
  description: string,
  act: () => Promise<void>,
): Promise<{ step: LoadStep; late: LoadStep }> {
  await act();
  /* A string, because this package is compiled without the DOM's types. */
  await page.waitForFunction(
    `performance.getEntriesByName(${JSON.stringify(FIRST_PLAYABLE_MARK)}).length > 0`,
    undefined,
    { timeout: PLAYABLE_TIMEOUT_MS, polling: 100 },
  );
  const markedAt = Number(
    await page.evaluate(
      `performance.getEntriesByName(${JSON.stringify(FIRST_PLAYABLE_MARK)})[0].startTime`,
    ),
  );
  /* The mark on the browser's wall clock, the clock the requests are timed on. */
  const markedAtWall = Number(await page.evaluate('performance.timeOrigin')) + markedAt;
  console.log(`First playable ${(markedAt / 1000).toFixed(1)} s after the flat's page opened.`);
  /* The late ones wait their turn in silence, and silence alone read as the end of them. */
  await new Promise((done) => setTimeout(done, Math.max(FIRST_PLAYABLE_SETTLE_MS, LATE_MS)));
  /*
   * Taken from the mark itself, not from when this process noticed it: the
   * page polls between frames, and on a loaded machine a frame can take
   * seconds, so a cutoff taken here once counted dressing asked for 6 s
   * after the mark as first load (16 December, 9.31 MB).
   */
  const cutoff = markedAtWall + FIRST_PLAYABLE_SETTLE_MS;
  recorder.lastActivity = Date.now();
  await recorder.settle(QUIET_MS, STEP_TIMEOUT_MS);
  const { first, late } = splitAtCutoff(await recorder.take(), cutoff);
  return {
    step: { name, description, files: first },
    late: {
      name: 'Arrives late',
      description: 'What the game asks for once the player can play: late roommates, dressing.',
      files: late,
    },
  };
}

async function visible(page: Page, selector: string): Promise<void> {
  await page.waitForSelector(selector, { timeout: STEP_TIMEOUT_MS });
}

async function main(): Promise<void> {
  const port = Number(flag('port') ?? '51823');
  const given = flag('base-url');
  if (given === undefined && !existsSync(`${DIST}/index.html`)) {
    throw new Error('No production build: run `pnpm build:client` first.');
  }
  const served: Served =
    given === undefined
      ? await serve('preview', port)
      : { baseUrl: given.replace(/\/$/, ''), stop: () => undefined };
  const browser = await launch();
  try {
    const viewport = { width: 844, height: 390 };
    const context = await browser.newContext({
      ...devices['Pixel 7'],
      viewport,
      serviceWorkers: 'block',
      baseURL: served.baseUrl,
    });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    const recorder = new Recorder(cdp);

    const steps: LoadStep[] = [];
    steps.push(
      await step(recorder, 'Title', 'A new player opens the game: the title screen.', async () => {
        await page.goto('/');
        await visible(page, 'body');
      }),
    );
    steps.push(
      await step(recorder, 'Character studio', 'They go on to make their raccoon.', async () => {
        /* A string, because this package is compiled without the DOM's types. */
        await page.evaluate("window.location.hash = '#create'");
      }),
    );
    const flat = await playableStep(
      recorder,
      page,
      'The flat',
      'Made, they arrive in Flat 3B: up to the player in and the flat drawn.',
      async () => {
        await page.addInitScript(seedScript('medium'));
        await page.goto('/#play');
        await visible(page, 'canvas');
      },
    );
    steps.push(flat.step);

    const load: FirstLoadFile = {
      measuredAt: new Date().toISOString(),
      viewport: `${viewport.width}x${viewport.height}`,
      steps,
      late: flat.late,
      flatModels: flatModels(),
    };
    writeFirstLoad(load);
    const verdict = judgeFirstLoad(load);
    const mb = (bytes: number): string => (bytes / 1_000_000).toFixed(2);
    for (const each of steps) {
      const bytes = each.files.reduce((total, file) => total + file.servedBytes, 0);
      console.log(
        `${each.name.padEnd(18)} ${String(each.files.length).padStart(4)} files  ${mb(bytes)} MB as served`,
      );
    }
    console.log(
      `First load: ${mb(verdict.totalServedBytes)} MB as served (${mb(verdict.totalWireBytes)} MB uncompressed); first-screen script ${(verdict.initialScriptBytes / 1000).toFixed(0)} KB. ${verdict.pass ? 'PASS' : 'FAIL'}`,
    );
    console.log(
      `Arrives late: ${String(flat.late.files.length)} files, ${mb(verdict.lateServedBytes)} MB as served. ${verdict.latePass ? 'PASS' : 'FAIL'}`,
    );
    /* Late bytes fail the run too, now that they are under their 4 MB (DECISIONS, 16 December). */
    process.exitCode = verdict.pass && verdict.latePass ? 0 : 1;
  } finally {
    await browser.close();
    served.stop();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
