/**
 * Holding a shared thing, one rule at a time and with the clock passed in.
 * `holdsRoom.test.ts` proves a real room uses them.
 */

import { describe, expect, it } from 'vitest';
import { HOLDS, INTERACTIONS } from '@roomate/content';
import { INTERACT_VERBS } from '@roomate/shared';
import {
  NO_HOLDS,
  claimHold,
  holderDropped,
  holderReturned,
  releaseHolds,
  sweepHolds,
  type Ask,
  type Holdable,
  type Holds,
} from './holds.js';

const CHAIR: Holdable = { kind: 'known', capacity: 1, near: [{ x: 5, z: 5 }] };
const SOFA_SIT: Holdable = { kind: 'known', capacity: 2, near: [{ x: 0, z: 0 }] };
const SOFA_NAP: Holdable = { kind: 'known', capacity: 1, near: [{ x: 0, z: 0 }] };
const UNLISTED: Holdable = { kind: 'unlisted' };

function ask(by: string, objectId: string, extra: Partial<Ask> = {}): Ask {
  return { by, objectId, verb: 'sit', at: { x: 5, z: 5 }, now: 1000, ...extra };
}

function grant(holds: Holds, request: Ask, holdable: Holdable): Holds {
  const done = claimHold(holds, request, holdable);
  if (!done.ok) throw new Error(`expected a hold, got ${done.code}`);
  return done.holds;
}

describe('claiming', () => {
  it('gives a chair to the first to ask and refuses the second, naming the holder', () => {
    const holds = grant(NO_HOLDS, ask('a', 'chair'), CHAIR);
    expect(holds.get('chair')).toMatchObject({ by: 'a', seat: 0, phase: 'settled' });
    expect(claimHold(holds, ask('b', 'chair'), CHAIR)).toEqual({
      ok: false,
      code: 'taken',
      by: 'a',
    });
  });

  it('seats two on a sofa on different cushions and refuses a third', () => {
    const at = { x: 0, z: 0 };
    let holds = grant(NO_HOLDS, ask('a', 'sofa', { at }), SOFA_SIT);
    holds = grant(holds, ask('b', 'sofa', { at }), SOFA_SIT);
    expect([...holds.keys()].sort()).toEqual(['sofa#0', 'sofa#1']);
    expect(holds.get('sofa#0')?.by).toBe('a');
    expect(holds.get('sofa#1')?.by).toBe('b');
    expect(claimHold(holds, ask('c', 'sofa', { at }), SOFA_SIT)).toMatchObject({ code: 'taken' });
  });

  it('will not let anyone nap on a sofa somebody is sitting on, or sit on a sleeper', () => {
    const at = { x: 0, z: 0 };
    const sat = grant(NO_HOLDS, ask('a', 'sofa', { at }), SOFA_SIT);
    expect(claimHold(sat, ask('b', 'sofa', { at, verb: 'nap' }), SOFA_NAP)).toMatchObject({
      ok: false,
      code: 'taken',
    });
    const asleep = grant(NO_HOLDS, ask('a', 'sofa', { at, verb: 'nap' }), SOFA_NAP);
    expect(asleep.has('sofa')).toBe(true);
    expect(claimHold(asleep, ask('b', 'sofa', { at }), SOFA_SIT)).toMatchObject({ code: 'taken' });
  });

  it('lets the sitter lie down on their own sofa: the seat becomes the whole thing', () => {
    const at = { x: 0, z: 0 };
    const sat = grant(NO_HOLDS, ask('a', 'sofa', { at }), SOFA_SIT);
    const lying = grant(sat, ask('a', 'sofa', { at, verb: 'nap' }), SOFA_NAP);
    expect([...lying.keys()]).toEqual(['sofa']);
  });

  it('holds one thing per player: taking a second lets go of the first', () => {
    const first = grant(NO_HOLDS, ask('a', 'chair'), CHAIR);
    const done = claimHold(first, ask('a', 'stool'), CHAIR);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect([...done.holds.keys()]).toEqual(['stool']);
    expect(done.released.map((hold) => hold.objectId)).toEqual(['chair']);
  });

  it('keeps the first thing when the second is refused', () => {
    let holds = grant(NO_HOLDS, ask('a', 'chair'), CHAIR);
    holds = grant(holds, ask('b', 'stool'), CHAIR);
    expect(claimHold(holds, ask('a', 'stool'), CHAIR).ok).toBe(false);
    expect(holds.get('chair')?.by).toBe('a');
  });

  it('refuses a claim from too far away to be walking to it', () => {
    const far = { x: 5 + HOLDS.claimMetres + 1, z: 5 };
    expect(claimHold(NO_HOLDS, ask('a', 'chair', { at: far }), CHAIR)).toEqual({
      ok: false,
      code: 'too-far',
    });
  });
});

