/**
 * The game actually makes a noise.
 *
 * A sound layer is the easiest thing in a game to fake: the files are on
 * disk, the table names them, the unit tests pass, and nobody can hear
 * anything. So this spec refuses to assert about files at all. It drives a
 * real browser and reads the bus's own state through `?debug=1`:
 *
 *   - the Web Audio context is **running**, not suspended;
 *   - Howler's master gain node — the one node every sound in the game hangs
 *     off — exists, so there is a graph to play into;
 *   - tapping a button raises the play count, so a thumb press reaches a
 *     Howl rather than being swallowed;
 *   - more than one file is decoded and held, so the set is really loading;
 *   - a music bed and the flat's own beds are *playing* while the flat is
 *     open, which is the thing the founder hears when he opens the game.
 *
 * What it cannot prove: that the result sounds good. There are no speakers
 * on a test runner, and there is no GPU here either — nothing in this file
 * reads a frame rate.
 */

import { test, expect, type Page } from '@playwright/test';
import { throughTheDoor } from './helpers/frontDoor.ts';

/** A player who has been here before, so the flat opens straight away. */
const PROFILE = JSON.stringify({
  name: 'Scrapper',
  characterId: 'boss',
  created: true,
  coinsMinor: 25_000,
  welcome: { done: [], skipped: true },
  coached: true,
});

/**
 * What the bus hangs off the window under `?debug=1`.
 *
 * Declared here rather than imported: a spec is compiled on its own and does
 * not resolve the workspace packages.
 */
interface Probe {
  unlocked: boolean;
  contextState: string | null;
  hasMasterGain: boolean;
  voices: number;
  playing: string[];
  played: number;
  music: string | null;
}

async function seed(page: Page): Promise<void> {
  await page.addInitScript(
    `window.localStorage.setItem('roomate.profile.v2', ${JSON.stringify(PROFILE)});
     window.localStorage.removeItem('roomate.audio');`,
  );
}

async function probe(page: Page): Promise<Probe> {
  /*
   * Waited for rather than read straight off. A dev server can reload the
   * page under a long poll — a save in another lane is enough — and for a
   * few milliseconds after a reload the probe is not installed yet. Without
   * this wait that window read as a failure of the sound rather than of the
   * timing, which is the worst kind of flake: it accuses the right code.
   */
  await page.waitForFunction('typeof window.__roomateAudio === "function"', null, {
    timeout: 20_000,
  });
  const value: unknown = await page.evaluate('window.__roomateAudio()');
  if (typeof value !== 'object' || value === null) throw new Error('no audio probe on the page');
  return value as Probe;
}

function upright(page: Page): boolean {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error('This spec needs a fixed viewport.');
  return viewport.height > viewport.width;
}

/*
 * Serial, unlike most specs here. Each of these opens the flat, which means
 * a software-rendered WebGL scene, and four of those at once starve the one
 * thing this spec measures: the timers the background is scattered on. Run
 * side by side they failed on a machine with no GPU and passed one at a
 * time, which is a measurement problem rather than a sound problem.
 */
test.describe.configure({ mode: 'serial' });

