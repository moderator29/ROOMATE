import { describe, expect, it } from 'vitest';
import { GOAL_LABEL } from '@roomate/content';
import { EMPTY_BOOK, openDirect } from '@roomate/sim';
import { buildContacts, canReach } from './contacts.ts';
import { parsePhoneBook } from '../../state/phoneBook.ts';

describe('who the phone can message', () => {
  it('reads presence where it is decided, never guessed', () => {
    const contacts = buildContacts(
      [
        { id: 'boss', name: 'The Boss', doing: 'Working' },
        { id: 'freeloader', name: 'The Freeloader', doing: GOAL_LABEL.sleep },
      ],
      [
        { sessionId: 'me1', name: 'Me', characterId: 'boss', connected: true, isYou: true },
        { sessionId: 'p1', name: 'Ada', characterId: 'nightowl', connected: true, isYou: false },
        { sessionId: 'p2', name: 'Bo', characterId: 'gymbro', connected: false, isYou: false },
      ],
      openDirect(EMPTY_BOOK, 'player:gone', 0).threads,
      { 'player:gone': 'Cy' },
    );
    const by = new Map(contacts.map((c) => [c.key, c] as const));
    expect(by.get('cast:boss')).toMatchObject({ presence: 'online', doing: 'Working' });
    expect(by.get('cast:freeloader')).toMatchObject({ presence: 'asleep', doing: null });
    expect(by.get('player:p1')?.presence).toBe('online');
    expect(by.get('player:p2')?.presence).toBe('away');
    expect(by.get('player:gone')).toMatchObject({ presence: 'offline', name: 'Cy' });
    expect(by.has('player:me1')).toBe(false);
  });

  it('lets a message go to an asleep roommate but not to an absent player', () => {
    const [asleep, away] = buildContacts(
      [{ id: 'boss', name: 'The Boss', doing: GOAL_LABEL.sleep }],
      [{ sessionId: 'p', name: 'Ada', characterId: 'boss', connected: false, isYou: false }],
      [],
      {},
    );
    expect(asleep && canReach(asleep)).toBe(true);
    expect(away && canReach(away)).toBe(false);
  });
});

describe('the saved phone', () => {
  it('reads back an empty phone from anything it cannot parse', () => {
    expect(parsePhoneBook({ book: 'nonsense' }).book.threads).toEqual([]);
    expect(parsePhoneBook(null).book.threads).toEqual([]);
  });

  it('turns a message still sending at load into a failed one', () => {
    const stored = {
      book: {
        nextGroup: 1,
        threads: [
          {
            id: 'player:x',
            kind: 'direct',
            name: null,
            members: ['player:x'],
            messages: [{ id: 'l-1', from: 'me', text: 'hi', at: 1, status: 'sending' }],
            readAt: 1,
            activeAt: 1,
            awaiting: [],
            muted: false,
          },
        ],
      },
      names: {},
    };
    expect(parsePhoneBook(stored).book.threads[0]?.messages[0]?.status).toBe('failed');
  });
});
