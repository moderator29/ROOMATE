/**
 * Typed messages and voice notes: the floor, kept out of the room.
 *
 * The founder lifted the phrasebook-only rule on 9 December 2026. Words and
 * sound between people now cross the wire, and `docs/FEEL.md` section 12 is
 * plain that nothing ships there without a floor. This file is that floor,
 * and it is on the server because a floor a client can lift is not one:
 *
 * - **Who hears it.** Only the people in the same flat — the Colyseus room is
 *   the scope, and delivery walks that room's own clients one by one. A mute
 *   stops it both ways. A player can turn typed lines and voice off, and the
 *   server then never sends them, so a clip never even reaches the device.
 * - **What it can be.** zod has already refused anything past the wire's hard
 *   edges (`CHAT_WIRE`). Here a line is tidied (control characters out,
 *   spaces folded), checked for links, emails and phone numbers, and run past
 *   the word list. A refused line is not sent at all; the sender is told why.
 * - **How often.** A cooldown and a burst cap for each, from `CHAT_GUARD`.
 * - **What is kept.** Nothing of a voice note once it has been relayed. A
 *   player's last few typed lines are held in memory for as long as they are
 *   in the flat, so a report can carry them.
 *
 * Nothing here reads the clock: the room passes `now` in, so a test can run
 * a minute of chat in a millisecond. Nothing here writes a player-facing
 * sentence either — a refusal is a code and the client owns the words.
 */

import { CHAT_BLOCKED_STEMS, CHAT_GUARD, PHONE_CHAT } from '@roomate/content';
import {
  CHAT_WIRE,
  type VoiceChunkIntent,
  type VoiceMime,
  type VoiceStartIntent,
} from '@roomate/shared';
import { eitherMuted, type Refused, type SocialState } from './social.js';

/** A voice note on its way up, one chunk at a time. */
export interface PendingClip {
  readonly clipId: string;
  readonly mime: VoiceMime;
  readonly durationMs: number;
  readonly bytes: number;
  readonly parts: readonly (Uint8Array | undefined)[];
  readonly received: number;
  readonly startedAt: number;
}

/** One player's chat standing in this room. The room owns the map. */
export interface ChatState {
  /** Whether they want typed lines from other people. */
  readonly hearText: boolean;
  /** Whether they want voice notes from other people. */
  readonly hearVoice: boolean;
  /**
   * Whether they take part in live voice at all, either way. False until
   * their client says otherwise: a player who has never touched the switch
   * is not reachable, and a signal is not relayed to them, so nobody can
   * draw a network address out of them by offering a call.
   */
  readonly hearLive: boolean;
  /** When their recent typed lines went, newest last, for the cooldown and the burst cap. */
  readonly textSent: readonly number[];
  readonly voiceSent: readonly number[];
  /** When their recent phone messages went, for their own cooldown and burst cap. */
  readonly dmSent: readonly number[];
  /** When they last told somebody they were typing, so a held key is not a flood. */
  readonly typingAt: number;
  /** Their last few typed lines, for a report about them. Never a voice note. */
  readonly recent: readonly string[];
  readonly clip: PendingClip | undefined;
}

export function freshChat(): ChatState {
  return {
    hearText: true,
    hearVoice: true,
    hearLive: false,
    textSent: [],
    voiceSent: [],
    dmSent: [],
    typingAt: Number.NEGATIVE_INFINITY,
    recent: [],
    clip: undefined,
  };
}

/* ------------------------------------------------------------ the rate */

/**
 * True when one more send fits: past the cooldown since the last one, and
 * under the burst cap inside the window.
 */
export function roomForOneMore(
  sent: readonly number[],
  now: number,
  cooldownMs: number,
  burstMax: number,
  windowMs: number,
): boolean {
  const last = sent[sent.length - 1];
  if (last !== undefined && now - last < cooldownMs) return false;
  return sent.filter((at) => now - at < windowMs).length < burstMax;
}

/** Stamp one send, keeping only what the window still needs. */
function stamp(sent: readonly number[], now: number, windowMs: number): readonly number[] {
  return [...sent.filter((at) => now - at < windowMs), now];
}

