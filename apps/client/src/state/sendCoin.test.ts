import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GIFTS, MILEPOSTS, PAIR_CHIPS } from '@roomate/content';
import { counted } from '../screens/den/counters.ts';
import { wiredDen } from '../screens/den/denBindings.ts';
import { ROUTES } from './router.ts';
import { canSendCoin, openRoute } from './sendCoin.ts';

afterEach(() => {
  vi.unstubAllEnvs();
});

/** Every row the Den would draw, by id. */
function denRows(): readonly string[] {
  return wiredDen({ nosy: true }).flatMap((section) => section.rows.map((row) => row.id));
}

describe('sending Coin, shut', () => {
  it('is shut unless the build says exactly 1', () => {
    for (const value of ['', '0', 'false', 'off', 'true']) {
      vi.stubEnv('VITE_SEND_COIN', value);
      expect(canSendCoin(), value).toBe(false);
    }
    vi.stubEnv('VITE_SEND_COIN', '1');
    expect(canSendCoin()).toBe(true);
  });

  it('sends the two sending screens to the Jar and moves no other route', () => {
    vi.stubEnv('VITE_SEND_COIN', '');
    for (const route of ROUTES) {
      expect(openRoute(route), route).toBe(route === 'send' || route === 'ask' ? 'jar' : route);
    }
  });

  it('leaves no setting and no milepost that only a send could answer', () => {
    vi.stubEnv('VITE_SEND_COIN', '');
    expect(denRows()).not.toContain('whoCanSend');
    expect(denRows()).not.toContain('whoCanAsk');
    expect(counted(MILEPOSTS).map((stop) => stop.id)).not.toContain('first-send');
  });
});

describe('sending Coin, open', () => {
  it('gives every one of them back', () => {
    vi.stubEnv('VITE_SEND_COIN', '1');
    for (const route of ROUTES) expect(openRoute(route), route).toBe(route);
    expect(denRows()).toContain('whoCanSend');
    expect(denRows()).toContain('whoCanAsk');
    expect(counted(MILEPOSTS).map((stop) => stop.id)).toContain('first-send');
  });
});

const SRC = fileURLToPath(new URL('../', import.meta.url));

/** Everything the client can move Coin to another player with, or offer to. */
const MOVES_COIN: readonly RegExp[] = [
  /\bsendGift\b/,
  /\bsendCoin\b(?!\.ts)/,
  /\bcoinSend\b/,
  /CLIENT_MESSAGE\.gift\b/,
  /\b(GIFTS|giftById|LARGEST_GIFT_MINOR)\b/,
  /\bCOIN_SEND\.quickMinor\b/,
  /<SendCoinSheet\b/,
  /['"`](near\.give|give\.|coin\.(prompt|title|send))/,
  /(route: |go\()'(send|ask)'/,
  /\buseJar\(\(s\) => s\.(send|pay|ask)\)/,
  /\b(transferOnce|payRequest)\(/,
];

/** What can move Coin and need not ask, because nothing opens it unasked. */
const BEHIND_ANOTHER: Readonly<Record<string, string>> = {
  'net/NetProvider.tsx': 'Hands each call to the connection, which asks.',
  'net/play/SendCoinSheet.tsx': 'Opened by PlayNetBar alone, which asks.',
  'screens/SendScreen.tsx': 'A route the router shuts.',
  'screens/AskScreen.tsx': 'A route the router shuts.',
  'hud/chat/refusals.ts': 'The words for a refusal. Offers nothing.',
};

/** Every source file a player's build can hold, from `src`. */
function sources(): readonly string[] {
  return readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .map((path) => path.replaceAll('\\', '/'))
    .filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$|^dev\//.test(path));
}

const code = (path: string): string => readFileSync(join(SRC, path), 'utf8');

describe('every offer of Coin in the client', () => {
  const movers = sources().filter((path) => MOVES_COIN.some((pattern) => pattern.test(code(path))));

  it('is found by the walk, so an empty walk cannot pass', () => {
    expect(movers).toContain('net/play/PlayNetBar.tsx');
    expect(movers).toContain('net/connection.ts');
    expect(movers).toContain('screens/JarScreen.tsx');
  });

  it('asks canSendCoin, or is opened only by something that does', () => {
    const unasked = movers.filter(
      (path) => !(path in BEHIND_ANOTHER) && !/\b(canSendCoin|openRoute)\(/.test(code(path)),
    );
    expect(unasked).toEqual([]);
  });

  it('is excused by name only while it still needs excusing', () => {
    expect(Object.keys(BEHIND_ANOTHER).filter((path) => !movers.includes(path))).toEqual([]);
  });

  it('is shut on the wire too, for a gift and for a send', () => {
    const wire = code('net/connection.ts');
    for (const message of ['PRESENCE_MESSAGE.coinSend', 'CLIENT_MESSAGE.gift']) {
      const sent = wire.indexOf(`send(${message}`);
      expect(sent, message).toBeGreaterThan(0);
      expect(wire.slice(sent - 80, sent), message).toContain('if (!canSendCoin()) return;');
    }
  });
});

describe('what stays when sending is shut', () => {
  it('is every gesture to a flatmate, and none of them is a gift of Coin', () => {
    const gifts = new Set(GIFTS.map((gift) => gift.id));
    expect(PAIR_CHIPS.map((chip) => chip.id)).toEqual(['greet', 'favour', 'gift', 'prank']);
    for (const chip of PAIR_CHIPS) {
      expect(gifts.has(chip.id), chip.id).toBe(false);
      expect(`${chip.label} ${chip.spoken}`, chip.id).not.toMatch(/coin/i);
    }
  });
});
