/**
 * Controls make no sound.
 *
 * The founder, 9 December: "No sound for button click or anything. Game
 * sound, different kind of sound." A press answers with a haptic only. A
 * sound belongs to something that really happened in the game: a message
 * arriving, coins that really moved, the hour turning, a story beat
 * landing.
 *
 * So across the interface (the kit in `ui/`, the HUD and the phone, the
 * comedy's choice sheet, story mode's line box and runner, the wardrobe) a
 * sound may be struck only in the files below, each for a named game event,
 * and only as many times as listed. A new sound in one of these places
 * fails the build until it is shown to be an event and not a control; the
 * fix for a control that sounds is to take the sound out, never to widen
 * this list.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CLIENT = fileURLToPath(new URL('../../apps/client/src', import.meta.url));

/** The interface: everything a thumb presses. */
const AREAS = [
  'ui',
  'hud',
  'comedy/ChoiceSheet.tsx',
  'story',
  'screens/wardrobe',
  'screens/WardrobeScreen.tsx',
];

/** A sound struck directly, or a feedback class that carries one. */
const SOUNDING = /\bplay(?:Sound|Event|Cue|Sting|Voice)\s*\(|\bfeedback\(\s*'(?:coin|goal)'\s*\)/g;

/**
 * The game events allowed a sound, by file, with how many calls each makes.
 * Definitions (`export function playVoice`) are not calls and are skipped.
 */
const EVENTS: Readonly<Record<string, number>> = {
  /* The table itself: only coins and goals carry a sound (feedback.test.ts). */
  'ui/feedback.ts': 1,
  /* A message really arriving, the phone's one sound. */
  'hud/phone/useArrivalNotice.ts': 2,
  /* Coins that really landed from a streak. */
  'hud/streak/useStreakKeeper.ts': 1,
  /* A voice note somebody sent, played when it arrives. */
  'hud/chat/feed.ts': 1,
  /* A need running low: the game warning, not a press. */
  'hud/StatusChip.tsx': 1,
  /* The purse rising: money that moved. */
  'hud/CoinPill.tsx': 1,
  /* The hour turning. */
  'hud/ClockPill.tsx': 1,
  /* A quest crossing its line. */
  'hud/QuestCard.tsx': 1,
  /* Story beats landing as the journey runs, and arriving. */
  'story/useStoryRun.ts': 2,
  /* An objective finished, a mission closed, money paid at the till. */
  'story/missions/runner.ts': 3,
};

function files(path: string, out: string[] = []): string[] {
  const full = join(CLIENT, path);
  if (!statSync(full).isDirectory()) {
    out.push(full);
    return out;
  }
  for (const entry of readdirSync(full)) {
    const child = join(path, entry);
    if (statSync(join(CLIENT, child)).isDirectory()) files(child, out);
    else if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(join(CLIENT, child));
  }
  return out;
}

function calls(source: string): number {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  return [...code.matchAll(SOUNDING)].filter((m) => {
    const before = code.slice(Math.max(0, (m.index ?? 0) - 16), m.index);
    return !/function\s+$/.test(before);
  }).length;
}

describe('controls make no sound', () => {
  const scanned = AREAS.flatMap((area) => files(area)).map((full) => ({
    path: relative(CLIENT, full).replaceAll('\\', '/'),
    count: calls(readFileSync(full, 'utf8')),
  }));

  it('finds the interface to police', () => {
    expect(scanned.length).toBeGreaterThan(100);
  });

  it('strikes a sound only for a listed game event, and no more often', () => {
    const found = Object.fromEntries(
      scanned.filter((file) => file.count > 0).map((file) => [file.path, file.count]),
    );
    expect(found).toEqual(EVENTS);
  });

  it('names the phone arrival as an event, never a raw sound', () => {
    const source = readFileSync(join(CLIENT, 'hud/phone/useArrivalNotice.ts'), 'utf8');
    expect(source).toContain("playEvent('message-arrives')");
    expect(source).not.toMatch(/playSound\s*\(/);
  });
});
