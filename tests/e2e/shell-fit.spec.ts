/**
 * The shell fits a phone held sideways: the guard.
 *
 * The founder, 9 December, on a photo of Home at phone size: "the buttons
 * containers too big in the edges of screen also the ones in the down part".
 * The four menu cards ran through their own panel's border, the strip of
 * quick links sliced its fourth chip at the right edge, and everything sat
 * hard against the glass. CLAUDE.md section 3: a phone in landscape is 390
 * pixels tall, and what does not fit is redesigned, not shrunk.
 *
 * This spec measures, so a screen cannot drift back. On every shell route at
 * the two phone sizes it asserts:
 *
 *   1. the page never scrolls sideways (`scrollWidth <= innerWidth`);
 *   2. no visible element's box leaves the viewport — except along the axis
 *      of an ancestor that genuinely scrolls in that direction;
 *   3. no visible element's box leaves its nearest *panel* ancestor: the
 *      closest element that draws a border, or that clips its content. A
 *      card through a panel's border, or a chip sliced by a clipping strip,
 *      is exactly that;
 *   4. no horizontal scroller: an element that scrolls sideways hides
 *      things off its edge, and the founder's fourth chip was one;
 *   5. the hub screens — Title, the tour, Home — do not scroll at all. The
 *      rest are pages of content and may scroll *down*, inside their own
 *      scroll area, but never sideways and never out of a panel;
 *   6. nothing is a capsule. The founder's ruling of 9 December: rounded
 *      squares, never capsules. Anything with a drawn edge or fill that is
 *      wider than it is tall and rounded to half its height is one.
 *
 * Decoration is left out on purpose: anything under `aria-hidden`, and the
 * shapes inside an SVG, are art that is meant to bleed.
 */

import { test, expect, type Page } from '@playwright/test';

const PROFILE = {
  name: 'Scrapper',
  characterId: 'boss',
  personality: 'chill',
  created: true,
  coinsMinor: 125_000,
  level: 3,
  xp: 320,
  settings: {
    soundVolume: 0.8,
    musicVolume: 0.5,
    muted: true,
    quality: 'auto',
    reducedMotion: true,
  },
  stats: { daysSurvived: 4, choresDone: 11, rentPaid: 1, snacksStolen: 6 },
  build: { height: 1.06, girth: 1.08 },
  welcome: {
    done: [
      'hello',
      'account',
      'character',
      'world',
      'household',
      'move',
      'interact',
      'needs',
      'quest',
      'interface',
      'freeplay',
    ],
    skipped: false,
  },
};

/** Every shell route this lane is answerable for. */
const ROUTES = [
  'title',
  'welcome',
  'home',
  'profile',
  'stats',
  'shop',
  'friends',
  'leaderboard',
  'events',
  'map',
  'inventory',
  'wardrobe',
  'settings',
  'jar',
  'papers',
  'work',
  'larder',
  'den',
  'life',
  'trail',
  'stash',
  'send',
  'mileposts',
  'forecourt',
  'kerb',
] as const;

/** The screens that are one view, with nothing below the fold. */
const ONE_VIEW: ReadonlySet<string> = new Set(['title', 'welcome', 'home']);

const SIZES = [
  { width: 844, height: 390 },
  { width: 780, height: 360 },
] as const;

interface Fault {
  readonly what: string;
  readonly el: string;
}

/**
 * Runs in the page. Written as a string so this spec compiles against node
 * types only, as the rest of tests/e2e does.
 */
