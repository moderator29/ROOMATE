/**
 * The two sound rules the founder set, held against the code.
 *
 * 1. **Controls make no sound** (9 December: "No sound for button click or
 *    anything"). The interface kit never imports a player, every control
 *    class in `FEEDBACK` is silent, and the catalogue has no `ui` bus.
 * 2. **Money sounds only after the real transaction.** Every place in the
 *    client that plays a reward sound (the catalogue's `reward` entries, or
 *    a world moment that speaks with one) is a reviewed site, and the guard
 *    that proves the money really moved sits right above the call. A new
 *    call site fails here until somebody has looked at it.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SOUND_CATALOGUE } from '@roomate/content';
import { FEEDBACK } from '../ui/feedback.ts';
import { MOMENT_VOICE } from './momentVoice.ts';
import { SOUND_IDS } from './sounds.ts';
import { planCrossing } from './crossing.ts';

const SRC = fileURLToPath(new URL('../', import.meta.url));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

const FILES = sourceFiles(SRC).map((path) => ({
  path: relative(SRC, path),
  lines: readFileSync(path, 'utf8').split('\n'),
}));

/** The sounds that mean money landed, from the catalogue. */
const REWARD_SOUNDS = SOUND_IDS.filter((id) => SOUND_CATALOGUE[id].reward === true);
/** World moments whose voice is a money sound. */
const REWARD_MOMENTS = Object.entries(MOMENT_VOICE)
  .filter(([, voice]) => REWARD_SOUNDS.includes(voice.start))
  .map(([moment]) => moment);

const REWARD_CALL = new RegExp(
  [
    `\\bplaySound\\('(${REWARD_SOUNDS.join('|')})'`,
    `\\bfeedback\\('coin'\\)`,
    `\\bplayMoment\\('(${REWARD_MOMENTS.join('|')})'\\)`,
  ].join('|'),
);

/**
 * Every reviewed reward site, and the text that proves the money moved,
 * which must sit within the ten lines above the call.
 */
const REVIEWED: Readonly<Record<string, RegExp>> = {
  'screens/ShopScreen.tsx': /done\.ok/,
  'screens/InventoryScreen.tsx': /done\.ok/,
  'net/play/SendCoinSheet.tsx': /result\.ok/,
  // The balance shown is always the purse's own number.
  'hud/CoinPill.tsx': /balance > before/,
  'world/hospital/MendVisit.tsx': /paidMinor > 0/,
  // The Overnight's desk and bar: only a sale the sim made, never a repeat.
  'world/leisure/OvernightVisit.tsx': /!done\.repeat/,
  'story/missions/runner.ts': /!spent\.ok/,
  // The slip exists only once the shift is settled, and only a paid one strikes.
  'screens/work/PlayedSlip.tsx': /slip\.payMinor <= 0/,
  'game/FlatGame.tsx': /!done\.ok/,
  'screens/life/LifeScreen.tsx': /done\.ok/,
  'screens/yard/ForecourtScreen.tsx': /done\.ok/,
  // A server event: the gift already happened when it arrives.
  'audio/useGameSounds.ts': /case 'gift'/,
  // The slip is drawn only from a finished shift's paid wage.
  'screens/work/PaySlipCard.tsx': /One beat per slip/,
  // An activity's fee or prize: only once the sim's answer came back ok.
  'world/activity/ActivityDesk.tsx': /done\.ok/,
  // The counter's till: only the server's answer to this panel's own order.
  'world/commerce/OrderPanel.tsx': /answer\.ok/,
};

describe('controls make no sound', () => {
  it('keeps every control class in FEEDBACK silent; only coins and goals speak', () => {
    for (const [kind, def] of Object.entries(FEEDBACK)) {
      if (kind === 'coin' || kind === 'goal') continue;
      expect(def.sound, `${kind} is a control`).toBeNull();
    }
  });

  it('never lets the interface kit import a sound player', () => {
    const kit = FILES.filter(
      (file) => file.path.startsWith('ui/') && file.path !== 'ui/feedback.ts',
    ).filter((file) =>
      file.lines.some(
        (line) => /from '\.\.\/audio\//.test(line) && /playSound|loopSound|playMoment/.test(line),
      ),
    );
    expect(kit.map((file) => file.path)).toEqual([]);
  });

  it('previews the volume only when a slider is let go, never while it moves', () => {
    const settings = FILES.find((file) => file.path === 'screens/SettingsScreen.tsx');
    expect(settings).toBeDefined();
    const text = settings?.lines.join('\n') ?? '';
    expect(text).not.toMatch(/preview\(\);/);
    expect(text).not.toMatch(/onClick=\{preview\}/);
    expect(text).toMatch(/onRelease=\{preview\}/);
  });

  it('routes no catalogue sound to a ui bus', () => {
    for (const id of SOUND_IDS) {
      expect(SOUND_CATALOGUE[id].bus as string, id).not.toBe('ui');
    }
  });

  it('plays a crossing in the world sounds of the place, never the old stand-ins', () => {
    for (const kind of ['door', 'stair', 'lift', 'street'] as const) {
      const sounds = planCrossing('any', kind, 1.2).map((cue) => cue.sound);
      expect(sounds.length, kind).toBeGreaterThan(0);
      expect(sounds).not.toContain('fridgeOpen');
      expect(sounds).not.toContain('hour');
    }
  });
});

describe('money sounds only after the real transaction', () => {
  const sites = FILES.flatMap((file) =>
    file.lines.flatMap((line, index) => (REWARD_CALL.test(line) ? [{ file, index }] : [])),
  );

  it('finds the reward call sites it is meant to guard', () => {
    expect(sites.length).toBeGreaterThan(5);
  });

  it('has a reviewed guard just above every reward sound in the client', () => {
    const unguarded: string[] = [];
    for (const { file, index } of sites) {
      const guard = REVIEWED[file.path];
      const above = file.lines.slice(Math.max(0, index - 10), index + 1).join('\n');
      if (guard === undefined || !guard.test(above)) {
        unguarded.push(`${file.path}:${String(index + 1)}: ${file.lines[index]?.trim() ?? ''}`);
      }
    }
    expect(unguarded, `reward sound with no transaction guard:\n${unguarded.join('\n')}`).toEqual(
      [],
    );
  });
});
