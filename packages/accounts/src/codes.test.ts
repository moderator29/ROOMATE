import { describe, expect, it } from 'vitest';
import { hashAddress, hashCode, hashesMatch, newCode, newGrant, newSalt } from './codes.js';
import { createLimiter } from './limits.js';

describe('codes', () => {
  it('are four digits, zero-padded, and spread across the range', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i += 1) {
      const code = newCode();
      expect(code).toMatch(/^\d{4}$/);
      seen.add(code);
    }
    expect(seen.size).toBeGreaterThan(1500);
  });

  it('hash the same only for the same pepper, salt, purpose, address and code', () => {
    const salt = newSalt();
    const base = hashCode('pepper', salt, 'signup', 'a@b.co', '0420');
    expect(base).toMatch(/^[0-9a-f]{64}$/);
    expect(hashCode('pepper', salt, 'signup', 'a@b.co', '0420')).toBe(base);
    expect(hashCode('other', salt, 'signup', 'a@b.co', '0420')).not.toBe(base);
    expect(hashCode('pepper', newSalt(), 'signup', 'a@b.co', '0420')).not.toBe(base);
    expect(hashCode('pepper', salt, 'reset', 'a@b.co', '0420')).not.toBe(base);
    expect(hashCode('pepper', salt, 'signup', 'c@b.co', '0420')).not.toBe(base);
    expect(hashCode('pepper', salt, 'signup', 'a@b.co', '0421')).not.toBe(base);
  });

  it('compare in constant time and refuse different lengths', () => {
    expect(hashesMatch('abc', 'abc')).toBe(true);
    expect(hashesMatch('abc', 'abd')).toBe(false);
    expect(hashesMatch('abc', 'abcd')).toBe(false);
  });

  it('grants are 43 url-safe characters, and addresses never stored plain', () => {
    expect(newGrant()).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const hashed = hashAddress('pepper', '203.0.113.9');
    expect(hashed).not.toContain('203');
    expect(hashed).toHaveLength(32);
  });
});

describe('the burst limiter', () => {
  it('allows max hits in the window, then says how long to wait', () => {
    let clock = 0;
    const limiter = createLimiter(3, 60_000, () => clock);
    expect(limiter.hit('a')).toBeNull();
    expect(limiter.hit('a')).toBeNull();
    expect(limiter.hit('a')).toBeNull();
    expect(limiter.hit('a')).toBe(60);
    expect(limiter.hit('b')).toBeNull();
    clock = 30_000;
    expect(limiter.hit('a')).toBe(30);
    clock = 60_001;
    expect(limiter.hit('a')).toBeNull();
  });
});
