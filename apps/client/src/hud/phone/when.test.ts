import { describe, expect, it } from 'vitest';
import { messageTime } from './when.ts';

const NOW = new Date(2026, 11, 14, 18, 30).getTime();
const MINUTE = 60_000;

describe('messageTime', () => {
  it('says now for the last minute', () => {
    expect(messageTime(NOW - 20_000, NOW)).toBe('now');
  });

  it('gives an age within the hour, never a second clock', () => {
    expect(messageTime(NOW - 12 * MINUTE, NOW)).toBe('12 min');
  });

  it('gives the time for earlier today', () => {
    expect(messageTime(NOW - 3 * 60 * MINUTE, NOW)).toBe('15:30');
  });

  it('says yesterday for yesterday', () => {
    expect(messageTime(NOW - 24 * 60 * MINUTE, NOW)).toBe('Yesterday');
  });
});
