/**
 * Nothing in the HUD may sit on top of anything else that matters.
 *
 * Every overlap found so far — the pause button over the needs panel, the
 * left-handed stick over the action cluster, the quest card over the
 * player's own raccoon — was found by a person looking at a screenshot.
 * The last test here holds the founder's 9 December ruling as numbers: the
 * HUD keeps to the corners, covers a small share of the screen, and leaves
 * the middle of the room alone.
 * This spec declares the pairs that must never touch and measures them, at
 * the five sizes in CLAUDE.md section 3 and with the stick on either thumb,
 * so the next one is caught before anybody sees it.
 *
 * A failure names both boxes and how far they overlap, so the message alone
 * says what moved.
 */

import { test, expect, type Page } from '@playwright/test';
import { answerAnyBeat } from './helpers/comedy';
import { playTogether } from './helpers/together.ts';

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
    because: 'two keys touching read as one broken control',
  },
  {
    what: 'the pause button and the top-right keys',
    a: el('pause-button'),
    b: el('hud-corner'),
    because: 'the pause key closes the top-right row, it does not sit on it',
  },
  {
    what: 'the two top corners',
    a: el('hud-strip'),
    b: el('hud-corner'),
    because: 'two corners, not one slab across the top of the room',
  },
  {
    what: 'the quest card and the top-left card',
    a: el('quest-card'),
    b: el('hud-strip'),
    because: 'the column reads top to bottom, and nothing is stacked on it',
  },
  {
    what: 'the Go key and the action cluster',
    a: el('go-slot'),
    b: el('hud-actions'),
    because: 'every key on the bar keeps its own slot',
  },
  {
    what: 'the Go key and the actions wheel',
    a: el('go-slot'),
    /* The wheel's own element is a 0x0 anchor — the key is centred on it —
       so the rule measures the key, which is the thing you see. */
    b: el('radial-centre'),
    because: 'every key on the bar keeps its own slot',
  },
  {
    what: 'the actions wheel and the action cluster',
    a: el('radial-centre'),
    b: el('hud-actions'),
    because: 'every key on the bar keeps its own slot',
  },
  {
    what: 'the Go key and the stick',
    a: el('go-slot'),
    b: el('joystick'),
    because: 'whichever thumb holds the stick, Go belongs in the other corner',
  },
  {
    what: 'the clock and the money',
    a: el('clock-pill'),
    b: el('flat-coins'),
    because: 'the top row is the first thing read and it has to fit at 360',
  },
];

/**
 * The HUD's own chrome, by test id: what the coverage share counts. The
 * stick's pad is left out of the share — it is a translucent touch zone in
 * the thumb corner, and its size is set by the thumb, not by the layout —
 * but it is held out of the middle with everything else.
 */
const HUD_PARTS: readonly string[] = [
  'hud-strip',
  'hud-cards',
  'hud-corner',
  'pause-button',
  /* The cluster's own box is wider than what it draws, so its keys count. */
  'greet-button',
  'action-button',
  'action-panel',
  'emote-button',
  'radial-centre',
  'go-slot',
  /*
   * Online, the chip and the keys are HUD like any other: the ruling is
   * about what covers the room, not about which feature drew it. They are
   * absent offline, so they simply do not count then (audit 2026-12-09,
   * finding 30). The keys are counted one by one for the same reason the
   * action cluster is: `play-net-keys` is a two-by-two block and three keys
   * in it leave a corner of it empty, which the room still has.
   */
  'play-net',
  'chat-open',
  'live-mic',
  'copy-invite',
  'coin-open',
];

/** Everything kept out of the middle of the room: the chrome and its neighbours. */
const EDGE_PARTS: readonly string[] = [
  ...HUD_PARTS,
  'hud-actions',
  'joystick-pad',
  'counter-prompt',
];

/**
 * The founder's "about 15%", now held at every size (D-001, 14 December).
 *
 * The short-screen allowance of 19% is gone: the status card folded into a
 * key-high chip, the quest became one slim line with Play together at its
 * end, the journey moved into the status card and the keys came down to
 * 44. Measured 14 December: 780x360 alone about 14%.
 */
