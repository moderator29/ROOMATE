/**
 * The allowlist, and above all the patterns: every loose pattern somebody
 * might paste is refused, and the ones that pass only match what they name.
 */

import { describe, expect, it } from 'vitest';
import { compilePattern, originAllowed, originRules, writeAllowed } from './origins.js';

const TEAM = 'https://roomate-*-acme-team.vercel.app';

describe('compilePattern', () => {
  it.each([
    ['https://*.vercel.app', 'fixed characters'],
    ['https://*-acme-team.vercel.app', 'fixed characters'],
    ['https://roomate-*.vercel.app', 'fixed characters'],
    ['http://roomate-*-acme.vercel.app', 'https://'],
    ['https://roomate-*-acme.app', 'two whole parts'],
    ['https://roomate.*.vercel.app', 'first part'],
    ['https://roomate-*-*-acme.vercel.app', 'exactly one'],
    ['https://roomate-*-acme.vercel.app:8080', 'no port'],
    ['https://roomate-*-acme.vercel.app/path', 'no port or path'],
    ['https://roomate-*-acme.vercel..app', 'two whole parts'],
  ])('refuses %s', (pattern, why) => {
    const result = compilePattern(pattern);
    expect(typeof result).toBe('string');
    expect(String(result)).toContain(why);
  });

  it('matches a team preview and a branch preview', () => {
    const pattern = compilePattern(TEAM);
    expect(pattern).toBeInstanceOf(RegExp);
    const re = pattern as RegExp;
    expect(re.test('https://roomate-a1b2c3d4e-acme-team.vercel.app')).toBe(true);
    expect(re.test('https://roomate-git-demo-wallet-profile-acme-team.vercel.app')).toBe(true);
  });

  it('never stretches across a dot or into another domain', () => {
    const re = compilePattern(TEAM) as RegExp;
    expect(re.test('https://roomate-x.evil.com-acme-team.vercel.app')).toBe(false);
    expect(re.test('https://roomate-abc-acme-team.vercel.app.evil.com')).toBe(false);
    expect(re.test('https://roomate-abc-other-team.vercel.app')).toBe(false);
    expect(re.test('http://roomate-abc-acme-team.vercel.app')).toBe(false);
    expect(re.test('https://roomate--acme-team.vercel.app')).toBe(false);
  });
});

describe('originAllowed', () => {
  const production = originRules({
    NODE_ENV: 'production',
    ALLOWED_ORIGINS: 'https://roomate.vercel.app/, https://play.example',
    ALLOWED_ORIGIN_PATTERNS: `${TEAM}, https://*.vercel.app`,
  });

  const preview = originRules({
    ALLOWED_ORIGINS: 'https://roomate.vercel.app',
    ALLOWED_ORIGIN_PATTERNS: `${TEAM}, https://*.vercel.app`,
  });

  it('keeps the good pattern and reports the loose one, outside production', () => {
    expect(preview.patterns).toHaveLength(1);
    expect(preview.refused.map((r) => r.pattern)).toEqual(['https://*.vercel.app']);
    expect(originAllowed(preview, 'https://roomate-9z8y7x-acme-team.vercel.app')).toBe(true);
  });

  it('admits the listed origins, trailing slash or not', () => {
    expect(originAllowed(production, 'https://roomate.vercel.app')).toBe(true);
    expect(originAllowed(production, 'https://play.example')).toBe(true);
  });

  /**
   * Audit 2026-12-09, finding 14. A pattern cannot prove who owns a
   * hostname, and `vercel.app` names are first-come, so production answers
   * the exact list and says in its log what it set aside.
   */
  it('uses no pattern in production, however well formed, and says so', () => {
    expect(production.patterns).toEqual([]);
    expect(originAllowed(production, 'https://roomate-9z8y7x-acme-team.vercel.app')).toBe(false);
    expect(production.refused.map((r) => r.pattern).sort()).toEqual(
      [TEAM, 'https://*.vercel.app'].sort(),
    );
    expect(production.refused.find((r) => r.pattern === TEAM)?.reason).toContain(
      'not used in production',
    );
  });

  it('refuses everything else, the local host included, in production', () => {
    expect(originAllowed(production, 'https://roomate-anything.vercel.app')).toBe(false);
    expect(originAllowed(production, 'http://localhost:5173')).toBe(false);
    expect(writeAllowed(production, undefined)).toBe(false);
  });

  it('lets a developer machine in outside production', () => {
    const dev = originRules({});
    expect(originAllowed(dev, 'http://localhost:5173')).toBe(true);
    expect(writeAllowed(dev, undefined)).toBe(true);
    expect(originAllowed(dev, 'https://elsewhere.example')).toBe(false);
  });
});