/* ------------------------------------------------------------ the words */

/**
 * A line as it will be shown: Unicode folded to its plain form, every
 * control and format character out (which is also where invisible
 * direction overrides and zero-width joiners go), runs of space folded to
 * one, and the ends trimmed.
 */
export function tidyText(raw: string): string {
  return raw
    .normalize('NFKC')
    .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

/** A web address, an email address, or a phone number. */
const CONTACT = [
  /\bhttps?:\/\//iu,
  /\bwww\./iu,
  /\b[\w-]+\.(com|net|org|io|gg|me|ly|co|app|xyz|link|site|info|tv|to|biz)\b/iu,
  /[\w.+-]+@[\w-]+\.[\w.]+/u,
  // Seven digits or more, allowing the spaces, dots and dashes people type between them.
  /(\d[\s.\-()]*){7,}/u,
];

/** True when a line carries a way to reach somebody outside the game. */
export function carriesContact(text: string): boolean {
  return CONTACT.some((pattern) => pattern.test(text));
}

/** Digits and symbols people type in place of letters. */
const STAND_INS: Readonly<Record<string, string>> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '@': 'a',
  $: 's',
  '!': 'i',
  '|': 'i',
};

/**
 * One word folded for the filter: lower case, stand-ins swapped for the
 * letter they stand in for, everything that is not a letter dropped, and
 * any doubled letter folded to one. The stems are folded the same way, so
 * `asshole` and `a$$h0le` and `aaasshole` all meet at `ashole`.
 */
export function foldWord(word: string): string {
  const swapped = [...word.toLowerCase()].map((ch) => STAND_INS[ch] ?? ch).join('');
  return swapped.replace(/[^a-z]/gu, '').replace(/(.)\1+/gu, '$1');
}

const FOLDED_STEMS = CHAT_BLOCKED_STEMS.map(foldWord);

/**
 * Everyday words that fold onto the start of a stem and are innocent.
 * Folding doubled letters is what catches spaced and stretched slurs, and
 * it also made "night" read as one: "good night" was refused as unkind.
 * Matched on the folded word, so the stretched spellings of the slur still
 * do not get through.
 */
const INNOCENT = new Set(
  [
    'night',
    'nights',
    'nightly',
    'nightmare',
    'nightmares',
    'nighttime',
    'nightclub',
    'nightowl',
  ].map(foldWord),
);

/**
 * True when a line carries a word on the list.
 *
 * Words are matched by their start, so a stem covers its plural and its
 * -ing. Letters typed one at a time with spaces between them are joined up
 * first, because spacing a word out is the oldest way round a filter.
 */
export function carriesBlocked(text: string): boolean {
  const words = text.split(/\s+/u).filter((word) => word.length > 0);
  const joined: string[] = [];
  let run = '';
  for (const word of words) {
    if (foldWord(word).length === 1) {
      run += word;
      continue;
    }
    if (run !== '') joined.push(run);
    run = '';
    joined.push(word);
  }
  if (run !== '') joined.push(run);
  return joined
    .map(foldWord)
    .some(
      (word) =>
        word.length > 0 &&
        !INNOCENT.has(word) &&
        FOLDED_STEMS.some((stem) => word.startsWith(stem)),
    );
}

export type TextVerdict = { readonly ok: true; readonly text: string } | Refused;

/**
 * Decide one typed line, in the order a player would feel the refusals.
 *
 * The shape and the words are judged before the rate, so a line refused
 * for its words does not also cost the player their turn.
 */
export function reviewText(state: ChatState, raw: string, now: number): TextVerdict {
  const text = tidyText(raw);
  if (text.length === 0) return { ok: false, code: 'empty' };
  if (text.length > CHAT_GUARD.textMaxChars) return { ok: false, code: 'too-long' };
  if (carriesContact(text)) return { ok: false, code: 'link' };
  if (carriesBlocked(text)) return { ok: false, code: 'unkind' };
  if (
    !roomForOneMore(
      state.textSent,
      now,
      CHAT_GUARD.textCooldownMs,
      CHAT_GUARD.textBurstMax,
      CHAT_GUARD.textBurstWindowMs,
    )
  ) {
    return { ok: false, code: 'too-soon' };
  }
  return { ok: true, text };
}

