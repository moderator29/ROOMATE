import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TABLE_FILE, takeOffLengths, takeOffTable } from './takes.ts';

describe('film 3 take lengths', () => {
  it('matches the measured takes (run pnpm film3:takes after a re-take)', () => {
    expect(readFileSync(TABLE_FILE, 'utf8')).toBe(takeOffTable(takeOffLengths()));
  });

  it('has a take for every one of the 39 lines', () => {
    expect(Object.keys(takeOffLengths())).toHaveLength(39);
  });
});
