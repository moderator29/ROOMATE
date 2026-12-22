/**
 * The motion and surface tokens the kit and the HUD share (ruling of 22
 * December): the `--rm-*` names are the one set, and these are their values.
 * The HUD's older names alias them, so a value changed here by accident moves
 * the whole game.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SYSTEM = readFileSync(
  fileURLToPath(new URL('../../apps/client/src/styles/system.css', import.meta.url)),
  'utf8',
);

/** The first definition of a token: the one at the root. */
function root(name: string): string | undefined {
  return new RegExp(`${name}:\\s*([^;]+);`).exec(SYSTEM)?.[1]?.trim();
}

const VALUES: Readonly<Record<string, string>> = {
  '--rm-dur-press': '90ms',
  '--rm-dur-fast': '140ms',
  '--rm-dur-enter': '260ms',
  '--rm-dur-exit': '180ms',
  '--rm-dur-enter-tall': '360ms',
  '--rm-dur-exit-tall': '240ms',
  '--rm-dur-scene': '520ms',
  '--rm-dur-reveal': '760ms',
  '--rm-ease-out': 'cubic-bezier(0.16, 1, 0.3, 1)',
  '--rm-ease-in': 'cubic-bezier(0.55, 0, 0.75, 0.2)',
  '--rm-surface-over': 'color-mix(in srgb, var(--rm-ink-900) 74%, transparent)',
};

describe('the shared motion and surface tokens', () => {
  for (const [name, value] of Object.entries(VALUES)) {
    it(`${name} is ${value}`, () => {
      expect(root(name)).toBe(value);
    });
  }

  it('goes out quicker than it comes in', () => {
    const ms = (name: string): number => Number.parseInt(root(name) ?? '', 10);
    expect(ms('--rm-dur-exit')).toBeLessThan(ms('--rm-dur-enter'));
    expect(ms('--rm-dur-exit-tall')).toBeLessThan(ms('--rm-dur-enter-tall'));
  });

  it('stops every one of them when less motion is asked for', () => {
    const moving = Object.keys(VALUES).filter((name) => name.startsWith('--rm-dur-'));
    for (const marker of [
      '@media (prefers-reduced-motion: reduce)',
      "html[data-motion='reduced']",
    ]) {
      const from = SYSTEM.indexOf(marker);
      expect(from, marker).toBeGreaterThan(-1);
      const block = SYSTEM.slice(from, SYSTEM.indexOf('\n}\n', from));
      for (const name of moving) expect(block, `${name} in ${marker}`).toContain(`${name}: 0ms;`);
    }
  });
});