test.describe('the sound is really on', () => {
  test.setTimeout(180_000);

  test('a tap starts the graph and plays into it', async ({ page }) => {
    test.skip(upright(page), 'The rotate card is over the title screen on an upright phone.');
    await seed(page);
    await page.goto('/?debug=1#title');
    await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 30_000 });
    await page.waitForFunction('window.__roomateAudio !== undefined', null, { timeout: 20_000 });

    // Before the tap: nothing unlocked, nothing decoded, nothing played.
    const before = await probe(page);
    expect(before.unlocked).toBe(false);
    expect(before.played).toBe(0);

    await throughTheDoor(page);
    await page.getByTestId('play-button').click();

    // After it: a running context, a master gain node, and a graph being
    // played into. The unlock is awaited, so this is polled rather than read.
    await expect.poll(async () => (await probe(page)).unlocked, { timeout: 15_000 }).toBe(true);
    const after = await probe(page);
    expect(after.contextState).toBe('running');
    expect(after.hasMasterGain).toBe(true);
    expect(after.voices).toBeGreaterThan(0);
  });

  test('walking across the flat is heard', async ({ page }) => {
    test.skip(upright(page), 'The rotate card is over the flat on an upright phone.');
    await seed(page);
    await page.goto('/?debug=1#title');
    await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 30_000 });
    await throughTheDoor(page);
    await page.getByTestId('play-button').click();
    await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
    await page.waitForFunction('window.__roomateAudio !== undefined', null, { timeout: 20_000 });

    // Beds do not go through `playSound`, so the play count is the count of
    // one-shots: footsteps, the flat's scattered life, nothing else. Walking
    // has to raise it, because a step is a sound.
    const before = (await probe(page)).played;
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(2_500);
    await page.keyboard.up('ArrowUp');
    await expect
      .poll(async () => (await probe(page)).played, { timeout: 15_000 })
      .toBeGreaterThan(before);
  });

  test('the flat has a bed under it and its own radio', async ({ page }) => {
    test.skip(upright(page), 'The rotate card is over the flat on an upright phone.');
    await seed(page);
    await page.goto('/?debug=1#title');
    await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 30_000 });
    await page.waitForFunction('window.__roomateAudio !== undefined', null, { timeout: 20_000 });

    // The tap that starts the game is the tap that starts the audio.
    await throughTheDoor(page);
    await page.getByTestId('play-button').click();
    await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });

    // The flat's own quiet: the room tones are looping within a second or
    // two of the scene mounting, whatever room the raccoon starts in.
    await expect
      .poll(async () => (await probe(page)).playing.some((id) => id.startsWith('tone')), {
        timeout: 30_000,
      })
      .toBe(true);

    // No score follows the player into play (D-S1): the title's theme is
    // off, and the calm bed plays from the living room's radio instead.
    await expect.poll(async () => (await probe(page)).music, { timeout: 30_000 }).toBeNull();
    await expect
      .poll(async () => (await probe(page)).playing.includes('musicPlay'), { timeout: 30_000 })
      .toBe(true);

    const sounding = await probe(page);
    // More than one voice is held: the beds cross-fade, so they all play.
    expect(sounding.voices).toBeGreaterThan(3);
  });

  test('the flat is alive while the player stands still', async ({ page }) => {
    test.skip(upright(page), 'The rotate card is over the flat on an upright phone.');
    await seed(page);
    await page.goto('/?debug=1#title');
    await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 30_000 });
    await throughTheDoor(page);
    await page.getByTestId('play-button').click();
    await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
    await page.waitForFunction('window.__roomateAudio !== undefined', null, { timeout: 20_000 });

    /*
     * Nothing is touched and nobody moves. The play count still has to rise,
     * because the flat has a clock, pipes, floorboards, a street outside the
     * window and neighbours through the wall, all scattered on timers. This
     * is the founder's actual ask of 9 December — a background with
     * different kinds of sound in it — and the only way to prove it from
     * outside is to wait and listen.
     */
    const before = (await probe(page)).played;
    await expect
      .poll(async () => (await probe(page)).played, { timeout: 45_000, intervals: [2_000] })
      .toBeGreaterThan(before);
  });

  test('a button makes no sound of its own', async ({ page }) => {
    test.skip(upright(page), 'The rotate card is over the flat on an upright phone.');
    await seed(page);
    await page.goto('/?debug=1#title');
    await expect(page.getByTestId('title-screen')).toBeVisible({ timeout: 30_000 });
    await throughTheDoor(page);
    await page.getByTestId('play-button').click();
    await expect(page.getByTestId('hud')).toBeVisible({ timeout: 60_000 });
    await page.waitForFunction('window.__roomateAudio !== undefined', null, { timeout: 20_000 });

    /*
     * The founder, 9 December: no sound for a button click. One button was
     * not enough to say that (audit 2026-12-09, finding 29), so every key
     * the HUD offers is pressed in turn, and the sheet it opens shut again.
     *
     * The flat scatters ambience of its own the whole time, which is why
     * this names what may not play rather than counting what did.
     *
     * The list is the one in `apps/client/src/audio/sounds.ts`, read as two
     * groups. The first seven are the interface sounds, deleted from the set
     * on 10 December: one of them playing means both the ruling and the
     * table have been undone. The money sounds are here because of the one
     * that got through — the Send button in the Coin sheet played a coin on
     * the press, before the server had said whether the money moved
     * (finding 21). Money is heard when it lands, never when it is asked
     * for, so nothing a thumb does may play one of these either.
     */
    const forbidden = [
      'tap',
      'select',
      'confirm',
      'cancel',
      'sheetOpen',
      'sheetClose',
      'toast',
      'coin',
      'coinsPour',
      'till',
      'notes',
    ];

    /** Every key the HUD offers, with the sheet each one opens. */
    const keys = [
      { key: 'journey-open', sheet: 'journey-sheet' },
      { key: 'go-key', sheet: 'go-sheet' },
      { key: 'pause-button', sheet: null },
      { key: 'chat-open', sheet: 'chat-sheet' },
      { key: 'greet-button', sheet: null },
      { key: 'emote-button', sheet: null },
    ] as const;

    const heard: string[] = [];
    let pressed = 0;
    for (const { key, sheet } of keys) {
      const button = page.getByTestId(key);
      if (!(await button.isVisible().catch(() => false))) continue;
      pressed += 1;
      heard.push(...(await probe(page)).playing);
      await button.click();
      if (sheet !== null) {
        await expect(page.getByTestId(sheet)).toBeVisible({ timeout: 10_000 });
      }
      // Read the moment of the press, and a moment after it.
      heard.push(...(await probe(page)).playing);
      await page.waitForTimeout(250);
      heard.push(...(await probe(page)).playing);
      await page.keyboard.press('Escape');
      if (sheet !== null) {
        await expect(page.getByTestId(sheet)).toBeHidden({ timeout: 10_000 });
      }
      heard.push(...(await probe(page)).playing);
    }

    // If the HUD has been rebuilt and these keys are gone, say so rather
    // than passing on an empty run.
    expect(pressed, 'no HUD key was found to press').toBeGreaterThanOrEqual(3);
    const slips = [...new Set(heard.filter((id) => forbidden.includes(id)))];
    expect(slips, `a button was heard: ${slips.join(', ')}`).toEqual([]);
  });
});
