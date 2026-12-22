import { describe, expect, it } from 'vitest';
import { HOME_SERVER } from '@roomate/content';
import { isMember, memberKey, moveIn, moveOut, remove, withOwner } from './members.js';
import type { Member } from './record.js';

const OWNER = 'g_owner-of-the-flat';
const owner: Member = { purseId: OWNER, name: 'Ada', since: 1 };
const bo = { purseId: 'g_a-second-flatmate', name: 'Bo', lasting: true };

function grown(count: number): Member[] {
  return [
    owner,
    ...Array.from({ length: count - 1 }, (_, i) => ({
      purseId: `g_flatmate-number-${String(i)}`,
      name: `Mate ${String(i)}`,
      since: 2,
    })),
  ];
}

describe('the owner', () => {
  it('is put on the list, first, when a home has none', () => {
    expect(withOwner([], OWNER, 'Ada', 5)).toEqual([{ purseId: OWNER, name: 'Ada', since: 5 }]);
  });

  it('keeps the place and the date they already had, ahead of everybody else', () => {
    const others: Member[] = [{ purseId: bo.purseId, name: 'Bo', since: 3 }, owner];
    expect(withOwner(others, OWNER, 'A new name', 9)).toEqual([owner, others[0]]);
  });

  it('cannot move out or be moved out', () => {
    expect(moveOut([owner], OWNER, OWNER, false)).toEqual({ ok: false, code: 'owner-stays' });
    expect(remove([owner], OWNER, memberKey(OWNER), OWNER)).toEqual({
      ok: false,
      code: 'owner-stays',
    });
  });
});

describe('moving in', () => {
  it('adds a flatmate with a lasting purse while the owner is home', () => {
    const moved = moveIn([owner], bo, true, 7);
    expect(moved).toEqual({
      ok: true,
      members: [owner, { purseId: bo.purseId, name: 'Bo', since: 7 }],
    });
  });

  it('is refused for a visitor, a member, a full home and an owner who is out, in that order', () => {
    expect(moveIn([owner], { ...bo, lasting: false }, true, 7)).toEqual({
      ok: false,
      code: 'visitor',
    });
    const withBo = moveIn([owner], bo, true, 7);
    if (!withBo.ok) throw new Error('expected Bo in');
    expect(moveIn(withBo.members, bo, true, 8)).toEqual({ ok: false, code: 'already' });
    expect(moveIn(grown(HOME_SERVER.maxMembers), bo, true, 8)).toEqual({ ok: false, code: 'full' });
    expect(moveIn(grown(HOME_SERVER.maxMembers - 1), bo, true, 8)).toMatchObject({ ok: true });
    expect(moveIn([owner], bo, false, 8)).toEqual({ ok: false, code: 'owner-out' });
  });
});

describe('moving out', () => {
  const two: Member[] = [owner, { purseId: bo.purseId, name: 'Bo', since: 7 }];

  it('takes a member off the list', () => {
    expect(moveOut(two, bo.purseId, OWNER, false)).toEqual({ ok: true, members: [owner] });
    expect(isMember(two, bo.purseId)).toBe(true);
  });

  it('is refused while rent is owing, and for somebody who does not live there', () => {
    expect(moveOut(two, bo.purseId, OWNER, true)).toEqual({ ok: false, code: 'rent-owing' });
    expect(moveOut(two, 'g_never-lived-here', OWNER, false)).toEqual({
      ok: false,
      code: 'not-member',
    });
  });
});

describe('the owner moving somebody out', () => {
  const two: Member[] = [owner, { purseId: bo.purseId, name: 'Bo', since: 7 }];

  it('works by the key on the list, rent owing or not', () => {
    expect(remove(two, OWNER, memberKey(bo.purseId), OWNER)).toEqual({
      ok: true,
      members: [owner],
    });
  });

  it('is nobody else’s to do, and needs a key that is on the list', () => {
    expect(remove(two, bo.purseId, memberKey(bo.purseId), OWNER)).toEqual({
      ok: false,
      code: 'not-owner',
    });
    expect(remove(two, OWNER, 'ffffffffffff', OWNER)).toEqual({ ok: false, code: 'not-member' });
  });
});

describe('a member’s key', () => {
  it('is twelve hex characters, the same every time, and not the purse id', () => {
    const key = memberKey(bo.purseId);
    expect(key).toMatch(/^[0-9a-f]{12}$/);
    expect(memberKey(bo.purseId)).toBe(key);
    expect(memberKey(OWNER)).not.toBe(key);
    expect(bo.purseId).not.toContain(key);
  });
});
