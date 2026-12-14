import { describe, expect, it } from 'vitest';
import { CHAT_GUARD } from '@roomate/content';
import {
  CHAT_WIRE,
  chatIntentSchema,
  voiceChunkIntentSchema,
  voiceStartIntentSchema,
} from '@roomate/shared';
import {
  addChunk,
  carriesBlocked,
  carriesContact,
  freshChat,
  looksLike,
  mayHear,
  noteText,
  reviewText,
  startClip,
  tidyText,
  type ChatState,
  type Listener,
} from './chat.js';
import { freshSocial, noteReport, setReach } from './social.js';

const NOW = 1_700_000_000_000;

const WEBM_HEAD = [0x1a, 0x45, 0xdf, 0xa3];

/** A clip of `size` bytes that opens like a WebM file. */
function webm(size: number): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(size);
  data.set(WEBM_HEAD, 0);
  return data;
}

function listener(id: string, overrides: Partial<Listener> = {}): Listener {
  return { id, social: freshSocial(NOW), chat: freshChat(), ...overrides };
}

describe('zod refuses what the wire cannot carry', () => {
  it('refuses an empty line and one past the cap', () => {
    expect(chatIntentSchema.safeParse({ text: '' }).success).toBe(false);
    expect(
      chatIntentSchema.safeParse({ text: 'a'.repeat(CHAT_WIRE.textMaxChars + 1) }).success,
    ).toBe(false);
    expect(chatIntentSchema.safeParse({ text: 'a'.repeat(CHAT_WIRE.textMaxChars) }).success).toBe(
      true,
    );
  });

  it('refuses a line that is not a string, and extra shapes', () => {
    expect(chatIntentSchema.safeParse({ text: 42 }).success).toBe(false);
    expect(chatIntentSchema.safeParse('hello').success).toBe(false);
    expect(chatIntentSchema.safeParse(null).success).toBe(false);
  });

  it('refuses a clip head that is too long, too big, or in a container nobody records', () => {
    const head = { clipId: 'abc', mime: 'audio/webm', durationMs: 4000, bytes: 9000, chunks: 3 };
    expect(voiceStartIntentSchema.safeParse(head).success).toBe(true);
    expect(
      voiceStartIntentSchema.safeParse({ ...head, durationMs: CHAT_WIRE.voiceMaxMs + 1 }).success,
    ).toBe(false);
    expect(
      voiceStartIntentSchema.safeParse({ ...head, bytes: CHAT_WIRE.voiceMaxBytes + 1 }).success,
    ).toBe(false);
    expect(
      voiceStartIntentSchema.safeParse({ ...head, chunks: CHAT_WIRE.voiceMaxChunks + 1 }).success,
    ).toBe(false);
    expect(voiceStartIntentSchema.safeParse({ ...head, mime: 'video/mp4' }).success).toBe(false);
    expect(voiceStartIntentSchema.safeParse({ ...head, clipId: '../x' }).success).toBe(false);
  });

  it('refuses a chunk over the chunk size, an empty one, and one that is not bytes', () => {
    const ok = { clipId: 'abc', index: 0, data: new Uint8Array(CHAT_WIRE.voiceChunkBytes) };
    expect(voiceChunkIntentSchema.safeParse(ok).success).toBe(true);
    expect(
      voiceChunkIntentSchema.safeParse({
        ...ok,
        data: new Uint8Array(CHAT_WIRE.voiceChunkBytes + 1),
      }).success,
    ).toBe(false);
    expect(voiceChunkIntentSchema.safeParse({ ...ok, data: new Uint8Array(0) }).success).toBe(
      false,
    );
    expect(voiceChunkIntentSchema.safeParse({ ...ok, data: [1, 2, 3] }).success).toBe(false);
    expect(voiceChunkIntentSchema.safeParse({ ...ok, data: 'AAAA' }).success).toBe(false);
  });
});

