/**
 * The phone's conversations, as values.
 *
 * Pure and clockless: every function takes the moment it is told about as a
 * number and hands back a new book. The client owns the clock, the storage
 * and the network; this owns the rules — which way a message's status may
 * move, what counts as unread, which roommates still owe a reply, how much
 * a device keeps — so those rules are tested once and cannot drift between
 * the screen and the store.
 */

import { PHONE_CHAT } from '@roomate/content';

/** Who a contact is: one of the cast in this flat, or a real player. */
export type ContactKind = 'cast' | 'player';

/** `cast:boss` or `player:<session id>`: stable, and says which kind it is. */
export type ContactKey = `${ContactKind}:${string}`;

/** The player's own messages are from `me`. */
export type Sender = ContactKey | 'me';

/**
 * Where one of the player's own messages has got to.
 *
 * Only ever moves forward: sending, sent, delivered, read. `failed` is
 * reachable from `sending` alone — a message the server has acknowledged
 * cannot fail afterwards.
 */
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface PhoneMessage {
  readonly id: string;
  readonly from: Sender;
  readonly text: string;
  /** When it was sent or received, in the client's milliseconds. */
  readonly at: number;
  /** Meaningful for the player's own messages; `read` for anyone else's. */
  readonly status: MessageStatus;
}

export interface PhoneThread {
  readonly id: string;
  readonly kind: 'direct' | 'group';
  /** A group's name. Null for a one-to-one thread: the contact names it. */
  readonly name: string | null;
  /** Everyone in it except the player. */
  readonly members: readonly ContactKey[];
  readonly messages: readonly PhoneMessage[];
  /** The newest moment the player has read up to. */
  readonly readAt: number;
  /** The last thing that happened in it, for ordering the list. */
  readonly activeAt: number;
  /** Cast members who have not yet looked at the player's latest message. */
  readonly awaiting: readonly ContactKey[];
  /** Muted threads still keep their messages; they just never buzz. */
  readonly muted: boolean;
  /** The player left this group, or it closed: history only. */
  readonly left?: boolean | undefined;
}

export interface PhoneBook {
  readonly threads: readonly PhoneThread[];
  /** The next group number, so a group's id is never reused. */
  readonly nextGroup: number;
}

export const EMPTY_BOOK: PhoneBook = { threads: [], nextGroup: 1 };

const STATUS_RANK: Readonly<Record<MessageStatus, number>> = {
  failed: -1,
  sending: 0,
  sent: 1,
  delivered: 2,
  read: 3,
};

/** The kind of a contact, read off its key. */
export function contactKind(key: ContactKey): ContactKind {
  return key.startsWith('cast:') ? 'cast' : 'player';
}

/** The id after the kind: a character id or a session id. */
export function contactId(key: ContactKey): string {
  return key.slice(key.indexOf(':') + 1);
}

/**
 * A message as it will be sent: whitespace collapsed, trimmed, and null if
 * nothing is left or it runs past the limit. Never cut silently — a message
 * that is too long is refused, so the player sees why.
 */
export function tidyMessage(raw: string): string | null {
  const text = raw.replace(/\s+/gu, ' ').trim();
  if (text.length === 0 || text.length > PHONE_CHAT.maxChars) return null;
  return text;
}

export function findThread(book: PhoneBook, id: string): PhoneThread | undefined {
  return book.threads.find((thread) => thread.id === id);
}

/** A one-to-one thread's id is the contact's key, so there is only ever one. */
export function directId(key: ContactKey): string {
  return key;
}

function put(book: PhoneBook, thread: PhoneThread): PhoneBook {
  const others = book.threads.filter((item) => item.id !== thread.id);
  const threads = [thread, ...others]
    .sort((a, b) => b.activeAt - a.activeAt)
    .slice(0, PHONE_CHAT.threadsKept);
  return { ...book, threads };
}

function update(
  book: PhoneBook,
  id: string,
  change: (thread: PhoneThread) => PhoneThread,
): PhoneBook {
  const thread = findThread(book, id);
  if (thread === undefined) return book;
  const next = change(thread);
  return next === thread ? book : put(book, next);
}

/** The one-to-one thread with a contact, made empty if there is none yet. */
export function openDirect(book: PhoneBook, key: ContactKey, at: number): PhoneBook {
  if (findThread(book, directId(key)) !== undefined) return book;
  return put(book, {
    id: directId(key),
    kind: 'direct',
    name: null,
    members: [key],
    messages: [],
    readAt: at,
    activeAt: at,
    awaiting: [],
    muted: false,
  });
}