const MEASURE = `(() => {
  const SLACK = 1;
  const faults = [];
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const doc = document.documentElement;
  if (doc.scrollWidth > vw + SLACK) {
    faults.push({ what: 'page scrolls sideways: ' + doc.scrollWidth + ' > ' + vw, el: 'html' });
  }
  const name = (el) => {
    const id = el.getAttribute('data-testid');
    const cls = typeof el.className === 'string' ? el.className.split(' ')[0] : '';
    const text = (el.textContent || '').trim().slice(0, 24);
    return el.tagName.toLowerCase() + (id ? '#' + id : '') + (cls ? '.' + cls : '') + (text ? ' "' + text + '"' : '');
  };
  const visible = (el, style) => {
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0.5 && r.height > 0.5;
  };
  const drawsBorder = (s) =>
    ['Top', 'Right', 'Bottom', 'Left'].every(
      (side) =>
        parseFloat(s['border' + side + 'Width']) >= 1 &&
        s['border' + side + 'Style'] !== 'none' &&
        !/rgba\\(.*, 0\\)$/.test(s['border' + side + 'Color']) &&
        s['border' + side + 'Color'] !== 'transparent',
    );
  const scrolls = (v) => v === 'auto' || v === 'scroll';
  const clips = (v) => v !== 'visible';

  /* 4: nothing scrolls sideways. */
  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el);
    if (!visible(el, s)) continue;
    if (scrolls(s.overflowX) && el.scrollWidth > el.clientWidth + SLACK) {
      faults.push({ what: 'scrolls sideways (' + el.scrollWidth + ' in ' + el.clientWidth + ')', el: name(el) });
    }
  }

  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('[aria-hidden="true"]')) continue;
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    const s = getComputedStyle(el);
    if (!visible(el, s)) continue;
    if (s.position === 'fixed' && el.closest('[role="status"],[role="alert"]')) continue;
    const r = el.getBoundingClientRect();

    /* Is there an ancestor that scrolls this element in either axis? */
    let scrollX = false;
    let scrollY = false;
    let panel = null;
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const as = getComputedStyle(a);
      if (scrolls(as.overflowX)) scrollX = true;
      if (scrolls(as.overflowY)) scrollY = true;
      if (panel === null && (a.hasAttribute('data-panel') || drawsBorder(as) || clips(as.overflowX) || clips(as.overflowY))) {
        panel = a;
      }
    }

    /* 2: inside the glass. */
    if (!scrollX && (r.left < -SLACK || r.right > vw + SLACK)) {
      faults.push({ what: 'off the screen sideways [' + Math.round(r.left) + '..' + Math.round(r.right) + ']', el: name(el) });
    }
    if (!scrollY && (r.top < -SLACK || r.bottom > vh + SLACK)) {
      faults.push({ what: 'off the screen vertically [' + Math.round(r.top) + '..' + Math.round(r.bottom) + ']', el: name(el) });
    }

    /* 3: inside its panel. A scrolling panel may run long in its own axis. */
    if (panel !== null) {
      const p = panel.getBoundingClientRect();
      const ps = getComputedStyle(panel);
      const yScrolls = scrolls(ps.overflowY);
      if (r.left < p.left - SLACK || r.right > p.right + SLACK) {
        faults.push({ what: 'through its panel sideways [' + Math.round(r.left) + '..' + Math.round(r.right) + ' in ' + Math.round(p.left) + '..' + Math.round(p.right) + '] of ' + name(panel), el: name(el) });
      }
      if (!yScrolls && (r.top < p.top - SLACK || r.bottom > p.bottom + SLACK)) {
        faults.push({ what: 'through its panel vertically [' + Math.round(r.top) + '..' + Math.round(r.bottom) + ' in ' + Math.round(p.top) + '..' + Math.round(p.bottom) + '] of ' + name(panel), el: name(el) });
      }
    }
  }

  /* 6: no capsules. */
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('[aria-hidden="true"]')) continue;
    if (el.closest('svg')) continue;
    const s = getComputedStyle(el);
    if (!visible(el, s)) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 18 || r.width < r.height * 1.25) continue;
    const painted =
      parseFloat(s.borderTopWidth) >= 1 ||
      (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent');
    if (!painted) continue;
    const radius = parseFloat(s.borderTopLeftRadius);
    if (radius >= r.height / 2 - 1) {
      faults.push({ what: 'is a capsule (radius ' + Math.round(radius) + ' on ' + Math.round(r.height) + ' tall)', el: name(el) });
    }
  }

  const main = document.querySelector('main');
  const mainScrolls = main !== null && main.scrollHeight > main.clientHeight + SLACK;
  return { faults, mainScrolls, mainOver: main ? main.scrollHeight - main.clientHeight : 0 };
})()`;

/**
 * The tour is only a screen while it is unfinished: a player who has done
 * every card is sent on to Home. So the tour is measured on its
 * opening card, and every other screen as the seasoned player above.
 */
const ON_THE_TOUR = { ...PROFILE, welcome: { done: [], skipped: false } };

async function seed(page: Page): Promise<void> {
  const seasoned = JSON.stringify(JSON.stringify(PROFILE));
  const touring = JSON.stringify(JSON.stringify(ON_THE_TOUR));
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', location.hash === '#welcome' ? ${touring} : ${seasoned})`,
  );
}

test.describe('the shell fits a phone held sideways', () => {
  test.setTimeout(300_000);

  for (const size of SIZES) {
    test(`every shell screen fits ${size.width}x${size.height}`, async ({ page }, testInfo) => {
      /* The sizes are fixed by this spec; one project is enough to run them. */
      test.skip(testInfo.project.name !== 'phone', 'Sizes are set by the spec itself.');
      await page.setViewportSize(size);
      await seed(page);

      const report: string[] = [];
      for (const route of ROUTES) {
        // A hash alone is a same-page hop; the tour needs a real load so its
        // own profile is the one read.
        if (route === 'welcome') await page.goto('about:blank');
        await page.goto(`/#${route}`);
        await expect(page.getByTestId(`${route}-screen`)).toBeVisible({ timeout: 90_000 });
        /* Entrances run on the reduced-motion clock, but fonts and art still land. */
        await page.waitForTimeout(500);
        const result = await page.evaluate<{
          faults: Fault[];
          mainScrolls: boolean;
          mainOver: number;
        }>(MEASURE);
        for (const fault of result.faults) report.push(`${route}: ${fault.what} — ${fault.el}`);
        if (result.mainScrolls && ONE_VIEW.has(route)) {
          report.push(`${route}: the screen scrolls by ${String(result.mainOver)}px`);
        }
      }
      expect(report, report.join('\n')).toEqual([]);
    });
  }
});
