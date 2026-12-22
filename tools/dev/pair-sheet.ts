/**
 * Two runs of `shoot-camera.ts` side by side: the same places under two
 * framings, each still with its measured share of the screen printed under
 * it, so a choice between the two is made from numbers and pictures taken
 * the same way.
 *
 *   tools/dev/heavy.sh pnpm exec tsx tools/dev/pair-sheet.ts <out.jpg> <size> \
 *     "<title A>" <label A> <dir A>[,<dir A2>] "<title B>" <label B> <dir B>[,<dir B2>]
 *
 * Reads the json and the stills each run wrote. Draws no scene, so it needs
 * no turn of the render lock.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const [out, size = '390x844', titleA, labelA, dirsA, titleB, labelB, dirsB] = process.argv.slice(2);
if (out === undefined || dirsA === undefined || dirsB === undefined) {
  console.error(
    'Usage: tsx tools/dev/pair-sheet.ts <out.jpg> <size> <titleA> <labelA> <dirsA> <titleB> <labelB> <dirsB>',
  );
  process.exit(1);
}

interface Row {
  readonly id: string;
  readonly heightPx: number;
  readonly share: number;
  readonly inFrame: boolean;
  readonly measured: string;
}

function rows(label: string, dirs: string): { readonly row: Row; readonly image: string }[] {
  return dirs.split(',').flatMap((dir) => {
    const file = join(dir, `${label}-${size}.json`);
    if (!existsSync(file)) return [];
    return (JSON.parse(readFileSync(file, 'utf8')) as Row[]).map((row) => ({
      row,
      image: readFileSync(join(dir, `${label}-${row.id}-${size}.jpg`)).toString('base64'),
    }));
  });
}

const a = rows(labelA ?? '', dirsA);
const b = rows(labelB ?? '', dirsB);
const [w = 390] = size.split('x').map(Number);
const scale = w > 500 ? 0.36 : 0.5;
const cell = (title: string, found: { row: Row; image: string } | undefined): string =>
  found === undefined
    ? '<figure></figure>'
    : `<figure><img src="data:image/jpeg;base64,${found.image}"><figcaption>${title}: ${found.row.share.toFixed(1)}% (${String(found.row.heightPx)} px${found.row.inFrame ? '' : ', cropped'}, ${found.row.measured})</figcaption></figure>`;
const body = a
  .map(
    (left) =>
      `<section><h2>${left.row.id}</h2><div>${cell(titleA ?? 'A', left)}${cell(
        titleB ?? 'B',
        b.find((right) => right.row.id === left.row.id),
      )}</div></section>`,
  )
  .join('');

const bundled = '/opt/pw-browsers/chromium';
const browser = await chromium.launch({
  ...(existsSync(bundled) ? { executablePath: bundled } : {}),
  args: ['--no-sandbox'],
});
const page = await browser.newPage({
  viewport: { width: Math.ceil(w * scale * 8 + 160), height: 900 },
});
await page.setContent(
  `<style>body{margin:10px;background:#14182b;color:#fff;font:14px sans-serif;display:grid;grid-template-columns:repeat(4,max-content);gap:14px}h2{font-size:15px;margin:0 0 4px}section div{display:flex;gap:4px}figure{margin:0}img{width:${String(Math.round(w * scale))}px;display:block}figcaption{padding:4px 0;max-width:${String(Math.round(w * scale))}px}</style>${body}`,
);
await page.screenshot({ path: out, type: 'jpeg', quality: 74, fullPage: true });
await browser.close();
console.log(`${out}: ${String(a.length)} places`);
