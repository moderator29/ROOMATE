/**
 * Nothing in the HUD may sit on top of anything else that matters.
 *
 * Every overlap found so far — the pause button over the needs panel, the
 * left-handed stick over the action cluster, the quest card over the
 * player's own raccoon — was found by a person looking at a screenshot.
 * This spec declares the pairs that must never touch and measures them, at
 * the five sizes in CLAUDE.md section 3 and with the stick on either thumb,
 * so the next one is caught before anybody sees it.
 *
 * A failure names both boxes and how far they overlap, so the message alone
 * says what moved.
 */

import { test, expect, type Page } from '@playwright/test';

/** A rectangle on screen, in CSS pixels. */
interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** What a rule is measured against: a HUD element, or a region of screen. */
type Target =
  | { readonly kind: 'testId'; readonly id: string }
  /** Worked out from the viewport: the thumb corners, the stage, the edges. */
  | { readonly kind: 'region'; readonly id: string };

interface Rule {
  readonly what: string;
  readonly a: Target;
  readonly b: Target;
  /** Why it matters, printed with the failure. */
  readonly because: string;
}

const el = (id: string): Target => ({ kind: 'testId', id });
const region = (id: string): Target => ({ kind: 'region', id });

/**
 * The thumb corners are the bottom 200px, 170px in from each side: the
 * stick lives in one and the action cluster in the other. The stage is the
 * middle of the screen, where the camera keeps the player's own raccoon —
 * the canvas cannot be measured through the DOM, but the camera follows him,
 * so the centre of the frame is where he is.
 */
const THUMB_W = 170;
const THUMB_H = 200;
const STAGE_W = 150;
const STAGE_H = 190;

function regionBox(id: string, view: Box): Box | null {
  const { width, height } = view;
  switch (id) {
    case 'thumb-left':
      return { x: 0, y: height - THUMB_H, width: THUMB_W, height: THUMB_H };
    case 'thumb-right':
      return { x: width - THUMB_W, y: height - THUMB_H, width: THUMB_W, height: THUMB_H };
    case 'stage':
      return {
        x: (width - STAGE_W) / 2,
        y: (height - STAGE_H) / 2,
        width: STAGE_W,
        height: STAGE_H,
      };
    default:
      return null;
  }
}

const RULES: readonly Rule[] = [
  {
    what: 'the pause button and the needs panel',
    a: el('pause-button'),
    b: el('needs-panel'),
    because: 'the only way out of the flat on a phone must not be under a card',
  },
  {
    what: 'the stick and the action cluster',
    a: el('joystick'),
    b: el('hud-actions'),
    because: 'whichever thumb holds the stick, the actions belong in the other corner',
  },
  {
    what: 'the HUD cards and the player',
    a: el('hud-cards'),
    b: region('stage'),
    because: 'a card over your own raccoon is worse than a card being large',
  },
  {
    what: 'the quest card and the left thumb',
    a: el('quest-card'),
    b: region('thumb-left'),
    because: 'the thumb corners belong to the controls',
  },
  {
    what: 'the quest card and the right thumb',
    a: el('quest-card'),
    b: region('thumb-right'),
    because: 'the thumb corners belong to the controls',
  },
  {
    what: 'the needs panel and the action cluster',
    a: el('needs-panel'),
    b: el('hud-actions'),
    because: 'the panel is read while the cluster is pressed',
  },
  {
    what: 'the pause button and the top bar',
    a: el('pause-button'),
    b: el('hud-strip'),
    because: 'the bar grew a second row and the only way out sat under it',
  },
  {
    what: 'the pause button and the actions wheel',
    a: el('pause-button'),
    b: el('radial-centre'),
    /* Found by eye on a 780x360 frame, not by this file: the two circles
       overlapped by sixteen pixels and no rule was watching them. */
    because: 'two round buttons touching read as one broken control',
  },
  {
    what: 'the pause button and the ways out',
    a: el('pause-button'),
    b: el('way-out'),
    because: 'the right edge is a ladder, and a rung may not sit on the next',
  },
  {
    what: 'the quest card and the top bar',
    a: el('quest-card'),
    b: el('hud-strip'),
    because: 'one bar, and nothing stacked on it',
  },
  {
    what: 'the ways out and the action cluster',
    a: el('way-out'),
    b: el('hud-actions'),
    because: 'the panel is read while the gold button under it is pressed',
  },
  {
    what: 'the ways out and the actions wheel',
    a: el('way-out'),
    /* The wheel's own element is a 0x0 anchor — the button is centred on
       it — so the rule measures the button, which is the thing you see. */
    b: el('radial-centre'),
    because: 'the right edge is one ladder and every rung keeps its own height',
  },
  {
    what: 'the ways out and the stick',
    a: el('way-out'),
    b: el('joystick'),
    /* The panel is part of the action column and shares its thumb corner on
       purpose, so the rule is about the stick itself, not the region. */
    because: 'whichever thumb holds the stick, the ways out belong in the other corner',
  },
  {
    what: 'the clock and the money',
    a: el('clock-pill'),
    b: el('flat-coins'),
    because: 'the top row is the first thing read and it has to fit at 360',
  },
];

