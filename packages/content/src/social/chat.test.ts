import { describe, expect, it } from 'vitest';
import { CHAT_WIRE } from '@roomate/shared';
import { CHAT_BLOCKED_STEMS, CHAT_COPY, CHAT_GUARD, bubbleHoldMs, tc } from './index.js';

describe('the chat tuning sits inside the wire', () => {
  it('never allows a longer line than zod will carry', () => {
    expect(CHAT_GUARD.textMaxChars).toBeLessThanOrEqual(CHAT_WIRE.textMaxChars);
  });

  it('never records longer or shorter than the wire allows', () => {
    expect(CHAT_GUARD.voiceMaxMs).toBeLessThanOrEqual(CHAT_WIRE.voiceMaxMs);
    expect(CHAT_GUARD.voiceMinMs).toBeGreaterThanOrEqual(CHAT_WIRE.voiceMinMs);
  });

  it('asks for a bit rate whose longest clip fits the byte cap with room for the container', () => {
    const payload = (CHAT_GUARD.voiceBitsPerSecond / 8) * (CHAT_GUARD.voiceMaxMs / 1000);
    expect(payload * 1.4).toBeLessThan(CHAT_WIRE.voiceMaxBytes);
  });

  it('holds a long line up longer than a short one', () => {
    expect(bubbleHoldMs('a much longer line than that')).toBeGreaterThan(bubbleHoldMs('hi'));
  });
});

describe('the chat copy keeps the house style', () => {
  it('stays at twelve words or fewer, with no emoji', () => {
    for (const [id, line] of Object.entries(CHAT_COPY)) {
      expect(line.split(/\s+/).length, id).toBeLessThanOrEqual(12);
      expect(/\p{Extended_Pictographic}/u.test(line), id).toBe(false);
    }
  });

  it('fills its placeholders', () => {
    expect(tc('chat.voice.line', { seconds: 4 })).toBe('Voice note, 4s');
  });
});

describe('the word list', () => {
  it('is lower case letters only, so the server folds both sides the same way', () => {
    for (const stem of CHAT_BLOCKED_STEMS) expect(stem).toMatch(/^[a-z]+$/);
  });
});
