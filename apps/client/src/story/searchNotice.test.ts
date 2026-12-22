import { describe, expect, it } from 'vitest';
import { searchIsQuiet } from './searchNotice.ts';

const street = { outdoors: true, newHere: false, told: false, found: false };

describe('the search for players out of doors', () => {
  it('speaks the first time', () => {
    expect(searchIsQuiet(street)).toBe(false);
  });

  it('is quiet for somebody still being shown round, and once it has been told', () => {
    expect(searchIsQuiet({ ...street, newHere: true })).toBe(true);
    expect(searchIsQuiet({ ...street, told: true })).toBe(true);
  });

  it('always says when somebody answers, and always speaks at home', () => {
    expect(searchIsQuiet({ ...street, newHere: true, told: true, found: true })).toBe(false);
    expect(searchIsQuiet({ ...street, outdoors: false, told: true })).toBe(false);
  });
});