const round = (box: Box): Box => ({
  x: Math.round(box.x),
  y: Math.round(box.y),
  width: Math.round(box.width),
  height: Math.round(box.height),
});

const say = (box: Box): string => {
  const b = round(box);
  return `${String(b.x)},${String(b.y)} ${String(b.width)}x${String(b.height)}`;
};

function overlap(a: Box, b: Box): { x: number; y: number } | null {
  const x = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const y = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return x > 0 && y > 0 ? { x: Math.round(x), y: Math.round(y) } : null;
}

/**
 * Boxes of everything visible, by test id, measured in one pass.
 *
 * Visible means visible to a player: an element inside a layer that has
 * faded to nothing is not on screen, however solid it is itself. The HUD
 * fades world-anchored labels by their wrapper, so the check has to walk up.
 */
async function readBoxes(page: Page): Promise<Record<string, Box>> {
  return page.evaluate(`
    (() => {
      const seen = (el) => {
        for (let node = el; node; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.visibility === 'hidden' || style.display === 'none') return false;
          if (Number(style.opacity) < 0.05) return false;
        }
        return true;
      };
      const out = {};
      for (const el of document.querySelectorAll('[data-testid]')) {
        if (!seen(el)) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        out[el.getAttribute('data-testid')] = { x: r.x, y: r.y, width: r.width, height: r.height };
      }
      return out;
    })()
  `);
}

const PROFILE = (stickSide: 'left' | 'right'): string =>
  JSON.stringify({
    name: 'Scrapper',
    characterId: 'boss',
    created: true,
    coinsMinor: 25_000,
    settings: { stickSide, muted: true },
    welcome: { done: [], skipped: true },
    coached: true,
  });