export type GroupRefusal = 'name' | 'too-few' | 'too-many';

/**
 * A new group, or why not. The player counts towards the size, so a group
 * of three is the player and two others.
 */
export function createGroup(
  book: PhoneBook,
  rawName: string,
  members: readonly ContactKey[],
  at: number,
):
  | { readonly ok: true; readonly book: PhoneBook; readonly id: string }
  | {
      readonly ok: false;
      readonly reason: GroupRefusal;
    } {
  const name = rawName.replace(/\s+/gu, ' ').trim();
  if (name.length === 0 || name.length > PHONE_CHAT.groupNameMax)
    return { ok: false, reason: 'name' };
  const unique = [...new Set(members)];
  const size = unique.length + 1;
  if (size < PHONE_CHAT.groupMin) return { ok: false, reason: 'too-few' };
  if (size > PHONE_CHAT.groupMax) return { ok: false, reason: 'too-many' };
  const id = `group:${String(book.nextGroup)}`;
  const next = put(
    { ...book, nextGroup: book.nextGroup + 1 },
    {
      id,
      kind: 'group',
      name,
      members: unique,
      messages: [],
      readAt: at,
      activeAt: at,
      awaiting: [],
      muted: false,
    },
  );
  return { ok: true, book: next, id };
}

function append(thread: PhoneThread, message: PhoneMessage): PhoneThread {
  if (thread.messages.some((item) => item.id === message.id)) return thread;
  const messages = [...thread.messages, message]
    .sort((a, b) => a.at - b.at)
    .slice(-PHONE_CHAT.threadKept);
  return { ...thread, messages, activeAt: Math.max(thread.activeAt, message.at) };
}

/**
 * The player's own message, into a thread.
 *
 * Every cast member in the thread now owes it a look, so they are put on
 * `awaiting`; the player's read mark moves to it, because you have read
 * what you just wrote.
 */
export function sendOwn(
  book: PhoneBook,
  threadId: string,
  message: { readonly id: string; readonly text: string; readonly at: number },
  status: 'sending' | 'sent',
): PhoneBook {
  return update(book, threadId, (thread) => {
    const appended = append(thread, { ...message, from: 'me', status });
    if (appended === thread) return thread;
    const cast = thread.members.filter((key) => contactKind(key) === 'cast');
    return {
      ...appended,
      readAt: Math.max(thread.readAt, message.at),
      awaiting: [...new Set([...thread.awaiting, ...cast])],
    };
  });
}

/** Somebody else's message, into a thread. A repeat of a known id is ignored. */
export function receive(
  book: PhoneBook,
  threadId: string,
  message: {
    readonly id: string;
    readonly from: ContactKey;
    readonly text: string;
    readonly at: number;
  },
): PhoneBook {
  return update(book, threadId, (thread) => append(thread, { ...message, status: 'read' }));
}

/**
 * Moves one of the player's messages forward. A step backwards (a late
 * `sent` after `read`) is ignored, and only a message still sending can fail.
 */
export function setStatus(
  book: PhoneBook,
  threadId: string,
  messageId: string,
  status: MessageStatus,
): PhoneBook {
  return update(book, threadId, (thread) => {
    let changed = false;
    const messages = thread.messages.map((message) => {
      if (message.id !== messageId || message.from !== 'me') return message;
      if (
        status === 'failed'
          ? message.status !== 'sending'
          : STATUS_RANK[status] <= STATUS_RANK[message.status]
      ) {
        return message;
      }
      changed = true;
      return { ...message, status };
    });
    return changed ? { ...thread, messages } : thread;
  });
}

/**
 * Renames one of the player's messages: the server's id replaces the one
 * the device made up while it was sending.
 */
export function confirmOwn(
  book: PhoneBook,
  threadId: string,
  localId: string,
  serverId: string,
  status: MessageStatus,
): PhoneBook {
  return update(book, threadId, (thread) => {
    const index = thread.messages.findIndex((item) => item.id === localId && item.from === 'me');
    if (index < 0) return thread;
    const messages = thread.messages.slice();
    const old = messages[index];
    if (old === undefined) return thread;
    messages[index] = { ...old, id: serverId, status };
    return { ...thread, messages };
  });
}

/**
 * The other side has read the player's messages up to and including the
 * one named: every earlier own message reads as read too.
 */
