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
import { HERO } from '../../apps/client/src/site/copy/landing.ts';
import { HERO_LIGHTS } from '../../apps/client/src/site/media/landingPictures.ts';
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

/** The hero as the page opens on it: good morning, what happened, what you are moving into, and the key. */
function home(): string {
  return `<style>
    .card.home .street { width: 1200px; top: 0; }
    .card.home .words { left: 50.7%; top: 40px; width: 800px; transform: translateX(-50%); text-align: center; }
    .card.home .words > * { position: static; display: block; white-space: nowrap; }
    .card.home .hello, .card.home .what { font-weight: 850; font-stretch: var(--site-wide); letter-spacing: -.05em; line-height: .92; }
    .card.home .hello { font-size: 45px; }
    .card.home .what { font-size: 63px; white-space: pre; }
    .card.home .pitch { margin-top: 6px; font-size: 32px; font-weight: 800; letter-spacing: -.02em; line-height: 1.06; white-space: pre; }
    .card.home .key { left: 44px; bottom: 40px; padding: 20px 32px 23px; border-radius: 18px; background: var(--site-gold);
      color: var(--site-on-gold); font-size: 37px; font-weight: 800; font-stretch: var(--site-wide); letter-spacing: -.035em; line-height: 1; }
  </style>${card({
    says: [],
    ground: 'snow',
    dark: false,
    art: `<img class="street" src="${HERO_LIGHTS.morning.wide}">
      <div class="words"><span class="hello">${HERO.greeting.join(' ')}</span><span class="what">${[
        HERO.title.slice(0, 2).join(' '),
        HERO.title.slice(2).join(' '),
      ].join(
        '\n',
      )}</span><span class="pitch">${[HERO.pitch.slice(0, 2).join(' '), HERO.pitch[2]].join('\n')}</span></div>
      <div class="key">${HERO.play}</div>`,
  }).replace('class="card"', 'class="card home"')}`;
}

async function main(): Promise<void> {
  const url = flag('url') ?? 'http://127.0.0.1:5173';
  const out = resolve('apps/client/public/share');
  mkdirSync(out, { recursive: true });
  const cards = new Map<string, string>([['home', home()]]);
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
