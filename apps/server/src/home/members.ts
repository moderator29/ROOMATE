/**
 * Who lives in a home: moving in, moving out, being moved out.
 *
 * Pure decisions over the list, with everything they need passed in. The
 * owner is always the first member and never leaves; everybody else comes
 * and goes by these three, and a member owes a share of the rent whether or
 * not they are in on rent day.
 */

import { createHash } from 'node:crypto';
import { HOME_SERVER } from '@roomate/content';
import type { HomeRefusal } from '@roomate/shared';
import type { Member } from './record.js';

export type Moved =
  | { readonly ok: true; readonly members: readonly Member[] }
  | { readonly ok: false; readonly code: HomeRefusal };

/**
 * The name a member goes by on the wire. A purse id is half of what a guest
 * signs in with, so the list everybody reads carries this instead.
 */
export function memberKey(purseId: string): string {
  return createHash('sha256').update(`member:${purseId}`).digest('hex').slice(0, 12);
}

/** The list with the owner on it, first. What a home saved without members becomes. */
export function withOwner(
  members: readonly Member[],
  ownerId: string,
  name: string,
  now: number,
): readonly Member[] {
  const owner = members.find((member) => member.purseId === ownerId);
  const others = members.filter((member) => member.purseId !== ownerId);
  return [owner ?? { purseId: ownerId, name, since: now }, ...others];
}

export function isMember(members: readonly Member[], purseId: string): boolean {
  return members.some((member) => member.purseId === purseId);
}

/** Move in. The owner must be home: nobody moves into a flat behind its owner's back. */
export function moveIn(
  members: readonly Member[],
  who: { readonly purseId: string; readonly name: string; readonly lasting: boolean },
  ownerHome: boolean,
  now: number,
): Moved {
  if (!who.lasting) return { ok: false, code: 'visitor' };
  if (isMember(members, who.purseId)) return { ok: false, code: 'already' };
  if (members.length >= HOME_SERVER.maxMembers) return { ok: false, code: 'full' };
  if (!ownerHome) return { ok: false, code: 'owner-out' };
  return {
    ok: true,
    members: [...members, { purseId: who.purseId, name: who.name, since: now }],
  };
}

/** Move out. Not the owner, and not with rent owing: a share is not escaped by leaving. */
export function moveOut(
  members: readonly Member[],
  purseId: string,
  ownerId: string,
  rentOwing: boolean,
): Moved {
  if (!isMember(members, purseId)) return { ok: false, code: 'not-member' };
  if (purseId === ownerId) return { ok: false, code: 'owner-stays' };
  if (rentOwing) return { ok: false, code: 'rent-owing' };
  return { ok: true, members: members.filter((member) => member.purseId !== purseId) };
}

/**
 * The owner moves somebody out, by their key. Allowed with rent owing: the
 * owner is the one left holding it, and a member who never comes back must
 * not be a share nobody can collect for ever.
 */
export function remove(
  members: readonly Member[],
  byPurseId: string,
  key: string,
  ownerId: string,
): Moved {
  if (byPurseId !== ownerId) return { ok: false, code: 'not-owner' };
  const target = members.find((member) => memberKey(member.purseId) === key);
  if (target === undefined) return { ok: false, code: 'not-member' };
  if (target.purseId === ownerId) return { ok: false, code: 'owner-stays' };
  return { ok: true, members: members.filter((member) => member !== target) };
}