const MOST_COVER = { short: 0.1, tall: 0.1 } as const;

/**
 * While the objective stands unfolded as news (23 December): a new player is
 * told what to do first, so for those four seconds the HUD may cover more.
 * It is never in the middle of the room, and it folds by itself on time.
 */
const NEWS = {
  cover: 0.14,
  /** `NEWS_MS` in `hud/useNewsOpen.ts`. */
  ms: 4000,
  /** Late or early by this much on a page that never stalls. */
  slackMs: 500,
} as const;

/**
 * The same ruling once the online row is on screen, which the 9 December
 * measurements above never counted.
 *
 * A flat that can be opened to a roommate draws a chip saying who is here,
 * and once it is open three more keys — chat, the microphone, the invite.
 * At 780x360 that is four more 44px targets and a line of words, which is
 * four and a half points of screen that no arrangement can give back: the
 * old one row of all four ran to x=365 and cost more than this does.
 *
 * Measured on 10 December, with the chip on the left and the keys in the
 * top-right corner: 844x390 18.2% alone and 20.1% connected, 780x360 20.5%
 * and 23.0%, 1180x820 and 1440x900 well inside the tall budget.
 *
 * **This is the founder's open decision, not ours** (`docs/HANDOFF.md` §7,
 * item 1): hold 19% on a small phone by taking a control away — Play
 * together, the emote key or the quest card — or accept the number. The
 * budget is pinned here so it cannot creep further while he decides.
 */
const MOST_COVER_ONLINE = { short: 0.235, tall: 0.17 } as const;

/**
 * Cases over the founder's ruling, named so no budget is widened to hide
 * one. Empty since the compact HUD of 14 December. A case listed here that
 * comes back under the ruling fails the suite, so the list cannot outlive
 * the problem it records.
 */
const OVER_THE_RULING: readonly string[] = [];

/**
 * The measurement of 10 December per case, plus half a point for the font
 * and rounding differences between one machine and another. This is the
 * assertion that actually bites: whatever the HUD covers today, it does not
 * grow. Anything added to it fails here, named.
 */
const CREEP: Readonly<Record<string, number>> = {
  '844x390 alone': 0.186,
  '844x390 connected': 0.207,
  '780x360 alone': 0.21,
  '780x360 connected': 0.235,
};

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

/** Stands him at the fan and offers a clip, whatever the running flat says. */
async function showEdgeKeys(page: Page): Promise<void> {
  await page.evaluate(
    async ([game, comedy]) => {
      interface Flat {
        readonly roomId: string | null;
        readonly deviceNear: boolean;
        readonly devices: readonly { readonly room: string; readonly kind: string }[];
      }
      const { useGameStore } = (await import(game)) as {
        useGameStore: {
          getState: () => Flat;
          setState: (next: Partial<Flat>) => void;
          subscribe: (then: () => void) => void;
        };
      };
      const { useComedyView } = (await import(comedy)) as {
        useComedyView: {
          getState: () => { readonly clipOffer: boolean };
          setState: (next: { readonly clipOffer: boolean }) => void;
          subscribe: (then: () => void) => void;
        };
      };
      const hold = (): void => {
        const now = useGameStore.getState();
        const room = now.devices.find((one) => one.kind !== 'tv')?.room ?? null;
        if (room !== null && (now.roomId !== room || !now.deviceNear)) {
          useGameStore.setState({ roomId: room, deviceNear: true });
        }
        if (!useComedyView.getState().clipOffer) useComedyView.setState({ clipOffer: true });
      };
      useGameStore.subscribe(hold);
      useComedyView.subscribe(hold);
      hold();
    },
    ['/src/game/store.ts', '/src/comedy/useComedyView.ts'] as const,
  );
}

async function openFlat(page: Page, stickSide: 'left' | 'right'): Promise<void> {
  const json = JSON.stringify(PROFILE(stickSide));
  await page.addInitScript(`window.localStorage.setItem('roomate.profile.v2', ${json})`);
  await page.goto('/#play');
  await expect(page.getByTestId('play-screen')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('hud')).toBeVisible();
  /* The HUD is laid out behind the loading door already, with half its keys not due yet. */
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 150_000 });
  await answerAnyBeat(page);
  // The roommates walk off, the tags settle and the cards animate in.
  await page.waitForTimeout(4000);
}