describe('walking to it', () => {
  const away = { x: 5 + HOLDS.arriveMetres + 2, z: 5 };

  it('starts as an approach with a deadline, and settles on arrival', () => {
    const walking = grant(NO_HOLDS, ask('a', 'chair', { at: away }), CHAIR);
    expect(walking.get('chair')).toMatchObject({
      phase: 'approach',
      until: 1000 + HOLDS.approachSeconds * 1000,
    });
    const there = grant(walking, ask('a', 'chair', { now: 3000 }), CHAIR);
    expect(there.get('chair')).toMatchObject({
      phase: 'settled',
      until: 3000 + HOLDS.leaseSeconds * 1000,
    });
  });

  it('does not buy time by asking again from where it stands', () => {
    const walking = grant(NO_HOLDS, ask('a', 'chair', { at: away }), CHAIR);
    const again = grant(walking, ask('a', 'chair', { at: away, now: 9000 }), CHAIR);
    expect(again.get('chair')?.until).toBe(1000 + HOLDS.approachSeconds * 1000);
    const swept = sweepHolds(again, 1000 + HOLDS.approachSeconds * 1000, () => away);
    expect(swept.ended).toMatchObject([{ why: 'never-arrived' }]);
    expect(swept.holds.size).toBe(0);
  });
});

describe('letting go', () => {
  const here = { x: 5, z: 5 };

  it('releases on request, one thing or everything', () => {
    const holds = grant(NO_HOLDS, ask('a', 'chair'), CHAIR);
    expect(releaseHolds(holds, 'a', 'stool').holds).toBe(holds);
    expect(releaseHolds(holds, 'b').holds).toBe(holds);
    expect(releaseHolds(holds, 'a', 'chair').holds.size).toBe(0);
    expect(releaseHolds(holds, 'a').released).toHaveLength(1);
  });

  it('runs out when it is not renewed, and lasts when it is', () => {
    const holds = grant(NO_HOLDS, ask('a', 'chair'), CHAIR);
    const end = 1000 + HOLDS.leaseSeconds * 1000;
    expect(sweepHolds(holds, end - 1, () => here).holds).toBe(holds);
    expect(sweepHolds(holds, end, () => here).ended).toMatchObject([{ why: 'not-renewed' }]);
    const renewed = grant(holds, ask('a', 'chair', { now: end - 1 }), CHAIR);
    expect(sweepHolds(renewed, end, () => here).holds).toBe(renewed);
  });

  it('lets go when the holder walks away', () => {
    const holds = grant(NO_HOLDS, ask('a', 'chair'), CHAIR);
    const gone = { x: 5 + HOLDS.leashMetres + 0.1, z: 5 };
    expect(sweepHolds(holds, 2000, () => gone).ended).toMatchObject([{ why: 'walked-away' }]);
    const near = { x: 5 + HOLDS.leashMetres - 0.1, z: 5 };
    expect(sweepHolds(holds, 2000, () => near).holds).toBe(holds);
  });

  it('lets go at once for a holder who is no longer in the room', () => {
    const holds = grant(NO_HOLDS, ask('a', 'chair'), CHAIR);
    expect(sweepHolds(holds, 2000, () => undefined).holds.size).toBe(0);
  });

  it('waits a short while for a dropped holder, and no longer', () => {
    const holds = grant(NO_HOLDS, ask('a', 'chair'), CHAIR);
    const dropped = holderDropped(holds, 'a', 5000);
    const limit = 5000 + HOLDS.dropGraceSeconds * 1000;
    expect(dropped.get('chair')).toMatchObject({ dropped: true, until: limit });
    // Still theirs while they are away: nobody takes the seat from under them.
    expect(claimHold(dropped, ask('b', 'chair', { now: limit - 1 }), CHAIR).ok).toBe(false);
    expect(sweepHolds(dropped, limit, () => here).ended).toMatchObject([{ why: 'dropped' }]);
  });

  it('gives a returning holder their hold back with a fresh lease', () => {
    const holds = grant(NO_HOLDS, ask('a', 'chair'), CHAIR);
    const back = holderReturned(holderDropped(holds, 'a', 5000), 'a', 9000);
    expect(back.get('chair')).toMatchObject({
      dropped: false,
      phase: 'settled',
      until: 9000 + HOLDS.leaseSeconds * 1000,
    });
  });
});