/**
 * Decide one phone message: the same floor as a typed line (tidied, no
 * contact details, no word on the list), with the phone's own length and
 * its own rate, so texting a roommate does not use up the room's chat.
 */
export function reviewDm(state: ChatState, raw: string, now: number): TextVerdict {
  const text = tidyText(raw);
  if (text.length === 0) return { ok: false, code: 'empty' };
  if (text.length > PHONE_CHAT.maxChars) return { ok: false, code: 'too-long' };
  if (carriesContact(text)) return { ok: false, code: 'link' };
  if (carriesBlocked(text)) return { ok: false, code: 'unkind' };
  if (
    !roomForOneMore(
      state.dmSent,
      now,
      PHONE_CHAT.sendCooldownMs,
      PHONE_CHAT.sendBurstMax,
      PHONE_CHAT.sendBurstWindowMs,
    )
  ) {
    return { ok: false, code: 'too-soon' };
  }
  return { ok: true, text };
}

/** Write a carried phone message into the sender's standing. */
export function noteDm(state: ChatState, text: string, now: number): ChatState {
  return {
    ...state,
    dmSent: stamp(state.dmSent, now, PHONE_CHAT.sendBurstWindowMs),
    recent: [...state.recent, text].slice(-CHAT_GUARD.reportContextLines),
  };
}

/** True when a typing mark may go out now; at most one per `typingEveryMs`. */
export function mayMarkTyping(state: ChatState, now: number): boolean {
  return now - state.typingAt >= PHONE_CHAT.typingEveryMs;
}

/** Write a carried line into the sender's standing. */
export function noteText(state: ChatState, text: string, now: number): ChatState {
  return {
    ...state,
    textSent: stamp(state.textSent, now, CHAT_GUARD.textBurstWindowMs),
    recent: [...state.recent, text].slice(-CHAT_GUARD.reportContextLines),
  };
}

/* ------------------------------------------------------------ the voice */

/**
 * Whether the bytes start the way the named container starts.
 *
 * Not a decoder, and it does not pretend to be one: it is the check that
 * stops the voice path relaying an arbitrary file to three other people
 * because the label on it said audio.
 */
export function looksLike(mime: VoiceMime, data: Uint8Array): boolean {
  const at = (offset: number, bytes: readonly number[]): boolean =>
    bytes.every((byte, i) => data[offset + i] === byte);
  switch (mime) {
    case 'audio/webm':
      // The EBML header every Matroska and WebM file opens with.
      return at(0, [0x1a, 0x45, 0xdf, 0xa3]);
    case 'audio/ogg':
      return at(0, [0x4f, 0x67, 0x67, 0x53]);
    case 'audio/mp4':
      // `ftyp` four bytes in, after the box length.
      return at(4, [0x66, 0x74, 0x79, 0x70]);
  }
}

export type ChatStep = { readonly ok: true; readonly state: ChatState } | Refused;

/**
 * Open a voice note. Only one is ever in flight per player: a second start
 * drops the first. The rate is judged here, before any bytes are taken.
 */
export function startClip(state: ChatState, intent: VoiceStartIntent, now: number): ChatStep {
  if (intent.durationMs > CHAT_GUARD.voiceMaxMs) return { ok: false, code: 'too-long' };
  if (intent.bytes > intent.chunks * CHAT_WIRE.voiceChunkBytes)
    return { ok: false, code: 'failed' };
  if (
    !roomForOneMore(
      state.voiceSent,
      now,
      CHAT_GUARD.voiceCooldownMs,
      CHAT_GUARD.voiceBurstMax,
      CHAT_GUARD.voiceBurstWindowMs,
    )
  ) {
    return { ok: false, code: 'too-soon' };
  }
  return {
    ok: true,
    state: {
      ...state,
      clip: {
        clipId: intent.clipId,
        mime: intent.mime,
        durationMs: intent.durationMs,
        bytes: intent.bytes,
        parts: Array.from({ length: intent.chunks }, () => undefined),
        received: 0,
        startedAt: now,
      },
    },
  };
}

