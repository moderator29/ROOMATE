/**
 * The review harness (W-01 in `docs/IDEAS.md`): shoot a place at five
 * distances by day and at dusk, write the contact sheet and the cost.
 *
 * `reviewPlace` is the whole tool. A lane calls it from a spec of its own, or
 * runs `tests/e2e/review-harness.spec.ts` with `REVIEW_PLACES` set. How to
 * use it is in `docs/design/recs/W-01.md`.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, type Page } from '@playwright/test';
import {
  REVIEW_BLOCKED_SHARE,
  REVIEW_BOARD,
  REVIEW_EXTRA_SIZES,
  REVIEW_LIGHTS,
  REVIEW_MAIN_SIZE,
  REVIEW_NIGHT,
  REVIEW_SHOTS,
  REVIEW_VOID_LIMIT,
  type ReviewTarget,
} from '../../../packages/content/src/recs/review.ts';
import { INTERIORS } from '../../../packages/content/src/building/index.ts';

/** What the review stage hangs off its window for this tool. */
interface StageWindow {
  __recsReady?: boolean;
  __recsCost?: StageCostRead;
  __recsGo?: (search: string) => void;
  __recsInterior?: boolean;
}

export interface FrameCost {
  readonly calls: number;
  readonly triangles: number;
  /** Null where the page that drew the frame cannot report it. */
  readonly geometries: number | null;
  readonly textures: number | null;
  readonly textureBytes: number | null;
  readonly lights: number | null;
}

export interface FrameRecord {
  readonly shot: string;
  readonly light: string;
  readonly size: string;
  /** File name inside the place's folder, or null when the frame does not exist. */
  readonly file: string | null;
  /** Why there is no frame, in plain words. */
  readonly missing: string | null;
  readonly cost: FrameCost | null;
  /** Share of the frame below the horizon that is the clear colour. */
  readonly voidShare: number | null;
  /** Share of the frame filled by its one commonest flat colour: high when the lens is in a wall. */
  readonly flatShare: number | null;
}

export interface ReviewResult {
  readonly target: ReviewTarget;
  readonly folder: string;
  readonly frames: readonly FrameRecord[];
}

export interface ReviewOptions {
  /** Folder the place's own folder is made in. */
  readonly out: string;
  /** Fail the calling test when a frame shows the clear colour or is blocked. Default true. */
  readonly failOnVoid?: boolean;
}

const ROOM_SETTLE_MS = 6000;
const STAGE_SETTLE_MS = 2500;
const JPEG = { type: 'jpeg', quality: 82 } as const;