test.describe('HUD layout', () => {
  test.setTimeout(240_000);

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

  /*
   * The keys down the right edge, together. Nosy's key, the comfort of the
   * room and the clip chip come and go by three different rules, so each was
   * right by itself while two of them shared a slot (23 December).
   */
  test('the keys down the right edge each have their own place', async ({ page }) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    await openFlat(page, 'left');
    await showEdgeKeys(page);
    for (const id of ['comfort-word', 'comedy-clip-it']) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
    /* The chips slide in. */
    await page.waitForTimeout(1000);

    const sizes = viewport.width === 1440 ? [viewport, { width: 1280, height: 720 }] : [viewport];
    for (const size of sizes) {
      await page.setViewportSize(size);
      await page.waitForTimeout(600);
      const boxes = await readBoxes(page);
      const EDGE = ['pause-button', 'hud-corner', 'nosy-key', 'comfort-word', 'comedy-clip-it'];
      const there = EDGE.flatMap((id) => {
        const box = boxes[id];
        return box === undefined ? [] : [{ id, box }];
      });
      const shared = there.flatMap((a, i) =>
        there.slice(i + 1).flatMap((b) => {
          if (a.id === 'pause-button' && b.id === 'hud-corner') return [];
          const hit = overlap(a.box, b.box);
          return hit === null ? [] : [`${a.id} ${say(a.box)} and ${b.id} ${say(b.box)}`];
        }),
      );
      expect(shared, `${String(size.width)}x${String(size.height)}`).toEqual([]);
      expect(there.map(({ id }) => id)).toEqual(
        expect.arrayContaining(
          size.width > size.height && size.height > 560
            ? ['nosy-key', 'comfort-word', 'comedy-clip-it']
            : ['comfort-word', 'comedy-clip-it'],
        ),
      );
    }
  });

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
        const roots = document.querySelectorAll('[data-testid="hud"], [data-testid="go-slot"]');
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
        const roots = document.querySelectorAll('[data-testid="hud"], [data-testid="go-slot"]');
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
          /*
           * Design system v2 draws a key at 36 to 40 and lets an invisible
           * pseudo-element round it take the rest of the 44 px touch (the
           * 'reach' rule in ui/surface.module.css). The target is the key
           * plus that margin, read from the stylesheet as the browser
           * resolved it.
           */
          let grow = { x: 0, y: 0 };
          for (const part of ['::before', '::after']) {
            const p = getComputedStyle(el, part);
            if (p.content === 'none' || p.position !== 'absolute') continue;
            const px = (v) => Math.min(0, parseFloat(v) || 0);
            const x = -(px(p.left) + px(p.right));
            const y = -(px(p.top) + px(p.bottom));
            grow = { x: Math.max(grow.x, x), y: Math.max(grow.y, y) };
          }
          const w = r.width + grow.x;
          const h = r.height + grow.y;
          if (w < 43.5 || h < 43.5) {
            const name = el.getAttribute('data-testid') ?? el.getAttribute('aria-label') ?? el.tagName;
            out.push(name + ' is ' + Math.round(w) + 'x' + Math.round(h));
          }
        }
        return out;
      })()
    `);

    expect(small, small.join('\n')).toEqual([]);
  });
  /* Six rows in one stack stood on the clock, the coins and the phone at 780x360. */
  for (const side of ['left', 'right'] as const) {
    test(`the open Do menu stands on no other key, stick on the ${side}`, async ({
      page,
    }, info) => {
      await openFlat(page, side);
      await page.getByTestId('radial-centre').dispatchEvent('click');
      const rows = page.locator(
        'button[data-testid^="radial-"]:not([data-testid="radial-centre"])',
      );
      await expect(rows.first()).toBeVisible({ timeout: 20_000 });
      /* In one look: a machine that draws slowly answers one question a frame. */
      const look = () =>
        page.evaluate(() => {
          const boxOf = (key: Element) => {
            const { x, y, width, height } = key.getBoundingClientRect();
            return { id: key.getAttribute('data-testid') ?? '', x, y, width, height };
          };
          const all = [...document.querySelectorAll('[data-testid]')].filter((key) =>
            key.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
          );
          const ids =
            /^(hud-clock|phone-key|pause-button|greet-button|action-button|go-slot|joystick-pad)$/;
          return {
            menu: all.filter((key) => key.matches('button[data-testid^="radial-"]')).map(boxOf),
            keys: all.filter((key) => ids.test(key.getAttribute('data-testid') ?? '')).map(boxOf),
            wide: window.innerWidth,
          };
        });
      await expect(async () => {
        const { menu, keys, wide } = await look();
        const said = menu.filter((row) => row.id !== 'radial-centre');
        expect(said.length).toBeGreaterThanOrEqual(5);
        expect(keys.map((key) => key.id)).toEqual(
          expect.arrayContaining(['hud-clock', 'phone-key', 'pause-button', 'joystick-pad']),
        );
        const hits = said.flatMap((row, at) =>
          [...said.slice(at + 1), ...keys]
            .filter((other) => overlap(row, other) !== null)
            .map((other) => `${row.id} at ${say(row)} on ${other.id} at ${say(other)}`),
        );
        expect(hits).toEqual([]);
        for (const row of said) {
          expect(row.height, row.id).toBeGreaterThanOrEqual(43.5);
          expect(row.x, row.id).toBeGreaterThanOrEqual(0);
          expect(row.x + row.width, row.id).toBeLessThanOrEqual(wide);
        }
      }).toPass({ timeout: 40_000 });
      await page.screenshot({
        path: info.outputPath(`menu-${side}.jpg`),
        type: 'jpeg',
        quality: 80,
      });
    });
  }

  /*
   * The founder's ruling, measured: the HUD lives in the corners and the
   * room is the game. Two numbers. Nothing the HUD draws may reach into the
   * middle half of the screen (the central box, a quarter in from each
   * edge), and everything it draws together may cover no more than about
   * 15% of it. The share is the union of the boxes, sampled on a 4px grid,
   * so two keys side by side are not counted twice.
   *
   * Without the corner layout this fails on both counts: the old top bar
   * ran the whole width of the screen, and the ways-out panel stood on the
   * right edge of the middle band.
   */
  test('the HUD keeps to the corners and leaves the middle alone', async ({ page }) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    await openFlat(page, 'left');
    await objectiveFolded(page);
    await cornerRuling(page, viewport);
  });

  test('the objective as news covers a little more, for four seconds, never the middle', async ({
    page,
  }, info) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    /*
     * When it unfolds and when it folds, by the page's own clock, and the
     * longest the page stood still meanwhile: a timer cannot fire in a stall,
     * so that, and nothing else, is what a slow machine is forgiven.
     */
    await page.addInitScript(() => {
      const times: { open: boolean; at: number }[] = [];
      const beats: number[] = [];
      Object.assign(window, { __objective: times, __beats: beats });
      setInterval(() => beats.push(performance.now()), 50);
      new MutationObserver(() => {
        const line = document.querySelector('[data-testid="quest-toggle"]');
        if (line === null) return;
        const open = line.getAttribute('aria-expanded') === 'true';
        if (times.at(-1)?.open !== open) times.push({ open, at: performance.now() });
      }).observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['aria-expanded'],
      });
    });
    await openFlat(page, 'left');
    await objectiveFolded(page);
    const { stood, stall } = await page.evaluate(() => {
      const seen = window as unknown as {
        __objective: { open: boolean; at: number }[];
        __beats: number[];
      };
      const first = seen.__objective.findIndex((one) => one.open);
      const from = seen.__objective[first]?.at ?? 0;
      const to = seen.__objective[first + 1]?.at ?? Infinity;
      const gaps = seen.__beats
        .map((at, n) => ({ at, gap: at - (seen.__beats[n - 1] ?? at) }))
        .filter(({ at, gap }) => at >= from && at - gap <= to)
        .map(({ gap }) => gap);
      return { stood: to - from, stall: Math.max(0, ...gaps) };
    });
    const times = `stood ${stood.toFixed(0)} ms, longest stall ${stall.toFixed(0)} ms`;
    info.annotations.push({ type: 'news', description: times });
    /* One stall may hold the timer back, and one more the drawing of it. */
    expect(stood, times).toBeLessThan(NEWS.ms + NEWS.slackMs + 2 * stall);
    expect(stood, times).toBeGreaterThan(NEWS.ms - NEWS.slackMs - stall);

    /* The same card, opened by hand: it stands still to be measured. */
    const line = page.getByTestId('quest-toggle');
    await line.dispatchEvent('click');
    await expect(line).toHaveAttribute('aria-expanded', 'true', { timeout: 20_000 });
    await page.waitForTimeout(700);
    const boxes = await readBoxes(page);
    const card = boxes['hud-cards'];
    if (card === undefined) throw new Error('No objective on the screen.');
    expect(card.height, 'unfolded as it is measured').toBeGreaterThan(60);
    const middle = {
      x: viewport.width / 4,
      y: viewport.height / 4,
      width: viewport.width / 2,
      height: viewport.height / 2,
    };
    expect(overlap(card, middle), say(card)).toBeNull();
    const drawn = Object.entries(boxes).filter(([id]) => HUD_PARTS.includes(id));
    const share = shareOf(
      drawn.map(([, box]) => box),
      viewport,
    );
    info.annotations.push({ type: 'cover', description: `${(share * 100).toFixed(1)}%` });
    expect(share, drawn.map(([id, box]) => `${id} ${say(box)}`).join(', ')).toBeLessThanOrEqual(
      NEWS.cover,
    );
  });

  /**
   * The same ruling, with other people in the game.
   *
   * The offline test above cannot see the online chip or the keys under it,
   * because neither is drawn without a connection — so the one layout the
   * founder was shown with a bar across the middle of his screen was the one
   * layout nothing measured (audit 2026-12-09, findings 6 and 30).
   *
   * It needs the game server: `pnpm dev` runs one on 2567, which is where
   * the client looks by default. Without it the connection never comes up
   * and the test says so rather than passing quietly.
   */
  test('the connected bar keeps to the corners too', async ({ page }) => {
    const viewport = page.viewportSize();
    if (!viewport) throw new Error('This spec needs a fixed viewport.');
    await openFlat(page, 'left');
    await answerAnyBeat(page);
    await playTogether(page);
    const chip = page.getByTestId('net-here');
    // The chip is there at once, reading "Connecting"; what matters is
    // whether it gets to "connected", so this is polled rather than read.
    const connected = await expect
      .poll(async () => chip.getAttribute('data-status'), { timeout: 30_000 })
      .toBe('connected')
      .then(
        () => true,
        () => false,
      );
    test.skip(!connected, 'Needs the game server: none answered on the client’s own port.');
    await expect(page.getByTestId('play-net-keys')).toBeVisible();
    await objectiveFolded(page);
    await cornerRuling(page, viewport);
  });
});

/**
 * The 10% is the standing HUD's. The objective unfolds for a few seconds when
 * it is news, and `NEWS` holds that moment in a test of its own.
 */
async function objectiveFolded(page: Page): Promise<void> {
  await expect(page.getByTestId('quest-toggle')).toHaveAttribute('aria-expanded', 'false', {
    timeout: 30_000,
  });
  await expect
    .poll(async () => (await readBoxes(page))['hud-cards']?.height, { timeout: 20_000 })
    .toBeLessThan(45);
}

/** How much of the screen these cover together, sampled on a 4px grid. */
function shareOf(
  drawn: readonly Box[],
  { width, height }: { readonly width: number; readonly height: number },
): number {
  const STEP = 4;
  let covered = 0;
  let cells = 0;
  for (let y = STEP / 2; y < height; y += STEP) {
    for (let x = STEP / 2; x < width; x += STEP) {
      cells += 1;
      if (drawn.some((b) => x >= b.x && x < b.x + b.width && y >= b.y && y < b.y + b.height)) {
        covered += 1;
      }
    }
  }
  return covered / cells;
}

/** The founder's ruling as numbers, measured against whatever is on screen. */
async function cornerRuling(
  page: Page,
  viewport: { readonly width: number; readonly height: number },
): Promise<void> {
  {
    const boxes = await readBoxes(page);

    const drawn = Object.entries(boxes).filter(([id]) => HUD_PARTS.includes(id));
    const edges = Object.entries(boxes).filter(([id]) => EDGE_PARTS.includes(id));
    const { width, height } = viewport;
    const middle: Box = { x: width / 4, y: height / 4, width: width / 2, height: height / 2 };

    const intrusions = edges
      .map(([id, box]) => ({ id, box, hit: overlap(box, middle) }))
      .filter((entry) => entry.hit !== null)
      .map(
        ({ id, box, hit }) =>
          `"${id}" at ${say(box)} reaches ${String(hit?.x ?? 0)}x${String(hit?.y ?? 0)}px into ` +
          `the middle ${say(middle)}`,
      );

    const share = shareOf(
      drawn.map(([, box]) => box),
      viewport,
    );
    /*
     * Is the online row on screen?
     *
     * `chat-open`, not `play-net`. The bar's outer element is in the page
     * whatever happens — solo it carries the "Play together" chip — so
     * keying on it made `online` true in every run, handed the solo HUD the
     * wider budget and left `MOST_COVER` unreachable. That is how the solo
     * state drifted over the founder's ruling without a test going red. The
     * chat key is drawn only once there is a room to chat in.
     */
    const online = drawn.some(([id]) => id === 'chat-open');
    const ruling = online ? MOST_COVER_ONLINE : MOST_COVER;
    const allowed = height <= 560 ? ruling.short : ruling.tall;
    const where = `${String(width)}x${String(height)}${online ? ' connected' : ' alone'}`;
    const reading =
      `${where}: the HUD covers ${(share * 100).toFixed(1)}% of the screen: ` +
      `${drawn.map(([id, b]) => `${id} ${say(b)}`).join(', ')}`;

    expect(intrusions, intrusions.join('\n')).toEqual([]);

    /*
     * Two assertions, because there are two different questions here and
     * one number was being made to answer both.
     *
     * The first is the founder's: 19% of a small phone. The solo HUD is
     * over it — 20.5% at 780x360, 15.3% in the upright card — and no test
     * may quietly widen that. It is his call which control comes off
     * (`docs/HANDOFF.md` §7, D-001), so until he makes it the breach is
     * recorded on the test rather than silently absorbed into the budget.
     *
     * The second is ours and it is hard: whatever the number is today, it
     * does not grow. `CREEP` is the measurement of 10 December plus half a
     * point of slack for font and rounding differences between machines.
     * Anything new on the HUD fails here.
     */
    /*
     * Two questions, and one number was being made to answer both.
     *
     * The founder's question is 19% of a small phone. The solo HUD is over
     * it and no test may quietly widen that, so the breaches are named in
     * `OVER_THE_RULING` instead. A case over the ruling that is not on that
     * list fails; so does a case on the list that has come back under it,
     * which is how the list empties itself when he rules on D-001 (which
     * control comes off) or when the HUD gets smaller.
     *
     * Ours is the harder one: whatever today's number is, it does not grow.
     */
    // The reading itself, on the report, so a run says where the HUD stands.
    test.info().annotations.push({ type: 'coverage', description: reading });
    const known = OVER_THE_RULING.includes(where);
    if (share >= allowed) {
      expect(
        known,
        `${reading} — over the ruling of ${(allowed * 100).toFixed(1)}% and not a known breach`,
      ).toBe(true);
    } else {
      expect(known, `${reading} — under the ruling now: take it off OVER_THE_RULING`).toBe(false);
    }

    expect(share, `${reading} — it has grown since 10 December`).toBeLessThan(
      CREEP[where] ?? allowed,
    );
  }
}