/** A whole clip, checked and ready to relay. */
export interface FinishedClip {
  readonly mime: VoiceMime;
  readonly durationMs: number;
  readonly data: Uint8Array<ArrayBuffer>;
}

export type ChunkStep =
  | { readonly ok: true; readonly state: ChatState; readonly done: FinishedClip | null }
  | (Refused & { readonly state: ChatState });

/**
 * Take one chunk. Anything out of order with the clip that was opened — a
 * stale id, a repeat, a chunk past the count, more bytes than were promised —
 * drops the clip, so a confused or hostile sender is left holding nothing.
 */
export function addChunk(state: ChatState, intent: VoiceChunkIntent, now: number): ChunkStep {
  const clip = state.clip;
  const dropped: ChatState = { ...state, clip: undefined };
  if (clip?.clipId !== intent.clipId) return { ok: false, code: 'failed', state: dropped };
  if (now - clip.startedAt > CHAT_GUARD.voiceAssembleMs) {
    return { ok: false, code: 'failed', state: dropped };
  }
  if (intent.index >= clip.parts.length || clip.parts[intent.index] !== undefined) {
    return { ok: false, code: 'failed', state: dropped };
  }
  // A copy: a decoded message can be a view on a buffer the transport reuses.
  const piece = new Uint8Array(intent.data);
  const parts = clip.parts.map((part, i) => (i === intent.index ? piece : part));
  const total = parts.reduce((sum, part) => sum + (part?.byteLength ?? 0), 0);
  if (total > clip.bytes) return { ok: false, code: 'too-long', state: dropped };

  const received = clip.received + 1;
  if (received < parts.length) {
    return { ok: true, state: { ...state, clip: { ...clip, parts, received } }, done: null };
  }

  if (total !== clip.bytes) return { ok: false, code: 'failed', state: dropped };
  const data = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    if (part === undefined) return { ok: false, code: 'failed', state: dropped };
    data.set(part, offset);
    offset += part.byteLength;
  }
  if (!looksLike(clip.mime, data)) return { ok: false, code: 'failed', state: dropped };

  return {
    ok: true,
    state: {
      ...dropped,
      voiceSent: stamp(state.voiceSent, now, CHAT_GUARD.voiceBurstWindowMs),
    },
    done: { mime: clip.mime, durationMs: clip.durationMs, data },
  };
}

/* ------------------------------------------------------------ who hears it */

/** `live` is a WebRTC signal: the setup of a live voice call between two players. */
export type Carried = 'say' | 'text' | 'voice' | 'live' | 'dm';

export interface Listener {
  readonly id: string;
  readonly social: SocialState;
  readonly chat: ChatState;
}

/**
 * Whether one person in the flat is sent one thing another said.
 *
 * The speaker always gets their own back: it is how their own bubble
 * appears, drawn from what the server actually carried rather than from
 * what they typed. A mute stops everything, the phrasebook included. Typed
 * lines and voice also answer to the listener's own reach and their own
 * two switches; a quick line does not, because it can carry nothing unkind.
 */
export function mayHear(kind: Carried, speaker: Listener, listener: Listener): boolean {
  if (speaker.id === listener.id) return true;
  if (eitherMuted(speaker.social, speaker.id, listener.social, listener.id)) return false;
  if (kind === 'say') return true;
  /*
   * `friends` reads as closed, as it does for coins: this server has no
   * friend list, so there is nobody it could truthfully call a friend.
   */
  if (listener.social.openTo !== 'anyone') return false;
  // A phone message is addressed, so the room's bubble switch does not apply.
  if (kind === 'dm') return true;
  if (kind === 'live') {
    // A call is two-way, so both ends must have live voice switched on.
    return speaker.chat.hearLive && listener.chat.hearLive;
  }
  return kind === 'text' ? listener.chat.hearText : listener.chat.hearVoice;
}
