/**
 * Draws the pictures a pasted link unfolds into (`public/share/*.jpg`), from
 * the words in `site/copy/share.ts` and the site's own type, colours and cast.
 *
 *   npx tsx tools/stills/share-cards.ts [--url http://127.0.0.1:5173]
 *
 * It needs the dev server for the fonts and tokens, and no 3D.
 */

import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SHARE } from '../../apps/client/src/site/copy/share.ts';
import { HEAP } from '../../apps/client/src/site/landing/heap.ts';
import { flag, launch } from '../perf/browser.ts';

const SIZE = { width: 1200, height: 630 } as const;
const MEDIA = '/media/landing';

interface Drawing {
  readonly says: readonly string[];
  readonly ground: string;
  readonly dark: boolean;
  /** Everything but the words. */
  readonly art: string;
}

function card({ says, ground, dark, art }: Drawing): string {
  return `<style>
    .card { position: fixed; inset: 0; z-index: 999; overflow: hidden; background: var(--site-${ground});
      color: var(--site-${dark ? 'snow' : 'ink'}); font-family: var(--site-font-text); }
    .card * { position: absolute; }
    .card .says { left: 64px; bottom: 60px; font-size: 108px; font-weight: 850; line-height: .9;
      font-stretch: var(--site-wide); letter-spacing: -.05em; word-spacing: .09em; white-space: pre; }
    .card .mark { left: 60px; top: 44px; transform: scale(1.9); transform-origin: 0 0; }
    .card .who { right: -30px; top: 34px; height: 900px; }
    .card .street { left: 0; top: -45px; width: 1200px; }
  </style><div class="card">${art}<div class="says">${says.join('\n')}</div></div>`;
}

/** The hero's drawn snow, for the words to stand on. */
function heap(): string {
  const [width, height] = HEAP.wide.size;
  return `<svg class="street" viewBox="0 0 ${String(width)} ${String(height)}">
    <path d="${HEAP.wide.behind}" fill="var(--site-snow-shade)"/>
    <path d="${HEAP.wide.body}" fill="var(--site-snow)"/></svg>`;
}

async function main(): Promise<void> {
  const url = flag('url') ?? 'http://127.0.0.1:5173';
  const out = resolve('apps/client/public/share');
  mkdirSync(out, { recursive: true });
  const cards = new Map<string, string>([
    [
      'home',
      card({
        says: ['Someone ate', 'your breakfast.'],
        ground: 'snow',
        dark: false,
        art: `<img class="street" src="${MEDIA}/hero-wide.webp">${heap()}`,
      }).replace('108px', '46px'),
    ],
  ]);
  /* `--only home` draws one card and leaves the rest as they are. */
  const only = flag('only');
  for (const [page, { says, who, ground, dark = false }] of Object.entries(SHARE))
    cards.set(
      page,
      card({ says, ground, dark, art: `<img class="who" src="${MEDIA}/cast/${who}.webp">` }),
    );
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: SIZE, reducedMotion: 'reduce' });
    await page.goto(`${url}/privacy`);
    const mark = page.locator('header [role="img"], header svg').first();
    await mark.waitFor();
    const drawn = await mark.evaluate((node) => node.outerHTML);
    for (const [name, html] of cards) {
      if (only !== undefined && name !== only) continue;
      await page.evaluate(
        ([html, drawn]) => {
          document.querySelector('.share-stage')?.remove();
          const stage = document.createElement('div');
          stage.className = 'share-stage';
          stage.innerHTML = html ?? '';
          const own = document.createElement('div');
          own.className = 'mark';
          own.innerHTML = drawn ?? '';
          stage.querySelector('.card')?.append(own);
          document.body.append(stage);
        },
        [html, drawn],
      );
      await page.waitForFunction(
        "[...document.querySelectorAll('.share-stage img')].every((img) => img.complete && img.naturalWidth > 0)",
      );
      await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 84 });
    }
  } finally {
    await browser.close();
  }
}

await main();
