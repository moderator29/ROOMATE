/**
 * A clip never leaves the device on its own.
 *
 * Recording draws the scene onto a canvas and hands it to MediaRecorder; the
 * file stays on the device until the player shares or saves it
 * (`docs/design/COMEDY.md` §4). This holds the recorder and its key to that:
 * no fetch, no beacon, no socket, no upload, and nothing imported from the
 * game's network code.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clipName } from './recordClip.ts';

const FILES = ['recordClip.ts', '../ClipIt.tsx'].map((name) =>
  readFileSync(new URL(name, import.meta.url), 'utf8'),
);

describe('recording a clip', () => {
  it('makes no network call', () => {
    for (const source of FILES) {
      expect(source).not.toMatch(/\bfetch\s*\(/);
      expect(source).not.toMatch(/XMLHttpRequest|sendBeacon|WebSocket|EventSource/);
      expect(source).not.toMatch(/from '[^']*\/(net|network|server|colyseus)[^']*'/);
      expect(source).not.toMatch(/@colyseus|supabase|posthog|sentry/i);
    }
  });

  it('names an MP4 as an MP4 and a WebM as a WebM', () => {
    expect(clipName('The Milk Situation', 'video/mp4;codecs=avc1')).toBe(
      'roomate-the-milk-situation.mp4',
    );
    expect(clipName('The Milk Situation', 'video/webm;codecs=vp9')).toBe(
      'roomate-the-milk-situation.webm',
    );
  });

  it('tries H.264 before WebM', () => {
    const source = FILES[0] ?? '';
    expect(source.indexOf("'video/mp4;codecs=avc1")).toBeGreaterThan(-1);
    expect(source.indexOf("'video/mp4;codecs=avc1")).toBeLessThan(source.indexOf("'video/webm"));
  });
});