async function openFlat(page: Page, stickSide: 'left' | 'right'): Promise<void> {
  const json = JSON.stringify(PROFILE(stickSide));
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${json})`);
  await page.goto('/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  // The roommates walk off, the tags settle and the cards animate in.
  await page.waitForTimeout(4000);
}

test.describe('HUD layout', () => {
  test.setTimeout(120_000);

  for (const stickSide of ['left', 'right'] as const) {
    test(`nothing collides with the stick on the ${stickSide}`, async ({ page }) => {
      const viewport = page.viewportSize();
      if (!viewport) throw new Error('This spec needs a fixed viewport.');
      const view: Box = { x: 0, y: 0, width: viewport.width, height: viewport.height };

      await openFlat(page, stickSide);
      const boxes = await readBoxes(page);

      const box = (target: Target): Box | null =>
        target.kind === 'region' ? regionBox(target.id, view) : (boxes[target.id] ?? null);

      const collisions: string[] = [];
      for (const rule of RULES) {
        const a = box(rule.a);
        const b = box(rule.b);
        // A rule about something that is not on screen right now passes:
        // the quest card is gone once the quest is done, the plates are gone
        // when both roommates are out of shot.
        if (!a || !b) continue;
        const hit = overlap(a, b);
        if (!hit) continue;
        collisions.push(
          `${rule.what}: "${rule.a.id}" at ${say(a)} overlaps "${rule.b.id}" at ${say(b)} ` +
            `by ${String(hit.x)}x${String(hit.y)}px — ${rule.because}`,
        );
      }

      expect(collisions, collisions.join('\n')).toEqual([]);
    });
  }

  test('every nameplate standing still is on screen whole', async ({ page }) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');

    await openFlat(page, 'left');

    /*
     * Judged while the label is still. A plate is placed by the canvas and
     * clamped by the HUD, and those happen in different frames, so a
     * roommate walking past the edge of the screen can drag his label a few
     * pixels over it for a frame at a time. That is a known hand-off
     * between the projector and this layer. What must never happen is a
     * plate sitting there, not moving, sliced by the edge — which is the
     * bug this test was written for.
     */
    const sample = async (): Promise<Record<string, { cut: string; at: number }>> => {
      const boxes = await readBoxes(page);
      const placed: Record<string, { x: number; detail: string }> = await page.evaluate(`
        (() => {
          const out = {};
          for (const el of document.querySelectorAll('[data-anchor]')) {
            const m = el.style.transform.match(/translate3d\\((-?[0-9.]+)px/);
            out[el.getAttribute('data-anchor')] = {
              x: m ? Number(m[1]) : 0,
              detail:
                'anchor ' + el.style.transform +
                ' shift ' + el.style.getPropertyValue('--shift') +
                ' off ' + el.style.getPropertyValue('--off') +
                ' width ' + el.offsetWidth,
            };
          }
          return out;
        })()
      `);
      const out: Record<string, { cut: string; at: number }> = {};
      for (const [id, box] of Object.entries(boxes)) {
        if (!id.startsWith('plate-')) continue;
        const over =
          box.x < 0 ||
          box.y < 0 ||
          box.x + box.width > viewport.width ||
          box.y + box.height > viewport.height;
        if (!over) continue;
        const where = placed[id];
        out[id] = {
          at: where?.x ?? 0,
          cut:
            `"${id}" at ${say(box)} is cut by the ${String(viewport.width)}x` +
            `${String(viewport.height)} viewport — a plate is either pulled inside or ` +
            `not drawn (${where?.detail ?? 'no anchor'})`,
        };
      }
      return out;
    };

    /** Moved less than this between the two looks: standing still. */
    const STILL_PX = 3;

    const first = await sample();
    await page.waitForTimeout(400);
    const second = await sample();
    const cut = Object.entries(second)
      .filter(([id, now]) => {
        const before = first[id];
        return before !== undefined && Math.abs(now.at - before.at) < STILL_PX;
      })
      .map(([, now]) => now.cut);

    expect(cut, cut.join('\n')).toEqual([]);
  });

  /*
   * A control half off the screen is a control you cannot press, and on a
   * phone in landscape the two thumb corners are exactly where the rounded
   * corners and the home bar eat into the glass. Overlap rules above say
   * nothing about this: the stick and the action cluster can be clear of
   * each other and both be hanging off the edge.
   *
   * Measured against the safe area, not the viewport, because in landscape
   * the notch is on a *side* and the inset is the only thing that knows
   * which side. Where the browser reports no insets — every desktop and the
   * Playwright phones — this is the viewport, which is the stricter reading.
   */
  test('every control the player presses is on screen whole', async ({ page }) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    await openFlat(page, 'left');

    const cut: string[] = await page.evaluate(`
      (() => {
        const out = [];
        const root = getComputedStyle(document.documentElement);
        const inset = (side) => {
          const probe = document.createElement('div');
          probe.style.cssText = 'position:fixed;width:0;height:0;padding-' + side +
            ':env(safe-area-inset-' + side + ');';
          document.body.appendChild(probe);
          const value = parseFloat(getComputedStyle(probe)['padding' +
            side.charAt(0).toUpperCase() + side.slice(1)]) || 0;
          probe.remove();
          return value;
        };
        const safe = {
          left: inset('left'),
          right: inset('right'),
          top: inset('top'),
          bottom: inset('bottom'),
        };
        const roots = document.querySelectorAll('[data-testid="hud"], [data-testid="way-out"]');
        if (!roots.length) return out;
        const controls = [];
        for (const root of roots) {
          for (const el of root.querySelectorAll('button, a, [role="button"]')) controls.push(el);
        }
        for (const el of controls) {
          let hidden = false;
          for (let node = el; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.visibility === 'hidden' || style.display === 'none') hidden = true;
            if (Number(style.opacity) < 0.05) hidden = true;
          }
          if (hidden) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          const over = [];
          if (r.left < safe.left - 0.5) over.push('left by ' + Math.round(safe.left - r.left));
          if (r.top < safe.top - 0.5) over.push('top by ' + Math.round(safe.top - r.top));
          if (r.right > innerWidth - safe.right + 0.5) {
            over.push('right by ' + Math.round(r.right - (innerWidth - safe.right)));
          }
          if (r.bottom > innerHeight - safe.bottom + 0.5) {
            over.push('bottom by ' + Math.round(r.bottom - (innerHeight - safe.bottom)));
          }
          if (!over.length) continue;
          const name = el.getAttribute('data-testid') ?? el.getAttribute('aria-label') ?? el.tagName;
          out.push(name + ' at ' + Math.round(r.x) + ',' + Math.round(r.y) + ' ' +
            Math.round(r.width) + 'x' + Math.round(r.height) +
            ' hangs off the ' + over.join(' and ') + 'px');
        }
        return out;
      })()
    `);

    expect(
      cut,
      `${String(viewport.width)}x${String(viewport.height)}: a control you cannot press is ` +
        `worse than one that is small\n${cut.join('\n')}`,
    ).toEqual([]);
  });

  test('every touch target in the HUD clears the floor', async ({ page }) => {
    await openFlat(page, 'left');
    const small: string[] = await page.evaluate(`
      (() => {
        const out = [];
        const roots = document.querySelectorAll('[data-testid="hud"], [data-testid="way-out"]');
        if (!roots.length) return out;
        const controls = [];
        for (const root of roots) {
          for (const el of root.querySelectorAll('button, a, [role="button"]')) controls.push(el);
        }
        for (const el of controls) {
          let hidden = false;
          for (let node = el; node; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.visibility === 'hidden' || style.display === 'none') hidden = true;
            if (Number(style.opacity) < 0.05) hidden = true;
          }
          if (hidden) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          if (r.width < 44 || r.height < 44) {
            const name = el.getAttribute('data-testid') ?? el.getAttribute('aria-label') ?? el.tagName;
            out.push(name + ' is ' + Math.round(r.width) + 'x' + Math.round(r.height));
          }
        }
        return out;
      })()
    `);

    expect(small, small.join('\n')).toEqual([]);
  });
});
