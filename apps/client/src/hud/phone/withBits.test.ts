import { describe, expect, it, vi } from 'vitest';
import type { FlatMessage } from './flatThread.ts';

vi.stubGlobal('window', globalThis);

const { withBits } = await import('./useFlatThread.ts');

const OWN: readonly FlatMessage[] = [
  { id: 'rent', from: 'billpayer', text: 'Rent on Friday.', day: 2, minute: 600 },
  { id: 'bins', from: 'boss', text: 'Bins tonight.', day: 3, minute: 480 },
];

describe('the flat chat with the bits in it', () => {
  it('is the thread as it was when no bit has been told', () => {
    expect(withBits(OWN, [])).toBe(OWN);
  });

  it('puts a bit in the order it was sent', () => {
    const told = withBits(OWN, [
      { id: 'bit-1', from: 'boss', text: 'Someone ate my sandwich.', day: 2, minute: 1300 },
    ]);
    expect(told.map((m) => m.id)).toEqual(['rent', 'bit-1', 'bins']);
  });

  it('only posts from a flatmate, never from a player id', () => {
    const told = withBits(OWN, [
      { id: 'bit-2', from: 'local', text: 'I did it.', day: 2, minute: 700 },
    ]);
    expect(told.map((m) => m.id)).toEqual(['rent', 'bins']);
  });
});
