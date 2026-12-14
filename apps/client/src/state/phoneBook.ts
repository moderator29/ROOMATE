/**
 * The phone's conversations on this device: what was said, to whom, and
 * where each of the player's own messages has got to.
 *
 * The rules are `packages/sim/src/phone` (pure, tested); this is the store
 * around them — the clock, the storage, the network's answers and the
 * timers that turn a roommate's plan into a read mark and a reply.
 *
 * Two things it will not do, because the founder ruled them out:
 *
 * - **Fake a status.** A message to a player is "sending" until the server
 *   says it handed it over, then "delivered"; "read" only when the other
 *   phone says so. No answer in time is "failed", with a retry.
 * - **Fake presence.** Who is online is read where it is decided — the game
 *   server for players, the running flat for the cast — by `contacts.ts`.
 *   Nothing here stores or guesses it.
 *
 * Saved on its own key, so a corrupt phone can never take a save down: a
 * parse failure here costs the conversations and nothing else.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { PHONE_CHAT } from '@roomate/content';
import {
  EMPTY_BOOK,
  castLooked,
  confirmOwn,
  contactKind,
  createGroup,
  endGroup,
  failStranded,
  findThread,
  lastMessage,
  markRead,
  markSeenBy,
  openDirect,
  receive,
  removeMessage,
  sendOwn,
  setMuted,
  setStatus,
  tidyMessage,
  upsertGroup,
  type ContactKey,
  type GroupRefusal,
  type PhoneBook,
} from '@roomate/sim';
import type {
  Dm,
  DmAck,
  DmRead,
  GroupInvited,
  GroupMessage,
  GroupView,
  SocialRefusal,
} from '@roomate/shared';

const STORAGE_KEY = 'roomate.messages.v1';

const contactKeySchema = z
  .string()
  .regex(/^(cast|player):[A-Za-z0-9_-]{1,40}$/u)
  .transform((value) => value as ContactKey);

const messageSchema = z.object({
  id: z.string().min(1).max(64),
  from: z.union([z.literal('me'), contactKeySchema]),
  text: z.string().min(1).max(PHONE_CHAT.maxChars),
  at: z.number().finite(),
  status: z.enum(['sending', 'sent', 'delivered', 'read', 'failed']),
});

const threadSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.enum(['direct', 'group']),
  name: z.string().max(PHONE_CHAT.groupNameMax).nullable(),
  members: z.array(contactKeySchema).max(PHONE_CHAT.groupMax),
  messages: z.array(messageSchema).max(PHONE_CHAT.threadKept),
  readAt: z.number().finite(),
  activeAt: z.number().finite(),
  awaiting: z.array(contactKeySchema).max(PHONE_CHAT.groupMax),
  muted: z.boolean(),
  left: z.boolean().optional(),
});

const storedSchema = z.object({
  book: z.object({
    threads: z.array(threadSchema).max(PHONE_CHAT.threadsKept),
    nextGroup: z.number().int().positive(),
  }),
  /** The last name a player went by, so an old thread still says who it was. */
  names: z.record(z.string(), z.string().max(40)).default({}),
});

interface Stored {
  readonly book: PhoneBook;
  readonly names: Readonly<Record<string, string>>;
}

/** A stored phone, or an empty one when it cannot be read. Exported for the test. */
export function parsePhoneBook(raw: unknown): Stored {
  const result = storedSchema.safeParse(raw);
  if (!result.success) return { book: EMPTY_BOOK, names: {} };
  return { book: failStranded(result.data.book), names: result.data.names };
}

function load(): Stored {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { book: EMPTY_BOOK, names: {} };
    return parsePhoneBook(JSON.parse(raw) as unknown);
  } catch {
    return { book: EMPTY_BOOK, names: {} };
  }
}

function save(stored: Stored): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    /* Storage refused: the conversation goes on, it just will not survive a reload. */
  }
}

/** Why one of the player's messages did not go. */
export type SendFailure = SocialRefusal | 'offline' | 'timeout';

/** What the phone can send through, when there is a connection at all. */
export interface DmSender {
  readonly sendDm: (intent: { to: string; text: string; ref: string }) => boolean;
  readonly sendDmRead: (to: string, upTo: string) => void;
  readonly sendGroup: (intent: { group: string; text: string; ref: string }) => boolean;
}