describe('a typed line is tidied and judged', () => {
  it('folds space and strips control and invisible characters', () => {
    expect(tidyText('  hi\u0000 there​‮  you\n\n ')).toBe('hi there you');
  });

  it('refuses a line that is only space', () => {
    expect(reviewText(freshChat(), ' ​ \n', NOW)).toEqual({ ok: false, code: 'empty' });
  });

  it('refuses links, emails and phone numbers', () => {
    for (const line of [
      'go to https://example.test now',
      'www.thing.test',
      'join me at coolsite.com',
      'mail me a.b@mail.test',
      'call 555 123 4567',
      'my number is 07700900123',
    ]) {
      expect(carriesContact(line), line).toBe(true);
      expect(reviewText(freshChat(), line, NOW), line).toEqual({ ok: false, code: 'link' });
    }
  });

  it('lets ordinary talk about coins and times through', () => {
    for (const line of [
      'I owe you 400 coins',
      'back at 9.30',
      'Another day in this crazy house...',
    ]) {
      expect(carriesContact(line), line).toBe(false);
      expect(reviewText(freshChat(), line, NOW).ok, line).toBe(true);
    }
  });

  it('catches the word list in plain and disguised spellings', () => {
    for (const line of ['you shit', 'SH1T head', 'f u c k off', 'a$$h0le', 'fuuuuck']) {
      expect(carriesBlocked(line), line).toBe(true);
      expect(reviewText(freshChat(), line, NOW), line).toEqual({ ok: false, code: 'unkind' });
    }
  });

  it('does not catch ordinary words that share letters', () => {
    for (const line of [
      'I assume so',
      'pass the scrubbing brush',
      'classic flat',
      'good night',
      'Nightmare of a day',
    ]) {
      expect(carriesBlocked(line), line).toBe(false);
    }
  });

  it('sends the tidied line, not what was typed', () => {
    expect(reviewText(freshChat(), '  hello   there ', NOW)).toEqual({
      ok: true,
      text: 'hello there',
    });
  });
});

describe('the rate limit bites', () => {
  it('refuses a second line inside the cooldown, and allows it after', () => {
    const once = noteText(freshChat(), 'hi', NOW);
    expect(reviewText(once, 'again', NOW + 10)).toEqual({ ok: false, code: 'too-soon' });
    expect(reviewText(once, 'again', NOW + CHAT_GUARD.textCooldownMs).ok).toBe(true);
  });

  it('caps a burst even when each line waits out the cooldown', () => {
    let state: ChatState = freshChat();
    let at = NOW;
    for (let i = 0; i < CHAT_GUARD.textBurstMax; i += 1) {
      expect(reviewText(state, 'line', at).ok).toBe(true);
      state = noteText(state, 'line', at);
      at += CHAT_GUARD.textCooldownMs;
    }
    expect(reviewText(state, 'line', at)).toEqual({ ok: false, code: 'too-soon' });
    expect(reviewText(state, 'line', NOW + CHAT_GUARD.textBurstWindowMs + 1).ok).toBe(true);
  });

  it('keeps only the last few lines for a report', () => {
    let state: ChatState = freshChat();
    for (let i = 0; i < 9; i += 1) state = noteText(state, `line ${String(i)}`, NOW + i * 5_000);
    expect(state.recent).toHaveLength(CHAT_GUARD.reportContextLines);
    expect(state.recent.at(-1)).toBe('line 8');
  });

  it('refuses a second voice note inside its cooldown', () => {
    const head = {
      clipId: 'a',
      mime: 'audio/webm' as const,
      durationMs: 2000,
      bytes: 100,
      chunks: 1,
    };
    const opened = startClip(freshChat(), head, NOW);
    if (!opened.ok) throw new Error('the first clip must open');
    const sent = addChunk(opened.state, { clipId: 'a', index: 0, data: webm(100) }, NOW + 50);
    if (!sent.ok || sent.done === null) throw new Error('a whole clip must finish');
    expect(startClip(sent.state, { ...head, clipId: 'b' }, NOW + 100)).toEqual({
      ok: false,
      code: 'too-soon',
    });
    expect(
      startClip(sent.state, { ...head, clipId: 'b' }, NOW + 50 + CHAT_GUARD.voiceCooldownMs).ok,
    ).toBe(true);
  });
});

