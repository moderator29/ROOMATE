/** Scratch: the city map at the film's size, tried by hand before the takes. No 3D, so no render lock. */
import { launch } from '../perf/browser.ts';
import { worktreePort } from '../dev/worktree.ts';
const OUT = '/tmp/claude-0/s/831840337654/scratchpad/film-world/map';
const browser = await launch();
const context = await browser.newContext({
  viewport: { width: 960, height: 540 },
  deviceScaleFactor: 1.334,
  hasTouch: true,
});
await context.addInitScript(
  `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(JSON.stringify({ name: 'Freeloader', characterId: 'freeloader', personality: 'chill', created: true, coinsMinor: 54000, settings: { muted: true, masterVolume: 0, soundVolume: 0, musicVolume: 0, stickSide: 'left' }, welcome: { done: ['hello'], skipped: true }, coached: true }))});`,
);
const page = await context.newPage();
page.on('pageerror', (e) => console.log('error', e.message.slice(0, 200)));
const began = Date.now();
const shoot = async (name: string): Promise<void> => {
  await page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 88 });
  console.log(name, ((Date.now() - began) / 1000).toFixed(0) + 's');
};
await page.goto(`http://127.0.0.1:${String(worktreePort())}/#map`);
await page.getByTestId('map-screen').waitFor({ timeout: 60000 });
await page.waitForTimeout(2500);
const clock = (hour: number, minute: number) =>
  page.evaluate(
    async ([h, m]) => {
      const path = '/src/game/store.ts';
      const mod = (await import(/* @vite-ignore */ path)) as {
        useGameStore: { getState: () => { patch: (p: unknown) => void } };
      };
      mod.useGameStore.getState().patch({ clock: { day: 1, minuteOfDay: h * 60 + m } });
    },
    [hour, minute] as const,
  );
for (const [name, h] of [
  ['day', 11],
  ['dusk', 17],
  ['night', 21],
] as const) {
  await clock(h, 5).catch((e: unknown) => console.log(String(e).slice(0, 300)));
  await page.waitForTimeout(2500);
  await shoot(`city-${name}`);
}
const ids = await page.evaluate(() =>
  [...document.querySelectorAll('[data-testid]')].map((e) => e.getAttribute('data-testid')),
);
console.log(ids.join(' '));
const seen = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[data-testid]')]
      .map((e) => e.getAttribute('data-testid'))
      .filter((x) => !/^(mark|row|map-filter)/.test(x ?? ''))
      .join(' '),
  );
const put = (place: string, at: { x: number; z: number; facing: number }) =>
  page
    .evaluate(
      async ([where, spot]) => {
        const path = '/src/world/place/placeStore.ts';
        const mod = (await import(/* @vite-ignore */ path)) as {
          usePlace: { getState: () => { placeAt: (p: string, l: unknown) => void } };
        };
        mod.usePlace.getState().placeAt(where, spot);
      },
      [place, at] as const,
    )
    .catch((e: unknown) => console.log(String(e).slice(0, 200)));
const R = 'mainland/riverside';
const go = async (name: string, mark: string, h: number): Promise<void> => {
  await clock(h, 5);
  await page.waitForTimeout(1500);
  await shoot(`${name}-0`);
  await page
    .getByTestId(mark)
    .first()
    .click({ timeout: 4000 })
    .catch((e: unknown) => console.log(name, String(e).slice(0, 200)));
  await page.waitForTimeout(1500);
  await shoot(`${name}-1`);
  await page
    .getByTestId('panel-go')
    .click({ timeout: 3000 })
    .catch(() => console.log(name, 'no go'));
  await page.waitForTimeout(1200);
  await shoot(`${name}-2`);
  console.log(
    name,
    (
      await page
        .getByTestId('map-sheet')
        .innerText()
        .catch(() => '')
    )
      .replaceAll('\n', ' | ')
      .slice(0, 300),
  );
  await page
    .getByTestId('go-back')
    .click({ timeout: 2000 })
    .catch(() => undefined);
  await page
    .getByTestId('panel-back')
    .click({ timeout: 2000 })
    .catch(() => undefined);
  await page
    .getByTestId('map-whole')
    .click({ timeout: 2000 })
    .catch(() => undefined);
  await page.waitForTimeout(900);
};
await go('long-room', `row-${R}/market-row/block-g/long-room`, 11);
await put(`${R}/market-row/fairlight-square/the-deep-end`, { x: 0, z: 0, facing: 0 });
await go('home', `row-${R}/market-row/block-a/number-14/f3/flat-3b`, 23);
await put(`${R}/the-green`, { x: 48, z: 48, facing: 0 });
await go('airport', `edge-${R}/airport-edge`, 16);
await go('fern', `row-${R}/larkhill/fern-close/glasshouse`, 15);
await browser.close();