/** What starting, joining and leaving a player group goes through. */
export interface GroupSender {
  readonly createGroup: (intent: { ref: string; name: string; invite: string[] }) => boolean;
  readonly inviteToGroup: (group: string, to: string) => void;
  readonly answerGroup: (group: string, join: boolean) => void;
  readonly leaveGroup: (group: string) => void;
}

/** An invitation to a player group, waiting for Join or Not now. Never saved. */
export interface PendingInvite {
  readonly threadId: string;
  readonly group: string;
  readonly name: string;
  readonly by: ContactKey;
}

/**
 * A server group's thread id: the room's code and the group's own id, so a
 * group in one flat is never confused with the same number in another.
 */
export function roomGroupThread(code: string, group: string): string {
  return `room:${code}-${group}`;
}

/** The server's group id inside a room group's thread id, or null. */
export function roomGroupId(threadId: string): string | null {
  if (!threadId.startsWith('room:')) return null;
  const id = threadId.slice(threadId.lastIndexOf('-') + 1);
  return /^g[0-9]+$/u.test(id) ? id : null;
}

/** Something new arrived: the phone's own notice reads this. */
export interface Arrival {
  readonly threadId: string;
  readonly from: ContactKey;
  readonly text: string;
  readonly seq: number;
  /** An invitation rather than a message. */
  readonly invite?: boolean;
}

let localSeq = 0;

/** An id this device gives its own message until the server names it. */
function localId(): string {
  localSeq += 1;
  return `l-${Date.now().toString(36)}-${localSeq.toString(36)}`.slice(0, 24);
}

interface PhoneBookStore extends Stored {
  /** Who is typing, until when (this device's milliseconds). Never saved. */
  readonly typing: Readonly<Record<string, number>>;
  /** Why a failed message failed, by message id. Never saved. */
  readonly failures: Readonly<Record<string, SendFailure>>;
  /** The newest arrival, for the notice; `seq` moves on each one. */
  readonly arrival: Arrival | null;
  readonly invites: readonly PendingInvite[];
  /** The group this device just asked the server for, once it exists. */
  readonly created: { readonly ref: string; readonly threadId: string } | null;

  readonly openDirect: (key: ContactKey, name?: string) => string;
  readonly createGroup: (
    name: string,
    members: readonly ContactKey[],
  ) =>
    | { readonly ok: true; readonly id: string }
    | { readonly ok: false; readonly reason: GroupRefusal };
  /** False when the text is empty or too long once tidied. */
  readonly send: (threadId: string, raw: string, net: DmSender | null) => boolean;
  readonly retry: (threadId: string, messageId: string, net: DmSender | null) => void;
  readonly read: (threadId: string, net: DmSender | null) => void;
  readonly setMuted: (threadId: string, muted: boolean) => void;
  readonly rememberName: (key: ContactKey, name: string) => void;

  readonly dmArrived: (message: Dm) => void;
  readonly dmAcknowledged: (ack: DmAck) => void;
  readonly dmSeen: (read: DmRead) => void;
  readonly dmTyping: (by: string) => void;

  /** Player groups. `ref` comes back on the creator's view so their phone can open it. */
  readonly startPlayerGroup: (
    name: string,
    members: readonly ContactKey[],
    net: GroupSender | null,
  ) => string | null;
  readonly answerInvite: (threadId: string, join: boolean, net: GroupSender | null) => void;
  readonly leaveGroup: (threadId: string, net: GroupSender | null) => void;
  readonly groupView: (view: GroupView, code: string, selfId: string) => void;
  readonly groupInvited: (invite: GroupInvited, code: string) => void;
  readonly groupGone: (id: string, code: string) => void;
  readonly groupMessage: (message: GroupMessage, code: string) => void;

  /** The cast's side: a roommate looked, is typing, answered. */
  readonly castLooked: (threadId: string, who: ContactKey) => void;
  readonly castTyping: (who: ContactKey, until: number) => void;
  readonly castReply: (threadId: string, who: ContactKey, id: string, text: string) => void;

  readonly reset: () => void;
}

/** Sends still waiting on the server, by the id the device gave them. */
const awaitingAck = new Map<string, { threadId: string; timer: number }>();

const initial = load();