describe('a voice note is reassembled or dropped', () => {
  const head = {
    clipId: 'clip',
    mime: 'audio/webm' as const,
    durationMs: 3000,
    bytes: 5000,
    chunks: 2,
  };

  function opened(): ChatState {
    const step = startClip(freshChat(), head, NOW);
    if (!step.ok) throw new Error('the clip must open');
    return step.state;
  }

  it('joins the chunks in order and hands the clip over once', () => {
    const whole = webm(5000);
    whole[4000] = 7;
    const one = addChunk(opened(), { clipId: 'clip', index: 1, data: whole.slice(3000) }, NOW + 1);
    if (!one.ok) throw new Error('the second piece first is fine');
    expect(one.done).toBeNull();
    const two = addChunk(
      one.state,
      { clipId: 'clip', index: 0, data: whole.slice(0, 3000) },
      NOW + 2,
    );
    if (!two.ok || two.done === null) throw new Error('both pieces make the clip');
    expect(two.done.data).toEqual(whole);
    expect(two.state.clip).toBeUndefined();
  });

  it('drops a clip that carries more bytes than it promised', () => {
    const step = addChunk(opened(), { clipId: 'clip', index: 0, data: webm(3072) }, NOW + 1);
    if (!step.ok) throw new Error('one piece under the promise is fine');
    const over = addChunk(
      step.state,
      { clipId: 'clip', index: 1, data: new Uint8Array(3000) },
      NOW + 2,
    );
    expect(over.ok).toBe(false);
    expect(over.state.clip).toBeUndefined();
  });

  it('drops a repeated piece, a stray id and a stale clip', () => {
    const first = addChunk(opened(), { clipId: 'clip', index: 0, data: webm(3000) }, NOW + 1);
    if (!first.ok) throw new Error('first piece');
    expect(addChunk(first.state, { clipId: 'clip', index: 0, data: webm(10) }, NOW + 2).ok).toBe(
      false,
    );
    expect(addChunk(first.state, { clipId: 'other', index: 1, data: webm(10) }, NOW + 2).ok).toBe(
      false,
    );
    expect(
      addChunk(
        first.state,
        { clipId: 'clip', index: 1, data: new Uint8Array(2000) },
        NOW + CHAT_GUARD.voiceAssembleMs + 1,
      ).ok,
    ).toBe(false);
  });

  it('will not relay bytes that do not open like the container they claim', () => {
    const step = startClip(freshChat(), { ...head, bytes: 100, chunks: 1 }, NOW);
    if (!step.ok) throw new Error('opens');
    const fake = addChunk(
      step.state,
      { clipId: 'clip', index: 0, data: new Uint8Array(100) },
      NOW + 1,
    );
    expect(fake.ok).toBe(false);
    expect(looksLike('audio/ogg', new TextEncoder().encode('OggS....'))).toBe(true);
    const mp4 = new Uint8Array(12);
    mp4.set([0x66, 0x74, 0x79, 0x70], 4);
    expect(looksLike('audio/mp4', mp4)).toBe(true);
  });

  it('refuses a head whose byte count could not fit in its chunks', () => {
    expect(startClip(freshChat(), { ...head, bytes: 3072 * 2 + 1 }, NOW)).toEqual({
      ok: false,
      code: 'failed',
    });
  });
});

describe('who hears it', () => {
  const ada = listener('ada');

  it('always gives the speaker their own line back', () => {
    expect(mayHear('text', ada, ada)).toBe(true);
  });

  it('carries to somebody who has not turned it off', () => {
    expect(mayHear('text', ada, listener('bo'))).toBe(true);
    expect(mayHear('voice', ada, listener('bo'))).toBe(true);
  });

  it('stops everything at a mute, either way round, the quick lines included', () => {
    const muter = listener('bo', { social: noteReport(freshSocial(NOW), 'ada', NOW) });
    for (const kind of ['say', 'text', 'voice'] as const) {
      expect(mayHear(kind, ada, muter), kind).toBe(false);
      expect(mayHear(kind, muter, ada), kind).toBe(false);
    }
  });

  it('honours each switch on its own, and never switches off the quick lines', () => {
    const noText = listener('bo', { chat: { ...freshChat(), hearText: false } });
    expect(mayHear('text', ada, noText)).toBe(false);
    expect(mayHear('voice', ada, noText)).toBe(true);
    expect(mayHear('say', ada, noText)).toBe(true);
    const noVoice = listener('bo', { chat: { ...freshChat(), hearVoice: false } });
    expect(mayHear('voice', ada, noVoice)).toBe(false);
    expect(mayHear('text', ada, noVoice)).toBe(true);
  });

  it('honours the reach set in the Den', () => {
    const closed = listener('bo', { social: setReach(freshSocial(NOW), 'nobody') });
    expect(mayHear('text', ada, closed)).toBe(false);
    expect(mayHear('voice', ada, closed)).toBe(false);
  });
});

/**
 * Audit 2026-12-09, finding 1. A live voice signal is the one message whose
 * delivery costs the listener something they cannot take back: answering it
 * hands the caller their network addresses. So nobody is in it by default.
 */
describe('live voice is off until a player says otherwise', () => {
  it('starts switched off for a player who walks in', () => {
    expect(freshChat().hearLive).toBe(false);
  });

  it('relays a signal only when both ends have switched it on', () => {
    const on: ChatState = { ...freshChat(), hearLive: true };
    const speaker = listener('ada', { chat: on });
    const quiet = listener('bo');
    const willing = listener('cy', { chat: on });
    expect(mayHear('live', speaker, quiet)).toBe(false);
    expect(mayHear('live', listener('ada'), willing)).toBe(false);
    expect(mayHear('live', speaker, willing)).toBe(true);
  });
});
