/**
 * A card that asks something is never over the player it asks, and the room's
 * own controls are never under it.
 *
 * Found in the running flat on 22 December: "The Inspection" stood across the
 * raccoon, with the fan and the air over its top edge. One flat is opened, and
 * the window is turned through every playing size while the card stands. Where
 * the player is comes from the camera that draws him (`ChoiceFrame.tsx`).
 */

import { expect, test, type Page } from '@playwright/test';
import { jpegShot } from './helpers/jpegShot.ts';

const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'freeloader',
  created: true,
  coinsMinor: 25_000,
  settings: { stickSide: 'left', muted: true },
  welcome: { done: [], skipped: true },
  coached: true,
});

interface Size {
  readonly width: number;
  readonly height: number;
}

/** In three parts, because one flat drawn in software is slow at the larger ones. */
const SIZES: Readonly<Record<'phones' | 'tablets' | 'a desk', readonly Size[]>> = {
  phones: [
    { width: 390, height: 844 },
    { width: 360, height: 740 },
    { width: 844, height: 390 },
  ],
  tablets: [
    { width: 820, height: 1180 },
    { width: 1180, height: 820 },
  ],
  'a desk': [{ width: 1440, height: 900 }],
};

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface Seen {
  readonly card: Box;
  /** Null until the camera has framed him once. */
  readonly player: Box | null;
  /** The fans and the air, while they can be seen at all. */
  readonly controls: Box | null;
}

const EVENT = {
  defId: 'open-cards-spec',
  title: 'The Tap',
  line: 'The kitchen tap has started dripping. Loudly. On purpose, it feels like.',
  day: 1,
  choices: [
    { id: 'fix', label: 'Have a go at it with a spanner', chance: 0.4 },
    { id: 'towel', label: 'Put a towel under it' },
    { id: 'blame', label: 'Ask who touched it last' },
  ],
};

async function look(page: Page, testId: string): Promise<Seen> {
  return page.evaluate((id) => {
    const boxOf = (element: Element): Box => {
      const { left, top, right, bottom } = element.getBoundingClientRect();
      return { left, top, right, bottom };
    };
    const card = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
    if (card === null) throw new Error(`${id} is not open`);
    const [left, top, right, bottom] = (card.dataset['playerBox'] ?? '').split(' ').map(Number);
    const controls = document.querySelector('[data-testid="device-panel"]');
    const seen = controls?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    return {
      card: boxOf(card),
      player:
        left === undefined || top === undefined || right === undefined || bottom === undefined
          ? null
          : { left, top, right, bottom },
      controls: controls !== null && seen === true ? boxOf(controls) : null,
    };
  }, testId);
}

const touches = (a: Box, b: Box | null): boolean =>
  b !== null && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** What is wrong with the picture, in words; nothing when it is right. */
function wrongWith({ card, player, controls }: Seen, width: number): string[] {
  const out: string[] = [];
  if (player === null) out.push('the picture never found the player');
  if (touches(card, player)) out.push('the card is over the player');
  if (touches(card, controls)) out.push('the room controls are under the card');
  if (player !== null && (player.left < 0 || player.right > width || player.top < 0)) {
    out.push('the player is off the screen');
  }
  return out;
}

async function holdsAt(page: Page, testId: string, sizes: readonly Size[]): Promise<void> {
  for (const size of sizes) {
    await page.setViewportSize(size);
    await expect
      .poll(async () => wrongWith(await look(page, testId), size.width), {
        message: `${testId} at ${String(size.width)}x${String(size.height)}`,
        timeout: 20_000,
      })
      .toEqual([]);
    await jpegShot(
      page,
      `docs/screens/d21-upright/cards/${testId}-${String(size.width)}x${String(size.height)}.jpg`,
    );
  }
}

interface FlatState {
  readonly pendingEvent: unknown;
  readonly roomId: string | null;
  readonly deviceNear: boolean;
  readonly devices: readonly { readonly room: string; readonly kind: string }[];
}

/** Opens the flat and stands him, as the game sees it, where there is a fan to set. */
async function openFlat(page: Page, address: string): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
     window.localStorage.removeItem('roomate.comedy.v1');`,
  );
  await page.goto(address);
  await expect(page.getByTestId('hud-status-toggle')).toBeVisible({ timeout: 150_000 });
  /* The front door has gone up, so what is seen is the room and him in it. */
  await expect(page.getByTestId('game-reveal')).toHaveCount(0, { timeout: 150_000 });
  await expect(page.getByTestId('flat-curtain')).toHaveCount(0);
  await holdInFlat(page, null);
}

/** Keeps the fan's room, and an event when one is given, over what the running flat says. */
async function holdInFlat(page: Page, event: unknown): Promise<void> {
  await page.evaluate(
    async ({ event, store }) => {
      const { useGameStore } = (await import(store)) as {
        useGameStore: {
          getState: () => FlatState;
          setState: (next: Partial<FlatState>) => void;
          subscribe: (then: () => void) => void;
        };
      };
      const hold = (): void => {
        const now = useGameStore.getState();
        const room = now.devices.find((one) => one.kind !== 'tv')?.room ?? null;
        if (room !== null && (now.roomId !== room || !now.deviceNear))
          useGameStore.setState({ roomId: room, deviceNear: true });
        if (event !== null && now.pendingEvent !== event) {
          useGameStore.setState({ pendingEvent: event });
        }
      };
      useGameStore.subscribe(hold);
      hold();
    },
    { event, store: '/src/game/store.ts' },
  );
}

test.describe('an open card is clear of the player and of the room controls', () => {
  test.beforeEach(({ browserName: _browser }, info) => {
    test.skip(info.project.name !== 'phone-upright', 'It turns the window itself: once is enough.');
    test.setTimeout(420_000);
  });

  for (const [where, sizes] of Object.entries(SIZES)) {
    test(`a scene asks, on ${where}`, async ({ page }) => {
      await openFlat(page, '/?comedy=inspection&pace=5#play');
      await expect(page.getByTestId('comedy-choice')).toBeVisible({ timeout: 120_000 });
      await expect(page.getByTestId('device-panel')).toBeAttached();
      await holdsAt(page, 'comedy-choice', sizes);

      /* Answered, the fan comes back to where it was. */
      await page.getByTestId('comedy-choice').getByRole('button').first().click({ force: true });
      await expect(page.getByTestId('comedy-choice')).toBeHidden();
      await expect(page.getByTestId('comfort-word')).toBeVisible({ timeout: 30_000 });
    });

    test(`the flat asks, on ${where}`, async ({ page }) => {
      await openFlat(page, '/#play');
      /* The rows are open, which is the most of the screen they ever take. */
      await expect(page.getByTestId('comfort-word')).toBeVisible({ timeout: 60_000 });
      await page.getByTestId('comfort-word').dispatchEvent('click');
      await expect(page.getByTestId('comfort-word')).toHaveAttribute('aria-expanded', 'true');
      await jpegShot(page, 'docs/screens/d21-upright/cards/room-controls-390x844.jpg');

      await holdInFlat(page, EVENT);
      await expect(page.getByTestId('event-sheet')).toBeVisible();
      await expect(page.getByTestId('device-panel')).toBeAttached();
      await holdsAt(page, 'event-sheet', sizes);
    });
  }
});
