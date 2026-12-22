/**
 * Photographs a stepped dev page (`?motion=`, `?clips=`, `?seats=`: any page
 * that mounts `Stepper`) at several moments and tiles the stills into one
 * contact sheet, so a movement can be judged frame by frame:
 *
 * `pnpm tsx tools/dev/shoot-sequence.ts <url> <out.jpg> <WxH> <cols> <frame> ...`
 *
 * Each `<frame>` is `label|seconds|script`: the script (optional) runs in the
 * page, the clock is stepped by `seconds`, and a still is taken. A label that
 * starts with `-` runs and steps but takes no still. The dev server must be up.
 * With `SHOOT_LIVE` set the page keeps its own clock (the game, the room preview)
 * and `seconds` is waited instead of stepped. Before the first frame it waits
 * until the raccoon is in the scene and drawn, however long his model takes.
 */

import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';

const [url, out, size = '390x844', colsText = '4', ...frames] = process.argv.slice(2);
if (url === undefined || out === undefined || frames.length === 0) {
  console.error('Usage: tsx tools/dev/shoot-sequence.ts <url> <out.jpg> <WxH> <cols> <frame> ...');
  process.exit(1);
}
mkdirSync(dirname(out), { recursive: true });
const [w = 390, h = 844] = size.split('x').map(Number);
const cols = Number(colsText);
const bundled = '/opt/pw-browsers/chromium';
const browser = await chromium.launch({
  ...(existsSync(bundled) ? { executablePath: bundled } : {}),
  args: [
    '--no-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--js-flags=--max-old-space-size=4096',
  ],
});
const page = await browser.newPage({ viewport: { width: w, height: h } });
const errors: string[] = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url);
/* A page with a clock of its own (`SHOOT_LIVE`) is waited on; a stepped one is stepped. */
const live = process.env['SHOOT_LIVE'] !== undefined;
const settle = Number(process.env['SHOOT_SETTLE_MS'] ?? '6000');
/*
 * Never a fixed wait before a picture of a raccoon: on a loaded machine his
 * model took up to half a minute to arrive, and a sheet shot on a timer had
 * nobody in it. He is there when the page's own read-out says his skin is
 * drawn at full opacity (`__roomateSkins` on the room preview, `motionRead`
 * on the motion stage). A page with neither read-out has nobody to wait for
 * and is given `SHOOT_SETTLE_MS`.
 */
const HERE = `(() => {
  const skins = typeof window.__roomateSkins === 'function'
    ? window.__roomateSkins()
    : typeof window.motionRead === 'function' ? window.motionRead().meshes : null;
  if (skins === null) return 'none';
  return Array.isArray(skins) && skins.length > 0 &&
    skins.filter((line) => !String(line).startsWith('feet-shadow'))
      .every((line) => /opacity 1(\\.0+)?( |$)/.test(String(line))) ? 'here' : 'waiting';
})()`;
async function untilHeIsHere(step: boolean): Promise<void> {
  const deadline = Date.now() + 150_000;
  for (;;) {
    const state: unknown = await page.evaluate(HERE);
    if (state === 'here') return;
    if (state === 'none') {
      await page.waitForTimeout(settle);
      return;
    }
    if (Date.now() > deadline) throw new Error('nobody arrived to be photographed in 150 s');
    await page.waitForTimeout(500);
    if (step) await page.evaluate('window.roomateStep(0.25)');
  }
}
if (live) {
  await page.waitForSelector('canvas', { timeout: 120_000 });
  await page.waitForTimeout(1000);
  await untilHeIsHere(false);
  await page.waitForTimeout(1500);
} else {
  await page.waitForFunction('typeof window.roomateStep === "function"', undefined, {
    timeout: 120_000,
  });
  await page.waitForTimeout(1000);
  await page.evaluate('window.roomateStep(0.5)');
  await untilHeIsHere(true);
  await page.waitForTimeout(500);
  await page.evaluate('window.roomateStep(0.5)');
}

const stills: { readonly label: string; readonly data: string }[] = [];
for (const frame of frames) {
  const [label = '', seconds = '0', script = ''] = frame.split('|');
  if (script !== '') {
    const read: unknown = await page.evaluate(script);
    if (read !== undefined && read !== null) console.log(label, JSON.stringify(read));
  }
  if (Number(seconds) > 0) {
    if (live) await page.waitForTimeout(Number(seconds) * 1000);
    else await page.evaluate(`window.roomateStep(${Number(seconds)})`);
  }
  if (label.startsWith('-')) continue;
  const shot = await page.screenshot({ type: 'jpeg', quality: 88 });
  stills.push({ label, data: shot.toString('base64') });
}
await page.close();

const rows = Math.ceil(stills.length / cols);
const sheet = await browser.newPage({ viewport: { width: cols * w, height: rows * h } });
const cells = stills
  .map(
    ({ label, data }) =>
      `<div style="position:relative;width:${w}px;height:${h}px">` +
      `<img src="data:image/jpeg;base64,${data}" width="${w}" height="${h}" style="display:block">` +
      `<span style="position:absolute;left:8px;top:8px;font:600 15px sans-serif;color:#10192e;` +
      `background:#fff;padding:2px 6px">${label}</span></div>`,
  )
  .join('');
await sheet.setContent(
  `<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px)">${cells}</body>`,
);
await sheet.screenshot({ path: out, type: 'jpeg', quality: 82 });
console.log('saved', out, `${stills.length} stills`);
for (const e of [...new Set(errors)].slice(0, 5)) console.log('console:', e.slice(0, 300));
await browser.close();