export function markSeenBy(book: PhoneBook, threadId: string, upToId: string): PhoneBook {
  return update(book, threadId, (thread) => {
    const upTo = thread.messages.find((item) => item.id === upToId);
    if (upTo === undefined) return thread;
    let changed = false;
    const messages = thread.messages.map((message) => {
      if (message.from !== 'me' || message.at > upTo.at) return message;
      if (
        message.status === 'read' ||
        message.status === 'failed' ||
        message.status === 'sending'
      ) {
        return message;
      }
      changed = true;
      return { ...message, status: 'read' as const };
    });
    return changed ? { ...thread, messages } : thread;
  });
}

/**
 * A cast member has looked: they come off `awaiting`, and in a one-to-one
 * thread every own message is now read. In a group a tick means everybody,
 * so own messages turn read only when nobody is left awaiting.
 */
export function castLooked(book: PhoneBook, threadId: string, who: ContactKey): PhoneBook {
  return update(book, threadId, (thread) => {
    if (!thread.awaiting.includes(who)) return thread;
    const awaiting = thread.awaiting.filter((key) => key !== who);
    const everyone = awaiting.length === 0;
    const messages = everyone
      ? thread.messages.map((message) =>
          message.from === 'me' && (message.status === 'sent' || message.status === 'delivered')
            ? { ...message, status: 'read' as const }
            : message,
        )
      : thread.messages;
    return { ...thread, awaiting, messages };
  });
}

/** The player has read the thread up to this moment. */
export function markRead(book: PhoneBook, threadId: string, at: number): PhoneBook {
  return update(book, threadId, (thread) =>
    at > thread.readAt ? { ...thread, readAt: at } : thread,
  );
}

export function setMuted(book: PhoneBook, threadId: string, muted: boolean): PhoneBook {
  return update(book, threadId, (thread) =>
    thread.muted === muted ? thread : { ...thread, muted },
  );
}

/** Messages from others that came in after the player last read the thread. */
export function unreadIn(thread: PhoneThread): number {
  return thread.messages.filter((message) => message.from !== 'me' && message.at > thread.readAt)
    .length;
}

/** Unread across the book, muted threads left out: they never buzz. */
export function unreadTotal(book: PhoneBook): number {
  return book.threads.reduce((sum, thread) => sum + (thread.muted ? 0 : unreadIn(thread)), 0);
}

/** The newest message in a thread, for the list's preview line. */
export function lastMessage(thread: PhoneThread): PhoneMessage | undefined {
  return thread.messages[thread.messages.length - 1];
}

/**
 * Own messages still sending when the page was closed cannot be confirmed
 * any more: on load they read as failed, with a retry, never as sent.
 */
export function failStranded(book: PhoneBook): PhoneBook {
  let changed = false;
  const threads = book.threads.map((thread) => {
    if (!thread.messages.some((m) => m.from === 'me' && m.status === 'sending')) return thread;
    changed = true;
    return {
      ...thread,
      messages: thread.messages.map((m) =>
        m.from === 'me' && m.status === 'sending' ? { ...m, status: 'failed' as const } : m,
      ),
    };
  });
  return changed ? { ...book, threads } : book;
}

/** Drops a failed message, for the retry that sends it again under a new id. */
export function removeMessage(book: PhoneBook, threadId: string, messageId: string): PhoneBook {
  return update(book, threadId, (thread) => {
    const messages = thread.messages.filter((item) => item.id !== messageId);
    return messages.length === thread.messages.length ? thread : { ...thread, messages };
  });
}

/**
 * A group the server holds, made or brought up to date from what the
 * server says: its name and who is in it now. Messages already in the
 * thread are kept.
 */
export function upsertGroup(
  book: PhoneBook,
  id: string,
  name: string,
  members: readonly ContactKey[],
  at: number,
): PhoneBook {
  const found = findThread(book, id);
  if (found === undefined) {
    return put(book, {
      id,
      kind: 'group',
      name,
      members: [...new Set(members)],
      messages: [],
      readAt: at,
      activeAt: at,
      awaiting: [],
      muted: false,
    });
  }
  return put(book, { ...found, name, members: [...new Set(members)], left: false });
}

/**
 * The player is no longer in a group: the history stays, nobody is left to
 * send to, and the conversation says so.
 */
export function endGroup(book: PhoneBook, id: string): PhoneBook {
  return update(book, id, (thread) =>
    thread.left === true ? thread : { ...thread, members: [], awaiting: [], left: true },
  );
}

/** A group with nobody left in it but the player's history. */
export function hasEnded(thread: PhoneThread): boolean {
  return thread.kind === 'group' && thread.left === true;
}
