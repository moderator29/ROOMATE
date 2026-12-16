import { describe, expect, it } from 'vitest';
import { CONVERSATION } from '@roomate/content';
import { conversationBeat, conversationId, conversationSpot } from './conversation.js';

const PAIR = conversationId(['citizen-7', 'citizen-2']);
const THREE = conversationId(['citizen-4', 'citizen-9', 'citizen-1']);

function beats(id: string, size: number, seconds: number): ReturnType<typeof conversationBeat>[] {
  return Array.from({ length: seconds * 10 }, (_, i) => conversationBeat(id, size, i / 10));
}

describe('a conversation on the pavement', () => {
  it('names the same group the same way whoever asks', () => {
    expect(conversationId(['b', 'a'])).toBe(conversationId(['a', 'b']));
  });

  it('stands its members round the spot, facing each other', () => {
    const members = ['citizen-2', 'citizen-7'];
    const centre = { x: 10, z: 4 };
    const [a, b] = members.map((id) => conversationSpot(members, id, centre));
    if (a === undefined || b === undefined) throw new Error('two spots');
    const apart = Math.hypot(a.x - b.x, a.z - b.z);
    expect(apart).toBeGreaterThan(0.8);
    expect(apart).toBeLessThan(1.6);
    // Each faces the other.
    expect(Math.cos(a.facing - Math.atan2(b.x - a.x, b.z - a.z))).toBeGreaterThan(0.99);
    expect(Math.cos(b.facing - Math.atan2(a.x - b.x, a.z - b.z))).toBeGreaterThan(0.99);
  });

  it('gives a group of three a ring, nobody on top of anybody', () => {
    const members = ['citizen-1', 'citizen-4', 'citizen-9'];
    const spots = members.map((id) => conversationSpot(members, id, { x: 0, z: 0 }));
    for (const one of spots) {
      for (const other of spots) {
        if (one !== other)
          expect(Math.hypot(one.x - other.x, one.z - other.z)).toBeGreaterThan(0.9);
      }
    }
  });

  it('has one speaker at a time, who is never the same twice running', () => {
    const all = beats(THREE, 3, 60);
    let last = -1;
    let lastTurn = -1;
    for (const beat of all) {
      const speaking = beat.acts.filter((act) => act === 'speak').length;
      const laughing = beat.acts.every((act) => act === 'laugh');
      expect(laughing || speaking === 1).toBe(true);
      if (beat.turn !== lastTurn) {
        expect(beat.speaker).not.toBe(last);
        last = beat.speaker;
        lastTurn = beat.turn;
      }
    }
    expect(new Set(all.map((beat) => beat.speaker)).size).toBe(3);
  });

  it('nods, laughs and says lines from the book, and plays the same way twice', () => {
    const all = beats(PAIR, 2, 90);
    const acts = new Set(all.flatMap((beat) => beat.acts));
    expect(acts).toContain('nod');
    expect(acts).toContain('laugh');
    expect(acts).toContain('listen');
    const lines = all.map((beat) => beat.line).filter((line) => line !== null);
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(CONVERSATION.lines[line]).toBeDefined();
    expect(JSON.stringify(beats(PAIR, 2, 90))).toBe(JSON.stringify(all));
  });

  it('keeps every line short: twelve words or fewer', () => {
    for (const line of [...CONVERSATION.lines, ...CONVERSATION.murmurs]) {
      expect(line.split(/\s+/).length).toBeLessThanOrEqual(12);
    }
  });
});
