import { describe, expect, it } from 'vitest';
import { FLAT_LOG_KEPT, keepLines, parseFlatLog, type FlatLogLine } from './flatLog.ts';

const line = (id: string, day: number, minute: number): FlatLogLine => ({
  id,
  from: 'billpayer',
  text: 'Rent in 3 days. Start finding it.',
  minute,
  day,
});

describe('the flat chat log', () => {
  it('keeps a line after the fact behind it stops holding', () => {
    const monday = keepLines([], [line('4-rent-3', 4, 545)]);
    // Rent paid: the thread no longer sends the nag, and the chat still has it.
    expect(keepLines(monday, [])).toEqual(monday);
  });

  it('keeps each line once, oldest first, and lets the oldest go', () => {
    const kept = keepLines([line('b', 2, 10)], [line('a', 1, 10), line('b', 2, 10)]);
    expect(kept.map((one) => one.id)).toEqual(['a', 'b']);
    const many = Array.from({ length: FLAT_LOG_KEPT + 5 }, (_, i) => line(String(i), i + 1, 0));
    expect(keepLines([], many)).toHaveLength(FLAT_LOG_KEPT);
  });

  it('reads a damaged save as an empty chat', () => {
    expect(parseFlatLog([{ id: 1 }])).toEqual([]);
  });
});