/** Share of the frame below `horizon` (0 top, 1 bottom) that is magenta. */
async function voidShare(page: Page, shot: Buffer, horizon: number): Promise<number> {
  return page.evaluate(
    async ({ base64, from }) => {
      const blob = await (await fetch(`data:image/png;base64,${base64}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d');
      if (context === null) return 1;
      context.drawImage(bitmap, 0, 0);
      /* A few rows of grace under the horizon line: antialiasing lives there. */
      const top = Math.min(bitmap.height - 1, Math.ceil(bitmap.height * from) + 6);
      const data = context.getImageData(0, top, bitmap.width, bitmap.height - top).data;
      let magenta = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i] ?? 0;
        const g = data[i + 1] ?? 0;
        const b = data[i + 2] ?? 0;
        if (r > 235 && b > 235 && g < 30) magenta += 1;
      }
      return magenta / Math.max(1, data.length / 4);
    },
    { base64: shot.toString('base64'), from: horizon },
  );
}

/** Share of the frame taken by its commonest colour, with colours rounded to sixteen steps a channel. */
async function flatShare(page: Page, shot: Buffer): Promise<number> {
  return page.evaluate(async (base64) => {
    const blob = await (await fetch(`data:image/jpeg;base64,${base64}`)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = 211;
    canvas.height = 98;
    const context = canvas.getContext('2d');
    if (context === null) return 0;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const counts = new Map<number, number>();
    for (let i = 0; i < data.length; i += 4) {
      const key =
        (((data[i] ?? 0) >> 4) << 8) | (((data[i + 1] ?? 0) >> 4) << 4) | ((data[i + 2] ?? 0) >> 4);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Math.max(...counts.values()) / (data.length / 4);
  }, shot.toString('base64'));
}

interface StageCostRead {
  readonly calls: number;
  readonly triangles: number;
  readonly geometries: number;
  readonly textures: number;
  readonly textureBytes: number;
  readonly lights: number;
  readonly horizon: number;
}

function stageSearch(
  target: ReviewTarget,
  shot: string,
  hours: number,
  probe: boolean,
  free?: { readonly cam: readonly number[]; readonly aim: readonly number[] },
): string {
  const base =
    target.kind === 'lab'
      ? `?panel=off&scene=${target.id.split('/')[1] ?? 'street'}${
          target.id.split('/')[2] === undefined ? '' : `&district=${target.id.split('/')[2]}`
        }`
      : `?scene=district&place=${target.id}`;
  const lens = free === undefined ? '' : `&cam=${free.cam.join(',')}&aim=${free.aim.join(',')}`;
  return `${base}&shot=${shot}&hours=${hours}${probe ? '&void' : ''}${lens}`;
}

async function aimStage(page: Page, search: string): Promise<StageCostRead> {
  await page.evaluate((next) => {
    (window as unknown as StageWindow).__recsReady = false;
    (window as unknown as StageWindow).__recsGo?.(next);
  }, search);
  await page.waitForFunction(
    () => (window as unknown as StageWindow).__recsReady === true,
    undefined,
    { timeout: 90_000 },
  );
  await page.waitForTimeout(STAGE_SETTLE_MS);
  const cost = await page.evaluate(() => (window as unknown as StageWindow).__recsCost ?? null);
  if (cost === null) throw new Error('The review stage reported no cost.');
  return cost;
}

/** The one interior frame of a registry place, through the game's own room preview. */
async function roomFrame(
  page: Page,
  target: ReviewTarget,
  light: { readonly id: string; readonly hours: number },
  folder: string,
): Promise<FrameRecord> {
  const base = { shot: 'interior', light: light.id, size: REVIEW_MAIN_SIZE.name };
  /* The preview draws the flat for a place with no inside of its own: say so, never pass it off. */
  if (!(target.id in INTERIORS)) {
    return {
      ...base,
      file: null,
      missing: 'No interior is built at this place.',
      cost: null,
      voidShare: null,
      flatShare: null,
    };
  }
  const query = `/?room&debug=1&place=${target.id}&hours=${light.hours}`;
  await page.goto(`${query}&void`);
  const stage = page.locator('[data-testid="house-scene"] canvas');
  await stage.waitFor({ timeout: 60_000 });
  await page.waitForTimeout(ROOM_SETTLE_MS);
  const perf = await page.evaluate(() => {
    const read = (window as unknown as { __roomatePerf?: { drawCalls: number; triangles: number } })
      .__roomatePerf;
    return read === undefined ? null : { calls: read.drawCalls, triangles: read.triangles };
  });
  const share = await voidShare(page, await page.screenshot(), 0.45);
  await page.goto(query);
  await stage.waitFor({ timeout: 60_000 });
  await page.waitForTimeout(ROOM_SETTLE_MS);
  const file = `interior-${light.id}.jpg`;
  const taken = await page.screenshot({ path: `${folder}/${file}`, ...JPEG });
  return {
    ...base,
    file,
    missing: null,
    cost:
      perf === null
        ? null
        : { ...perf, geometries: null, textures: null, textureBytes: null, lights: null },
    voidShare: share,
    flatShare: await flatShare(page, taken),
  };
}

function megabytes(bytes: number | null): string {
  return bytes === null ? 'not reported' : `${(bytes / 1_048_576).toFixed(1)} MB`;
}

function sheetHtml(result: ReviewResult, root: string): string {
  const board = REVIEW_BOARD[result.target.category];
  const toRepo = relative(resolve(root, result.folder), root) || '.';
  const cell = (frame: FrameRecord | undefined): string => {
    if (frame === undefined) return '<td class="none">Not shot.</td>';
    if (frame.file === null) return `<td class="none">${frame.missing ?? 'No frame.'}</td>`;
    const cost = frame.cost;
    const voided = (frame.voidShare ?? 0) > REVIEW_VOID_LIMIT;
    const blocked = (frame.flatShare ?? 0) > REVIEW_BLOCKED_SHARE;
    const line =
      cost === null
        ? 'Cost not reported.'
        : `${cost.calls} draws, ${cost.triangles.toLocaleString('en')} triangles, ${megabytes(
            cost.textureBytes,
          )} textures${cost.lights === null ? '' : `, ${cost.lights} lights`}`;
    return `<td><img src="${frame.file}" alt=""><p>${line}</p>${
      voided
        ? `<p class="fail">Clear colour on ${((frame.voidShare ?? 0) * 100).toFixed(2)}% of the ground.</p>`
        : ''
    }${
      blocked
        ? `<p class="fail">Blocked: one flat colour fills ${Math.round((frame.flatShare ?? 0) * 100)}% of the frame.</p>`
        : ''
    }</td>`;
  };
  const ref = (path: string): string =>
    `<td class="ref"><img src="${toRepo}/${path}" alt=""><p>${path}</p></td>`;
  const find = (shot: string, light: string, size: string = REVIEW_MAIN_SIZE.name) =>
    result.frames.find((f) => f.shot === shot && f.light === light && f.size === size);
  const rows = REVIEW_SHOTS.map((shot) => {
    const pair = board.frames[shot.id];
    return `<tr><th>${shot.label}</th>${cell(find(shot.id, 'day'))}${ref(pair.day)}${cell(find(shot.id, 'dusk'))}${ref(pair.dusk)}</tr>`;
  }).join('\n');
  const extras = REVIEW_EXTRA_SIZES.map(
    (size) =>
      `<tr><th>Street, ${size.width}x${size.height}</th>${cell(find('street', 'day', size.name))}<td class="ref"></td>${cell(find('street', 'dusk', size.name))}<td class="ref"></td></tr>`,
  ).join('\n');
  const night = result.frames.filter((frame) => frame.light === 'night' && frame.file !== null);
  const crops = (result.target.closeUps ?? [])
    .map(
      (close) =>
        `<tr><th>Close: ${close.label}</th>${cell(find(`close-${close.tag}`, 'day'))}<td class="ref"></td>${cell(find(`close-${close.tag}`, 'dusk'))}<td class="ref"></td></tr>`,
    )
    .join('\n');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Review: ${result.target.tag}</title>
<style>
body{margin:16px;background:#16161a;color:#f1efe9;font:14px/1.4 system-ui,sans-serif}
h1{font-size:20px;margin:0 0 4px}
table{border-collapse:collapse;width:100%;table-layout:fixed}
th{width:120px;text-align:left;vertical-align:top;padding:8px 8px 8px 0;font-weight:600}
td{vertical-align:top;padding:6px}
img{width:100%;display:block;border-radius:4px;background:#000}
p{margin:4px 0 0;color:#b9b6ad;word-break:break-all}
.ref p{color:#8f8c84}
.none{color:#b9b6ad;font-style:italic}
.fail{color:#ff8a7a;font-weight:600}
thead td{font-weight:600;color:#f1efe9}
</style></head><body>
<h1>${result.target.tag}</h1>
<p>${result.target.id}. Board category: ${board.name}. Frames at ${REVIEW_MAIN_SIZE.width}x${REVIEW_MAIN_SIZE.height} unless a row says otherwise. Each board frame is the one the quality board names for that kind of shot and that light.</p>
<table><thead><tr><th></th><td>Ours, day</td><td>Board, day</td><td>Ours, dusk</td><td>Board, dusk</td></tr></thead>
<tbody>
${rows}
${extras}
${crops}
</tbody></table>
${
  night.length === 0
    ? ''
    : `<h1>Night pass</h1><table><tbody><tr>${night
        .map(
          (frame) =>
            `<td><img src="${frame.file ?? ''}" alt=""><p>${frame.shot}, ${REVIEW_NIGHT.label.toLowerCase()}</p></td>`,
        )
        .join('')}</tr></tbody></table>`
}
</body></html>
`;
}

/**
 * Shoot one place. Writes its frames, `cost.json`, `sheet.html` and
 * `sheet.jpg` into `<out>/<tag>/` and returns what it found.
 */
export async function reviewPlace(
  page: Page,
  target: ReviewTarget,
  options: ReviewOptions,
): Promise<ReviewResult> {
  const root = process.cwd();
  const folder = `${options.out}/${target.tag}`;
  await mkdir(folder, { recursive: true });
  const frames: FrameRecord[] = [];

  await page.setViewportSize(REVIEW_MAIN_SIZE);
  await page.goto(
    `/recs.html${stageSearch(target, 'street', REVIEW_LIGHTS[0]?.hours ?? 11, false)}`,
  );
  await page.locator('[data-testid="recs-stage"] canvas').waitFor({ timeout: 60_000 });
  await page.waitForFunction(
    () => (window as unknown as StageWindow).__recsReady === true,
    undefined,
    { timeout: 120_000 },
  );
  const hasInterior = await page.evaluate(
    () => (window as unknown as StageWindow).__recsInterior === true,
  );

  for (const light of REVIEW_LIGHTS) {
    for (const shot of REVIEW_SHOTS) {
      if (shot.id === 'interior' && (target.kind === 'district' || !hasInterior)) continue;
      const cost = await aimStage(page, stageSearch(target, shot.id, light.hours, false));
      const file = `${shot.id}-${light.id}.jpg`;
      const taken = await page.screenshot({ path: `${folder}/${file}`, ...JPEG });
      const flat = await flatShare(page, taken);
      const probe = await aimStage(page, stageSearch(target, shot.id, light.hours, true));
      const share = await voidShare(page, await page.screenshot(), probe.horizon);
      frames.push({
        shot: shot.id,
        light: light.id,
        size: REVIEW_MAIN_SIZE.name,
        file,
        missing: null,
        cost: {
          calls: cost.calls,
          triangles: cost.triangles,
          geometries: cost.geometries,
          textures: cost.textures,
          textureBytes: cost.textureBytes,
          lights: cost.lights,
        },
        voidShare: share,
        flatShare: flat,
      });
    }
    for (const close of target.closeUps ?? []) {
      const cost = await aimStage(page, stageSearch(target, 'street', light.hours, false, close));
      const file = `close-${close.tag}-${light.id}.jpg`;
      const taken = await page.screenshot({ path: `${folder}/${file}`, ...JPEG });
      frames.push({
        shot: `close-${close.tag}`,
        light: light.id,
        size: REVIEW_MAIN_SIZE.name,
        file,
        missing: null,
        cost: {
          calls: cost.calls,
          triangles: cost.triangles,
          geometries: cost.geometries,
          textures: cost.textures,
          textureBytes: cost.textureBytes,
          lights: cost.lights,
        },
        voidShare: null,
        flatShare: await flatShare(page, taken),
      });
    }
    for (const size of REVIEW_EXTRA_SIZES) {
      await page.setViewportSize(size);
      const cost = await aimStage(page, stageSearch(target, 'street', light.hours, false));
      const file = `street-${light.id}-${size.name}.jpg`;
      await page.screenshot({ path: `${folder}/${file}`, ...JPEG });
      frames.push({
        shot: 'street',
        light: light.id,
        size: size.name,
        file,
        missing: null,
        cost: {
          calls: cost.calls,
          triangles: cost.triangles,
          geometries: cost.geometries,
          textures: cost.textures,
          textureBytes: cost.textureBytes,
          lights: cost.lights,
        },
        voidShare: null,
        flatShare: null,
      });
    }
    await page.setViewportSize(REVIEW_MAIN_SIZE);
  }

  /* The night pass: the low follow, the inside and the close crops again, at full night. */
  const nightShots = [
    ...REVIEW_SHOTS.filter(
      (shot) => shot.id === 'follow' || (shot.id === 'interior' && hasInterior),
    ).map((shot) => ({
      name: shot.id,
      search: stageSearch(target, shot.id, REVIEW_NIGHT.hours, false),
    })),
    ...(target.closeUps ?? []).map((close) => ({
      name: `close-${close.tag}`,
      search: stageSearch(target, 'street', REVIEW_NIGHT.hours, false, close),
    })),
  ];
  for (const shot of nightShots) {
    const cost = await aimStage(page, shot.search);
    const file = `${shot.name}-night.jpg`;
    await page.screenshot({ path: `${folder}/${file}`, ...JPEG });
    frames.push({
      shot: shot.name,
      light: 'night',
      size: REVIEW_MAIN_SIZE.name,
      file,
      missing: null,
      cost: {
        calls: cost.calls,
        triangles: cost.triangles,
        geometries: cost.geometries,
        textures: cost.textures,
        textureBytes: cost.textureBytes,
        lights: cost.lights,
      },
      voidShare: null,
      flatShare: null,
    });
  }

  if (target.kind === 'district') {
    for (const light of REVIEW_LIGHTS) frames.push(await roomFrame(page, target, light, folder));
  } else if (!hasInterior) {
    for (const light of REVIEW_LIGHTS) {
      frames.push({
        shot: 'interior',
        light: light.id,
        size: REVIEW_MAIN_SIZE.name,
        file: null,
        missing: 'This module has no inside.',
        cost: null,
        voidShare: null,
        flatShare: null,
      });
    }
  }

  const result: ReviewResult = { target, folder, frames };
  await writeFile(`${folder}/cost.json`, `${JSON.stringify(result, null, 2)}\n`);
  await writeFile(`${folder}/sheet.html`, sheetHtml(result, root));
  await page.setViewportSize({ width: 1500, height: 900 });
  await page.goto(pathToFileURL(resolve(root, folder, 'sheet.html')).href);
  await page.waitForLoadState('load');
  await page.screenshot({ path: `${folder}/sheet.jpg`, fullPage: true, type: 'jpeg', quality: 78 });

  if (options.failOnVoid ?? true) {
    for (const frame of frames) {
      expect(
        frame.voidShare ?? 0,
        `${target.tag}: the ${frame.shot} frame (${frame.light}) shows the clear colour`,
      ).toBeLessThanOrEqual(REVIEW_VOID_LIMIT);
      expect(
        frame.flatShare ?? 0,
        `${target.tag}: the ${frame.shot} frame (${frame.light}) is blocked by one flat surface`,
      ).toBeLessThanOrEqual(REVIEW_BLOCKED_SHARE);
    }
  }
  return result;
}
