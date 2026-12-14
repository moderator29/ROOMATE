import { describe, expect, it } from 'vitest';
import { PHONE_CHAT, REPLY_BOOKS } from '@roomate/content';
import { createRng } from '../core/rng.js';
import {
  EMPTY_BOOK,
  castLooked,
  confirmOwn,
  createGroup,
  endGroup,
  hasEnded,
  upsertGroup,
  failStranded,
  findThread,
  markRead,
  markSeenBy,
  openDirect,
  receive,
  sendOwn,
  setMuted,
  setStatus,
  tidyMessage,
  unreadIn,
  unreadTotal,
  type PhoneBook,
} from './thread.js';
import { planReply, replyTopic } from './replies.js';

const BOSS = 'cast:boss' as const;
const FREE = 'cast:freeloader' as const;
const ANA = 'player:abc' as const;

function thread(book: PhoneBook, id: string) {
  const found = findThread(book, id);
  if (found === undefined) throw new Error(`no thread ${id}`);
  return found;
}

describe('the phone book', () => {
  it('opens one thread per contact, never two', () => {
    let book = openDirect(EMPTY_BOOK, BOSS, 10);
    book = openDirect(book, BOSS, 20);
    expect(book.threads).toHaveLength(1);
  });

  it('puts the player’s own message in, read by them, awaited by the cast', () => {
    let book = openDirect(EMPTY_BOOK, BOSS, 0);
    book = sendOwn(book, BOSS, { id: 'm1', text: 'hi', at: 100 }, 'sent');
    const t = thread(book, BOSS);
    expect(t.messages).toHaveLength(1);
    expect(t.awaiting).toEqual([BOSS]);
    expect(unreadIn(t)).toBe(0);
  });

  it('does not put a player on awaiting: their reads come from the server', () => {
    let book = openDirect(EMPTY_BOOK, ANA, 0);
    book = sendOwn(book, ANA, { id: 'm1', text: 'hi', at: 100 }, 'sending');
    expect(thread(book, ANA).awaiting).toEqual([]);
  });

  it('counts what came in after the last read, and stops once read', () => {
    let book = openDirect(EMPTY_BOOK, BOSS, 0);
    book = receive(book, BOSS, { id: 'r1', from: BOSS, text: 'rent', at: 50 });
    book = receive(book, BOSS, { id: 'r2', from: BOSS, text: 'rent!', at: 60 });
    expect(unreadTotal(book)).toBe(2);
    book = markRead(book, BOSS, 60);
    expect(unreadTotal(book)).toBe(0);
  });

  it('ignores a message it already has', () => {
    let book = openDirect(EMPTY_BOOK, ANA, 0);
    book = receive(book, ANA, { id: 'x', from: ANA, text: 'one', at: 5 });
    book = receive(book, ANA, { id: 'x', from: ANA, text: 'one', at: 5 });
    expect(thread(book, ANA).messages).toHaveLength(1);
  });

  it('never buzzes for a muted thread', () => {
    let book = openDirect(EMPTY_BOOK, BOSS, 0);
    book = receive(book, BOSS, { id: 'r1', from: BOSS, text: 'rent', at: 50 });
    book = setMuted(book, BOSS, true);
    expect(unreadTotal(book)).toBe(0);
  });

  it('only moves a status forward, and only a sending message can fail', () => {
    let book = openDirect(EMPTY_BOOK, ANA, 0);
    book = sendOwn(book, ANA, { id: 'm1', text: 'hi', at: 1 }, 'sending');
    book = setStatus(book, ANA, 'm1', 'delivered');
    book = setStatus(book, ANA, 'm1', 'sent');
    expect(thread(book, ANA).messages[0]?.status).toBe('delivered');
    book = setStatus(book, ANA, 'm1', 'failed');
    expect(thread(book, ANA).messages[0]?.status).toBe('delivered');
  });

  it('swaps the device’s id for the server’s on the acknowledgement', () => {
    let book = openDirect(EMPTY_BOOK, ANA, 0);
    book = sendOwn(book, ANA, { id: 'local-1', text: 'hi', at: 1 }, 'sending');
    book = confirmOwn(book, ANA, 'local-1', 's-9', 'delivered');
    expect(thread(book, ANA).messages[0]).toMatchObject({ id: 's-9', status: 'delivered' });
  });

  it('marks every earlier own message read when the other side reads one', () => {
    let book = openDirect(EMPTY_BOOK, ANA, 0);
    book = sendOwn(book, ANA, { id: 'a', text: 'one', at: 1 }, 'sending');
    book = setStatus(book, ANA, 'a', 'delivered');
    book = sendOwn(book, ANA, { id: 'b', text: 'two', at: 2 }, 'sending');
    book = setStatus(book, ANA, 'b', 'delivered');
    book = markSeenBy(book, ANA, 'b');
    expect(thread(book, ANA).messages.map((m) => m.status)).toEqual(['read', 'read']);
  });

  it('in a group, shows read only once every roommate has looked', () => {
    const made = createGroup(EMPTY_BOOK, 'Flat', [BOSS, FREE], 0);
    if (!made.ok) throw new Error('refused');
    let book = sendOwn(made.book, made.id, { id: 'm', text: 'hi all', at: 1 }, 'sent');
    book = castLooked(book, made.id, BOSS);
    expect(thread(book, made.id).messages[0]?.status).toBe('sent');
    book = castLooked(book, made.id, FREE);
    expect(thread(book, made.id).messages[0]?.status).toBe('read');
    expect(thread(book, made.id).awaiting).toEqual([]);
  });

  it('refuses a group too small, too big, or without a name', () => {
    expect(createGroup(EMPTY_BOOK, 'Two', [BOSS], 0)).toEqual({ ok: false, reason: 'too-few' });
    expect(createGroup(EMPTY_BOOK, '  ', [BOSS, FREE], 0)).toEqual({ ok: false, reason: 'name' });
    const many = Array.from(
      { length: PHONE_CHAT.groupMax },
      (_, i) => `player:${String(i)}` as const,
    );
    expect(createGroup(EMPTY_BOOK, 'Big', many, 0)).toEqual({ ok: false, reason: 'too-many' });
  });

  it('never reuses a group id', () => {
    const one = createGroup(EMPTY_BOOK, 'A', [BOSS, FREE], 0);
    if (!one.ok) throw new Error('refused');
    const two = createGroup(one.book, 'B', [BOSS, FREE], 0);
    if (!two.ok) throw new Error('refused');
    expect(two.id).not.toBe(one.id);
  });

  it('keeps no more than the tuned number of messages and threads', () => {
    let book = openDirect(EMPTY_BOOK, BOSS, 0);
    for (let i = 0; i < PHONE_CHAT.threadKept + 5; i += 1) {
      book = receive(book, BOSS, { id: String(i), from: BOSS, text: 'x', at: i });
    }
    expect(thread(book, BOSS).messages).toHaveLength(PHONE_CHAT.threadKept);
    for (let i = 0; i < PHONE_CHAT.threadsKept + 3; i += 1) {
      book = openDirect(book, `player:${String(i)}`, 1000 + i);
    }
    expect(book.threads).toHaveLength(PHONE_CHAT.threadsKept);
  });

  it('calls a message still sending at load failed, never sent', () => {
    let book = openDirect(EMPTY_BOOK, ANA, 0);
    book = sendOwn(book, ANA, { id: 'a', text: 'hi', at: 1 }, 'sending');
    expect(thread(failStranded(book), ANA).messages[0]?.status).toBe('failed');
  });

  it('tidies a message and refuses an empty or overlong one', () => {
    expect(tidyMessage('  hi   there ')).toBe('hi there');
    expect(tidyMessage('   ')).toBeNull();
    expect(tidyMessage('x'.repeat(PHONE_CHAT.maxChars + 1))).toBeNull();
  });
});