export const usePhoneBook = create<PhoneBookStore>((set, get) => {
  const commit = (book: PhoneBook, extra: Partial<PhoneBookStore> = {}): void => {
    const names = extra.names ?? get().names;
    save({ book, names });
    set({ book, ...extra });
  };

  const fail = (threadId: string, messageId: string, why: SendFailure): void => {
    commit(setStatus(get().book, threadId, messageId, 'failed'), {
      failures: { ...get().failures, [messageId]: why },
    });
  };

  /** Puts a message on the wire, or fails it now if there is no wire. */
  const dispatch = (
    threadId: string,
    messageId: string,
    text: string,
    net: DmSender | null,
  ): void => {
    const thread = findThread(get().book, threadId);
    if (thread === undefined) return;
    const players = thread.members.filter((key) => contactKind(key) === 'player');
    const group = roomGroupId(threadId);
    if (group === null && players.length === 0) {
      /* The cast's phones are in the flat: it lands, then it is on their screen. */
      window.setTimeout(() => {
        commit(setStatus(get().book, threadId, messageId, 'delivered'));
      }, PHONE_CHAT.deliveredAfterMs);
      return;
    }
    const to = players[0];
    if (net === null || (group === null && to === undefined)) {
      fail(threadId, messageId, 'offline');
      return;
    }
    const sent =
      group !== null
        ? net.sendGroup({ group, text, ref: messageId })
        : net.sendDm({ to: (to ?? 'player:').slice('player:'.length), text, ref: messageId });
    if (!sent) {
      fail(threadId, messageId, 'offline');
      return;
    }
    const timer = window.setTimeout(() => {
      awaitingAck.delete(messageId);
      fail(threadId, messageId, 'timeout');
    }, PHONE_CHAT.ackTimeoutMs);
    awaitingAck.set(messageId, { threadId, timer });
  };

  return {
    ...initial,
    typing: {},
    failures: {},
    arrival: null,
    invites: [],
    created: null,

    openDirect: (key, name) => {
      const book = openDirect(get().book, key, Date.now());
      const names = name === undefined ? get().names : { ...get().names, [key]: name };
      commit(book, { names });
      return key;
    },

    createGroup: (name, members) => {
      const made = createGroup(get().book, name, members, Date.now());
      if (!made.ok) return made;
      commit(made.book);
      return { ok: true, id: made.id };
    },

    send: (threadId, raw, net) => {
      const text = tidyMessage(raw);
      if (text === null) return false;
      const thread = findThread(get().book, threadId);
      if (thread === undefined) return false;
      const id = localId();
      const toPlayer = thread.members.some((key) => contactKind(key) === 'player');
      commit(
        sendOwn(get().book, threadId, { id, text, at: Date.now() }, toPlayer ? 'sending' : 'sent'),
      );
      dispatch(threadId, id, text, net);
      return true;
    },

    retry: (threadId, messageId, net) => {
      const thread = findThread(get().book, threadId);
      const old = thread?.messages.find((m) => m.id === messageId);
      if (old === undefined || old.status !== 'failed') return;
      const { [messageId]: _gone, ...failures } = get().failures;
      commit(removeMessage(get().book, threadId, messageId), { failures });
      get().send(threadId, old.text, net);
    },

    read: (threadId, net) => {
      const thread = findThread(get().book, threadId);
      if (thread === undefined) return;
      const last = lastMessage(thread);
      if (last === undefined || last.at <= thread.readAt) return;
      commit(markRead(get().book, threadId, last.at));
      /* Tell a player their messages were read, naming the newest of theirs. */
      if (thread.kind !== 'direct' || net === null) return;
      const them = thread.members[0];
      if (them === undefined || contactKind(them) !== 'player') return;
      const theirs = [...thread.messages].reverse().find((m) => m.from === them);
      if (theirs !== undefined) net.sendDmRead(them.slice('player:'.length), theirs.id);
    },

    setMuted: (threadId, muted) => {
      commit(setMuted(get().book, threadId, muted));
    },

    rememberName: (key, name) => {
      if (get().names[key] === name) return;
      const names = { ...get().names, [key]: name };
      save({ book: get().book, names });
      set({ names });
    },

    dmArrived: (message) => {
      const from: ContactKey = `player:${message.from}`;
      let book = openDirect(get().book, from, Date.now());
      book = receive(book, from, { id: message.id, from, text: message.text, at: Date.now() });
      /* An answer is proof they saw what came before it, even if the read mark was lost. */
      book = markSeenBy(book, from, message.id);
      const { [from]: _done, ...typing } = get().typing;
      const previous = get().arrival?.seq ?? 0;
      commit(book, {
        typing,
        arrival: { threadId: from, from, text: message.text, seq: previous + 1 },
      });
    },

    dmAcknowledged: (ack) => {
      const pending = awaitingAck.get(ack.ref);
      if (pending === undefined) return;
      awaitingAck.delete(ack.ref);
      window.clearTimeout(pending.timer);
      if (!ack.ok) {
        fail(pending.threadId, ack.ref, ack.code);
        return;
      }
      commit(confirmOwn(get().book, pending.threadId, ack.ref, ack.id, 'delivered'));
    },

    dmSeen: (read) => {
      commit(markSeenBy(get().book, `player:${read.by}`, read.upTo));
    },

    dmTyping: (by) => {
      set({ typing: { ...get().typing, [`player:${by}`]: Date.now() + PHONE_CHAT.typingHoldMs } });
    },

    startPlayerGroup: (name, members, net) => {
      if (net === null) return null;
      const ref = localId();
      const invite = members
        .filter((key) => contactKind(key) === 'player')
        .map((key) => key.slice('player:'.length));
      return net.createGroup({ ref, name, invite }) ? ref : null;
    },

    answerInvite: (threadId, join, net) => {
      const invite = get().invites.find((item) => item.threadId === threadId);
      if (invite === undefined) return;
      set({ invites: get().invites.filter((item) => item.threadId !== threadId) });
      net?.answerGroup(invite.group, join);
    },

    leaveGroup: (threadId, net) => {
      const group = roomGroupId(threadId);
      if (group === null) return;
      net?.leaveGroup(group);
      commit(endGroup(get().book, threadId));
    },

    groupView: (view, code, selfId) => {
      const threadId = roomGroupThread(code, view.id);
      const members = view.members
        .filter((id) => id !== selfId)
        .map((id): ContactKey => `player:${id}`);
      const book = upsertGroup(get().book, threadId, view.name, members, Date.now());
      commit(book, view.ref === undefined ? {} : { created: { ref: view.ref, threadId } });
    },

    groupInvited: (invite, code) => {
      const threadId = roomGroupThread(code, invite.id);
      const others = get().invites.filter((item) => item.threadId !== threadId);
      const by: ContactKey = `player:${invite.by}`;
      const previous = get().arrival?.seq ?? 0;
      set({
        invites: [...others, { threadId, group: invite.id, name: invite.name, by }],
        arrival: { threadId, from: by, text: invite.name, seq: previous + 1, invite: true },
      });
    },

    groupGone: (id, code) => {
      const threadId = roomGroupThread(code, id);
      set({ invites: get().invites.filter((item) => item.threadId !== threadId) });
      commit(endGroup(get().book, threadId));
    },

    groupMessage: (message, code) => {
      const threadId = roomGroupThread(code, message.group);
      const from: ContactKey = `player:${message.from}`;
      const book = receive(get().book, threadId, {
        id: message.id,
        from,
        text: message.text,
        at: Date.now(),
      });
      const previous = get().arrival?.seq ?? 0;
      commit(book, { arrival: { threadId, from, text: message.text, seq: previous + 1 } });
    },

    castLooked: (threadId, who) => {
      commit(castLooked(get().book, threadId, who));
    },

    castTyping: (who, until) => {
      set({ typing: { ...get().typing, [who]: until } });
    },

    castReply: (threadId, who, id, text) => {
      const book = receive(get().book, threadId, { id, from: who, text, at: Date.now() });
      const { [who]: _done, ...typing } = get().typing;
      const previous = get().arrival?.seq ?? 0;
      commit(book, { typing, arrival: { threadId, from: who, text, seq: previous + 1 } });
    },

    reset: () => {
      for (const pending of awaitingAck.values()) window.clearTimeout(pending.timer);
      awaitingAck.clear();
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* Storage refused. The in-memory phone below is still cleared. */
      }
      set({
        book: EMPTY_BOOK,
        names: {},
        typing: {},
        failures: {},
        arrival: null,
        invites: [],
        created: null,
      });
    },
  };
});

/** True while a mark says this contact is typing. */
export function isTyping(
  typing: Readonly<Record<string, number>>,
  key: string,
  now: number,
): boolean {
  const until = typing[key];
  return until !== undefined && until > now;
}
