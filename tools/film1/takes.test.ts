import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TABLE_FILE, meetLengths, meetTable } from './takes.ts';

describe('film 1 take lengths', () => {
  it('match the measured takes, and every line has one', () => {
    const lengths = meetLengths();
    expect(readFileSync(TABLE_FILE, 'utf8')).toBe(meetTable(lengths));
    for (const seconds of Object.values(lengths)) expect(seconds).toBeGreaterThan(0);
  });
});
