/**
 * The promises the reaction layer makes, checked rather than trusted.
 *
 * Two of them matter more than the rest, and both are honesty rules: a
 * raccoon who was not there does not react, and nothing is random, so the
 * same line in the same room always reads the same way.
 */

import { describe, expect, it } from 'vitest';
import type { CharacterId } from '@roomate/content';
import {
  EARSHOT_M,
  WATCHER_MS,
  isLeaving,
  liveReactions,
  markForWatcher,
  reactionsTo,
  watchersOf,
  type Reaction,
  type Standing,
} from './reactions.ts';

const BOSS = 'boss' as CharacterId;
const NEAR = 'freeloader' as CharacterId;
const FAR = 'drama-queen' as CharacterId;

const cast: readonly Standing[] = [
  { id: BOSS, x: 0, z: 0 },
  { id: NEAR, x: 1.5, z: 1 },
  { id: FAR, x: 12, z: 9 },
];

describe('who watches', () => {
  it('is everybody in earshot, nearest first, and never the speaker', () => {
    expect(watchersOf(BOSS, cast)).toEqual([NEAR]);
  });

  it('leaves out a raccoon who is in another room', () => {
    expect(watchersOf(BOSS, cast)).not.toContain(FAR);
  });

  it('is nobody when the speaker is not in the room at all', () => {
    // The player's own lines: he is not one of the drawn agents, and his own
    // mark is raised from `emote` instead.
    expect(watchersOf('local', cast)).toEqual([]);
  });

  it('is sorted by distance, so the ring reads outwards', () => {
    const crowd: readonly Standing[] = [
      { id: BOSS, x: 0, z: 0 },
      { id: FAR, x: 3, z: 0 },
      { id: NEAR, x: 1, z: 0 },
    ];
    expect(watchersOf(BOSS, crowd)).toEqual([NEAR, FAR]);
  });

  it('counts a raccoon exactly at earshot as having heard it', () => {
    const edge: readonly Standing[] = [
      { id: BOSS, x: 0, z: 0 },
      { id: NEAR, x: EARSHOT_M, z: 0 },
    ];
    expect(watchersOf(BOSS, edge)).toEqual([NEAR]);
  });
});

describe('which mark', () => {
  it('is the same every time for the same line and the same watcher', () => {
    expect(markForWatcher(7, NEAR)).toBe(markForWatcher(7, NEAR));
  });

  it('is one of the four the protocol carries', () => {
    const marks = new Set(
      Array.from({ length: 40 }, (_, i) => markForWatcher(i, NEAR)),
    );
    for (const mark of marks) {
      expect(['alert', 'question', 'heart', 'zzz']).toContain(mark);
    }
  });

  it('is not the same answer from everybody: a room is not a wave', () => {
    const watchers = ['a', 'bb', 'ccc', 'dddd', 'eeeee', 'ffffff'];
    const answers = new Set(watchers.map((who) => markForWatcher(3, who)));
    expect(answers.size).toBeGreaterThan(1);
  });
});

describe('the rows a line raises', () => {
  it('gives each watcher one row that expires', () => {
    const rows = reactionsTo({ id: 4, actorId: BOSS, bornAt: 0 }, cast, 1_000);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.actorId).toBe(NEAR);
    expect(rows[0]?.until).toBe(1_000 + WATCHER_MS);
  });

  it('keys a row by the line and the watcher, so it is raised once', () => {
    const a = reactionsTo({ id: 4, actorId: BOSS, bornAt: 0 }, cast, 0);
    const b = reactionsTo({ id: 4, actorId: BOSS, bornAt: 0 }, cast, 500);
    expect(a[0]?.key).toBe(b[0]?.key);
  });
});

describe('what is drawn', () => {
  const row = (key: string, actorId: string, until: number): Reaction => ({
    key,
    actorId,
    mark: 'heart',
    until,
  });

  it('drops a row whose time is up', () => {
    expect(liveReactions([row('a', NEAR, 900)], 1_000)).toEqual([]);
  });

  it('never draws two marks over one head: the newest wins', () => {
    const shown = liveReactions([row('a', NEAR, 1_500), row('b', NEAR, 3_000)], 1_000);
    expect(shown).toHaveLength(1);
    expect(shown[0]?.key).toBe('b');
  });

  it('draws one mark each for two different raccoons', () => {
    const shown = liveReactions([row('a', NEAR, 2_000), row('b', BOSS, 2_000)], 1_000);
    expect(shown).toHaveLength(2);
  });

  it('fades a mark that is about to go, and not one that has just landed', () => {
    expect(isLeaving(row('a', NEAR, 1_100), 1_000)).toBe(true);
    expect(isLeaving(row('a', NEAR, 3_000), 1_000)).toBe(false);
  });
});