describe('a thing the server holds no data for', () => {
  it('keeps one holder to a named seat', () => {
    const holds = grant(NO_HOLDS, ask('a', 'bench', { seat: 2 }), UNLISTED);
    expect(holds.get('bench#2')).toMatchObject({ by: 'a', phase: 'approach' });
    expect(claimHold(holds, ask('b', 'bench', { seat: 2 }), UNLISTED)).toMatchObject({
      code: 'taken',
      by: 'a',
    });
    expect(claimHold(holds, ask('b', 'bench', { seat: 3 }), UNLISTED).ok).toBe(true);
  });

  it('measures the leash from where the holder stood when they arrived', () => {
    const walking = grant(NO_HOLDS, ask('a', 'bench'), UNLISTED);
    const there = grant(walking, ask('a', 'bench', { at: { x: 40, z: 40 }, now: 2000 }), UNLISTED);
    expect(there.get('bench#0')).toMatchObject({ phase: 'settled', near: [{ x: 40, z: 40 }] });
    expect(sweepHolds(there, 3000, () => ({ x: 40, z: 41 })).holds).toBe(there);
    expect(sweepHolds(there, 3000, () => ({ x: 40, z: 50 })).ended).toMatchObject([
      { why: 'walked-away' },
    ]);
  });
});

describe('the wire and the catalogue', () => {
  it('goes with the driver: the seat of a driven car is not left behind at the kerb', () => {
    const drive = (by: string, extra: Partial<Ask> = {}): Ask =>
      ask(by, 'courtesy-car', { verb: 'drive', at: { x: 5, z: 5 }, ...extra });
    let holds = grant(NO_HOLDS, drive('a'), UNLISTED);
    holds = grant(holds, drive('a', { now: 2000 }), UNLISTED);
    // Two streets away and still at the wheel: his, and nobody else's.
    const away = { x: 180, z: -90 };
    const swept = sweepHolds(holds, 3000, () => away);
    expect(swept.ended).toEqual([]);
    expect(claimHold(swept.holds, drive('b', { at: away, now: 3000 }), UNLISTED)).toEqual({
      ok: false,
      code: 'taken',
      by: 'a',
    });
    // It is a hold like any other in every other way: it runs out, and a passenger sits apart.
    expect(grant(holds, ask('b', 'courtesy-car', { seat: 1 }), UNLISTED).size).toBe(2);
    expect(sweepHolds(holds, 2001 + HOLDS.leaseSeconds * 1000, () => away).ended).toMatchObject([
      { why: 'not-renewed' },
    ]);
  });

  it('can carry every verb the interaction catalogue has', () => {
    const wire = new Set<string>(INTERACT_VERBS);
    const missing = [...new Set(INTERACTIONS.map((def) => def.verb))].filter(
      (verb) => !wire.has(verb),
    );
    expect(missing).toEqual([]);
  });
});

describe('elbow room', () => {
  it('refuses a free thing when there is no room beside whoever is on the next one', () => {
    const squeezed: Holdable = { ...CHAIR, roomAmong: (others) => !('sofa' in others) };
    const holds = grant(NO_HOLDS, ask('a', 'sofa', { at: { x: 0, z: 0 } }), SOFA_NAP);
    expect(claimHold(holds, ask('b', 'chair'), squeezed)).toEqual({ ok: false, code: 'taken' });
    // The asker's own hold is not somebody else: moving from the sofa to the chair is fine.
    expect(claimHold(holds, ask('a', 'chair'), squeezed)).toMatchObject({ ok: true });
  });

  it('does not settle while somebody stands in the place, and settles once they move', () => {
    let blocked = true;
    const seen: { seat: number; x: number }[] = [];
    const crowded: Holdable = {
      ...CHAIR,
      clearAt: (seat, at) => {
        seen.push({ seat, x: at.x });
        return !blocked;
      },
    };
    const first = claimHold(NO_HOLDS, ask('a', 'chair'), crowded);
    expect(first).toMatchObject({ ok: true, hold: { phase: 'approach' } });
    if (!first.ok) return;
    const waiting = claimHold(first.holds, ask('a', 'chair', { now: 2000 }), crowded);
    expect(waiting).toMatchObject({
      ok: true,
      hold: { phase: 'approach', until: first.hold.until },
    });
    blocked = false;
    const there = claimHold(first.holds, ask('a', 'chair', { now: 3000 }), crowded);
    expect(there).toMatchObject({ ok: true, hold: { phase: 'settled' } });
    expect(seen).toEqual([
      { seat: 0, x: 5 },
      { seat: 0, x: 5 },
      { seat: 0, x: 5 },
    ]);
  });

  it('gives up a blocked approach at its deadline like any other', () => {
    const crowded: Holdable = { ...CHAIR, clearAt: () => false };
    const holds = grant(NO_HOLDS, ask('a', 'chair'), crowded);
    const swept = sweepHolds(holds, 1000 + HOLDS.approachSeconds * 1000, () => ({ x: 5, z: 5 }));
    expect(swept.ended).toMatchObject([{ why: 'never-arrived' }]);
    expect(swept.holds.size).toBe(0);
  });
});
