import { describe, expect, it } from 'vitest';
import { ACCOUNT_TUNING } from '@roomate/content';
import { accountPasswordSchema, usernameProblemSchema } from '@roomate/shared';
import { idleTooLong } from './idle.js';
import { passwordStrength, passwordTooLong } from './password.js';
import {
  USERNAME_PROBLEMS,
  suggestionBase,
  usernameCandidates,
  usernameKey,
  usernameProblem,
} from './username.js';

const DAY = 24 * 60 * 60 * 1000;

function seeded(seed: number): (n: number) => number {
  let state = seed;
  return (n) => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state % Math.max(1, n);
  };
}

describe('username rules', () => {
  it('accepts 3 to 20 letters, numbers, underscore and dot', () => {
    for (const ok of ['abc', 'Pebble', 'snack.bandit', 'night_owl_99', 'a'.repeat(20), 'x_1']) {
      expect(usernameProblem(ok), ok).toBeNull();
    }
  });

  it('names the first problem, in the order a player fixes them', () => {
    expect(usernameProblem('ab')).toBe('short');
    expect(usernameProblem('  ab  ')).toBe('short');
    expect(usernameProblem('a'.repeat(21))).toBe('long');
    expect(usernameProblem('snack bandit')).toBe('chars');
    expect(usernameProblem('café')).toBe('chars');
    expect(usernameProblem('pebble!')).toBe('chars');
    expect(usernameProblem('.pebble')).toBe('dots');
    expect(usernameProblem('pebble.')).toBe('dots');
    expect(usernameProblem('peb..ble')).toBe('dots');
    expect(usernameProblem('12345')).toBe('letter');
    expect(usernameProblem('___')).toBe('letter');
  });

  it('keeps the game and staff names, whatever the case or disguise', () => {
    for (const name of [
      'admin',
      'ADMIN',
      'Support',
      'nosy',
      'roomate_hq',
      'the.roommate',
      'r00mate',
      'ad.min',
    ]) {
      expect(usernameProblem(name), name).toBe('reserved');
    }
  });

  it('blocks unkind names through look-alikes and separators, not innocent ones', () => {
    for (const name of [
      'fuckface',
      'F_U_C_K',
      'sh1tlord',
      'n4zi_boy',
      'dick',
      'big.dick',
      'pedo99',
    ]) {
      expect(usernameProblem(name), name).toBe('blocked');
    }
    for (const name of [
      'spicy_raccoon',
      'peacock',
      'therapist',
      'torpedo',
      'dickens_fan',
      'Scrapper',
    ]) {
      expect(usernameProblem(name), name).toBeNull();
    }
  });

  it('compares names without case', () => {
    expect(usernameKey(' Pebble ')).toBe('pebble');
    expect(usernameKey('SNACK.Bandit')).toBe(usernameKey('snack.bandit'));
  });

  it('says the same problems the wire carries', () => {
    expect([...USERNAME_PROBLEMS, 'taken']).toEqual(usernameProblemSchema.options);
  });
});

describe('username suggestions', () => {
  it('offers valid, different names built on what was typed', () => {
    const names = usernameCandidates('Pebble', seeded(3));
    expect(names.length).toBe(12);
    expect(new Set(names.map(usernameKey)).size).toBe(names.length);
    for (const name of names) {
      expect(usernameProblem(name), name).toBeNull();
      expect(name.toLowerCase()).toContain('pebble');
      expect(usernameKey(name)).not.toBe('pebble');
    }
  });

  it('is the same for the same random source', () => {
    expect(usernameCandidates('Pebble', seeded(9))).toEqual(
      usernameCandidates('Pebble', seeded(9)),
    );
  });

  it('trims a long name so a suffix still fits', () => {
    for (const name of usernameCandidates('a_very_long_name_indeed_yes', seeded(1))) {
      expect(name.length).toBeLessThanOrEqual(20);
      expect(usernameProblem(name)).toBeNull();
    }
  });

  it("never builds on an unkind or kept name; offers the game's own instead", () => {
    for (const typed of ['fuckface', 'admin', '!!!']) {
      const names = usernameCandidates(typed, seeded(5));
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) {
        expect(usernameProblem(name), name).toBeNull();
        expect(name).not.toMatch(/fuck|admin/i);
      }
    }
    expect(suggestionBase('fuckface')).toBe('');
    expect(suggestionBase('..snack..bandit..')).toBe('snack.bandit');
  });
});

describe('password strength hint', () => {
  it('reads length first, then variety, and marks down the obvious', () => {
    expect(passwordStrength('short')).toBe('short');
    expect(passwordStrength('password123')).toBe('weak');
    expect(passwordStrength('aaaaaaaaaa')).toBe('weak');
    expect(passwordStrength('12345678')).toBe('weak');
    expect(passwordStrength('binsatnight')).toBe('weak');
    expect(passwordStrength('Bins4tnight')).toBe('okay');
    expect(passwordStrength('Bins at midnight, 4 of us!')).toBe('strong');
  });

  it('agrees with the wire about the shortest password', () => {
    expect(accountPasswordSchema.safeParse('x'.repeat(ACCOUNT_TUNING.passwordMin)).success).toBe(
      true,
    );
    expect(
      accountPasswordSchema.safeParse('x'.repeat(ACCOUNT_TUNING.passwordMin - 1)).success,
    ).toBe(false);
    expect(
      accountPasswordSchema.safeParse('x'.repeat(ACCOUNT_TUNING.passwordMax + 1)).success,
    ).toBe(false);
  });
});

describe('the ten-day rule', () => {
  const now = Date.UTC(2026, 11, 16, 12);

  it('keeps a browser signed in for ten days without playing, then asks again', () => {
    expect(ACCOUNT_TUNING.idleSignOutDays).toBe(10);
    expect(idleTooLong(now - DAY, now)).toBe(false);
    expect(idleTooLong(now - 10 * DAY, now)).toBe(false);
    expect(idleTooLong(now - 10 * DAY - 1, now)).toBe(true);
    expect(idleTooLong(now - 30 * DAY, now)).toBe(true);
  });

  it('reads a mark from the future as now, and a broken one as too long', () => {
    expect(idleTooLong(now + 5 * DAY, now)).toBe(false);
    expect(idleTooLong(Number.NaN, now)).toBe(true);
  });
});

describe('password length in bytes', () => {
  it('counts bytes, not characters, against the 72 the hash reads', () => {
    expect(passwordTooLong('a'.repeat(72))).toBe(false);
    expect(passwordTooLong('a'.repeat(73))).toBe(true);
    expect(passwordTooLong('é'.repeat(36))).toBe(false);
    expect(passwordTooLong('é'.repeat(37))).toBe(true);
  });
});