describe('the cast’s answers', () => {
  it('reads the topic from plain words', () => {
    expect(replyTopic('when is RENT due')).toBe('rent');
    expect(replyTopic('any food left?')).toBe('food');
    expect(replyTopic('hey')).toBe('greet');
    expect(replyTopic('what do you think?')).toBe('question');
    expect(replyTopic('purple')).toBe('other');
    expect(replyTopic('my bad, sorry')).toBe('sorry');
  });

  it('answers in the roommate’s own book, the same way from the same seed', () => {
    const a = planReply(createRng(7), 'boss', 'rent?', 0);
    const b = planReply(createRng(7), 'boss', 'rent?', 0);
    expect(a.plan).toEqual(b.plan);
    expect(a.plan.text).not.toBeNull();
    expect(a.plan.readAfterMs).toBeGreaterThanOrEqual(PHONE_CHAT.readAfterMs.min);
    expect(a.plan.typingMs).toBeGreaterThanOrEqual(PHONE_CHAT.typingMs.min);
    expect(a.plan.typingMs).toBeLessThanOrEqual(PHONE_CHAT.typingMs.max);
  });

  it('lets only the first few in a group answer; the rest just read', () => {
    const late = planReply(createRng(1), 'boss', 'hi', PHONE_CHAT.groupRepliesMax);
    expect(late.plan.text).toBeNull();
    expect(late.plan.readAfterMs).toBeGreaterThan(PHONE_CHAT.readAfterMs.min);
  });

  it('keeps every line short, with no figures in it', () => {
    for (const book of REPLY_BOOKS) {
      for (const lines of Object.values(book)) {
        expect(lines.length).toBeGreaterThanOrEqual(2);
        for (const line of lines) {
          expect(line.split(/\s+/u).length).toBeLessThanOrEqual(12);
          expect(line).not.toMatch(/\d/u);
        }
      }
    }
  });
});

describe('groups the server holds', () => {
  it('makes a group from the server’s word, keeps its history, and ends it', () => {
    let book = upsertGroup(EMPTY_BOOK, 'room:ABCD-g1', 'Crew', [ANA], 1);
    book = receive(book, 'room:ABCD-g1', { id: 'd1', from: ANA, text: 'yo', at: 2 });
    book = upsertGroup(book, 'room:ABCD-g1', 'Crew', [ANA, 'player:b'], 3);
    expect(thread(book, 'room:ABCD-g1').members).toEqual([ANA, 'player:b']);
    expect(thread(book, 'room:ABCD-g1').messages).toHaveLength(1);
    book = endGroup(book, 'room:ABCD-g1');
    expect(hasEnded(thread(book, 'room:ABCD-g1'))).toBe(true);
    expect(thread(book, 'room:ABCD-g1').messages).toHaveLength(1);
  });
});
